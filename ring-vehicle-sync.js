(function (global) {
    'use strict';

    // The v65 partition and atomic snapshot pattern, limited to the Vehicles list.
    // Nothing in this database is used to authorize a view or store unsent edits.
    // Version the storage protocol independently of the PWA release. Older
    // clients prune every key in their legacy store. Keep future incompatible
    // layouts in a new database and never copy old snapshots or delete their DB here.
    const DB = 'ring_vehicle_sync_v2';
    const STORE = 'snapshots';
    const META = 'metadata';
    const GENERATION = 'cache-generation';
    // Vehicle delta checkpoint reuse only — independent of display-cache policy.
    const TTL = () => 15 * 60 * 1000;
    const RETENTION = 24 * 60 * 60 * 1000;
    const MAX_BYTES = 8 * 1024 * 1024;
    const MAX_PARTITIONS = 6;
    let prunedOnOpen = false;
    async function contents(key, cursor, since, rows) {
        const bytes = new TextEncoder().encode(JSON.stringify([key,cursor,since,rows]));
        const hash = await crypto.subtle.digest('SHA-256',bytes);
        return {bytes:bytes.length, digest:Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('')};
    }
    // Evict only server snapshots, within the same serialized IDB write transaction.
    function prune(store, keep) {
        const entries = [];
        const scan = store.openCursor();
        scan.onsuccess = () => {
            const cursor = scan.result;
            if (cursor) {
                const value = cursor.value;
                if (value.version !== 2 || !Number.isSafeInteger(value.bytes) || value.bytes < 1 ||
                    !Number.isFinite(value.savedAt) || Date.now()-value.savedAt > RETENTION) cursor.delete();
                else entries.push({key:cursor.key, bytes:value.bytes, savedAt:value.savedAt});
                cursor.continue();
                return;
            }
            entries.sort((a,b)=>Number(b.key===keep)-Number(a.key===keep) || b.savedAt-a.savedAt);
            let used = 0;
            entries.forEach((entry,index)=>{
                if (index>=MAX_PARTITIONS || used+entry.bytes+512>MAX_BYTES) store.delete(entry.key);
                else used += entry.bytes+512;
            });
        };
    }
    // Deletion and generation advance are atomic. A response from any tab
    // that started before the advance cannot put the erased snapshot back.
    function invalidate(db, key) {
        return new Promise((resolve,reject) => {
            const tx = db.transaction([STORE, META],'readwrite');
            const store = tx.objectStore(STORE);
            const metadata = tx.objectStore(META);
            const previous = metadata.get(GENERATION);
            previous.onsuccess = () => {
                metadata.put((previous.result || 0) + 1, GENERATION);
                store.delete(key);
                prune(store,null);
            };
            tx.oncomplete = resolve;
            tx.onabort = tx.onerror = () => reject(tx.error || new Error('VEHICLE_CACHE_DELETE_FAILED'));
        });
    }

    async function forget(scope) {
        const key = await partition(scope);
        const db = await open();
        try { await invalidate(db, key); }
        finally { db.close(); }
    }

    function isAuthorizationError(error) {
        const code = String(error?.gasResponse?.error || error?.error || error?.message || '');
        return /^(?:AUTH_|SESSION_|USER_DIRECTORY_)/.test(code) ||
            ['ACCESS_DENIED','PERMISSION_DENIED','FORBIDDEN'].includes(code);
    }
    const NORMALIZE_CURSOR = /^[a-f0-9-]{36}:\d{1,14}:\d{13}:[A-Za-z0-9_-]{43}$/i;

    function open() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB, 1);
            let done = false;
            function fail() {
                if (done) return;
                done = true;
                clearTimeout(timer);
                reject(new Error('VEHICLE_CACHE_UNAVAILABLE'));
            }
            const timer = setTimeout(fail, 600);
            request.onupgradeneeded = () => {
                if (done) { request.transaction.abort(); return; }
                if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
                if (!request.result.objectStoreNames.contains(META)) request.result.createObjectStore(META);
            };
            request.onblocked = fail;
            request.onerror = fail;
            request.onsuccess = () => {
                const db = request.result;
                if (done) { db.close(); return; }
                done = true;
                clearTimeout(timer);
                db.onversionchange = () => db.close();
                resolve(db);
            };
        });
    }

    async function partition(scope) {
        const data = new TextEncoder().encode('vehicle-list-v1:' + scope);
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
        return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    function read(db, key) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction([STORE, META], 'readonly');
            const request = tx.objectStore(STORE).get(key);
            const generation = tx.objectStore(META).get(GENERATION);
            tx.oncomplete = () => resolve({value:request.result || null, generation:generation.result || 0});
            tx.onabort = tx.onerror = () => reject(tx.error || new Error('VEHICLE_CACHE_READ_FAILED'));
        });
    }

    function commit(db, key, oldCursor, generation, value, current) {
        return new Promise((resolve, reject) => {
            const tx = db.transaction([STORE, META], 'readwrite');
            const store = tx.objectStore(STORE);
            const request = store.get(key);
            const revision = tx.objectStore(META).get(GENERATION);
            let accepted = false;
            revision.onsuccess = () => {
                if (!current() || (revision.result || 0) !== generation ||
                    (request.result?.cursor || null) !== oldCursor) return;
                try {
                    if (value) store.put(value, key);
                    else store.delete(key);
                    prune(store,key);
                    accepted = true;
                } catch (_) { tx.abort(); }
            };
            tx.oncomplete = () => resolve(accepted);
            tx.onabort = tx.onerror = () => reject(tx.error || new Error('VEHICLE_CACHE_WRITE_FAILED'));
        });
    }

    function collect(rows, options) {
        if (!Array.isArray(rows)) return null;
        const result = new Map();
        for (const row of rows) {
            if (!row || !options.allowed(row)) return null;
            const id = options.normalize(row.vin);
            if (!id || result.has(id)) return null;
            result.set(id, row);
        }
        return result;
    }

    async function fetchWithAuthorizationPurge(db, key, options, query) {
        try {
            const reply = await options.fetch(query);
            if (db && !reply?.success && isAuthorizationError(reply)) await invalidate(db,key).catch(() => {});
            return reply;
        } catch (error) {
            if (db && isAuthorizationError(error)) await invalidate(db,key).catch(() => {});
            throw error;
        }
    }

    async function load(db, key, options) {
        let checkpoint;
        try { checkpoint = await read(db, key); }
        catch (_) {
            if (!options.current()) throw new Error('STALE_SESSION');
            return fetchWithAuthorizationPurge(db,key,options,{});
        }
        if (!options.current()) throw new Error('STALE_SESSION');
        const {value:cached,generation} = checkpoint;
        const oldCursor = cached?.cursor || null;
        const now = Date.now();
        const hasCheckpoint = cached?.version === 2 && cached.fullAt <= now && now - cached.fullAt < TTL() &&
            NORMALIZE_CURSOR.test(oldCursor || '') && Array.isArray(cached.rows) && cached.count === cached.rows.length;
        const pendingReply = fetchWithAuthorizationPurge(db,key,options,{vehicleSync:{version:1,cursor:hasCheckpoint ? oldCursor : null}});
        // The signed cursor can travel while the local digest is checked. The cached rows
        // still need both checks before they participate in an authorized delta.
        const pendingBase = hasCheckpoint ? contents(key,oldCursor,cached.fullAt,cached.rows)
            .then(proof => proof.bytes === cached.bytes && proof.digest === cached.digest ? collect(cached.rows,options) : null)
            .catch(() => null) : Promise.resolve(null);
        const reply = await pendingReply;
        if (!options.current()) throw new Error('STALE_SESSION');
        if (!reply?.success) return reply;
        const wire = reply.vehicleSync;
        const base = wire?.kind === 'delta' ? await pendingBase : null;
        if (!options.current()) throw new Error('STALE_SESSION');
        let next;
        if (wire?.version === 1 && wire.kind === 'delta' && base && wire.base === oldCursor &&
            Array.isArray(wire.removed) && NORMALIZE_CURSOR.test(String(wire.cursor))) {
            const changed = collect(reply.vehicles, options);
            const removed = Array.from(new Set(wire.removed));
            if (changed && removed.every(id => typeof id === 'string' && id === options.normalize(id) && id && !changed.has(id))) {
                removed.forEach(id => base.delete(id));
                for (const [id,row] of changed) base.set(id,row);
                next = base;
            }
        } else if (wire?.version === 1 && wire.kind === 'snapshot') {
            next = collect(reply.vehicles, options);
        } else if (!wire) {
            // A v642r3/v68 phase-2 GAS already returned the ordinary full list.
            try {
                const accepted = await commit(db,key,oldCursor,generation,null,options.current);
                if (!accepted) return {success:false,error:'STALE_VEHICLE_SNAPSHOT'};
            } catch (_) { /* Optional cache. */ }
            return reply;
        }
        if (!next) {
            // A malformed or unusable delta must never be interpreted as a full result.
            try { await commit(db,key,oldCursor,generation,null,options.current); } catch (_) { /* Optional cache. */ }
            if (!options.current()) throw new Error('STALE_SESSION');
            return fetchWithAuthorizationPurge(db,key,options,{});
        }
        const rows = Array.from(next.values());
        const accept = () => options.current() && (!options.acceptRows || options.acceptRows(rows));
        if (!accept()) return {success:false,error:'STALE_VEHICLE_SNAPSHOT'};
        const fullAt = wire.kind === 'delta' ? cached.fullAt : now;
        const proof = await contents(key,wire.cursor,fullAt,rows);
        const value = NORMALIZE_CURSOR.test(String(wire.cursor)) && proof.bytes+512 <= MAX_BYTES ?
            {version:2,cursor:wire.cursor,savedAt:Date.now(),fullAt,rows,count:rows.length,...proof} : null;
        let accepted;
        try { accepted = await commit(db,key,oldCursor,generation,value,accept); }
        catch (_) {
            if (!options.current()) throw new Error('STALE_SESSION');
            // Without compare-and-set we cannot tell whether another tab advanced the base.
            return fetchWithAuthorizationPurge(db,key,options,{});
        }
        if (!options.current()) throw new Error('STALE_SESSION');
        if (!accepted) return {success:false,error:'STALE_VEHICLE_SNAPSHOT'};
        return Object.assign({},reply,{vehicles:rows,vehicleSyncRemoved_:wire.kind==='delta' ? wire.removed : []});
    }

    async function get(options) {
        let key, db;
        async function full() {
            if (!options.current()) throw new Error('STALE_SESSION');
            return fetchWithAuthorizationPurge(db,key,options,{});
        }
        try { key = await partition(options.scope); db = await open(); }
        catch (_) { return full(); }
        try {
            if (!options.current()) throw new Error('STALE_SESSION');
            if (!prunedOnOpen) {
                try {
                    prune(db.transaction(STORE,'readwrite').objectStore(STORE),null);
                    prunedOnOpen = true;
                } catch (_) { /* Optional housekeeping. */ }
            }
            if (!global.navigator.locks?.request) return await load(db,key,options);
            // Same-account tabs can reuse the preceding tab's new checkpoint.
            // Bound the wait, then fall back to the ordinary authorized read.
            const abort = new AbortController();
            const timer = setTimeout(() => abort.abort(), 1200);
            try {
                return await global.navigator.locks.request(DB + '-list-' + key, {signal:abort.signal}, async () => {
                    clearTimeout(timer);
                    if (!options.current()) throw new Error('STALE_SESSION');
                    return load(db,key,options);
                });
            } catch (error) {
                if (abort.signal.aborted) return await full();
                throw error;
            } finally { clearTimeout(timer); }
        } finally { db.close(); }
    }
    global.ringVehicleSync = Object.freeze({get,forget});
})(window);
