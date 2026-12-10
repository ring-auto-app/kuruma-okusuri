/**
 * 車のお薬手帳 - 統合コアスクリプト (app.js)
 */

/**
 * 公開デモは別のページ読み込みで開始し、端末の通常ストレージをタブ専用ストレージに置き換える。
 */
(function installRingPublicDemoStorageShim_() {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
    var DEMO_FLAG = 'ring_public_demo';
    var DEMO_LS_PREFIX = 'demo_ls_';
    try {
        if (sessionStorage.getItem(DEMO_FLAG) !== '1') return;
    } catch (e) {
        return;
    }

    window.__ringPublicDemoRequested = true;
    var nativeSession = sessionStorage;

    function toDemoKey(key) {
        return DEMO_LS_PREFIX + String(key);
    }

    function collectDemoLogicalKeys_() {
        var keys = [];
        for (var i = 0; i < nativeSession.length; i++) {
            var sk = nativeSession.key(i);
            if (sk && sk.indexOf(DEMO_LS_PREFIX) === 0) {
                keys.push(sk.slice(DEMO_LS_PREFIX.length));
            }
        }
        return keys;
    }

    var demoStorageShim = {
        get length() {
            return collectDemoLogicalKeys_().length;
        },
        key: function (index) {
            var keys = collectDemoLogicalKeys_();
            return keys[index] != null ? keys[index] : null;
        },
        getItem: function (key) {
            return nativeSession.getItem(toDemoKey(key));
        },
        setItem: function (key, value) {
            nativeSession.setItem(toDemoKey(key), String(value));
        },
        removeItem: function (key) {
            nativeSession.removeItem(toDemoKey(key));
        },
        clear: function () {
            var toRemove = [];
            for (var i = 0; i < nativeSession.length; i++) {
                var sk = nativeSession.key(i);
                if (sk && sk.indexOf(DEMO_LS_PREFIX) === 0) {
                    toRemove.push(sk);
                }
            }
            toRemove.forEach(function (sk) {
                nativeSession.removeItem(sk);
            });
        }
    };

    try {
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            enumerable: true,
            value: demoStorageShim
        });
    } catch (e2) { /* Fail closed if the browser rejects storage isolation. */ }
    if (window.localStorage === demoStorageShim) window.__ringPublicDemoStorage = demoStorageShim;
})();

const RING_DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbzK0OlpTb0ofOsbDk1BAYFPOnj9OuK3g-J-U2XnRTabKZsL3UoIn7iPvfk05pdJCYJu/exec';
/** `app.js` より先に `window.__RING_GAS_URL_OVERRIDE__` をセットすると本番 URL を差し替え可能 */
const GAS_URL = typeof window !== 'undefined' && window.__ringPublicDemoRequested
    ? 'about:blank'
    : (typeof window !== 'undefined' && window.__RING_GAS_URL_OVERRIDE__)
        ? String(window.__RING_GAS_URL_OVERRIDE__).trim()
        : RING_DEFAULT_GAS_URL;
/** ads/ads.js から fetch する際の参照用（別スクリプトでは const が見えないため） */
if (typeof window !== 'undefined') window.__RING_GAS_URL__ = GAS_URL;

/** PWA 用: ブラウザのインストールプロンプトを保留 */
var ringDeferredInstallPrompt = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    ringDeferredInstallPrompt = e;
  });
}

/** 一般ユーザー新規登録・Google 初回登録時の規約／プライバシーポリシー同意（sessionStorage） */
const RING_USER_REG_CONSENT_KEY = 'nappy_user_reg_consent';
/** クライアント・GAS で同一値であること（改版時は両方更新） */
const RING_LEGAL_TERMS_VERSION = '1.0';
const RING_LEGAL_PRIVACY_VERSION = '1.0';

function ringReadUserRegConsent() {
    try {
        const raw = sessionStorage.getItem(RING_USER_REG_CONSENT_KEY);
        if (!raw) return null;
        const o = safeJsonParse(raw, null);
        if (!o || typeof o !== 'object') return null;
        if (o.termsVersion !== RING_LEGAL_TERMS_VERSION || o.privacyVersion !== RING_LEGAL_PRIVACY_VERSION) return null;
        if (!o.consentAt || typeof o.consentAt !== 'string') return null;
        return o;
    } catch (e) {
        return null;
    }
}

/** チェック済みであることを確認したうえで同意記録を保存（user_login / index のボタンから呼ぶ） */
function ringSaveUserRegConsent() {
    sessionStorage.setItem(RING_USER_REG_CONSENT_KEY, JSON.stringify({
        consentAt: new Date().toISOString(),
        termsVersion: RING_LEGAL_TERMS_VERSION,
        privacyVersion: RING_LEGAL_PRIVACY_VERSION
    }));
}

const DB_VEHICLES = "nappy_vehicles_v1";
const DB_FLEET_BOOKINGS_LEGACY = "nappy_fleet_bookings_v1";
const DB_FLEET_BOOKINGS_BY_SHOP = "nappy_fleet_bookings_by_shop_v1";
const DB_LOGS = "nappy_logs_v1";
const DB_INSPECTIONS = "inspections_v1"; 
const DB_CURRENT_USER = "nappy_current_user";  
const DB_LEGACY_PROFILE = "nappy_profile_v1";
const RING_TOKEN_USER = 'ring_user_token';
const RING_TOKEN_SHOP = 'ring_shop_token';
const RING_TOKEN_BIZ = 'ring_biz_token';
const RING_META_USER = 'ring_user_profile';
const RING_META_SHOP = 'ring_shop_profile';
const RING_META_BIZ = 'ring_biz_profile';
const RING_CURRENT_MODE = 'ring_current_mode';
/** @deprecated 移行用 */
const RING_PROFILE_USER = 'ring_profile_user';
/** @deprecated 移行用 */
const RING_PROFILE_SHOP = 'ring_profile_shop';
/** @deprecated 移行用 */
const RING_ACTIVE_ACCOUNT = 'ring_active_account';
const RING_AUTH_OFFLINE_GRACE_MS = 1000 * 60 * 60 * 24;
/** GAS 失敗時の再送キュー（C-01） */
const DB_RETRY_QUEUE = "ring_retry_queue_v1";
const RING_RETRY_ACTIVE_KEY = 'ring_retry_queue_v640';
const RING_RETRY_INBOX_PREFIX = 'ring_retry_queue_inbox_v640:';
let ringRetryQueueTransaction_ = null;

function ringRetryQueueInbox_() {
    const entries = [];
    for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(RING_RETRY_INBOX_PREFIX)) continue;
        const item = safeJsonParse(localStorage.getItem(key), null);
        if (item && item.queueItemId) entries.push({key, item});
    }
    return entries;
}

function ringRetryQueueMergeInbox_(rows, inbox) {
    if (!Array.isArray(rows)) throw new Error('QUEUE_STORAGE_INVALID');
    const ids = new Set(rows.filter(Boolean).map(ringResolveQueueItemId_));
    for (const {item} of inbox) {
        if (ids.has(item.queueItemId)) continue;
        rows.push(item);
        ids.add(item.queueItemId);
    }
    return rows;
}

function ringRetryQueueRead_() {
    if (ringRetryQueueTransaction_) return ringRetryQueueTransaction_.rows;
    // Read inbox first. A concurrent promotion may remove an entry only after
    // storing it in the active queue. Neither source is ever rewritten here.
    const inbox = ringRetryQueueInbox_();
    const active = safeJsonParse(localStorage.getItem(RING_RETRY_ACTIVE_KEY), null);
    const rows = active ? active.rows : safeJsonParse(localStorage.getItem(DB_RETRY_QUEUE), []);
    return ringRetryQueueMergeInbox_(rows, inbox).filter(item => !ringDurableLegacyIds_.has(ringResolveQueueItemId_(item)));
}

function ringRetryQueueWrite_(rows) {
    if (!ringRetryQueueTransaction_) throw new Error('QUEUE_LOCK_REQUIRED');
    const next = Object.assign({}, ringRetryQueueTransaction_, {rows});
    localStorage.setItem(RING_RETRY_ACTIVE_KEY, JSON.stringify(next));
    ringRetryQueueTransaction_ = next;
}

function ringRetryQueueAppend_(item, silent = false) {
    // A new key per item is safe even without Web Locks. If storage fails, the
    // caller gets an error before reporting a successful offline save.
    try {
        localStorage.setItem(RING_RETRY_INBOX_PREFIX + item.queueItemId, JSON.stringify(item));
    } catch (error) {
        if (!silent && typeof showToast === 'function') showToast('error', '端末に未送信データを保存できません。空き容量を確認してください。');
        throw error;
    }
}

function ringWithRetryQueueWrite_(change, fallback) {
    if (!navigator.locks?.request) return Promise.resolve(fallback?.());
    return navigator.locks.request('ring-retry-queue-write-v640', () => {
        const inbox = ringRetryQueueInbox_();
        const legacy = safeJsonParse(localStorage.getItem(DB_RETRY_QUEUE), []);
        const active = safeJsonParse(localStorage.getItem(RING_RETRY_ACTIVE_KEY), null);
        const seen = new Set(active?.legacyVersions || []);
        const rows = active ? active.rows : legacy.slice();
        let changed = !active || inbox.length > 0;
        for (const item of legacy) {
            if (!item) continue;
            const version = ringFleetCacheDigest_(JSON.stringify(item));
            if (seen.has(version)) continue;
            seen.add(version);
            changed = true;
            if (!active) continue;
            // A page still running the previous app may have written this entry.
            // The old tab may also have sent it, so preserve it for review.
            const late = Object.assign({}, item, {queueItemId:'legacy-review-' + version});
            ringRetryQueueMarkBlocked_(late, 'RETRY_LEGACY_REVIEW_REQUIRED', 'review');
            rows.push(late);
        }
        ringRetryQueueTransaction_ = {rows, legacyVersions:Array.from(seen)};
        try {
            if (changed) {
                ringRetryQueueWrite_(ringRetryQueueMergeInbox_(rows, inbox));
                for (const entry of inbox) localStorage.removeItem(entry.key);
            }
            return change();
        } finally {
            ringRetryQueueTransaction_ = null;
        }
    });
}

// This store never rewrites the v640 queue. Older tabs may continue to use
// native Web Locks on that queue while the new maintenance lane uses IDB.
let ringDurableMaintenanceDb_;
let ringDurableMaintenanceRows_ = [];
let ringDurableLegacyIds_ = new Set();
let ringDurableChannel_;
function ringOpenDurableMaintenanceDb_() {
    if (!ringDurableMaintenanceDb_) {
        ringDurableMaintenanceDb_ = new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') { reject(new Error('QUEUE_IDB_UNAVAILABLE')); return; }
            const request = indexedDB.open('ring_maintenance_retry_v7', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('operations', {keyPath:'queueItemId'});
            request.onerror = request.onblocked = () => reject(new Error('QUEUE_IDB_UNAVAILABLE'));
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => { db.close(); ringDurableMaintenanceDb_ = null; };
                resolve(db);
            };
        }).catch(error => { ringDurableMaintenanceDb_ = null; throw error; });
    }
    return ringDurableMaintenanceDb_;
}

async function ringDurableMaintenanceTransaction_(mode, work) {
    const db = await ringOpenDurableMaintenanceDb_();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('operations', mode);
        const store = tx.objectStore('operations');
        const request = store.getAll();
        let result, failure;
        request.onsuccess = () => {
            try { result = work(store, request.result); }
            catch (error) { failure = error; tx.abort(); }
        };
        tx.oncomplete = () => resolve(result);
        tx.onabort = tx.onerror = () => reject(failure || tx.error || new Error('QUEUE_IDB_UNAVAILABLE'));
    });
}

async function ringReadDurableMaintenance_() {
    const rows = await ringDurableMaintenanceTransaction_('readonly', (_, records) => records);
    ringDurableLegacyIds_ = new Set(rows.map(row => row.legacyId).filter(Boolean));
    ringDurableMaintenanceRows_ = rows.filter(row => row.payload);
    return ringDurableMaintenanceRows_;
}

function ringObserveDurableMaintenance_() {
    if (!ringDurableChannel_ && typeof BroadcastChannel !== 'undefined') {
        ringDurableChannel_ = new BroadcastChannel('ring_maintenance_retry_v7');
        ringDurableChannel_.onmessage = () => {
            ringReadDurableMaintenance_().then(ringRefreshPendingSyncBanner).catch(() => {});
        };
    }
}

async function ringNotifyDurableMaintenance_() {
    ringDurableChannel_?.postMessage('changed');
    await ringReadDurableMaintenance_();
    ringRefreshPendingSyncBanner();
}

function ringDurableMaintenanceItem_(action, payload, profile, legacyId = '') {
    const owner = ringRetryQueueResolveOwner_(profile);
    if (!owner || !profile?.userId) throw new Error('AUTH_REQUIRED');
    const operationId = action === 'correct_log_v68r7' ? payload.shakenCorrectionOperation : payload.log_id;
    if (!operationId) throw new Error('LOG_ID_REQUIRED');
    const resource = JSON.stringify([_normalize(payload.vin),payload.originalLogId || payload.log_id]);
    return {...owner, maintenanceActorUserId:String(profile.userId), legacyId, action, payload,
        resource, queueItemId:JSON.stringify([resource,owner.queueOwnerMode,owner.queueOwnerShopId || '',
            profile.userId,action,operationId]),
        queuedAt:new Date().toISOString(), deliveryState:'unsent'};
}

async function ringStoreDurableMaintenance_(action, payload, profile, context) {
    const item = ringDurableMaintenanceItem_(action, payload, profile);
    await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        if (!ringRequestContextIsCurrent_(context)) throw new Error('STALE_SESSION');
        const prior = rows.find(row => row.queueItemId === item.queueItemId);
        if (prior?.cancelledAt || prior?.cancelRequestedAt) throw new Error('RETRY_OPERATION_CLOSED');
        if (prior && JSON.stringify(prior.payload) !== JSON.stringify(item.payload)) throw new Error('REVIEW_RECORD_CONFLICT');
        if (!prior) store.add(item);
    });
    await ringNotifyDurableMaintenance_().catch(() => {});
    return item.queueItemId;
}

async function ringAdoptLocklessShakenQueue_(context) {
    const profile = getCurrentProfile();
    const legacy = ringRetryQueueRead_();
    const groups = ringRetryDuplicateGroups_(legacy,profile);
    const eligible = legacy.filter(item => item?.action === 'log' && item.maintenanceActorUserId &&
        item.deliveryState === 'unknown' && !groups.has(ringResolveQueueItemId_(item)) &&
        item.payload?.title === '車検' && item.payload.log_id &&
        ringRetryQueueItemCountsAsPending_(item,profile));
    if (!eligible.length) return;
    await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        if (!ringRequestContextIsCurrent_(context)) return;
        for (const original of eligible) {
            const legacyId = ringResolveQueueItemId_(original);
            const item = ringDurableMaintenanceItem_('log',original.payload,profile,legacyId);
            // Old clients cancel unknown deliveries on the server. Unsent
            // legacy items can be cancelled locally and must stay in v640.
            if (!rows.some(row => row.queueItemId === item.queueItemId)) store.add(item);
        }
    });
}

async function ringSendDurableMaintenance_(id, context, manual = false) {
    const lease = ringGenerateQueueItemId_();
    const item = await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        if (!ringRequestContextIsCurrent_(context)) return null;
        const row = rows.find(candidate => candidate.queueItemId === id);
        const now = Date.now();
        if (!row?.payload || row.cancelledAt || row.cancelRequestedAt || row.blockedKind || (!manual && row.nextAttemptAt > now) ||
            !ringRetryQueueItemMayFlush_(row,getCurrentProfile()) ||
            rows.some(candidate => candidate.resource === row.resource && candidate.leaseUntil > now)) return null;
        const claimed = {...row, lease, leaseUntil:now + 120000, deliveryState:'unknown'};
        store.put(claimed);
        return claimed;
    });
    if (!item) return null;
    let receipt, code = '', permanent = false;
    const maySend = await ringDurableMaintenanceTransaction_('readonly', (_, rows) =>
        rows.some(row => row.queueItemId === id && row.lease === lease && !row.cancelRequestedAt && !row.cancelledAt));
    if (maySend && ringRequestContextIsCurrent_(context) && Date.now() < item.leaseUntil) {
        try {
            receipt = await sendToGAS_Safe(item.action, item.payload, {
                authToken:context.token, deferredWrite:true, silentToast:true
            });
        } catch (error) {
            code = String(error.message || '');
            permanent = ['RETRY_OPERATION_CLOSED','REVIEW_RECORD_CONFLICT','LOG_NOT_FOUND','LOG_LOCK_EXPIRED'].includes(code);
        }
    }
    const isEdit = item.action === 'correct_log_v68r7';
    const acknowledged = receipt?.success === true && receipt.compliance !== 'pending' &&
        String(receipt.log_id) === String(item.payload.originalLogId || item.payload.log_id) &&
        (!isEdit || receipt.correctionOperationId === item.payload.shakenCorrectionOperation);
    if (receipt && !acknowledged) code = receipt.compliance === 'pending' ? 'FLEET_SHAKEN_PENDING' : 'SAVE_RECEIPT_ID_MISMATCH';
    const completed = await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        const current = rows.find(row => row.queueItemId === id);
        if (current?.lease !== lease || current.cancelRequestedAt || current.cancelledAt) return false;
        if (acknowledged) {
            if (current.legacyId) store.put({queueItemId:id,legacyId:current.legacyId});
            else store.delete(id);
            return true;
        }
        delete current.lease;
        delete current.leaseUntil;
        current.lastRetryError = code;
        current.nextAttemptAt = code === 'STALE_SESSION' ? 0 : Date.now() + 15000;
        if (permanent) ringRetryQueueMarkBlocked_(current,code,'review');
        store.put(current);
        return false;
    });
    await ringNotifyDurableMaintenance_().catch(() => {});
    if (!ringRequestContextIsCurrent_(context)) return null;
    return {acknowledged:completed, label:ringDescribeRetryQueueItem_(item), code,
        status:completed ? '送信完了' : permanent ? '確認待ち' : '未送信', receipt};
}

function ringDurableMaintenanceForProfile_(profile = getCurrentProfile()) {
    return ringDurableMaintenanceRows_.filter(item => ringRetryQueueItemMayFlush_(item,profile));
}

function ringRetryDispatchAvailable_() {
    return !!navigator.locks?.request || ringDurableMaintenanceForProfile_().some(item => item.cancelRequestedAt || !item.blockedKind);
}

function ringDurableCancellationRequest_(item) {
    const {vin,log_id,originalLogId,shakenCorrectionOperation} = item.payload || {};
    if (!vin) return null;
    if (item.action === 'log' && log_id) return {kind:'durable_log',vin,log_id};
    if (item.action === 'correct_log_v68r7' && originalLogId && shakenCorrectionOperation)
        return {kind:'durable_correction',vin,log_id:originalLogId,correctionOperationId:shakenCorrectionOperation};
    return null;
}

function ringDurableCancellationTombstone_(row, now) {
    return {queueItemId:row.queueItemId,legacyId:row.legacyId,cancelledAt:now};
}

async function ringRequestDurableCancellations_(requested, context) {
    const result = await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        const result = {closed:0,pending:[]};
        if (!context.token || !ringRequestContextIsCurrent_(context)) return result;
        const profile = getCurrentProfile();
        for (const row of rows) {
            if (!requested.has(row.queueItemId) || !row.payload || row.cancelledAt ||
                requested.get(row.queueItemId) !== ringRetrySelectionVersion_(row) ||
                !ringRetryQueueItemMayFlush_(row,profile) || !ringRetryQueueBuildFlushContext_(row).ok) continue;
            if (!ringDurableCancellationRequest_(row)) continue;
            const now = new Date().toISOString();
            if (!row.cancelRequestedAt && !row.legacyId && row.deliveryState === 'unsent' && !row.lease) {
                store.put(ringDurableCancellationTombstone_(row,now));
                result.closed++;
            } else {
                if (!row.cancelRequestedAt) {
                    row.cancelRequestedAt = now;
                    // Invalidate the original send's acknowledgement even in a v68r7 tab.
                    delete row.lease;
                    ringRetryQueueMarkBlocked_(row,'RETRY_CANCEL_CONFIRM_PENDING','cancel_pending');
                    store.put(row);
                }
                result.pending.push(row.queueItemId);
            }
        }
        return result;
    });
    await ringNotifyDurableMaintenance_().catch(() => {});
    return result;
}

async function ringFinishDurableCancellation_(id, context) {
    if (navigator.onLine === false) return false;
    const lease = ringGenerateQueueItemId_();
    const request = await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        if (!context.token || !ringRequestContextIsCurrent_(context)) return null;
        const row = rows.find(item => item.queueItemId === id);
        if (!row?.cancelRequestedAt || row.cancelLeaseUntil > Date.now() ||
            !ringRetryQueueBuildFlushContext_(row).ok) return null;
        const request = ringDurableCancellationRequest_(row);
        if (!request) return null;
        store.put({...row,cancelLease:lease,cancelLeaseUntil:Date.now()+120000});
        return request;
    });
    if (!request) return false;
    let confirmed = false, errorCode = '';
    if (ringRequestContextIsCurrent_(context)) {
        try {
            const receipt = await sendToGAS_Safe('retry_registration_state_v642r3',{...request,close:true},
                {authToken:context.token,silentToast:true});
            confirmed = receipt.operationId === (request.correctionOperationId || request.log_id) &&
                receipt.registrationClosed === true && ['saved','closed'].includes(receipt.state);
            if (!confirmed) errorCode = 'RETRY_REGISTRATION_STATE_UNKNOWN';
        } catch (error) { errorCode = String(error.message || ''); }
    }
    const completed = await ringDurableMaintenanceTransaction_('readwrite', (store, rows) => {
        const row = rows.find(item => item.queueItemId === id);
        if (row?.cancelLease !== lease || !row.cancelRequestedAt) return false;
        if (confirmed) store.put(ringDurableCancellationTombstone_(row,new Date().toISOString()));
        else {
            delete row.cancelLease;
            delete row.cancelLeaseUntil;
            row.lastCancelError = errorCode;
            store.put(row);
        }
        return confirmed;
    });
    await ringNotifyDurableMaintenance_().catch(() => {});
    return completed;
}

/** RinG Auto 公式LINE 友だち追加URL */
const RING_LINE_OFFICIAL_URL = (typeof window !== 'undefined' && window.__RING_LINE_OFFICIAL_URL__)
    ? String(window.__RING_LINE_OFFICIAL_URL__).trim()
    : 'https://lin.ee/pd390p5';
const RING_LINE_BTN_IMG = 'https://scdn.line-apps.com/n/line_add_friends/btn/ja.png';
const RING_LINE_PROMO_HIDDEN_KEY = 'ring_line_promo_hidden';

function ringIsLinePromoHiddenLocally() {
    try {
        return localStorage.getItem(RING_LINE_PROMO_HIDDEN_KEY) === '1';
    } catch (e) {
        return false;
    }
}

/** LINE連携済み（users_v1 L列）または端末で非表示指定済み */
function ringHasLineFriendStatus() {
    if (ringIsLinePromoHiddenLocally()) return true;
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (profile && profile.lineUserId && String(profile.lineUserId).trim()) return true;
    return false;
}

function ringShouldShowLinePromo() {
    if (!RING_LINE_OFFICIAL_URL) return false;
    return !ringHasLineFriendStatus();
}

function ringHideLinePromo() {
    try {
        localStorage.setItem(RING_LINE_PROMO_HIDDEN_KEY, '1');
    } catch (e) { /* ignore */ }
}

function ringRemoveLinePromoElements() {
    document.querySelectorAll('.ring-line-promo').forEach(function (el) {
        var slot = el.parentElement;
        el.remove();
        if (slot && (slot.id === 'ringLineLinkSlot' || slot.classList.contains('ring-line-promo-slot'))) {
            slot.style.display = 'none';
        }
    });
}

function ringHideLinePromoAndRefresh() {
    ringHideLinePromo();
    ringRemoveLinePromoElements();
}

function ringOnLinePromoFollowClick(e) {
    ringHideLinePromo();
    setTimeout(ringRemoveLinePromoElements, 80);
}

function ringGetLineOfficialButtonHtml() {
    var url = RING_LINE_OFFICIAL_URL.replace(/"/g, '&quot;');
    return '<a class="ring-line-official-btn" href="' + url + '" target="_blank" rel="noopener noreferrer" ' +
        'onclick="ringOnLinePromoFollowClick(event)">' +
        '<img src="' + RING_LINE_BTN_IMG + '" alt="友だち追加" height="36" border="0">' +
        '</a>';
}

function ringMountLinePromo(container, opts) {
    opts = opts || {};
    if (!container || container.getAttribute('data-ring-line-mounted') === '1') return;
    container.setAttribute('data-ring-line-mounted', '1');
    if (!ringShouldShowLinePromo()) {
        container.style.display = 'none';
        return;
    }
    var dismissHtml = opts.dismiss === false ? '' :
        '<button type="button" class="ring-line-promo-dismiss" onclick="ringHideLinePromoAndRefresh()">友だち追加済み</button>';
    var copyHtml = opts.copy ? '<p class="ring-line-promo-copy">' + opts.copy + '</p>' : '';
    container.innerHTML =
        '<div class="ring-line-promo">' +
        copyHtml +
        ringGetLineOfficialButtonHtml() +
        dismissHtml +
        '</div>';
    container.style.display = '';
}

function ringInitLinePromoSlots() {
    document.querySelectorAll('[data-ring-line-promo], #ringLineLinkSlot').forEach(function (el) {
        var opts = {};
        if (el.getAttribute('data-ring-line-dismiss') === '0') opts.dismiss = false;
        ringMountLinePromo(el, opts);
    });
}

/**
 * Gemini 等の ```json フェンス・前後テキストを除去
 */
function sanitizeJsonResponse(text) {
    var s = String(text || '').trim().replace(/^\uFEFF/, '');
    if (!s) return '';
    var fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) s = fence[1].trim();
    var startObj = s.indexOf('{');
    var startArr = s.indexOf('[');
    var start = -1;
    if (startObj >= 0 && startArr >= 0) start = Math.min(startObj, startArr);
    else if (startObj >= 0) start = startObj;
    else if (startArr >= 0) start = startArr;
    if (start > 0) s = s.slice(start);
    var end = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']'));
    if (end >= 0 && end < s.length - 1) s = s.slice(0, end + 1);
    return s.trim();
}

/**
 * localStorage JSON 破損対策（H-03）。失敗時は退避キーに生文字列を残す。
 */
function safeJsonParse(str, fallback) {
    try {
        if (str == null || str === '') return fallback;
        return JSON.parse(sanitizeJsonResponse(str) || str);
    } catch (e) {
        try {
            localStorage.setItem('ring_corrupt_backup_' + Date.now(), String(str).slice(0, 50000));
        } catch (e2) { /* ignore */ }
        return fallback;
    }
}

function readLogsArray() {
    const v = safeJsonParse(localStorage.getItem(DB_LOGS), []);
    return Array.isArray(v) ? v : [];
}

/** C-01: 現在アカウントで再送対象となるキュー件数（ホーム・未送信バナー表示用。キュー全体の長さではない） */
function getPendingRetryCount() {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!profile) return 0;
    const q = ringRetryQueueRead_();
    if (typeof ringRetryQueueItemCountsAsPending_ !== 'function') return 0;
    var n = ringDurableMaintenanceForProfile_(profile).filter(item => !item.blockedKind).length;
    for (var i = 0; i < q.length; i++) {
        if (ringRetryQueueItemCountsAsPending_(q[i], profile)) n++;
    }
    return n;
}

/**
 * ストロングスタイル認証（3スロット: user / shop / business）
 */
function ringNormalizeMode(mode) {
    var m = String(mode || '').trim().toLowerCase();
    if (m === 'shop' || m === 'factory') return 'shop';
    if (m === 'business' || m === 'biz' || m === 'dealer') return 'business';
    return 'user';
}

function ringClassifyProfile(profile) {
    var st = String(profile && profile.shopType || '');
    if (st === 'factory') return 'shop';
    if (st === 'dealer') return 'business';
    return 'user';
}

function ringModeTokenKey(mode) {
    mode = ringNormalizeMode(mode);
    if (mode === 'shop') return RING_TOKEN_SHOP;
    if (mode === 'business') return RING_TOKEN_BIZ;
    return RING_TOKEN_USER;
}

function ringModeMetaKey(mode) {
    mode = ringNormalizeMode(mode);
    if (mode === 'shop') return RING_META_SHOP;
    if (mode === 'business') return RING_META_BIZ;
    return RING_META_USER;
}

var ringRequestEpoch_ = 0;
var ringRequestScope_ = null;
var ringVehicleReadSerial_ = 0;
var ringFleetReadSerials_ = {};

function ringCaptureRequestContext_() {
    var mode = ringGetActiveMode();
    var p = getCurrentProfile() || {};
    var slot = ringReadAuthSlot(mode);
    var token = (slot && slot.token) || localStorage.getItem('ring_auth_token') || '';
    var scope = JSON.stringify([GAS_URL, mode, token, p.userId || '', p.shopId || '', p.shopType || '']);
    if (scope !== ringRequestScope_) {
        ringRequestScope_ = scope;
        ringRequestEpoch_++;
    }
    return { scope: scope, epoch: ringRequestEpoch_, mode: mode, token: token };
}

function ringRequestContextIsCurrent_(ctx) {
    var now = ringCaptureRequestContext_();
    return !!ctx && ctx.scope === now.scope && ctx.epoch === now.epoch;
}

// Display only. Never feed these rows into edit bases, the retry queue, or a
// vehicle delta cursor. No fallback to old unscoped localStorage rows.
const RING_PREVIEW_PREFIX_ = 'ring_preview_v1:';
// Display cache is session-scoped (no wall-clock display TTL). Delta checkpoint
// reuse keeps its own window inside ring-vehicle-sync.js.
const RING_PREVIEW_DISPLAY_VERSION_ = '20261210-v68r9-preview-prefetch-v2-acl1';
const RING_PREVIEW_SESSION_MARK_ = 'ring_preview_display_session_v1';
const RING_PREVIEW_DISPLAY_VERSION_KEY_ = 'ring_preview_display_version_v1';
const RING_PREVIEW_REVOCATION_ = 'ring-preview-revoked';
const RING_PREVIEW_ROSTER_ = 'ring_preview_vehicle_acl_v1:';
const ringPreviewRosters_ = new Map();
function ringPreviewBootDisplaySession_() {
    // Keep display rows in this tab. Only authorization fences and the vehicle
    // roster are shared, so a new tab cannot clear another tab's display.
    try {
        if (sessionStorage.getItem(RING_PREVIEW_SESSION_MARK_) === '1' &&
            sessionStorage.getItem(RING_PREVIEW_DISPLAY_VERSION_KEY_) === RING_PREVIEW_DISPLAY_VERSION_) return;
        for (const key of Object.keys(sessionStorage)) {
            if (key.startsWith(RING_PREVIEW_PREFIX_)) sessionStorage.removeItem(key);
        }
        sessionStorage.setItem(RING_PREVIEW_SESSION_MARK_, '1');
        sessionStorage.setItem(RING_PREVIEW_DISPLAY_VERSION_KEY_, RING_PREVIEW_DISPLAY_VERSION_);
    } catch (_) { /* storage unavailable */ }
}
if (typeof window !== 'undefined') ringPreviewBootDisplaySession_();

async function ringPreviewHash_(value) {
    const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function ringPreviewRole_(p) {
    return JSON.stringify([p?.role || '',p?.staffId || '',p?.canEditManagedVehicles ?? null]);
}
function ringPreviewUsesVehicleAcl_(kind) {
    // Managed-vehicle roster applies only to vehicle-management data.
    // Maintenance history visibility is decided by the history API itself.
    return kind === 'vehicles' || kind === 'daily' || kind === 'calendar' || kind === 'rental-history';
}
function ringPreviewTicket_(kind, target = '') {
    const context = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    const role = ringPreviewRole_(profile);
    const started = Date.now();
    const vehicleAcl = ringPreviewUsesVehicleAcl_(kind);
    const current = () => !!context.token && !!profile?.userId && !ringIsDemoSession_({token:context.token,profile}) &&
        ringRequestContextIsCurrent_(context) && ringPreviewRole_(getCurrentProfile()) === role;
    const vin = kind.endsWith('-log') ? JSON.parse(target)[0] : /^(daily|shop-history|own-history|rental-history)$/.test(kind) ? target : '';
    const key = current() ? Promise.all([
        ringPreviewHash_(JSON.stringify([context.scope,role])),
        ringPreviewHash_(JSON.stringify([GAS_URL,context.mode,profile.userId,profile.shopId || '',profile.shopType || '']))
    ]).then(([scope,principal])=>{
        const key={
            fence:RING_PREVIEW_PREFIX_+scope+':!',
            roster:RING_PREVIEW_ROSTER_+principal,
            entry:RING_PREVIEW_PREFIX_+scope+':'+kind+(target?':'+encodeURIComponent(target):'')
        };
        // Capture the ACL generation known before this request leaves.
        if (ticket.baseGen == null) ticket.baseGen = ringPreviewRoster_(key)?.gen || 0;
        return key;
    }).catch(()=>null) : Promise.resolve(null);
    const ticket={key,current,started,vin,vehicleAcl,baseGen:null,kind};
    return ticket;
}
function ringPreviewFence_(key) {
    return Number(localStorage.getItem(key) || 0);
}
function ringPreviewDenied_(error) {
    const code = String(error?.gasResponse?.error || error?.error || error?.message || error || '');
    return /^(AUTH(?:_|$)|SESSION_|USER_DIRECTORY_|STALE_SESSION|PREVIEW_EXPIRED|FLEET_SHOP_REQUIRED|VEHICLE_NOT_REGISTERED)|DENIED|FORBIDDEN/i.test(code);
}
/** Explicit view/ACL refusal (not ordinary network failure). */
function ringPreviewAccessDenied_(error) {
    const code = String(error?.gasResponse?.error || error?.error || error?.message || error || '');
    return /(?:ACCESS|PERMISSION)_DENIED|FORBIDDEN|AUTH(?:_|$)|USER_DIRECTORY_/i.test(code);
}
/** Full-text haystack for keyword search (unclipped memo/works/parts). */
function ringHistoryKeywordHaystack_(log) {
    if (!log) return '';
    const parts = [log.parts, log.title, log.memo, log.shopName, log.factoryType];
    if (Array.isArray(log.works)) {
        parts.push(log.works.map(function (w) {
            if (!w) return '';
            if (typeof w === 'string') return w;
            return [w.name, w.title, w.note, w.detail, w.work, w.content].filter(Boolean).join(' ');
        }).join(' '));
    } else if (log.works != null) {
        parts.push(String(log.works));
    }
    if (Array.isArray(log.partsItems)) {
        parts.push(log.partsItems.map(function (p) {
            if (!p) return '';
            if (typeof p === 'string') return p;
            return [p.name, p.partName, p.title, p.parts, p.note].filter(Boolean).join(' ');
        }).join(' '));
    }
    return parts.filter(function (v) { return v != null && String(v) !== ''; }).join(' ');
}
function ringClearAuthorizedHistoryViewForVin_(vin, logId) {
    const key = _normalize(vin);
    const id = String(logId || '');
    if (!key) return;
    ringHistoryView_.forEach(function (row, rowId) {
        if (_normalize(row.vin) === key && (!id || String(rowId) === id)) ringHistoryView_.delete(rowId);
    });
}
function ringPreviewRoster_(key) {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(key.roster) || 'null'); } catch (_) { /* optional storage */ }
    const memory = ringPreviewRosters_.get(key.roster);
    if (!stored) return memory;
    if (!memory) return stored;
    const storedGen = Number(stored.gen) || 0;
    const memoryGen = Number(memory.gen) || 0;
    return storedGen >= memoryGen ? stored : memory;
}
function ringPreviewRosterGen_(key) {
    return Number(ringPreviewRoster_(key)?.gen) || 0;
}
function ringPreviewVinAllowed_(key, vin, baseGen, vehicleAcl = true) {
    if (!vehicleAcl) return true;
    const revoked = vin && ringPreviewRoster_(key)?.removed?.[vin];
    return !revoked || (!revoked.missing && (Number(baseGen) || 0) >= (Number(revoked.gen) || 0));
}
function ringPreviewFilterRows_(entry, rows) {
    if (entry?.vehicleAcl === false) return rows;
    const removed = ringPreviewRoster_(entry.key)?.removed;
    const baseGen = Number(entry.baseGen) || 0;
    return !removed ? rows : rows.filter(row=>{
        const revoked = removed[_normalize(row.vin)];
        return !revoked || (!revoked.missing && baseGen >= (Number(revoked.gen) || 0));
    });
}
function ringPreviewWriteRoster_(key, roster, expectedRaw) {
    const payload = JSON.stringify(roster);
    try {
        if (expectedRaw !== undefined && localStorage.getItem(key.roster) !== expectedRaw) return false;
        localStorage.setItem(key.roster, payload);
    } catch (_) { /* memory still updated by caller */ }
    ringPreviewRosters_.set(key.roster, roster);
    return true;
}
async function ringPreviewApplyVehicleList_(ticket, key, rows, removed, known, current) {
    if (!key) return current();
    if (ticket.baseGen == null) ticket.baseGen = ringPreviewRosterGen_(key);
    function applyOnce() {
        if (!current()) return false;
        let expectedRaw;
        try { expectedRaw = localStorage.getItem(key.roster); } catch (_) { expectedRaw = null; }
        const previous = ringPreviewRoster_(key);
        const previousGen = Number(previous?.gen) || 0;
        // A newer ACL generation already landed; this response is stale.
        if (previousGen > (Number(ticket.baseGen) || 0)) return false;
        const vins = [...new Set(rows.map(row=>_normalize(row.vin)).filter(Boolean))];
        const included = new Set(vins);
        const missing = new Set([...(previous?.vins || known), ...removed].filter(vin=>!included.has(vin)));
        const tombstones = Object.assign(Object.create(null), previous?.removed);
        // Bump only on first write or ACL change so overlapping reads are not
        // treated as stale when the authorized set is unchanged.
        const bumpGen = previousGen + 1;
        let changed = false;
        const newlyMissing = new Set();
        for (const vin of missing) if (!tombstones[vin]?.missing) {
            tombstones[vin] = {gen:bumpGen, missing:true};
            newlyMissing.add(vin);
            changed = true;
        }
        for (const vin of vins) if (tombstones[vin]?.missing && (Number(ticket.baseGen) || 0) >= (Number(tombstones[vin].gen) || 0)) {
            tombstones[vin] = {gen:tombstones[vin].gen, missing:false};
            changed = true;
        }
        const nextGen = (changed || !previous) ? bumpGen : previousGen;
        const roster = {gen:nextGen, vins, removed:tombstones};
        if (!ringPreviewWriteRoster_(key, roster, expectedRaw)) return null; // conflict → retry
        if (newlyMissing.size) {
            // Only vehicle-management display caches for this principal+VIN.
            for (const storageKey of Object.keys(sessionStorage)) {
                if (!storageKey.startsWith(RING_PREVIEW_PREFIX_) || storageKey.endsWith(':!')) continue;
                try {
                    const entry = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
                    if (entry?.principal !== key.roster) continue;
                    if (entry?.vehicleAcl === false) continue;
                    if (!Array.isArray(entry?.rows) || !entry.rows.some(row => newlyMissing.has(_normalize(row.vin)))) continue;
                    const kept = entry.rows.filter(row => !newlyMissing.has(_normalize(row.vin)));
                    if (!kept.length) sessionStorage.removeItem(storageKey);
                    else {
                        // Drop proof so a partial rewrite cannot be treated as still authorized.
                        sessionStorage.removeItem(storageKey);
                    }
                } catch (_) { /* leave foreign/unscoped entries alone */ }
            }
        }
        if (changed) window.dispatchEvent(new CustomEvent(RING_PREVIEW_REVOCATION_, {detail:key.roster}));
        return true;
    }
    async function run() {
        for (let i = 0; i < 8; i++) {
            const result = applyOnce();
            if (result === null) continue;
            return !!result;
        }
        return false;
    }
    if (navigator.locks?.request) return navigator.locks.request(key.roster, run);
    return run();
}
function ringPreviewLeaseCurrent_(ticket, key) {
    try {
        if (key && ticket.baseGen == null) ticket.baseGen = ringPreviewRosterGen_(key);
        return !key || (ticket.current() && ticket.started>ringPreviewFence_(key.fence) &&
            ringPreviewVinAllowed_(key,ticket.vin,ticket.baseGen,ticket.vehicleAcl !== false));
    }
    catch (_) { return true; } // Ordinary server reads still work without storage.
}
async function ringPreviewReplyCurrent_(ticket) {
    return ringPreviewLeaseCurrent_(ticket,await ticket.key);
}
async function ringPreviewRevoke_(ticket, force = false) {
    try {
        const k = await ticket.key;
        if (!k || (!force && !ticket.current())) return;
        const at = Math.max(Date.now(),ringPreviewFence_(k.fence));
        localStorage.setItem(k.fence,String(at));
        // Remove the affected scope's display copies, not any other storage.
        const prefix = k.fence.slice(0,-1);
        for (const key of Object.keys(sessionStorage)) {
            if (key.startsWith(prefix)) sessionStorage.removeItem(key);
        }
        window.dispatchEvent(new CustomEvent(RING_PREVIEW_REVOCATION_,{detail:k.fence}));
    } catch (_) { /* storage unavailable */ }
}
async function ringPreviewRead_(ticket) {
    try {
        const k = await ticket.key;
        if (!k || !ticket.current()) return null;
        const entry = JSON.parse(sessionStorage.getItem(k.entry) || 'null');
        // Display cache has no wall-clock TTL. Validity is session + fence + ACL.
        // Empty row sets are not reusable previews (avoid "no records" before refresh).
        if (entry?.version !== 3 || !Array.isArray(entry.rows) || !entry.rows.length ||
            !Number.isSafeInteger(entry.at) || !Number.isSafeInteger(entry.started) ||
            !Number.isSafeInteger(entry.baseGen) || entry.started <= ringPreviewFence_(k.fence)) return null;
        if (await ringPreviewHash_(JSON.stringify([3,k.entry,entry.started,entry.at,entry.baseGen,entry.rows])) !== entry.proof) return null;
        const lease = {
            at:entry.at,
            key:k, started:entry.started, baseGen:entry.baseGen,
            ticket, vehicleAcl: ticket.vehicleAcl !== false,
            kind: entry.kind || ticket.kind
        };
        if (!ringPreviewValid_(lease,ticket.vin)) return null;
        let rows = ringPreviewFilterRows_(lease,entry.rows);
        if (ticket.kind === 'shop-history' || ticket.kind === 'own-history') {
            rows = ringHistoryListPreviewEligibleRows_(rows,getCurrentProfile());
            if (!rows.length) return null;
        }
        return {...lease,rows};
    } catch (_) { return null; }
}
// Use only a timestamp on this data's authorization response, not session
// verification, HTTP Date, local receipt time, or a cached row's update date.
function ringPreviewAuthorizedAt_(reply, fallback) {
    const raw = reply?.authorizedAt ?? reply?.serverNow;
    if (raw == null || raw === '') return fallback;
    const at = typeof raw === 'number' ? raw :
        typeof raw === 'string' && /(?:Z|[+-]\d\d:\d\d)$/i.test(raw) ? Date.parse(raw) : NaN;
    if (!Number.isSafeInteger(at) || at <= 0) return null;
    const now = Date.now();
    // Mild skew only — display no longer expires by wall clock age.
    if (at > now + 60000) return null;
    if (fallback != null && at < fallback - 60000) return null;
    return at;
}
async function ringPreviewAuthorization_(ticket, at) {
    if (!Number.isSafeInteger(at) || at <= 0) return null;
    const key=await ticket.key;
    if (!key) return null;
    if (ticket.baseGen == null) ticket.baseGen = ringPreviewRosterGen_(key);
    return {
        at,
        key, started:ticket.started, baseGen:ticket.baseGen, ticket,
        vehicleAcl:ticket.vehicleAcl !== false, kind:ticket.kind
    };
}
function ringPreviewValid_(lease, vin) {
    if (!lease) return true; // Demo / the ordinary online-only path.
    try {
        return lease.ticket.current() &&
            lease.started>ringPreviewFence_(lease.key.fence) &&
            ringPreviewVinAllowed_(lease.key,vin,lease.baseGen,lease.vehicleAcl !== false);
    } catch (_) { return false; }
}
function ringPreviewKeepRank_(kind) {
    const k = String(kind || '');
    // Priority display: vehicles / fleet calendar / list history / rental history.
    // Detail logs and daily are on-demand and may be evicted first.
    if (k === 'vehicles' || k === 'calendar') return 3;
    if (k === 'rental-history' || /(?:^|-)history$/.test(k)) return 2;
    if (k === 'daily' || /(?:^|-)log$/.test(k)) return 0;
    return 1;
}
async function ringPreviewSave_(lease, rows) {
    if (!lease || !Array.isArray(rows)) return false;
    const {at,started,baseGen,key:k,ticket}=lease;
    try {
        if (!ringPreviewValid_(lease,ticket.vin)) return false;
        const filtered = ringPreviewFilterRows_(lease,rows);
        const payload = JSON.stringify([3,k.entry,started,at,baseGen,filtered]);
        // Soft budget under typical 5MB sessionStorage quota. Never expire by wall-clock age.
        if (payload.length > 450000) return false;
        const proof = await ringPreviewHash_(payload);
        if (!ringPreviewValid_(lease,ticket.vin) || ringPreviewFilterRows_(lease,filtered).length !== filtered.length) return false;
        const parse = raw => { try { return JSON.parse(raw); } catch (_) { return null; } };
        const old = parse(sessionStorage.getItem(k.entry));
        // A newer or equal write already landed — treat as successfully retained.
        if (old?.started >= started) return true;
        const softBudget = 4500000;
        const writingKind = lease.kind || ticket.kind || '';
        function collectPreviewEntries_() {
            const entries=Object.keys(sessionStorage).filter(key=>key.startsWith(RING_PREVIEW_PREFIX_) && !key.endsWith(':!'));
            const retained = [];
            for (const key of entries) {
                if (key===k.entry) continue;
                const raw=sessionStorage.getItem(key);
                const entry=parse(raw);
                const time=entry?.at;
                if (!Number.isSafeInteger(time)) sessionStorage.removeItem(key);
                else retained.push({
                    key, time, size:raw.length,
                    kind:String(entry?.kind || ''),
                    keep: ringPreviewKeepRank_(entry?.kind)
                });
            }
            return retained;
        }
        function evictToFit_(needed) {
            const retained = collectPreviewEntries_();
            let used = needed;
            const writingRank = ringPreviewKeepRank_(writingKind);
            // Never drop equal-or-higher priority priority-list shells to make room
            // for lower-priority detail/daily when budget is tight.
            retained.sort((a,b)=> (b.keep - a.keep) || (b.time - a.time)).forEach(item=>{
                if ((used + item.size) <= softBudget) { used += item.size; return; }
                if (item.keep > writingRank) { used += item.size; return; }
                if (item.keep === writingRank && writingRank >= 2) { used += item.size; return; }
                sessionStorage.removeItem(item.key);
            });
        }
        evictToFit_(payload.length);
        const record = JSON.stringify({
            version:3,at,started,baseGen,principal:k.roster,
            kind:writingKind,
            vehicleAcl:lease.vehicleAcl !== false,
            rows:filtered,proof
        });
        try {
            sessionStorage.setItem(k.entry, record);
        } catch (_) {
            // QuotaExceeded: drop only lower-priority previews, then retry once.
            evictToFit_(Math.floor(softBudget * 0.5));
            try { sessionStorage.setItem(k.entry, record); } catch (__) { return false; }
        }
        // Readable confirmation — do not mark callers complete on a silent miss.
        try {
            const verify = parse(sessionStorage.getItem(k.entry));
            return !!(verify && verify.version === 3 && Array.isArray(verify.rows) &&
                verify.proof === proof && verify.started === started);
        } catch (_) { return false; }
    } catch (_) { return false; }
}
function ringWatchPreview_(entry, rows, vin, change) {
    let active = true;
    let timer;
    function stop() {
        active = false;
        clearTimeout(timer);
        window.removeEventListener('storage',recheck);
        window.removeEventListener(RING_PREVIEW_REVOCATION_,recheck);
        window.removeEventListener('ring-auth-context-changed',recheck);
        window.removeEventListener('pageshow',recheck);
        window.removeEventListener('focus',recheck);
        document.removeEventListener('visibilitychange',recheck);
        document.removeEventListener('resume',recheck);
    }
    function recheck() {
        if (!active) return;
        if (!ringPreviewValid_(entry,vin)) { stop(); change(null); return; }
        if (!vin) {
            const next=ringPreviewFilterRows_(entry,rows);
            if (next.length !== rows.length) { rows=next; change(rows); }
        }
        // No wall-clock display expiry timer. Recheck on auth/ACL/storage only.
    }
    window.addEventListener('storage',recheck);
    window.addEventListener(RING_PREVIEW_REVOCATION_,recheck);
    window.addEventListener('ring-auth-context-changed',recheck);
    window.addEventListener('pageshow',recheck);
    window.addEventListener('focus',recheck);
    document.addEventListener('visibilitychange',recheck);
    document.addEventListener('resume',recheck);
    recheck();
    return stop;
}
function ringDisplayPreview_(kind, target, paint, clear, targetVin) {
    let active = true;
    let revision = 0;
    let stop = null;
    const ticket=ringPreviewTicket_(kind,target);
    const vin=_normalize(targetVin || ticket.vin);
    function watch(entry,rows) {
        stop?.();
        if (entry) stop=ringWatchPreview_(entry,rows,vin,remaining=>{
            if (active) clear(remaining);
        });
    }
    return {
        async load(preloaded) {
            const read=++revision;
            const entry = preloaded || await ringPreviewRead_(ticket);
            if (preloaded && entry.key.entry !== (await ticket.key)?.entry) return false;
            if (!active || read!==revision || !entry || !ringPreviewValid_(entry,vin)) return false;
            const rows=ringPreviewFilterRows_(entry,entry.rows);
            if (paint(rows) === false) return false;
            watch(entry,rows);
            return true;
        },
        authorize(entry,rows=[]) {
            if (!ringPreviewValid_(entry,vin)) return false;
            ++revision;
            active=true;
            watch(entry,rows);
            return true;
        },
        cancel() { active=false; stop?.(); }
    };
}
function ringVehiclePreviewRows_(rows, profile) {
    return rows.filter(row=>ringServerVehicleRowMatchesProfile_(row,profile) &&
        (profile.shopId || !['other','claim_required'].includes(row.ownerMark))).map(row=>{
        // Only vehicle attributes needed for display. The API does not identify
        // which accessible history supplied legal inspection completion.
        const {vin,userId,shopId,ownerMark,vehicleName,nickname,model,vehicleModel,engine,
            category,classification,typeDesignation,firstRegistration,vClass,usage,ownerType,
            vehicleCategory,plateSuffix,createdAt} = row;
        const nextShaken = row.shakenProjectionPending || row.shakenProjectionReview ? '' : row.nextShaken;
        return {vin,userId,shopId,ownerMark,vehicleName,nickname,model,vehicleModel,engine,
            category,classification,typeDesignation,firstRegistration,vClass,usage,ownerType,
            vehicleCategory,plateSuffix,createdAt,nextShaken};
    });
}
function ringClipPreviewText_(value, max) {
    const text = String(value == null ? '' : value);
    if (text.length <= max) return text;
    return text.slice(0, max);
}
function ringOwnShopPreviewLogs_(rows, profile) {
    const shopId = String(profile?.shopId || '').trim();
    if (!shopId) return [];
    return rows.filter(row=>String(row.shopId || '').trim()===shopId).map(row=>{
        const {log_id,vin,date,mileage,title,shopId,shopName,shopType,factoryType,parts,memo,
            createdAt,updatedAt,visibility,documentType,works,partsItems,legalInspectionDue,nextShaken} = row;
        return {log_id,vin,date,mileage,title,shopId,shopName,shopType,factoryType,parts,memo,
            createdAt,updatedAt,visibility,documentType,works,partsItems,legalInspectionDue,nextShaken};
    });
}
// The live list can display every row authorized by the current response.
function ringHistoryListSlimRows_(rows) {
    return (rows || []).filter(Boolean).map(row=>{
        const slim = {
            log_id: row.log_id,
            vin: row.vin,
            date: row.date,
            mileage: row.mileage,
            title: row.title,
            shopId: row.shopId,
            shopName: row.shopName,
            shopType: row.shopType,
            factoryType: row.factoryType,
            // Keep searchable text, but bound size for sessionStorage budget.
            parts: ringClipPreviewText_(row.parts, 400),
            memo: ringClipPreviewText_(row.memo, 400),
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
            visibility: row.visibility,
            documentType: row.documentType,
            lock_at: row.lock_at,
            legalInspectionDue: row.legalInspectionDue,
            nextShaken: row.nextShaken
        };
        if (row.historyPublicConfirmed === true) slim.historyPublicConfirmed = true;
        if (row.staffId != null && String(row.staffId) !== '') slim.staffId = row.staffId;
        return slim;
    });
}
// Cached lists only include the actor's history and confirmed public shop records.
function ringHistoryListPreviewEligibleRows_(rows,profile) {
    if (!profile?.userId) return [];
    const shopId = String(profile.shopId || '').trim();
    const userId = String(profile.userId);
    return rows.filter(row=>{
        if (!row) return false;
        const rowShopId = String(row.shopId || '').trim();
        if (shopId && rowShopId === shopId) return true;
        if (!shopId && !rowShopId && row.shopType === 'user' && row.staffId === userId) return true;
        // Older cache rows can carry a defaulted label without server confirmation.
        return !!rowShopId && row.historyPublicConfirmed === true && row.visibility === 'public';
    });
}
function ringOwnMaintenancePreviewLogs_(rows,profile) {
    if (String(profile?.shopId || '').trim()) return ringOwnShopPreviewLogs_(rows,profile);
    if (!profile?.userId) return [];
    // History_Events N / staffId is the recorded author for personal input.
    // Do not infer authorship from visibility, owner period, or a blank shop.
    return rows.filter(row=>!String(row.shopId || '').trim() && row.staffId===String(profile.userId) && row.shopType==='user')
        .map(({log_id,vin,date,mileage,title,parts,memo,shopId,shopType,staffId,createdAt,updatedAt,works,partsItems})=>
            ({log_id,vin,date,mileage,title,parts,memo,shopId,shopType,staffId,createdAt,updatedAt,works,partsItems}));
}
function ringMaintenancePreviewKind_(log) {
    return (String(getCurrentProfile()?.shopId || '').trim() ? 'shop-' : 'own-') + (log ? 'log' : 'history');
}

async function ringReadMaintenanceDetailPreview_(vin, logId) {
    const key = _normalize(vin);
    const sources = [
        {kind:ringMaintenancePreviewKind_(true), target:JSON.stringify([key,String(logId)])},
        {kind:ringMaintenancePreviewKind_(false), target:key}
    ];
    const [detail,list] = await Promise.all(sources.map(async source=>({
        ...source, entry:await ringPreviewRead_(ringPreviewTicket_(source.kind,source.target))
    })));
    // A later list snapshot supersedes an older detail, including removal.
    if (list.entry && (!detail.entry || list.entry.started > detail.entry.started)) return list;
    return detail.entry ? detail : null;
}

function ringNotifyRequestContextChanged_() {
    var before = ringRequestEpoch_;
    ringCaptureRequestContext_();
    if (before !== ringRequestEpoch_ && typeof window !== 'undefined' &&
        typeof window.dispatchEvent === 'function' && typeof Event === 'function') {
        window.dispatchEvent(new Event('ring-auth-context-changed'));
    }
}

function ringFleetReadFailure_(err, cached) {
    var code = String(err?.gasResponse?.error || err?.error || err?.message || err || 'NETWORK');
    var privateError = /AUTH_|SESSION_|USER_DIRECTORY_|(?:ACCESS|PERMISSION)_DENIED|FORBIDDEN/.test(code);
    return { ok: false, fromCache: !privateError, bookings: privateError ? [] : (cached || []),
        error: privateError ? code : 'NETWORK', denied: privateError };
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', function (e) {
        if (e && e.key && !/^(ring_(current_mode|active_account|.*token|.*profile)|nappy_(current_user|profile_v1))$/.test(e.key)) return;
        ringRequestEpoch_++;
        ringRequestScope_ = null;
        ringNotifyRequestContextChanged_();
    });
}

function ringWriteAuthSlot(mode, slot) {
    mode = ringNormalizeMode(mode);
    if (!slot || !slot.profile) return;
    const previous=mode===ringGetActiveMode() ? ringReadAuthSlot(mode) : null;
    if (previous?.token && previous.token===slot.token && ringPreviewRole_(previous.profile)!==ringPreviewRole_(slot.profile))
        void ringPreviewRevoke_(ringPreviewTicket_('session'),true);
    localStorage.setItem(ringModeTokenKey(mode), slot.token || '');
    localStorage.setItem(ringModeMetaKey(mode), JSON.stringify({
        profile: slot.profile,
        updatedAt: slot.updatedAt || new Date().toISOString(),
        verifiedAt: slot.verifiedAt || ''
    }));
    ringNotifyRequestContextChanged_();
}

function ringReadAuthSlot(mode) {
    mode = ringNormalizeMode(mode);
    var token = localStorage.getItem(ringModeTokenKey(mode)) || '';
    var meta = safeJsonParse(localStorage.getItem(ringModeMetaKey(mode)), null);
    if (!meta || !meta.profile) {
        if (!token) return null;
        return { token: token, profile: null, updatedAt: '', verifiedAt: '' };
    }
    return {
        token: token,
        profile: meta.profile,
        updatedAt: meta.updatedAt || '',
        verifiedAt: meta.verifiedAt || ''
    };
}

function ringSetCurrentMode(mode) {
    ringGasFeaturesSession_ = null;
    ringGasFeaturesReadSerial_++;
    mode = ringNormalizeMode(mode);
    localStorage.setItem(RING_CURRENT_MODE, mode);
    localStorage.setItem(RING_ACTIVE_ACCOUNT, mode === 'business' ? 'shop' : mode);
    ringNotifyRequestContextChanged_();
}

function ringGetActiveMode() {
    var mode = localStorage.getItem(RING_CURRENT_MODE);
    if (mode === 'user' || mode === 'shop' || mode === 'business') return mode;
    var legacy = localStorage.getItem(RING_ACTIVE_ACCOUNT);
    if (legacy === 'user') return 'user';
    if (legacy === 'shop') {
        var profile = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
        if (profile && profile.shopType === 'dealer') return 'business';
        return 'shop';
    }
    var p = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
    if (!p) return 'user';
    return ringClassifyProfile(p);
}

/** @deprecated ringGetActiveMode を使用 */
function ringGetActiveAccountType() {
    return ringGetActiveMode();
}

/**
 * アクティブモードのスロット token を ring_auth_token へミラーして返す。
 * 三重アカウント導入後、OCR/GAS 送信はこの関数経由で token を解決する。
 * @returns {string}
 */
function ringResolveActiveAuthToken() {
    ringMigrateLegacyAuth();
    var mode = ringGetActiveMode();
    var slot = ringReadAuthSlot(mode);
    var cached = localStorage.getItem('ring_auth_token') || '';
    if (slot && slot.token) {
        if (slot.token !== cached) {
            localStorage.setItem('ring_auth_token', slot.token);
        }
        return slot.token;
    }
    if (cached) return cached;
    var modes = ['user', 'shop', 'business'];
    var i;
    for (i = 0; i < modes.length; i++) {
        var s = ringReadAuthSlot(modes[i]);
        if (s && s.token && s.profile) {
            ringApplyActiveSession(s, modes[i]);
            return s.token;
        }
    }
    return '';
}

/**
 * OCR 入力画面用: モード別スロット → ring_auth_token 同期（verify は OCR 実行時）
 * @param {'user'|'shop'|'business'=} expectedMode
 */
function ringBootAuthForOcrPage(expectedMode) {
    ringMigrateLegacyAuth();
    if (expectedMode) {
        expectedMode = ringNormalizeMode(expectedMode);
        var slot = ringReadAuthSlot(expectedMode);
        if (slot && slot.token && slot.profile) {
            ringSetCurrentMode(expectedMode);
            ringApplyActiveSession(slot, expectedMode);
            if (typeof window !== 'undefined') window.__ringSessionVerified = true;
            return;
        }
    }
    ringResolveActiveAuthToken();
    if (typeof window !== 'undefined') window.__ringSessionVerified = true;
}

function ringApplyActiveSession(slot, mode) {
    if (!slot || !slot.profile) return;
    if (mode) ringSetCurrentMode(mode);
    var raw = JSON.stringify(slot.profile);
    localStorage.setItem(DB_CURRENT_USER, raw);
    localStorage.setItem(DB_LEGACY_PROFILE, raw);
    if (slot.token) localStorage.setItem('ring_auth_token', slot.token);
    if (typeof window !== 'undefined') window.__ringSessionVerified = true;
    ringNotifyRequestContextChanged_();
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(RING_PREVIEW_REVOCATION_));
}

function ringSaveAuthSlot(profile, authToken, opts) {
    opts = opts || {};
    if (!profile) return;
    if (!isRingDemoProfile(profile)) {
        purgeRingDemoLocalData();
    }
    var mode = ringClassifyProfile(profile);
    var now = new Date().toISOString();
    var existing = ringReadAuthSlot(mode);
    var token = authToken;
    if (token == null || String(token).trim() === '') {
        token = (existing && existing.token) || localStorage.getItem('ring_auth_token') || '';
    }
    var slot = {
        token: token || '',
        profile: profile,
        updatedAt: now,
        verifiedAt: opts.verifiedAt || now
    };
    ringWriteAuthSlot(mode, slot);
    ringSetCurrentMode(mode);
    ringApplyActiveSession(slot, mode);
}

function ringMigrateLegacySlotObject(key, defaultMode) {
    var legacy = safeJsonParse(localStorage.getItem(key), null);
    if (!legacy || !legacy.profile) return;
    var mode = defaultMode || ringClassifyProfile(legacy.profile);
    if (ringReadAuthSlot(mode) && ringReadAuthSlot(mode).profile) return;
    ringWriteAuthSlot(mode, {
        token: legacy.token || '',
        profile: legacy.profile,
        updatedAt: legacy.updatedAt || new Date().toISOString(),
        verifiedAt: legacy.verifiedAt || ''
    });
}

function ringMigrateLegacyAuth() {
    try {
        var hasNew = localStorage.getItem(RING_TOKEN_USER) ||
            localStorage.getItem(RING_TOKEN_SHOP) ||
            localStorage.getItem(RING_TOKEN_BIZ);
        if (!hasNew) {
            ringMigrateLegacySlotObject(RING_PROFILE_USER, 'user');
            var shopLegacy = safeJsonParse(localStorage.getItem(RING_PROFILE_SHOP), null);
            if (shopLegacy && shopLegacy.profile) {
                var shopMode = ringClassifyProfile(shopLegacy.profile);
                ringWriteAuthSlot(shopMode, {
                    token: shopLegacy.token || '',
                    profile: shopLegacy.profile,
                    updatedAt: shopLegacy.updatedAt || new Date().toISOString(),
                    verifiedAt: shopLegacy.verifiedAt || ''
                });
            }
            if (!localStorage.getItem(RING_CURRENT_MODE)) {
                var active = localStorage.getItem(RING_ACTIVE_ACCOUNT);
                if (active === 'user') ringSetCurrentMode('user');
                else if (active === 'shop') {
                    var cur = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
                    ringSetCurrentMode(cur && cur.shopType === 'dealer' ? 'business' : 'shop');
                }
            }
            var profile = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
            if (!profile) profile = safeJsonParse(localStorage.getItem(DB_LEGACY_PROFILE), null);
            var tok = localStorage.getItem('ring_auth_token');
            if (profile && tok) {
                var migMode = ringClassifyProfile(profile);
                var existing = ringReadAuthSlot(migMode);
                if (!existing || !existing.profile) {
                    ringSaveAuthSlot(profile, tok, { verifiedAt: '' });
                }
            }
        }
    } catch (e) { /* ignore */ }
}

function ringClearAuthSlot(mode) {
    if (ringNormalizeMode(mode) === ringGetActiveMode())
        void ringPreviewRevoke_(ringPreviewTicket_('session'),true);
    mode = ringNormalizeMode(mode);
    var slot = ringReadAuthSlot(mode);
    if (slot?.token && slot.profile && window.ringVehicleSync) {
        var profile = slot.profile;
        var scope = JSON.stringify([GAS_URL,mode,slot.token,profile.userId || '',profile.shopId || '',profile.shopType || '']);
        window.ringVehicleSync.forget(scope).catch(() => {});
    }
    localStorage.removeItem(ringModeTokenKey(mode));
    localStorage.removeItem(ringModeMetaKey(mode));
    if (ringGetActiveMode() === mode) {
        localStorage.removeItem(RING_CURRENT_MODE);
        localStorage.removeItem(RING_ACTIVE_ACCOUNT);
        localStorage.removeItem(DB_CURRENT_USER);
        localStorage.removeItem(DB_LEGACY_PROFILE);
        localStorage.removeItem('ring_auth_token');
        if (typeof window !== 'undefined') window.__ringSessionVerified = false;
    }
    ringNotifyRequestContextChanged_();
}

/**
 * スタッフ管理画面 URL（shopType で工場/販売店を分岐）
 * @param {object} profile
 * @returns {string}
 */
function ringGetStaffAdminUrl_(profile) {
    profile = profile || {};
    if (String(profile.role || '') !== 'master') return '';
    var st = String(profile.shopType || '');
    if (st === 'dealer') return 'dealer_admin.html';
    if (st === 'factory') return 'factory_admin.html';
    return '';
}

function ringGetHomeForProfile(profile) {
    if (!profile) return 'login.html';
    if (profile.shopType === 'factory') return 'factory_home.html';
    if (profile.shopType === 'dealer') return 'dealer_home.html';
    return 'user_home.html';
}

function ringIsAdminProfile(profile) {
    return String(profile && profile.role || '').trim().toLowerCase() === 'admin';
}

function ringIsUserAccountProfile(profile) {
    if (!profile) return false;
    if (ringIsAdminProfile(profile)) return true;
    if (profile.shopType === 'user') return true;
    return String(profile.role || '').trim().toLowerCase() === 'user';
}

function ringGetHomeForMode(mode) {
    mode = ringNormalizeMode(mode);
    if (mode === 'shop') return 'factory_home.html';
    if (mode === 'business') return 'dealer_home.html';
    return 'user_home.html';
}

function ringGetLoginUrlForMode(mode) {
    mode = ringNormalizeMode(mode);
    if (mode === 'shop') return 'login.html?tab=shop';
    if (mode === 'business') return 'login.html?tab=business';
    return 'login.html?tab=user';
}

const ringVerifySessionInFlight_ = new Map();
async function ringVerifySession(token, mode) {
    if (window.__ringPublicDemoRequested) {
        const profile = getCurrentProfile();
        return token === RING_DEMO_LOCAL_TOKEN && ringPublicDemoVehicles_(profile)
            ? {success:true,profile,authToken:token}
            : {success:false,error:'AUTH_REQUIRED'};
    }

    if (!token) return { success: false, error: 'AUTH_REQUIRED' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        var activeMode = mode || ringGetActiveMode();
        var slot = ringReadAuthSlot(activeMode);
        if (slot && slot.profile) {
            if (slot.verifiedAt) {
                var age = Date.now() - new Date(slot.verifiedAt).getTime();
                if (!isNaN(age) && age < RING_AUTH_OFFLINE_GRACE_MS) {
                    return { success: true, offline: true, profile: slot.profile };
                }
            }
            return { success: true, offline: true, profile: slot.profile };
        }
        return { success: false, error: 'AUTH_REQUIRED', offline: true };
    }
    const context = ringCaptureRequestContext_();
    const key = JSON.stringify([context.scope, context.epoch, ringNormalizeMode(mode || context.mode), token]);
    if (ringVerifySessionInFlight_.has(key)) return ringVerifySessionInFlight_.get(key);
    const request = ringVerifySessionOnline_(token);
    ringVerifySessionInFlight_.set(key, request);
    try { return await request; }
    finally { if (ringVerifySessionInFlight_.get(key) === request) ringVerifySessionInFlight_.delete(key); }
}

async function ringVerifySessionOnline_(token) {
    var featureRequest = ringBeginGasFeaturesRead_(token);
    try {
        var json = await fetchJsonWithTimeout(GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ action: 'verify_session', authToken: token })
        }, 15000);
        ringRememberGasServerFeatures_(json, featureRequest);
        if (json && json.success === true && json.profile) {
            return json;
        }
        return { success: false, error: (json && json.error) || 'AUTH_EXPIRED' };
    } catch (e) {
        return { success: false, error: String(e && e.message ? e.message : e || 'NETWORK_ERROR') };
    }
}

/**
 * AUTH_EXPIRED 時の一元処理（sendToGAS / background verify 共用）
 * @param {'user'|'shop'|'business'} mode
 * @param {string=} source
 */
function ringHandleAuthExpired_(mode, source) {
    if (ringIsDemoGasOffline_()) return;
    if (typeof window !== 'undefined' && window.__ringAuthExpiredRedirecting) return;
    if (typeof window !== 'undefined') window.__ringAuthExpiredRedirecting = true;
    mode = ringNormalizeMode(mode || ringGetActiveMode());
    console.error('[auth] session expired', mode, source || '');
    if (typeof showToast === 'function') {
        showToast('error', 'ログイン期限が切れました。再ログインしてください。');
    }
    ringClearAuthSlot(mode);
    if (typeof window !== 'undefined') {
        window.__ringSessionVerified = false;
        window.__ringAuthOptimistic = false;
    }
    var loginUrl = ringGetLoginUrlForMode(mode);
    if (typeof location !== 'undefined' && String(location.pathname || '').indexOf('login.html') >= 0) {
        window.__ringAuthExpiredRedirecting = false;
        return;
    }
    setTimeout(function () {
        location.replace(loginUrl);
    }, 400);
}

/**
 * 初回描画後に非クリティカル処理を遅延実行
 * @param {function(): void} fn
 */
function ringDeferAfterPaint_(fn) {
    if (typeof fn !== 'function') return;
    var run = function () {
        try { fn(); } catch (e) { console.warn('[ringDeferAfterPaint_]', e); }
    };
    if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(run, { timeout: 2000 });
    } else if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () { setTimeout(run, 0); });
    } else {
        setTimeout(run, 0);
    }
}

function ringHasOptimisticSession_(mode) {
    mode = ringNormalizeMode(mode);
    var slot = ringReadAuthSlot(mode);
    return ringHasValidSession_(slot);
}

function ringProfileMatchesExpectedMode_(profile, expectedMode) {
    expectedMode = ringNormalizeMode(expectedMode);
    if (!profile) return false;
    if (expectedMode === 'shop') return profile.shopType === 'factory';
    if (expectedMode === 'business') return profile.shopType === 'dealer';
    return typeof ringIsUserAccountProfile === 'function'
        ? ringIsUserAccountProfile(profile)
        : (profile.shopType === 'user' || profile.role === 'user' || profile.role === 'admin');
}

/**
 * ring_current_mode 優先でホーム URL を解決（splash/index 用）
 * @returns {string|null}
 */
function ringTryOptimisticEntryRedirect_() {
    ringMigrateLegacyAuth();
    var mode = ringGetActiveMode();
    if (ringHasOptimisticSession_(mode)) {
        var slot = ringReadAuthSlot(mode);
        if (!ringProfileMatchesExpectedMode_(slot.profile, mode)) {
            return null;
        }
        ringApplyActiveSession(slot, mode);
        if (typeof window !== 'undefined') {
            window.__ringSessionVerified = true;
            window.__ringAuthOptimistic = true;
        }
        if (!ringIsDemoSession_(slot)) {
            ringVerifySessionBackground_(mode);
        }
        return ringGetHomeForMode(mode);
    }
    var modes = ['user', 'shop', 'business'];
    var i;
    for (i = 0; i < modes.length; i++) {
        if (!ringHasOptimisticSession_(modes[i])) continue;
        var s = ringReadAuthSlot(modes[i]);
        if (!ringProfileMatchesExpectedMode_(s.profile, modes[i])) continue;
        ringSetCurrentMode(modes[i]);
        ringApplyActiveSession(s, modes[i]);
        if (typeof window !== 'undefined') {
            window.__ringSessionVerified = true;
            window.__ringAuthOptimistic = true;
        }
        if (!ringIsDemoSession_(s)) {
            ringVerifySessionBackground_(modes[i]);
        }
        return ringGetHomeForMode(modes[i]);
    }
    return null;
}

/**
 * バックグラウンド verify（描画ブロックなし）。AUTH_EXPIRED のみ事後 logout。
 * @param {'user'|'shop'|'business'} mode
 */
function ringVerifySessionBackground_(mode) {
    mode = ringNormalizeMode(mode);
    if (typeof window === 'undefined') return;
    if (!window.__ringBgVerifyRunning) window.__ringBgVerifyRunning = {};
    if (window.__ringBgVerifyRunning[mode]) return;
    window.__ringBgVerifyRunning[mode] = true;

    var slot = ringReadAuthSlot(mode);
    if (!slot || !slot.token) {
        window.__ringBgVerifyRunning[mode] = false;
        return;
    }
    if (ringIsDemoSession_(slot)) {
        window.__ringBgVerifyRunning[mode] = false;
        return;
    }

    var verifyContext = ringCaptureRequestContext_();
    ringVerifySession(slot.token, mode).then(function (verified) {
        if (!ringRequestContextIsCurrent_(verifyContext)) return;
        if (verified && verified.success === true) {
            var fresh = ringReadAuthSlot(mode) || slot;
            if (verified.profile) fresh.profile = verified.profile;
            fresh.verifiedAt = new Date().toISOString();
            if (verified.authToken) fresh.token = verified.authToken;
            ringWriteAuthSlot(mode, fresh);
            ringApplyActiveSession(fresh, mode);
            window.__ringAuthOptimistic = false;
            return;
        }
        var err = String(verified && verified.error || '');
        if (/AUTH_EXPIRED/i.test(err)) {
            ringHandleAuthExpired_(mode, 'background_verify');
            return;
        }
        console.warn('[auth] background verify soft-fail', mode, err);
    }).catch(function (e) {
        console.warn('[auth] background verify error', mode, e);
    }).finally(function () {
        window.__ringBgVerifyRunning[mode] = false;
    });
}

/**
 * Optimistic 起動: localStorage スロットを即信用し verify は background
 * @param {'user'|'shop'|'business'} expectedMode
 */
function ringBootAuthOptimistic(expectedMode) {
    ringMigrateLegacyAuth();
    expectedMode = ringNormalizeMode(expectedMode);
    ringSetCurrentMode(expectedMode);
    var slot = ringReadAuthSlot(expectedMode);
    if (!ringHasValidSession_(slot)) {
        return { ok: false, reason: 'no_session', mode: expectedMode };
    }
    if (!ringProfileMatchesExpectedMode_(slot.profile, expectedMode)) {
        return { ok: false, reason: 'persona_mismatch', mode: expectedMode };
    }
    ringApplyActiveSession(slot, expectedMode);
    if (typeof window !== 'undefined') {
        window.__ringSessionVerified = true;
        window.__ringAuthOptimistic = true;
    }
    if (!ringIsDemoSession_(slot)) {
        ringVerifySessionBackground_(expectedMode);
    }
    return { ok: true, optimistic: true, profile: slot.profile, mode: expectedMode };
}

async function ringVerifyAndRefreshSlot(mode) {
    mode = ringNormalizeMode(mode);
    var slot = ringReadAuthSlot(mode);
    if (!slot || !slot.token || !slot.profile) {
        return { ok: false, reason: 'no_session', mode: mode };
    }
    if (!ringProfileMatchesExpectedMode_(slot.profile, mode)) {
        return { ok: false, reason: 'persona_mismatch', mode: mode };
    }
    var verified = await ringVerifySession(slot.token, mode);
    if (verified.success === true) {
        if (verified.profile) slot.profile = verified.profile;
        slot.verifiedAt = new Date().toISOString();
        if (verified.authToken) slot.token = verified.authToken;
        ringWriteAuthSlot(mode, slot);
        ringApplyActiveSession(slot, mode);
        if (typeof window !== 'undefined') window.__ringAuthOptimistic = false;
        return {
            ok: true,
            verified: !verified.offline,
            offline: !!verified.offline,
            profile: slot.profile,
            mode: mode
        };
    }
    if (/AUTH_EXPIRED/i.test(String(verified.error || ''))) {
        ringClearAuthSlot(mode);
        return { ok: false, reason: verified.error || 'AUTH_EXPIRED', mode: mode };
    }
    if (/AUTH_REQUIRED/i.test(String(verified.error || ''))) {
        ringClearAuthSlot(mode);
        return { ok: false, reason: verified.error || 'AUTH_REQUIRED', mode: mode };
    }
    return { ok: false, reason: verified.error || 'NETWORK_ERROR', mode: mode, offline: true };
}

function ringBootAuth() {
    ringMigrateLegacyAuth();
    var mode = ringGetActiveMode();
    return ringBootAuthOptimistic(mode);
}

/**
 * 各ホーム画面用: Optimistic 即時 + background verify（await 不要）
 * @param {'user'|'shop'|'business'} expectedMode
 */
function ringBootAuthForMode(expectedMode) {
    ringMigrateLegacyAuth();
    expectedMode = ringNormalizeMode(expectedMode);
    var result = ringBootAuthOptimistic(expectedMode);
    if (!result.ok) {
        result.redirect = ringGetLoginUrlForMode(expectedMode);
    } else {
        // Home (and later pages) paint first; warm resumes after navigation.
        ringScheduleWarmDisplayCaches_();
    }
    return result;
}

/** Resume priority warm on any authenticated page (history, vehicles, settings, …). */
function ringMaybeResumeWarmDisplayCaches_() {
    try {
        const profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
        const token = typeof ringResolveActiveAuthToken === 'function'
            ? ringResolveActiveAuthToken()
            : (localStorage.getItem('ring_auth_token') || '');
        if (!profile?.userId || !token) return;
        if (ringIsDemoSession_({ token: token, profile: profile })) return;
        ringScheduleWarmDisplayCaches_();
    } catch (_) { /* optional warm */ }
}

/**
 * login.html 用: persona に合うモードのスロットだけ verify
 * @param {'user'|'factory'|'dealer'|null} persona
 */
async function ringBootAuthForLoginPage(persona) {
    ringMigrateLegacyAuth();
    if (persona === 'factory') {
        var shopResult = await ringVerifyAndRefreshSlot('shop');
        if (!shopResult.ok) return shopResult;
        var stF = String(shopResult.profile && shopResult.profile.shopType || '');
        if (stF !== 'factory') return { ok: false, reason: 'persona_mismatch' };
        return shopResult;
    }
    if (persona === 'dealer') {
        var bizResult = await ringVerifyAndRefreshSlot('business');
        if (!bizResult.ok) return bizResult;
        var stD = String(bizResult.profile && bizResult.profile.shopType || '');
        if (stD !== 'dealer') return { ok: false, reason: 'persona_mismatch' };
        return bizResult;
    }
    return ringVerifyAndRefreshSlot('user');
}

function ringClearUserAuthForShopLogin() {
    ringClearAuthSlot('user');
    try {
        var p = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
        if (!p) p = safeJsonParse(localStorage.getItem(DB_LEGACY_PROFILE), null);
        if (p && ringClassifyProfile(p) === 'user') {
            localStorage.removeItem(DB_CURRENT_USER);
            localStorage.removeItem(DB_LEGACY_PROFILE);
            localStorage.removeItem('ring_auth_token');
            if (typeof window !== 'undefined') window.__ringSessionVerified = false;
        }
    } catch (e) { /* ignore */ }
}

function ringSwitchAccount(mode) {
    mode = ringNormalizeMode(mode);
    var slot = ringReadAuthSlot(mode);
    if (!slot || !slot.token || !slot.profile) {
        return { ok: false, reason: 'not_registered', mode: mode };
    }
    try { ringClearPendingSyncUi_(); } catch (eClearPend) { /* ignore */ }
    ringSetCurrentMode(mode);
    ringApplyActiveSession(slot, mode);
    if (typeof window !== 'undefined' && window.ringOwnerPlatform && typeof window.ringOwnerPlatform.purgeSensitiveCaches === 'function') {
        window.ringOwnerPlatform.purgeSensitiveCaches();
    }
    if (typeof window !== 'undefined') window.__ringSessionVerified = false;
    try { ringRefreshPendingSyncBanner(); } catch (ePendBanner) { /* ignore */ }
    return { ok: true, profile: slot.profile, mode: mode };
}

function ringSwitchAccountAndNavigate(mode) {
    mode = ringNormalizeMode(mode);
    var r = ringSwitchAccount(mode);
    if (r.ok) {
        location.href = ringGetHomeForMode(mode);
        return;
    }
    if (typeof showToast === 'function') {
        showToast('info', 'この種類のアカウントがありません。ログインまたは新規登録してください。');
    }
    setTimeout(function () {
        location.href = ringGetLoginUrlForMode(mode);
    }, 600);
}

function ringSwitchToAdminDashboard() {
    var userSlot = ringReadAuthSlot('user');
    if (!userSlot || !userSlot.token || !ringIsAdminProfile(userSlot.profile)) {
        if (typeof showToast === 'function') {
            showToast('info', '管理者アカウントがありません。一般ユーザーとしてログインしてください。');
        }
        setTimeout(function () { location.href = 'login.html?tab=user'; }, 600);
        return;
    }
    ringSwitchAccount('user');
    location.href = 'admin_dashboard.html';
}

/** OCR 直前のみ GAS verify（Optimistic 起動とは独立） */
async function ringEnsureAuthForOcr(sessionId) {
    if (sessionId && !ringOcrShouldConsumeResult_(sessionId)) throw new Error('OCR_CANCELLED');
    if (ringIsOcrDemoMode_()) return;
    var mode = ringGetActiveMode();
    var tok = ringResolveActiveAuthToken();
    if (!tok) {
        if (typeof showToast === 'function') {
            showToast('error', 'ログイン期限が切れました。再ログインしてください。');
        }
        ringLogSystemEvent('AUTH_ERROR', {
            error_message: 'AUTH_REQUIRED',
            payload: { stage: 'ocr_preflight' }
        });
        setTimeout(function () {
            location.replace(ringGetLoginUrlForMode(mode));
        }, 400);
        throw new Error('AUTH_REQUIRED');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (typeof showToast === 'function') {
            showToast('warning', '通信を確認しています。オンライン時にもう一度お試しください。');
        }
        throw new Error('OFFLINE');
    }
    if (typeof showToast === 'function') {
        showToast('info', '通信確認中…');
    }
    var verified = await ringVerifySession(tok, mode);
    if (sessionId && (!ringOcrShouldConsumeResult_(sessionId) || tok !== ringResolveActiveAuthToken() || mode !== ringGetActiveMode())) throw new Error('OCR_CANCELLED');
    if (verified.success === true) {
        var slot = ringReadAuthSlot(mode);
        if (slot) {
            if (verified.authToken) slot.token = verified.authToken;
            if (verified.profile) slot.profile = verified.profile;
            slot.verifiedAt = new Date().toISOString();
            ringWriteAuthSlot(mode, slot);
            ringApplyActiveSession(slot, mode);
            if (sessionId && window.__ringOcrContext) window.__ringOcrContext.token = ringResolveActiveAuthToken();
        }
        if (typeof window !== 'undefined') {
            window.__ringSessionVerified = true;
            window.__ringAuthOptimistic = false;
        }
        return;
    }
    if (/AUTH_REQUIRED|AUTH_EXPIRED/i.test(String(verified.error || ''))) {
        ringClearAuthSlot(mode);
        if (typeof showToast === 'function') {
            showToast('error', 'ログイン期限が切れました。再ログインしてください。');
        }
        ringLogSystemEvent('AUTH_ERROR', {
            error_message: verified.error || 'AUTH_EXPIRED',
            payload: { stage: 'ocr_preflight' }
        });
        setTimeout(function () {
            location.replace(ringGetLoginUrlForMode(mode));
        }, 400);
        throw new Error(verified.error || 'AUTH_EXPIRED');
    }
    if (typeof showToast === 'function') {
        showToast('warning', '通信を確認しています。しばらくしてから再度お試しください。');
    }
    throw new Error(verified.error || 'NETWORK_ERROR');
}

function login(profile, authToken) {
    ringSaveAuthSlot(profile, authToken);
    try { ringRefreshPendingSyncBanner(); } catch (ePendLogin) { /* ignore */ }
}

function getCurrentProfile() {
    const current = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
    if (current) return current;
    return safeJsonParse(localStorage.getItem(DB_LEGACY_PROFILE), null);
}


function ringWithdrawalStorageKey_() {
    return 'ring_account_withdrawal_v1:' + encodeURIComponent(GAS_URL);
}

function ringWithdrawalEligibleProfile_(profile) {
    return !!(profile && profile.userId && !profile.shopId && profile.role === 'user' &&
        profile.shopType === 'user' && !ringIsDemoGasOffline_());
}

async function ringClearWithdrawnAccount_(userId) {
    userId = String(userId);
    function matches(row, fields) {
        return row && !row.shopId && fields.some(function (field) { return String(row[field] || '') === userId; });
    }
    function filterStorage(key, match) {
        var rows = safeJsonParse(localStorage.getItem(key), null);
        if (Array.isArray(rows)) localStorage.setItem(key, JSON.stringify(rows.filter(function (row) { return !match(row); })));
    }

    // Remove only records attributable to this account, including its queued writes.
    filterStorage(DB_VEHICLES, function (row) { return matches(row, ['userId', 'ownerId']); });
    filterStorage(DB_LOGS, function (row) { return matches(row, ['userId', 'staffId']); });
    [DB_INSPECTIONS, 'nappy_inspections_v1'].forEach(function (key) {
        filterStorage(key, function (row) { return matches(row, ['userId', 'staffId']); });
    });
    await ringWithRetryQueueWrite_(() => {
        const matchesQueueOwner = item => item && !item.queueOwnerShopId && String(item.queueOwnerUserId || '') === userId;
        ringRetryQueueWrite_(ringRetryQueueRead_().filter(item => !matchesQueueOwner(item)));
        filterStorage(DB_RETRY_QUEUE, matchesQueueOwner);
    });
    localStorage.removeItem('nappy_fav_shops_v2:' + encodeURIComponent(GAS_URL) + ':' + encodeURIComponent(userId));

    var active = safeJsonParse(localStorage.getItem(DB_CURRENT_USER), null);
    var legacy = safeJsonParse(localStorage.getItem(DB_LEGACY_PROFILE), null);
    var legacyUser = safeJsonParse(localStorage.getItem(RING_PROFILE_USER), null);
    var slot = ringReadAuthSlot('user');
    if (matches(slot && slot.profile, ['userId'])) ringClearAuthSlot('user');
    if (matches(legacyUser && (legacyUser.profile || legacyUser), ['userId'])) localStorage.removeItem(RING_PROFILE_USER);
    if (matches(active, ['userId'])) {
        localStorage.removeItem(DB_CURRENT_USER);
        localStorage.removeItem('ring_auth_token');
        localStorage.removeItem(RING_CURRENT_MODE);
        localStorage.removeItem(RING_ACTIVE_ACCOUNT);
    }
    if (matches(legacy, ['userId'])) localStorage.removeItem(DB_LEGACY_PROFILE);
    if (typeof ringHistoryView_ !== 'undefined') ringHistoryView_.clear();
    if (window.ringOwnerPlatform) window.ringOwnerPlatform.purgeSensitiveCaches();
    ringNotifyRequestContextChanged_();
}

function logout() {
    if (window.__ringPublicDemoRequested) {
        window.__ringPublicDemoStorage?.clear();
        for (const key of ['ring_public_demo', 'ring_demo_boot_role', 'ring_ocr_demo']) sessionStorage.removeItem(key);
        return;
    }
    if (typeof window !== 'undefined' && window.ringOwnerPlatform && typeof window.ringOwnerPlatform.purgeSensitiveCaches === 'function') {
        window.ringOwnerPlatform.purgeSensitiveCaches();
    }
    purgeRingDemoLocalData();
    localStorage.removeItem(RING_TOKEN_USER);
    localStorage.removeItem(RING_TOKEN_SHOP);
    localStorage.removeItem(RING_TOKEN_BIZ);
    localStorage.removeItem(RING_META_USER);
    localStorage.removeItem(RING_META_SHOP);
    localStorage.removeItem(RING_META_BIZ);
    localStorage.removeItem(RING_CURRENT_MODE);
    localStorage.removeItem(RING_PROFILE_USER);
    localStorage.removeItem(RING_PROFILE_SHOP);
    localStorage.removeItem(RING_ACTIVE_ACCOUNT);
    localStorage.removeItem(DB_CURRENT_USER);
    localStorage.removeItem(DB_LEGACY_PROFILE);
    localStorage.removeItem('ring_auth_token');
    if (typeof window !== 'undefined') {
        window.__ringSessionVerified = false;
        window.__RING_OCR_DEMO__ = false;
    }
    try {
        sessionStorage.removeItem(RING_OCR_DEMO_SESSION_KEY);
    } catch (e) { /* ignore */ }
    try { ringClearPendingSyncUi_(); } catch (ePendLogout) { /* ignore */ }
}

// ★ 全ページ共通のログアウト処理
/** 利用タイプ選択（index.html #mainMenu）へ明示的に戻る */
function ringGoToTopMenu() {
    if (window.__ringPublicDemoRequested) logout();
    try {
        sessionStorage.setItem('splashShown', '1');
    } catch (e) { /* ignore */ }
    location.href = 'index.html?menu=1';
}

/** index.html でタイプ選択メニューを強制表示するか（?menu=1 / ?top=1） */
function ringIsTopMenuForced_() {
    try {
        var p = new URLSearchParams(window.location.search);
        return p.get('menu') === '1' || p.get('top') === '1';
    } catch (e) {
        return false;
    }
}

function ringIsIndexTopUrl_(url) {
    if (url == null || url === '') return false;
    var path = String(url).split('?')[0].split('#')[0];
    if (path === 'index.html' || path === './index.html') return true;
    if (path.endsWith('/index.html')) return true;
    return path === '/' || path === './';
}

function logoutApp() {
  showRingConfirm({
    title: 'ログアウト',
    message: 'ログアウトしてトップ画面に戻りますか？',
    okLabel: 'ログアウト',
    cancelLabel: 'キャンセル'
  }).then(function (ok) {
    if (!ok) return;
    logout();
    ringGoToTopMenu();
  });
}

/** デモログイン時に投入するデータの識別子（再ログインで古いデモだけ差し替え） */
var DEMO_DATA_TAG = 'ringAutoDemo';
/** デモ専用ローカルトークン（GAS verify 対象外） */
var RING_DEMO_LOCAL_TOKEN = 'RING_DEMO_LOCAL';
var RING_OCR_DEMO_SESSION_KEY = 'ring_ocr_demo';

/**
 * 配列からデモタグ付き要素だけ除去する
 */
function stripDemoTagged(arr) {
  return (arr || []).filter(function (x) { return x && x.__demoTag !== DEMO_DATA_TAG; });
}

/**
 * デモ用プロフィールか（seedDemoEnvironment + デモログインで投入したセッション）
 */
function isRingDemoProfile(profile) {
  if (!profile) return false;
  var uid = String(profile.userId || '');
  var lid = String(profile.loginId || '');
  var sid = String(profile.shopId || '');
  if (/DEMO/i.test(uid) || /DEMO/i.test(lid)) return true;
  if (lid === 'USR-DEMO-0000') return true;
  if (sid === 'SHOP-DEMO-F' || sid === 'SHOP-DEMO-D') return true;
  return false;
}

/** auth スロットがデモセッションか */
function ringIsDemoSession_(slot) {
  return !!(slot && slot.profile && isRingDemoProfile(slot.profile));
}

/** プロフィールあり +（本番 token またはデモセッション） */
function ringHasValidSession_(slot) {
  return !!(slot && slot.profile && (slot.token || ringIsDemoSession_(slot)));
}

/** 本番 OCR は GAS 必須。デモ stub はデモプロフィールまたは sessionStorage フラグ */
function ringIsOcrDemoMode_() {
    var p = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (isRingDemoProfile(p)) return true;
    try {
        return sessionStorage.getItem(RING_OCR_DEMO_SESSION_KEY) === '1';
    } catch (e) {
        return false;
    }
}

/** デモ中は GAS へ送らずローカル完結（RING_DEMO_LOCAL / OCR デモ） */
function ringIsDemoGasOffline_() {
    if (window.__ringPublicDemoRequested || ringIsOcrDemoMode_()) return true;
    try {
        var tok = typeof ringResolveActiveAuthToken === 'function'
            ? ringResolveActiveAuthToken()
            : (localStorage.getItem('ring_auth_token') || '');
        return tok === RING_DEMO_LOCAL_TOKEN;
    } catch (e) {
        return false;
    }
}

/** sendToGAS_Safe デモ短路用の最小レスポンス */
function ringDemoGasStubResponse_(actionType) {
    if (actionType === 'get_vehicles') return { success: true, vehicles: [] };
    if (actionType === 'get_vehicle_info') return { success: true, found: false };
    if (actionType === 'verify_session') return { success: true };
    if (actionType === 'get_daily_history') return { success: true, history: [] };
    if (actionType === 'get_maintenance_history') return { success: true, historyAclVersion: 1, logs: [] };
    if (actionType === 'get_shop_maintenance_history') return { success: true, historyAclVersion: 1, logs: [] };
    if (actionType === 'delete_log') return { success: true, log_id: '' };
    if (actionType === 'delete_vehicle') return { success: true, ok: true };
    if (actionType === 'list_trashed_vehicles') return { success: true, items: [] };
    if (actionType === 'restore_vehicle') return { success: false, error: 'TRASH_NOT_FOUND' };
    if (actionType === 'update_log') return { success: true, log_id: '', updatedAt: new Date().toISOString() };
    if (actionType === 'ocr_vin') return { success: true, partial: true, demo: true };
    if (actionType === 'ocr_vin_search') {
        return {
            success: true,
            demo: true,
            candidates: ['ZVW505012847', 'ZVW5O5012847']
        };
    }
    if (actionType === 'ocr_gemini_shaken') {
        return {
            success: true,
            demo: true,
            ocrResult: {
                vin: 'ZVW50-5012847',
                firstRegistrationDate: '2020-03',
                expiryDate: '2026-12-15',
                carName: 'トヨタ プリウス',
                model: 'DBA-ZVW50',
                engineModel: '2ZR-FXE',
                typeDesignationNumber: '17456',
                classificationNumber: '12001',
                vehicleType: '普通',
                purpose: '乗用',
                useCategory: '自家用',
                bodyShape: ''
            }
        };
    }
    if (actionType === 'ocr_invoice') {
        return {
            success: true,
            demo: true,
            ocrResult: {
                vin: 'ZVW50-5012847',
                documentType: 'invoice',
                mileage: '124000',
                works: ['エンジンオイル交換', 'オイルフィルター交換'],
                parts: [
                    { n: 'エンジンオイル', s: '5W-30', q: '4.5L' },
                    { n: 'オイルフィルター', s: '', q: '1個' }
                ]
            }
        };
    }
    if (actionType === 'update_vehicle') return { success: true, demo: true, vin: '' };
    if (actionType === 'update_daily_inspection') return { success: true, demo: true, log_id: '' };
    if (actionType === 'get_admin_dashboard') {
        return {
            success: true,
            demo: true,
            summary: { userCount: 0, vehicleCount: 0, uniqueVinCount: 0, shopFactoryCount: 0, shopDealerCount: 0, adImpressions: 0, mailRemainingQuota: 0, lineMessagesSent: 0, configKeys: 0 },
            filters: { vehicles: [], factories: [], dealers: [] },
            filterOptions: { vehicleNames: [], regions: [], transportBureaus: [], factoryTypes: ['指定', '認証'], dealerRegions: [], industries: [] },
            monitoring: { ocrFailToday: 0, saveFailToday: 0, retryPendingToday: 0, gasErrorToday: 0, topDevices: [], topBrowsers: [], recentErrors: [], errorActionRanking: [], errorDetails: [] }
        };
    }
    if (actionType === 'get_admin_stats_filtered') {
        return {
            success: true,
            demo: true,
            counts: { uniqueVinCountFiltered: 0, vehicleRowsFiltered: 0, factoryCountFiltered: 0, dealerCountFiltered: 0 },
            filterOptions: { vehicleNames: [], regions: [], transportBureaus: [], factoryTypes: ['指定', '認証'], dealerRegions: [], industries: [] }
        };
    }
    if (actionType === 'get_action_dashboard_data') {
        return {
            success: true,
            demo: true,
            serverNow: new Date().toISOString(),
            todayJst: new Date().toISOString().slice(0, 10),
            actionRequired: { tasks: [], allClear: true },
            todayStatus: {
                registrationsToday: 0,
                ocrRunsToday: 0,
                newUsersToday: 0,
                factoryLoginsToday: 0,
                geminiRunsToday: 0
            },
            systemHealth: {
                status: 'normal',
                statusLabel: '正常',
                historyEventsRows: 0,
                usersRows: 0,
                ocrSuccessRanking: [
                    { type: 'shaken', label: '車検証', success: 0, total: 0, pct: null },
                    { type: 'invoice', label: '請求書', success: 0, total: 0, pct: null },
                    { type: 'estimate', label: '見積書', success: 0, total: 0, pct: null }
                ]
            },
            activityStream: []
        };
    }
    if (actionType === 'get_admin_config') return { success: true, demo: true, config: [] };
    if (actionType === 'search_history_events') return { success: true, demo: true, results: [], count: 0 };
    if (actionType === 'get_admin_memo') return { success: true, demo: true, memo: '', updatedAt: '' };
    if (actionType === 'set_admin_memo') return { success: true, demo: true, updatedAt: new Date().toISOString() };
    return { success: true, demo: true };
}

/**
 * OCR 中断時の明示報告（console + toast + 監視ログ）。サイレント abort 禁止。
 * @param {string} stage
 * @param {*} err
 * @param {{ userMessage?: string, toast?: boolean, payload?: object }} [opts]
 */
function ringReportOcrAbort_(stage, err, opts) {
    opts = opts || {};
    var msg = String(err && err.message ? err.message : err || 'OCR_ABORT');
    console.error('[OCR abort]', stage, msg, opts.payload || '');
    var userMsg = opts.userMessage;
    if (userMsg == null) {
        if (/AUTH_REQUIRED|AUTH_EXPIRED/i.test(msg)) {
            userMsg = 'ログイン期限が切れました。再ログインしてください。';
        } else if (/IMAGE_ENCODE|read_fail|IMAGE_REQUIRED|NO_IMAGES/i.test(msg)) {
            userMsg = '画像の読み込みに失敗しました。別の写真をお試しください。';
        } else if (typeof ringGasErrorToUserMessage_ === 'function') {
            userMsg = ringGasErrorToUserMessage_(msg, opts.gasAction || '') ||
                '読み取れませんでした。再撮影するか手入力で続行してください。';
        } else {
            userMsg = '読み取れませんでした。再撮影するか手入力で続行してください。';
        }
    }
    if (opts.toast !== false && userMsg && typeof showToast === 'function') {
        showToast('error', userMsg);
    }
    var logAction = /AUTH_/i.test(msg) ? 'AUTH_ERROR' : 'OCR_FAIL';
    ringLogSystemEvent(logAction, {
        error_message: msg,
        payload: Object.assign({ stage: stage }, opts.payload || {})
    });
    if (typeof hideOcrAnalyzingOverlay === 'function') {
        try { hideOcrAnalyzingOverlay(); } catch (eOv) { /* ignore */ }
    }
}

/**
 * localStorage からデモシードデータ（__demoTag）だけ削除。本番ログイン・ログアウト後に実データへ混ざらないようにする。
 */
function purgeRingDemoLocalData() {
  function writeIfChanged(key) {
    var arr = safeJsonParse(localStorage.getItem(key), []);
    if (!Array.isArray(arr)) return;
    var next = stripDemoTagged(arr);
    if (next.length !== arr.length) {
      localStorage.setItem(key, JSON.stringify(next));
    }
  }
  writeIfChanged('nappy_shops_v1');
  writeIfChanged(DB_VEHICLES);
  writeIfChanged(DB_LOGS);
  writeIfChanged(DB_INSPECTIONS);
  writeIfChanged('nappy_fav_shops_v1');
}

/**
 * デモログイン直前に呼ぶ。車両・履歴・日常点検・店舗・お気に入りをローカルに投入する（本番データはデモタグ無しのものは触らない）
 * @param {'factory'|'dealer'|'user'} role
 */
function seedDemoEnvironment(role) {
  var shopNameF = 'RinG Auto 整備工場';
  var shopNameD = 'T.G販売店';
  var shopIdF = 'SHOP-DEMO-F';
  var shopIdD = 'SHOP-DEMO-D';
  var nowIso = new Date().toISOString();

  // 1) 店舗マスタ（詳細画面の陸運局・指定番号表示用）
  var shops = stripDemoTagged(safeJsonParse(localStorage.getItem('nappy_shops_v1'), []));
  shops.push({
    shopId: shopIdF,
    shopName: shopNameF,
    transportBureau: '兵庫運輸監理部',
    riku_un: '兵庫運輸監理部',
    factoryType: '指定工場',
    factoryNumber: '第11234号',
    certNumber: '第11234号',
    address: '兵庫県西宮市壇上町1-2-3（デモ）',
    tel: '0798-12-3456',
    email: 'demo@ring-auto.example.jp',
    __demoTag: DEMO_DATA_TAG
  });
  shops.push({
    shopId: shopIdD,
    shopName: shopNameD,
    transportBureau: '近畿運輸局',
    riku_un: '近畿運輸局',
    factoryType: '認証',
    factoryNumber: '第55678号',
    certNumber: '第55678号',
    address: '大阪府大阪市北区梅田2-4-9（デモ）',
    tel: '06-1234-5678',
    email: 'info@tg-dealer.example.jp',
    __demoTag: DEMO_DATA_TAG
  });
  localStorage.setItem('nappy_shops_v1', JSON.stringify(shops));

  // 2) 車両
  var vehicles = stripDemoTagged(safeJsonParse(localStorage.getItem(DB_VEHICLES), []));

  function baseV(extra) {
    var o = {
      inspectMonths: 12,
      lastMaint: '2025-10-15',
      createdAt: nowIso,
      __demoTag: DEMO_DATA_TAG
    };
    for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k]; }
    return o;
  }

  if (role === 'factory') {
    vehicles.push(baseV({
      vin: 'ZVW50-5012847',
      model: '代車１',
      nickname: '代車１',
      vehicleModel: 'DBA-ZVW50',
      engine: '2ZR-FXE',
      category: '12001',
      classification: '12001',
      typeDesignation: '17456',
      nextShaken: '2026-12-15',
      firstRegistration: '2020-03',
      vClass: '普通乗用',
      usage: '乗用',
      ownerType: '自家用',
      vehicleCategory: 'loaner',
      shopId: shopIdF,
      shopName: shopNameF,
      shopType: 'factory'
    }));
    vehicles.push(baseV({
      vin: 'TRH200-8830192',
      model: '管理車両１',
      nickname: '管理車両１',
      vehicleModel: 'CBF-TRH200V',
      engine: '1TR-FE',
      category: '20001',
      classification: '20001',
      typeDesignation: '20145',
      nextShaken: '2027-03-20',
      firstRegistration: '2019-08',
      vClass: '普通貨物',
      usage: '貨物',
      ownerType: '事業用',
      vehicleCategory: 'managed',
      shopId: shopIdF,
      shopName: shopNameF,
      shopType: 'factory'
    }));
    vehicles.push(baseV({
      vin: 'JF1-7741256',
      model: 'あ１２３４',
      nickname: 'あ１２３４',
      vehicleModel: 'DBA-JF1',
      engine: 'S07B',
      category: '85001',
      classification: '85001',
      typeDesignation: '12308',
      nextShaken: '2025-11-30',
      firstRegistration: '2018-05',
      vClass: '軽自動車',
      usage: '乗用',
      ownerType: '自家用',
      vehicleCategory: 'managed',
      shopId: shopIdF,
      shopName: shopNameF,
      shopType: 'factory'
    }));
  } else if (role === 'dealer') {
    vehicles.push(baseV({
      vin: 'ZVW50-5012847',
      model: '代車１',
      nickname: '代車１',
      vehicleModel: 'DBA-ZVW50',
      engine: '2ZR-FXE',
      category: '12001',
      classification: '12001',
      typeDesignation: '17456',
      nextShaken: '2026-12-15',
      firstRegistration: '2020-03',
      vClass: '普通乗用',
      usage: '乗用',
      ownerType: '自家用',
      vehicleCategory: 'loaner',
      shopId: shopIdD,
      shopName: shopNameD,
      shopType: 'dealer'
    }));
    vehicles.push(baseV({
      vin: 'TRH200-8830192',
      model: '管理車両１',
      nickname: '管理車両１',
      vehicleModel: 'CBF-TRH200V',
      engine: '1TR-FE',
      category: '20001',
      classification: '20001',
      typeDesignation: '20145',
      nextShaken: '2027-03-20',
      firstRegistration: '2019-08',
      vClass: '普通貨物',
      usage: '貨物',
      ownerType: '事業用',
      vehicleCategory: 'managed',
      shopId: shopIdD,
      shopName: shopNameD,
      shopType: 'dealer'
    }));
    vehicles.push(baseV({
      vin: 'JF1-7741256',
      model: 'あ１２３４',
      nickname: 'あ１２３４',
      vehicleModel: 'DBA-JF1',
      engine: 'S07B',
      category: '85001',
      classification: '85001',
      typeDesignation: '12308',
      nextShaken: '2025-11-30',
      firstRegistration: '2018-05',
      vClass: '軽自動車',
      usage: '乗用',
      ownerType: '自家用',
      vehicleCategory: 'managed',
      shopId: shopIdD,
      shopName: shopNameD,
      shopType: 'dealer'
    }));
  } else {
    vehicles.push(baseV({
      vin: 'ZVW50-6021939',
      model: '１号車',
      nickname: '１号車',
      vehicleModel: 'DBA-ZVW50',
      engine: '2ZR-FXE',
      category: '12001',
      classification: '12001',
      typeDesignation: '17456',
      nextShaken: '2026-08-10',
      firstRegistration: '2021-06',
      vClass: '普通乗用',
      usage: '乗用',
      ownerType: '自家用',
      userId: 'U-DEMO01',
      ownerId: 'U-DEMO01'
    }));
    vehicles.push(baseV({
      vin: 'JF1-8901245',
      model: 'あ１２３４',
      nickname: 'あ１２３４',
      vehicleModel: 'DBA-JF1',
      engine: 'S07B',
      category: '85001',
      classification: '85001',
      typeDesignation: '12308',
      nextShaken: '2025-12-01',
      firstRegistration: '2017-11',
      vClass: '軽自動車',
      usage: '乗用',
      ownerType: '自家用',
      userId: 'U-DEMO01',
      ownerId: 'U-DEMO01'
    }));
    vehicles.push(baseV({
      vin: 'GR3-2201188',
      model: 'フィット',
      nickname: 'フィット',
      vehicleModel: 'DBA-GR3',
      engine: 'L15B',
      category: '13001',
      classification: '13001',
      typeDesignation: '18901',
      nextShaken: '2027-01-20',
      firstRegistration: '2022-04',
      vClass: '小型乗用',
      usage: '乗用',
      ownerType: '自家用',
      userId: 'U-DEMO01',
      ownerId: 'U-DEMO01'
    }));
  }
  localStorage.setItem(DB_VEHICLES, JSON.stringify(vehicles));

  // 3) 整備履歴
  var logs = stripDemoTagged(safeJsonParse(localStorage.getItem(DB_LOGS), []));
  function pushLog(obj) {
    logs.push(Object.assign({ __demoTag: DEMO_DATA_TAG, createdAt: nowIso }, obj));
  }

  if (role === 'factory') {
    pushLog({ log_id: 'LOG-DEMO-F-01', vin: 'ZVW50-5012847', date: '2025-11-08', mileage: 43800, title: '12ヶ月点検', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', factoryType: '指定工場', factoryNumber: '第11234号', parts: 'エンジンオイル・オイルフィルター交換', memo: 'デモ用の履歴です。' });
    pushLog({ log_id: 'LOG-DEMO-F-02', vin: 'ZVW50-5012847', date: '2025-05-12', mileage: 41200, title: 'タイヤローテーション', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: '前後ローテーション実施', memo: '' });
    pushLog({ log_id: 'LOG-DEMO-F-03', vin: 'TRH200-8830192', date: '2025-09-20', mileage: 156000, title: 'エアフィルター交換', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: 'エアエレメント', memo: '' });
    pushLog({ log_id: 'LOG-DEMO-F-04', vin: 'JF1-7741256', date: '2025-08-03', mileage: 62000, title: '車検（法定24ヶ月）', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: 'ブレーキパッド・ワイパーゴム', memo: 'デモ用' });
  } else if (role === 'dealer') {
    pushLog({ log_id: 'LOG-DEMO-D-01', vin: 'ZVW50-5012847', date: '2025-10-01', mileage: 43000, title: '新車点検（無料）', shopId: shopIdD, shopName: shopNameD, shopType: 'dealer', factoryType: '認証', factoryNumber: '第55678号', parts: '点検のみ', memo: 'デモ用' });
    pushLog({ log_id: 'LOG-DEMO-D-02', vin: 'TRH200-8830192', date: '2025-07-15', mileage: 154200, title: 'エンジンオイル交換', shopId: shopIdD, shopName: shopNameD, shopType: 'dealer', parts: '0W-20 4L', memo: '' });
    pushLog({ log_id: 'LOG-DEMO-D-03', vin: 'JF1-7741256', date: '2025-04-22', mileage: 59800, title: 'エアコンガス補充', shopId: shopIdD, shopName: shopNameD, shopType: 'dealer', parts: 'HFC-134a', memo: 'デモ用' });
  } else {
    pushLog({ log_id: 'LOG-DEMO-U-01', vin: 'ZVW50-6021939', date: '2025-09-10', mileage: 28500, title: '一般整備', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: 'エンジンオイル交換', memo: 'かかりつけ工場で実施（デモ）' });
    pushLog({ log_id: 'LOG-DEMO-U-02', vin: 'ZVW50-6021939', date: '2025-03-02', mileage: 26800, title: 'タイヤ交換', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: '夏タイヤ 4本', memo: '' });
    pushLog({ log_id: 'LOG-DEMO-U-03', vin: 'JF1-8901245', date: '2025-08-18', mileage: 71200, title: 'バッテリー交換', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: '60B19L', memo: '' });
    pushLog({ log_id: 'LOG-DEMO-U-04', vin: 'GR3-2201188', date: '2025-06-01', mileage: 12000, title: '6ヶ月点検', shopId: shopIdF, shopName: shopNameF, shopType: 'factory', parts: '点検のみ', memo: 'デモ' });
    pushLog({ log_id: 'LOG-DEMO-U-05', vin: 'ZVW50-6021939', date: '2025-11-01', mileage: 29200, type: 'inspection_user', title: '【日常点検】気になる項目あり', shopType: 'user', parts: 'タイヤ空気圧：NG', memo: 'ユーザー日常点検（デモ）' });
  }
  localStorage.setItem(DB_LOGS, JSON.stringify(logs));

  // 4) 日常点検 inspections_v1
  var insp = stripDemoTagged(safeJsonParse(localStorage.getItem('inspections_v1'), []));
  function pushInsp(o) {
    insp.push(Object.assign({ __demoTag: DEMO_DATA_TAG, createdAt: nowIso }, o));
  }

  var checksOk = { e1: '良', e2: '良', t1: '良', b1: '良', l1: '良', w1: '良', o1: '無' };
  var checksNg = { e1: '良', e2: '良', t2: '点', b1: '良', l1: '良', w1: '良', o1: '無' };
  var ucAll = { u1: 'OK', u2: 'OK', u3: 'OK', u4: 'OK', u5: 'OK', u6: 'OK', u7: 'OK', u8: 'OK', u9: 'OK' };
  var ucNg = { u1: 'OK', u2: 'OK', u3: 'NG', u4: 'OK', u5: 'OK', u6: 'OK', u7: 'OK', u8: 'OK', u9: 'OK' };

  if (role === 'factory' || role === 'dealer') {
    var sid = role === 'factory' ? shopIdF : shopIdD;
    var sna = role === 'factory' ? shopNameF : shopNameD;
    var st = role === 'dealer' ? 'dealer' : 'factory';
    pushInsp({ log_id: 'INS-DEMO-B-1', vin: 'ZVW50-5012847', date: '2025-11-20', title: '日常点検', type: 'inspection', memo: '', checks: checksOk, mileage: 43600, shopId: sid, shopName: sna, shopType: st });
    pushInsp({ log_id: 'INS-DEMO-B-2', vin: 'ZVW50-5012847', date: '2025-10-05', title: '日常点検', type: 'inspection', memo: 'タイヤに小石挟まり（デモ）', checks: checksNg, mileage: 43400, shopId: sid, shopName: sna, shopType: st });
    pushInsp({ log_id: 'INS-DEMO-B-3', vin: 'TRH200-8830192', date: '2025-11-18', title: '日常点検', type: 'inspection', memo: '', checks: checksOk, mileage: 155800, shopId: sid, shopName: sna, shopType: st });
  } else {
    pushInsp({ log_id: 'INS-DEMO-U-I1', logId: 'INS-DEMO-U-I1', vin: 'ZVW50-6021939', date: '2025-11-12', title: '日常点検', type: 'inspection_user', memo: '', userChecks: ucAll, mileage: 29100 });
    pushInsp({ log_id: 'INS-DEMO-U-I2', logId: 'INS-DEMO-U-I2', vin: 'ZVW50-6021939', date: '2025-10-08', title: '日常点検', type: 'inspection_user', memo: '空気圧が少し心配（デモ）', userChecks: ucNg, mileage: 28950 });
    pushInsp({ log_id: 'INS-DEMO-U-I3', logId: 'INS-DEMO-U-I3', vin: 'JF1-8901245', date: '2025-11-01', title: '日常点検', type: 'inspection_user', memo: '', userChecks: ucAll, mileage: 71000 });
  }
  localStorage.setItem('inspections_v1', JSON.stringify(insp));

  // 5) ユーザーかかりつけ（お気に入り）
  if (role === 'user') {
    var fav = stripDemoTagged(safeJsonParse(localStorage.getItem('nappy_fav_shops_v1'), []));
    fav.push({
      shopId: shopIdF,
      shopName: shopNameF,
      factoryNumber: '指定工場 第11234号',
      address: '兵庫県西宮市壇上町1-2-3（デモ）',
      tel: '0798-12-3456',
      email: 'demo@ring-auto.example.jp',
      lineUrl: '#',
      __demoTag: DEMO_DATA_TAG
    });
    localStorage.setItem('nappy_fav_shops_v1', JSON.stringify(fav));
  }
}

/**
 * トップ（index.html）から公開デモへ入る。本番 authToken は使わない。
 * @param {'factory'|'dealer'|'user'} role
 */
function ringStartIndexDemo(role) {
  if (!['factory','dealer','user'].includes(role)) return;
  try {
    sessionStorage.setItem('ring_demo_boot_role', role);
    sessionStorage.setItem('ring_public_demo', '1');
  } catch (_) {
    showToast('error', 'このブラウザではデモ用の保存領域を作成できません。');
    return;
  }
  window.__ringPublicDemoRequested = true;
  location.replace('index.html?menu=1');
}

function ringBootIndexDemo_() {
  const role = sessionStorage.getItem('ring_demo_boot_role');
  if (!['factory','dealer','user'].includes(role)) return false;
  sessionStorage.removeItem('ring_demo_boot_role');
  if (!window.__ringPublicDemoStorage) {
    sessionStorage.removeItem('ring_public_demo');
    showToast('error', 'デモ用の保存領域を作成できませんでした。');
    return false;
  }
  startIsolatedIndexDemo_(role);
  return true;
}

function startIsolatedIndexDemo_(role) {
  if (typeof showLoading === 'function') {
    showLoading('読込中', '読み込み中…');
  }
  setTimeout(function () {
    try {
      if (typeof window !== 'undefined') {
        window.__ringSessionVerified = false;
        window.__RING_OCR_DEMO__ = true;
      }
      sessionStorage.setItem(RING_OCR_DEMO_SESSION_KEY, '1');
    } catch (e) { /* ignore */ }

    var demoShopId = role === 'factory' ? 'SHOP-DEMO-F' : (role === 'dealer' ? 'SHOP-DEMO-D' : '');
    var demoRole = (role === 'factory' || role === 'dealer') ? 'master' : role;
    var dummyProfile = {
      userId: role === 'factory' ? 'F-DEMO01' : (role === 'dealer' ? 'D-DEMO01' : 'U-DEMO01'),
      userName: role === 'user' ? 'デモユーザー' : 'デモ太郎',
      shopName: role === 'factory' ? 'RinG Auto 整備工場' : (role === 'dealer' ? 'T.G販売店' : ''),
      shopType: role,
      role: demoRole,
      shopId: demoShopId
    };
    if (role === 'user') dummyProfile.loginId = 'USR-DEMO-0000';
    if (role === 'factory') {
      dummyProfile.factoryType = '指定工場';
      dummyProfile.factoryNumber = '第11234号';
    } else if (role === 'dealer') {
      dummyProfile.factoryType = '認証';
      dummyProfile.factoryNumber = '第55678号';
    }

    seedDemoEnvironment(role);
    login(dummyProfile, RING_DEMO_LOCAL_TOKEN);
    if (typeof hideLoading === 'function') hideLoading();
    location.replace(typeof ringGetHomeForProfile === 'function' ? ringGetHomeForProfile(dummyProfile) : 'user_home.html');
  }, 450);
}

function ringPublicDemoVehicles_(profile) {
    if (window.__ringPublicDemoStorage !== window.localStorage || !window.__ringPublicDemoStorage ||
        ringResolveActiveAuthToken() !== RING_DEMO_LOCAL_TOKEN || !isRingDemoProfile(profile)) return null;
    return ringStoredVehicles_().filter(row => row.__demoTag === DEMO_DATA_TAG && ringIsMyVehicleRecord_(row, profile));
}

/**
 * 車両データ管理
 */
function ringStoredVehicles_() {
    const v = safeJsonParse(localStorage.getItem(DB_VEHICLES), []);
    return Array.isArray(v) ? v : [];
}

// Old clients saved personal registrations before the server answered.
// Keep those rows for reconciliation. Only acknowledged registrations are usable.
function ringVehicleRegistrationVisible_(car) {
    if (!car) return false;
    if (car.shopId || (car.__demoTag && car.__demoTag === DEMO_DATA_TAG && ringIsDemoGasOffline_())) return true;
    if (car.registrationUnconfirmed === true) return false;
    return car.registrationConfirmed === true || ringGetVehicleSyncedRev_(car) > 0 ||
        ringParseServerRev_(car.serverRev) > 0 || !!car.serverBase;
}

function loadVehicles() {
    return ringStoredVehicles_().filter(ringVehicleRegistrationVisible_);
}

/**
 * 車台番号の正規化処理
 * 全角を半角へ、小文字を大文字へ変換し、ハイフンや空白を除去する
 */
function _normalize(v) {
    if (!v) return "";
    return v.replace(/[Ａ-Ｚａ-ｚ０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
            .toUpperCase()
            .replace(/[-ー－\s]/g, '');
}

/**
 * C-04: 日常点検の対象となるよう、VIN がマイカー／自店管理車両に登録されているか
 */
function isVinRegisteredForInspection(vin, profile) {
    if (!vin || !profile) return false;
    const vehicles = loadVehicles();
    const norm = _normalize(vin);
    return vehicles.some((veh) => {
        if (_normalize(veh.vin || "") !== norm) return false;
        const st = String(profile.shopType || "");
        if (st === "user") {
            return !!profile.userId && ringIsMyVehicleRecord_(veh, profile);
        }
        return String(veh.shopId || "") === String(profile.shopId || "");
    });
}

/**
 * C-04: GAS から日常点検履歴を取得（認証失敗時は空配列）
 */
const ringDailyReads_ = new Map();
function ringDailyPreviewMatches_(row, vin, profile) {
    if (!row || _normalize(row.vin) !== _normalize(vin)) return false;
    if (profile?.shopId) {
        return String(row.shopId || '') === String(profile.shopId) &&
            (!row.type || row.type === 'inspection');
    }
    return !!profile?.userId && !row.shopId && String(row.userId || '') === String(profile.userId) &&
        (!row.type || row.type === 'inspection_user');
}

async function ringDailyReadForView_(vin, {force = false} = {}) {
    const ctx = ringCaptureRequestContext_();
    const owner = ringLocalInspectionOwnerKey_();
    if (!vin || !owner) return {state:'denied', rows:[]};
    const key = JSON.stringify([ctx.epoch, owner, _normalize(vin)]);
    if (!force && ringDailyReads_.has(key)) return ringDailyReads_.get(key);
    const job = ringReadAuthorizedDailyRows_(vin, ctx, owner, getCurrentProfile());
    ringDailyReads_.set(key, job);
    try { return await job; }
    finally { if (ringDailyReads_.get(key) === job) ringDailyReads_.delete(key); }
}

async function ringReadAuthorizedDailyRows_(vin, ctx, owner, p) {
    const preview = ringPreviewTicket_('daily',_normalize(vin));
    let response;
    try { response = await sendToGAS_Safe('get_daily_history', {vin}); }
    catch (err) {
        if (ringPreviewDenied_(err)) void ringPreviewRevoke_(preview,true);
        if (err.gasResponse || err.ringAuthHandled || /AUTH_|DENIED|STALE_SESSION/.test(String(err.message)))
            return {state:/AUTH_|DENIED|STALE_SESSION/.test(String(err.message)) ? 'denied' : 'failed', rows:[]};
        response = null;
    }
    if (!ringRequestContextIsCurrent_(ctx) || owner !== ringLocalInspectionOwnerKey_()) return {state:'denied', rows:[]};
    if (!response) return {state:'failed', rows:p.shopId ? [] : ringLocalInspectionsForVin_(vin)};
    if (response.dailyAclVersion !== 1 || !Array.isArray(response.history)) return {state:'failed', rows:[]};
    if (response.dailyAuthorized !== true) {
        void ringPreviewRevoke_(preview);
        return {state:'denied', rows:[]};
    }
    if (!await ringPreviewReplyCurrent_(preview)) return {state:'denied', rows:[]};
    const server = response.history.filter(row => row && _normalize(row.vin) === _normalize(vin) &&
        (p.shopId ? row.shopId && String(row.shopId) === String(p.shopId) :
         !row.shopId && row.userId && String(row.userId) === String(p.userId)));
    const lease=await ringPreviewAuthorization_(preview,ringPreviewAuthorizedAt_(response,preview.started));
    if (!lease || !ringPreviewValid_(lease,preview.vin)) return {state:'denied',rows:[]};
    void ringPreviewSave_(lease,server.filter(row=>ringDailyPreviewMatches_(row,vin,p)).map(({log_id,vin,date,title,memo,type,createdAt,mileage,userId,shopId,
        userChecks,checks,inputShopName,inputStaffName})=>
        ({log_id,vin,date,title,memo,type,createdAt,mileage,userId,shopId,userChecks,checks,inputShopName,inputStaffName})));
    return {state:'loaded', lease, serverRows:server, rows:mergeInspectionHistoryLocalAndServer(ringLocalInspectionsForVin_(vin, true), server)};
}

async function ringDailyRowsForView_(vin) {
    return (await ringDailyReadForView_(vin)).rows;
}

function ringDailyMileageText_(value) {
    if (value == null || String(value).trim() === '' || !Number.isFinite(Number(value))) return '未入力';
    return Number(value).toLocaleString('ja-JP') + ' km';
}

function ringDailyReporter_(row) {
    return [String(row.inputShopName || '').trim() || '記録なし', String(row.inputStaffName || '').trim() || '記録なし'];
}

function ringDailyVehicleMetadata_(vin) {
    const car = ringFindLocalVehicleByOwner_(vin, getCurrentProfile());
    const allowed = car && ringVehicleRegistrationVisible_(car);
    return {
        name: allowed ? ringVehicleDisplayName_(car) : '取得できません',
        plate: allowed ? ringResolveVehiclePlateSuffix_(car) || '記録なし' : '記録なし'
    };
}

// A protected page has no printable ordinary DOM. Only an explicit, current
// authorization installs a one-use print surface for this native print session.
function ringPrintCurrentDocument_(win, current) {
    if (win.closed || !current()) return;
    const doc = win.document;
    if (doc.getElementById('ringAuthorizedPaper')) return;
    const paper = doc.createElement('section');
    paper.id = 'ringAuthorizedPaper';
    for (const child of Array.from(doc.body.children)) {
        if (!child.matches('script,style,link,button,dialog')) paper.append(child.cloneNode(true));
    }
    paper.querySelectorAll('script,button,nav,.no-print,.header,.modal-overlay,.popup-overlay,iframe').forEach(el => el.remove());
    doc.body.append(paper);
    const timeout = setTimeout(clear, 60000);
    function clear() {
        clearTimeout(timeout);
        paper.remove();
        win.removeEventListener('afterprint', clear);
        win.removeEventListener('pagehide', clear);
        win.removeEventListener('beforeprint', check);
        window.removeEventListener('storage', check);
        window.removeEventListener('ring-auth-context-changed', clear);
    }
    let consumed = false;
    function check(event) {
        if (!current() || (event.type === 'beforeprint' && consumed)) clear();
        if (event.type === 'beforeprint') consumed = true;
    }
    win.addEventListener('afterprint', clear);
    win.addEventListener('pagehide', clear);
    win.addEventListener('beforeprint', check);
    window.addEventListener('storage', check);
    window.addEventListener('ring-auth-context-changed', clear);
    try { win.print(); } catch (error) { clear(); throw error; }
}

function ringSetDailyPrintButton_(win, vin, rows, context, closePrint) {
    const button = win.document.querySelector('button');
    if (!button) return;
    button.onclick = async function () {
        if (!ringRequestContextIsCurrent_(context)) { closePrint(); return; }
        button.disabled = true;
        const read = await ringDailyReadForView_(vin, {force:true});
        if (!ringRequestContextIsCurrent_(context) || win.closed) { closePrint(); return; }
        const fresh = new Map((read.serverRows || []).map(row => [String(row.log_id),JSON.stringify(row)]));
        if (read.state !== 'loaded' || rows.some(row => fresh.get(String(row.log_id)) !== JSON.stringify(row))) {
            closePrint();
            showToast('error','印刷する記録を再確認できませんでした。履歴から開き直してください。');
            return;
        }
        button.disabled = false;
        ringPrintCurrentDocument_(win, () => ringRequestContextIsCurrent_(context));
    };
    win.addEventListener('beforeprint', () => {
        if (!ringRequestContextIsCurrent_(context)) win.document.body.replaceChildren();
    });
}

function ringBindInspectionPrintWindow_(win, context) {
    function close() {
        if (!win.closed) win.close();
        window.removeEventListener('storage', check);
        window.removeEventListener('ring-auth-context-changed', close);
        window.removeEventListener('pagehide', close);
    }
    function check() {
        if (win.closed || !ringRequestContextIsCurrent_(context)) close();
    }
    window.addEventListener('storage', check);
    window.addEventListener('ring-auth-context-changed', close);
    window.addEventListener('pagehide', close);
    win.addEventListener('storage', check);
    win.addEventListener('pagehide', function () {
        window.removeEventListener('storage', check);
        window.removeEventListener('ring-auth-context-changed', close);
        window.removeEventListener('pagehide', close);
    });
    return close;
}

function ringDailyReadStateText_(state) {
    if (state === 'failed') return '点検記録を取得できませんでした。接続を確認して再読み込みしてください。';
    if (state === 'denied') return '点検記録の閲覧権限を確認できませんでした。';
    if (state === 'loading') return '点検記録を読み込み中…';
    return '';
}

function ringApplyDailyMileageHint_(field, vin, lookup) {
    const ctx = ringCaptureRequestContext_();
    lookup(vin).then(value => {
        if (value == null || field.value || !field.isConnected || !ringRequestContextIsCurrent_(ctx) ||
            _normalize(document.getElementById('inVin').value) !== _normalize(vin)) return;
        field.value = value;
        function clearIfStale(event) {
            if (event.type !== 'pagehide' && ringRequestContextIsCurrent_(ctx)) return;
            if (field.value === String(value)) field.value = '';
            for (const name of ['storage','pagehide','ring-auth-context-changed']) window.removeEventListener(name, clearIfStale);
        }
        for (const name of ['storage','pagehide','ring-auth-context-changed']) window.addEventListener(name, clearIfStale);
    });
}

function fetchDailyHistoryFromGas(vin) { return ringDailyRowsForView_(vin); }

/**
 * 整備ログの登録日時 ms（createdAt / created_at 優先、作業日は使わない）
 */
function ringLogCreatedAtMs_(log) {
    if (!log) return 0;
    var raw = log.createdAt || log.created_at || "";
    var t = new Date(raw).getTime();
    return isNaN(t) ? 0 : t;
}

/** 登録から7日以内か */
function ringIsLogEditableWithin7Days_(log) {
    var ms = ringLogCreatedAtMs_(log);
    if (!ms) return false;
    return (Date.now() - ms) < 7 * 24 * 60 * 60 * 1000;
}

/**
 * 描画差分判定用シグネチャ（件数・最新 logId・最新 updatedAt/createdAt）
 */
function ringMaintenanceLogsSignature_(logs) {
    var arr = Array.isArray(logs) ? logs : [];
    if (!arr.length) return "0::0";
    var latestLogId = "";
    var maxTs = 0;
    arr.forEach(function (l) {
        var ts = new Date(l.updatedAt || l.createdAt || l.created_at || l.date || 0).getTime();
        if (isNaN(ts)) ts = 0;
        if (ts >= maxTs) {
            maxTs = ts;
            latestLogId = String(l.log_id || l.logId || "");
        }
    });
    return arr.length + ":" + latestLogId + ":" + maxTs;
}

/** 画面別 TTL（未設定時は 10 分） */
var RING_PAGE_TTL_MS = {
    factory_edit_list: 60 * 1000,
    user_history: 10 * 60 * 1000,
    vehicles: 5 * 60 * 1000,
    user_home: 5 * 60 * 1000
};
var RING_SYNC_META_KEY = "ring_page_sync_meta_v1";
var ringPageSyncInFlight_ = new Map();
var ringPageSyncFailures_ = new Map();

function ringPageTtlMs_(pageId) {
    var id = String(pageId || "");
    if (RING_PAGE_TTL_MS[id] != null) return RING_PAGE_TTL_MS[id];
    return 10 * 60 * 1000;
}

function ringGetPageSyncMeta_(cacheKey) {
    var all = safeJsonParse(localStorage.getItem(RING_SYNC_META_KEY), {});
    return all[String(cacheKey || "")] || null;
}

function ringSetPageSyncMeta_(cacheKey) {
    if (!cacheKey) return;
    var all = safeJsonParse(localStorage.getItem(RING_SYNC_META_KEY), {});
    all[String(cacheKey)] = { syncedAt: Date.now() };
    try {
        localStorage.setItem(RING_SYNC_META_KEY, JSON.stringify(all));
    } catch (e) { /* ignore */ }
}

function ringIsPageCacheFresh_(cacheKey, pageId) {
    var meta = ringGetPageSyncMeta_(cacheKey);
    if (!meta || !meta.syncedAt) return false;
    return (Date.now() - meta.syncedAt) < ringPageTtlMs_(pageId);
}

/**
 * ISO（Z 付き）をローカルタイムで表示。一覧=日付のみ / 詳細=日付+時刻
 */
function ringFormatDateLocal_(value, withTime) {
    if (value == null || value === "") return "---";
    var d = null;
    if (typeof value === "number" && isFinite(value)) {
        d = new Date(value);
    } else {
        var s = String(value).trim();
        if (!s) return "---";
        if (/^\d{12,}$/.test(s)) {
            d = new Date(Number(s));
        } else {
            var mDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
            if (mDate && !withTime) {
                return mDate[1] + "/" + mDate[2] + "/" + mDate[3];
            }
            if (/^\d{4}\/\d{2}\/\d{2}( \d{2}:\d{2})?$/.test(s)) return s;
            d = new Date(s);
        }
    }
    if (!d || isNaN(d.getTime())) {
        var sFallback = String(value).trim();
        var head = sFallback.split("T")[0].replace(/-/g, "/");
        return head || sFallback || "---";
    }
    var y = d.getFullYear();
    var mo = ("0" + (d.getMonth() + 1)).slice(-2);
    var da = ("0" + d.getDate()).slice(-2);
    if (!withTime) return y + "/" + mo + "/" + da;
    var hh = ("0" + d.getHours()).slice(-2);
    var mm = ("0" + d.getMinutes()).slice(-2);
    return y + "/" + mo + "/" + da + " " + hh + ":" + mm;
}

function ringFormatDateTimeLocal_(value) {
    return ringFormatDateLocal_(value, true);
}

function ringMaintenanceLogsFullSignature_(logs) {
    var base = ringMaintenanceLogsSignature_(logs);
    try {
        return base + "|" + JSON.stringify(logs);
    } catch (e) {
        return base;
    }
}

function ringVehiclesFullSignature_(vehicles) {
    var arr = Array.isArray(vehicles) ? vehicles : [];
    var maxTs = 0;
    arr.forEach(function (v) {
        var ts = new Date(v.updatedAt || v.createdAt || 0).getTime();
        if (!isNaN(ts) && ts > maxTs) maxTs = ts;
    });
    try {
        return arr.length + ":" + maxTs + "|" + JSON.stringify(arr);
    } catch (e) {
        return arr.length + ":" + maxTs;
    }
}

function ringRestoreScrollY_(scrollY) {
    var y = typeof scrollY === "number" ? scrollY : window.scrollY;
    requestAnimationFrame(function () {
        window.scrollTo(0, y);
        setTimeout(function () { window.scrollTo(0, y); }, 0);
    });
}

function ringShowSyncStatus_(elementId, message, isError) {
    var el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message || "";
    el.style.color = isError ? "#b45309" : "var(--muted)";
}

function ringUpdateLastSyncLabel_(labelId, cacheKey) {
    var el = document.getElementById(labelId);
    var meta = ringGetPageSyncMeta_(cacheKey);
    if (!el) return;
    if (!meta || !meta.syncedAt) {
        el.textContent = "";
        return;
    }
    el.textContent = "最終同期：" + ringFormatDateLocal_(meta.syncedAt, true);
}

function ringSetRefreshButtonBusy_(btn, busy, defaultLabel) {
    if (!btn) return;
    btn.disabled = !!busy;
    btn.style.opacity = busy ? "0.5" : "1";
    btn.style.pointerEvents = busy ? "none" : "";
    if (defaultLabel) btn.textContent = busy ? "読み込み中…" : defaultLabel;
}

/** 整備ログキャッシュの破損検知。復旧のため元データは保持する。 */
function ringTryReadLogsArray_() {
    try {
        var raw = localStorage.getItem(DB_LOGS);
        if (raw == null || raw === "") return { ok: true, logs: [], corrupt: false };
        var v = JSON.parse(sanitizeJsonResponse(raw) || raw);
        if (!Array.isArray(v)) throw new Error("NOT_ARRAY");
        return { ok: true, logs: v, corrupt: false };
    } catch (e) {
        return { ok: false, logs: [], corrupt: true };
    }
}

/**
 * ページ同期（二重通信防止・差分時のみ renderFn）
 * @returns {Promise<{ ok: boolean }>}
 */
async function ringRunPageSync_(opts) {
    opts = opts || {};
    var cacheKey = String(opts.cacheKey || "");
    if (!cacheKey || typeof opts.syncFn !== "function") return { ok: false, rendered: false };
    var context = ringCaptureRequestContext_();
    var syncKey = JSON.stringify([cacheKey, context.epoch, opts.viewGeneration ?? null]);
    var pending = ringPageSyncInFlight_.get(syncKey);
    if (pending) return pending;

    var task = (async function () {
        var prevSig = typeof opts.getSignatureFn === "function" ? opts.getSignatureFn() : "";
        var showProgress = opts.showProgress === true;
        if (showProgress) {
            ringSetRefreshButtonBusy_(opts.refreshBtn, true, opts.refreshLabel || "🔄 更新");
            ringShowSyncStatus_(opts.statusElId, opts.statusMessage || "読み込み中…", false);
        }
        var rendered = false;
        try {
            var r = await opts.syncFn();
            if (!ringRequestContextIsCurrent_(context)) return { ok: false, rendered: false };
            if (!r || r.ok === false) throw new Error(r && r.error || "SYNC_FAILED");
            ringPageSyncFailures_.delete(cacheKey);
            ringSetPageSyncMeta_(cacheKey);
            if (opts.lastSyncElId) ringUpdateLastSyncLabel_(opts.lastSyncElId, cacheKey);
            ringShowSyncStatus_(opts.statusElId, "", false);
            var newSig = typeof opts.getSignatureFn === "function" ? opts.getSignatureFn() : "";
            if (typeof opts.renderFn === "function" && newSig !== prevSig) {
                opts.renderFn(false, opts.preserveScroll ? window.scrollY : null);
                rendered = true;
            }
            return { ok: true, rendered: rendered };
        } catch (error) {
            if (!ringRequestContextIsCurrent_(context)) return { ok: false, rendered: false };
            var previous = ringPageSyncFailures_.get(cacheKey);
            var failures = previous && previous.epoch === context.epoch ? previous.count + 1 : 1;
            ringPageSyncFailures_.set(cacheKey, { count: failures, epoch: context.epoch });
            if (typeof opts.renderFailure === 'function') opts.renderFailure();
            if (showProgress || opts.renderFailure || failures >= 2 || /AUTH_|FORBIDDEN|PERMISSION/i.test(String(error))) {
                var message = ringGasPermanentErrorMessage_(String(error && error.message || error))
                    || "読み込みできませんでした。接続を確認して更新してください。";
                ringShowSyncStatus_(opts.statusElId, message, true);
            }
            return { ok: false, rendered: rendered };
        } finally {
            if (showProgress) ringSetRefreshButtonBusy_(opts.refreshBtn, false, opts.refreshLabel || "🔄 更新");
        }
    })().finally(function () { ringPageSyncInFlight_.delete(syncKey); });

    ringPageSyncInFlight_.set(syncKey, task);
    return task;
}

// v65's incremental list pattern, using only rows the current view may display.
const ringBatchedLists_ = new Map();

function ringClearBatchedList_(container) {
    const old = ringBatchedLists_.get(container);
    if (old) old.disconnect();
    ringBatchedLists_.delete(container);
}

function ringRenderInBatches_(container, rows, renderRow, current, options = {}) {
    ringClearBatchedList_(container);
    if (!current()) { container.replaceChildren(); return; }
    const pageSize = options.pageSize || 20;
    const tail = document.createElement(options.tableColumns ? 'tr' : 'div');
    const controls = document.createElement('div');
    controls.className = 'ring-list-tail';
    if (options.tableColumns) {
        const cell = tail.insertCell();
        cell.colSpan = options.tableColumns;
        cell.appendChild(controls);
    } else tail.appendChild(controls);
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'btn btn-secondary';
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    controls.append(status, more);
    container.replaceChildren(tail);
    let rendered = 0, frame = 0, observer;
    const state = {disconnect() {
        observer?.disconnect();
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        more.onclick = null;
    }};
    ringBatchedLists_.set(container, state);
    function append() {
        frame = 0;
        if (ringBatchedLists_.get(container) !== state || !tail.isConnected) return;
        if (!current()) {
            ringClearBatchedList_(container);
            container.replaceChildren();
            return;
        }
        const count = rendered === 0 ? Math.max(pageSize, options.initialCount || 0) : pageSize;
        const next = Math.min(rendered + count, rows.length);
        tail.insertAdjacentHTML('beforebegin', rows.slice(rendered, next).map((r, i) => renderRow(r, rendered + i)).join(''));
        rendered = next;
        if (options.onCount) options.onCount(rendered, rows.length);
        status.textContent = '表示 ' + rendered + ' / ' + rows.length;
        more.textContent = '次の' + Math.min(pageSize, rows.length - rendered) + '件を表示';
        more.hidden = rendered >= rows.length;
        if (rendered >= rows.length) {
            ringClearBatchedList_(container);
            if (rows.length <= pageSize) tail.remove();
        }
    }
    more.onclick = append;
    append();
    if (rendered < rows.length && typeof IntersectionObserver === 'function') {
        observer = new IntersectionObserver(entries => {
            if (!frame && entries.some(entry => entry.isIntersecting)) frame = requestAnimationFrame(append);
        }, {rootMargin:'100px 0px'});
        observer.observe(tail);
    }
}

window.addEventListener('pagehide', function () {
    for (const container of ringBatchedLists_.keys()) ringClearBatchedList_(container);
});

/** 30 秒以上非表示後の復帰同期 */
function ringSetupBackgroundResync_(opts) {
    opts = opts || {};
    var hiddenAt = 0;
    function tryResume() {
        if (!hiddenAt || (Date.now() - hiddenAt) < 30000) return;
        hiddenAt = 0;
        if (typeof opts.onResume === "function") opts.onResume();
    }
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") {
            hiddenAt = Date.now();
        } else if (document.visibilityState === "visible") {
            tryResume();
        }
    });
    window.addEventListener("pageshow", function (e) {
        if (e.persisted) tryResume();
    });
}

/**
 * GAS get_maintenance_history 応答1件をローカル整備ログ形へ
 * @param {object} row
 * @returns {object|null}
 */
function mapGasMaintenanceLogToLocal(row) {
    if (!row) return null;
    const logId = String(row.log_id || row.logId || "").trim();
    if (!logId) return null;
    const vin = String(row.vin || "").trim().toUpperCase();
    if (!vin) return null;
    var photoUrl = String(row.photoUrl || row.partsPhoto || "").trim();
    var photoAccess = String(row.photoAccess || "").trim();
    if (photoAccess === "fetch" || (row.visibility === "private" && typeof ringGasOwnerPlatformOperational_ === "function" && ringGasOwnerPlatformOperational_())) {
        photoUrl = "";
    }
    return {
        log_id: logId,
        vin: vin,
        date: String(row.date || ""),
        mileage: row.mileage != null && row.mileage !== "" ? row.mileage : "",
        title: String(row.title || ""),
        shopId: String(row.shopId || ""),
        shopName: String(row.shopName || ""),
        shopType: String(row.shopType || ""),
        factoryType: String(row.factoryType || ""),
        transportBureau: String(row.transportBureau || ""),
        factoryNumber: String(row.factoryNumber || ""),
        parts: String(row.parts || ""),
        memo: String(row.memo || ""),
        visibility: String(row.visibility || "public"),
        historyPublicConfirmed: row.visibility === "public",
        visibilityRevision: Number.isSafeInteger(row.visibilityRevision) && row.visibilityRevision >= 0 ? row.visibilityRevision : null,
        ownerPeriodId: String(row.ownerPeriodId || ""),
        historyVisibilityEditable: !!row.historyVisibilityEditable,
        historyContentEditable: !!row.historyContentEditable,
        hasPhoto: !!row.hasPhoto,
        photoAccess: photoAccess || (row.hasPhoto ? "fetch" : "none"),
        photoUrl: photoUrl,
        partsPhoto: photoUrl,
        createdAt: String(row.createdAt || row.created_at || ""),
        updatedAt: String(row.updatedAt || row.createdAt || row.created_at || ""),
        staffId: String(row.staffId || ""),
        staffName: String(row.staffName || ""),
        documentType: String(row.documentType || row.document_type || ""),
        works: Array.isArray(row.works) ? row.works : [],
        partsItems: Array.isArray(row.partsItems) ? row.partsItems : [],
        legalInspectionDue: String(row.legalInspectionDue || ''),
        shakenCorrectionGeneration: String(row.shakenCorrectionGeneration || ''),
        historyCorrectionRevision: String(row.historyCorrectionRevision || ''),
        nextShaken: String(row.nextShaken || "")
    };
}

/** 整備履歴一覧: partsItems 1件の表示文字列（名称・数量は既存データのまま） */
function ringFormatFactoryHistoryPartLine_(item) {
    if (!item) return "";
    var name = String(item.n != null ? item.n : (item.name || item.partName || "")).trim();
    if (!name) return "";
    var spec = String(item.s != null ? item.s : (item.spec || "")).trim();
    var qty = String(item.q != null ? item.q : (item.quantity || "")).trim();
    var line = name;
    if (spec) line += "\uFF08" + spec + "\uFF09";
    if (qty) line += "\u3000" + qty;
    return line;
}

function ringStripFactoryHistoryMarkedSections_(text) {
    return String(text || "")
        .replace(/\u3010\u4F5C\u696D\u3011[\s\S]*?(?=\n\s*\u3010|$)/g, "")
        .replace(/\u3010\u90E8\u54C1\u3011[\s\S]*?(?=\n\s*\u3010|$)/g, "")
        .trim();
}

/** 行頭のリスト記号のみ除去（文中の「・」は保持） */
function ringStripMaintenanceLineBullet_(line) {
    return String(line || "").replace(/^[\s\u30FB\u2022\u00B7\-]+/, "").trim();
}

var RING_MAINT_WORK_TAIL_RE_ = /(?:交換|取替|取付|装着|整備|点検|修理|脱着|調整|清掃|充填|締付|締め直し|分解|組付|洗浄|給油|オーバーホール|板金|塗装|研磨|コーティング|リペア|補修|車検|メンテナンス|メンテ)$/;
var RING_MAINT_WORK_ANY_RE_ = /(?:交換|取替|取付|装着|整備|点検|修理|脱着|調整|清掃|充填|締付|締め直し|分解|組付|洗浄|給油|オーバーホール|板金|塗装|研磨|コーティング|リペア|補修|車検|メンテナンス|メンテ)/;

/**
 * 表示専用：1行が作業か部品かを判定（文字列自体は変更しない）
 * @param {string} text
 * @param {'work'|'part'|null} sectionHint 【作業】/【部品】ブロック由来のヒント
 * @returns {'work'|'part'}
 */
function ringClassifyMaintenanceLineKind_(text, sectionHint) {
    if (sectionHint === "work") return "work";
    if (sectionHint === "part") return "part";
    var s = ringStripMaintenanceLineBullet_(text);
    if (!s) return "part";
    if (RING_MAINT_WORK_TAIL_RE_.test(s)) return "work";
    var withoutParens = s.replace(/[（(][^）)]*[）)]/g, "");
    if (RING_MAINT_WORK_ANY_RE_.test(withoutParens)) return "work";
    return "part";
}

/**
 * parts / contentText テキストを改行単位で解析（「・」では分割しない）
 * @param {string} text
 * @returns {Array<{text:string, kind:'work'|'part'}>}
 */
function ringParseMaintenanceTextToLines_(text) {
    var out = [];
    var sectionHint = null;
    String(text || "").split("\n").forEach(function (rawLine) {
        var line = String(rawLine || "").trim();
        if (!line) return;
        if (line === "\u3010\u4F5C\u696D\u3011") { sectionHint = "work"; return; }
        if (line === "\u3010\u90E8\u54C1\u3011") { sectionHint = "part"; return; }
        var displayText = ringStripMaintenanceLineBullet_(line);
        if (!displayText) return;
        out.push({
            text: displayText,
            kind: ringClassifyMaintenanceLineKind_(line, sectionHint)
        });
    });
    return out;
}

/**
 * 表示専用：フラットな保存データから行リストへ（保存形式は変更しない）
 * @param {object} source { parts?, contentText?, lines?, works?, partsItems? }
 * @returns {Array<{text:string, kind:'work'|'part'}>}
 */
function ringCollectMaintenanceDisplayLines_(source) {
    source = source || {};
    if (Array.isArray(source.lines) && source.lines.length) {
        return source.lines.map(function (line) {
            var t = String(line || "").trim();
            return {
                text: ringStripMaintenanceLineBullet_(t) || t,
                kind: ringClassifyMaintenanceLineKind_(t, null)
            };
        }).filter(function (item) { return item.text; });
    }
    var text = String(
        source.contentText != null ? source.contentText : (source.parts != null ? source.parts : "")
    ).trim();
    if (text) return ringParseMaintenanceTextToLines_(text);

    var out = [];
    (Array.isArray(source.works) ? source.works : []).forEach(function (w) {
        var t = String(w || "").trim();
        if (t) out.push({ text: t, kind: "work" });
    });
    (Array.isArray(source.partsItems) ? source.partsItems : []).forEach(function (p) {
        var line = ringFormatFactoryHistoryPartLine_(p);
        if (line) out.push({ text: line, kind: "part" });
    });
    return out;
}

/**
 * 表示専用：行リストを「作業→部品」の親子グループへ変換
 * @param {object} source
 * @returns {Array<{work:string, parts:string[]}>}
 */
function ringBuildMaintenanceDisplayGroups_(source) {
    var lines = ringCollectMaintenanceDisplayLines_(source);
    var groups = [];
    var current = null;

    lines.forEach(function (item) {
        if (item.kind === "work") {
            if (current) groups.push(current);
            current = { work: item.text, parts: [] };
        } else {
            if (!current) current = { work: "", parts: [] };
            current.parts.push(item.text);
        }
    });
    if (current) groups.push(current);

    return groups.filter(function (g) {
        return g.work || g.parts.length;
    });
}

/**
 * 作業内容・交換部品の共通 HTML レンダリング（4画面共通）
 * @param {object} source { parts?, contentText?, lines?, works?, partsItems? }
 * @param {{ emptyHtml?: string }} [opts]
 * @returns {string}
 */
function renderMaintenanceItems(source, opts) {
    opts = opts || {};
    var groups = ringBuildMaintenanceDisplayGroups_(source);
    if (!groups.length) {
        return opts.emptyHtml != null
            ? opts.emptyHtml
            : '<div class="ring-maint-empty">\u4EA4\u63DB\u90E8\u54C1\u306A\u3057</div>';
    }
    var html = '<div class="ring-maint-body">';
    groups.forEach(function (g) {
        html += '<div class="ring-maint-group">';
        if (g.work) {
            html += '<div class="ring-maint-work">' + escapeHtml(g.work) + "</div>";
        }
        g.parts.forEach(function (p) {
            var bullet = p.charAt(0) === "\u30FB" ? p : "\u30FB" + p;
            html += '<div class="ring-maint-part">' + escapeHtml(bullet) + "</div>";
        });
        html += "</div>";
    });
    html += "</div>";
    return html;
}

/** 保存前確認モーダル：作業内容・交換部品行 */
function ringConfirmMaintenanceRow(label, source) {
    var html = renderMaintenanceItems(source, {
        emptyHtml: '<span class="ring-maint-empty-inline">\u2014</span>'
    });
    return '<div class="ring-save-confirm__row ring-save-confirm__row--maint">' +
        '<span class="ring-save-confirm__k">' + escapeHtml(label) + '</span>' +
        '<span class="ring-save-confirm__v ring-save-confirm__v--maint">' + html + '</span></div>';
}

/** 入力欄のプレビューを共通レンダリングで同期 */
function ringSyncMaintenancePreview_(textareaEl, previewEl, meta) {
    if (!previewEl) return;
    meta = meta || {};
    previewEl.innerHTML = renderMaintenanceItems({
        parts: textareaEl ? textareaEl.value : "",
        works: meta.works || [],
        partsItems: meta.partsItems || []
    });
}

/** textarea 入力に連動するプレビュー初期化 */
function ringMountMaintenanceItemsPreview_(textareaId, previewId, getMeta) {
    var ta = document.getElementById(textareaId);
    var prev = document.getElementById(previewId);
    if (!ta || !prev) return null;
    function sync() {
        var meta = typeof getMeta === "function" ? getMeta() : {};
        ringSyncMaintenancePreview_(ta, prev, meta);
    }
    ta.addEventListener("input", sync);
    sync();
    return sync;
}

/**
 * 工場・整備履歴一覧カード本文 HTML（renderMaintenanceItems ラッパー）
 * @param {object} log
 * @returns {string}
 */
function ringFormatFactoryHistoryCardBodyHtml_(log) {
    log = log || {};
    var html = renderMaintenanceItems(log);
    var memoText = ringStripFactoryHistoryMarkedSections_(String(log.memo || "").trim());
    if (memoText && memoText.indexOf("\u3010") < 0) {
        html += '<div class="ring-maint-memo">' + escapeHtml(memoText) + "</div>";
    }
    return html;
}

/** get_maintenance_history / get_shop_maintenance_history の ACL 付き応答か */
function ringGasHistoryResponseOk_(json) {
    if (!json || json.success !== true) return false;
    var v = json.historyAclVersion;
    return v === 1 || v === '1';
}

/**
 * 履歴 API 応答を分類（ACL なしの成功応答は履歴を載せない）
 * @returns {{ ok: boolean, logs?: object[], error?: string, gasError?: string, empty?: boolean }}
 */
function ringClassifyMaintenanceHistoryGasJson_(json, actionType) {
    if (!json || json.success !== true) {
        var gasErr = json && json.error != null ? String(json.error) : '';
        if (/AUTH_/i.test(gasErr)) return { ok: false, error: 'AUTH', gasError: gasErr };
        if (gasErr) return { ok: false, error: 'GAS', gasError: gasErr };
        return { ok: false, error: 'GAS_RESPONSE', gasError: gasErr || 'GAS_FAILED' };
    }
    if (!ringGasHistoryResponseOk_(json)) {
        var hasLogs = Array.isArray(json.logs) && json.logs.length > 0;
        return {
            ok: false,
            logs: [],
            error: 'HISTORY_ACL_MISSING',
            gasError: hasLogs ? 'HISTORY_ACL_MISSING_WITH_LOGS' : 'HISTORY_ACL_MISSING',
            empty: false
        };
    }
    var logs = Array.isArray(json.logs) ? json.logs : [];
    return { ok: true, logs: logs, empty: !logs.length };
}

/**
 * 履歴同期失敗を通信エラー・認証・0件に区別したユーザー向け文言
 * @param {{ ok?: boolean, error?: string, empty?: boolean }} result
 */
function ringMaintenanceSyncUserMessage_(result) {
    if (result && result.ok) return '';
    var code = result && result.error ? String(result.error) : '';
    if (code === 'STALE_SESSION') return '表示を更新しています。もう一度お試しください。';
    if (code === 'AUTH' || /AUTH_EXPIRED|AUTH_REQUIRED/i.test(code)) {
        return 'ログインの有効期限が切れました。再ログインしてください。';
    }
    if (code === 'HISTORY_ACL_MISSING') {
        return '履歴取得APIが安全確認（historyAclVersion）に未対応です。GASをオーナー対応版へ更新してください。表示は中断しています。';
    }
    if (code === 'SERVER_UPDATE_REQUIRED') {
        return 'サーバーの更新が必要です。しばらくしてから再試行してください。';
    }
    if (code === 'GAS' || code === 'GAS_RESPONSE') {
        return 'サーバーから履歴を取得できませんでした。しばらくしてから再度お試しください。';
    }
    return '通信できませんでした。ネットワークを確認してください';
}

/**
 * GAS から整備履歴（History_Events）を取得
 * @returns {Promise<{ logs: object[], ok: boolean, error?: string }>}
 */
async function fetchMaintenanceHistoryFromGas(vin, logId) {
    if (!vin) return { logs: [], ok: false, error: 'VIN_REQUIRED' };
    if (ringIsDemoGasOffline_()) return { logs: [], ok: false, error: 'DEMO' };
    try {
        const query = {vin:String(vin).trim()};
        if (logId) query.log_id = logId;
        const started = Date.now();
        const json = await sendToGAS_Safe("get_maintenance_history", query);
        var classified = ringClassifyMaintenanceHistoryGasJson_(json, 'get_maintenance_history');
        if (!classified.ok) {
            return {
                ok: false,
                logs: [],
                error: classified.error,
                gasError: classified.gasError,
                empty: !!classified.empty
            };
        }
        return {
            logs: classified.logs,
            ok: true,
            authorizedAt: ringPreviewAuthorizedAt_(json, started),
            empty: !!classified.empty
        };
    } catch (e) {
        var msg = String(e && e.message ? e.message : e || '');
        var kind = 'NETWORK';
        if (/AUTH_EXPIRED|AUTH_REQUIRED/i.test(msg)) kind = 'AUTH';
        else if (/STALE_SESSION/i.test(msg)) kind = 'STALE_SESSION';
        else if (e && e.gasResponse) {
            var gr = e.gasResponse;
            var gasErr = gr && gr.error != null ? String(gr.error) : msg;
            if (/AUTH_/i.test(gasErr)) kind = 'AUTH';
            else kind = 'GAS';
            return {
                ok: false,
                logs: [],
                error: kind,
                gasError: gasErr,
                gasMessage: typeof ringGasErrorToUserMessage_ === 'function'
                    ? ringGasErrorToUserMessage_(gasErr, 'get_maintenance_history')
                    : gasErr
            };
        }
        var userMsg = typeof ringGasErrorToUserMessage_ === 'function'
            ? ringGasErrorToUserMessage_(msg, 'get_maintenance_history')
            : null;
        return { ok: false, logs: [], error: kind, gasMessage: userMsg || msg };
    }
}

/**
 * GAS から自店7日以内の整備履歴を取得（工場編集一覧用）
 * @returns {Promise<{ logs: object[], ok: boolean }>}
 */
async function fetchShopMaintenanceHistoryFromGas(options) {
    if (ringIsDemoGasOffline_()) return { logs: [], ok: false };
    try {
        const json = await sendToGAS_Safe("get_shop_maintenance_history", {}, options);
        var shopClassified = ringClassifyMaintenanceHistoryGasJson_(json, 'get_shop_maintenance_history');
        if (!shopClassified.ok) {
            return {
                ok: false,
                logs: [],
                error: shopClassified.error,
                gasError: shopClassified.gasError
            };
        }
        return { logs: shopClassified.logs, ok: true };
    } catch (e) {
        return { logs: [], ok: false, error: String(e && e.message || e) };
    }
}

/** サーバー行配列をローカル整備ログ配列へ */
function mapGasMaintenanceLogsToLocal_(serverList) {
    return (serverList || []).map(function (row) {
        var loc = mapGasMaintenanceLogToLocal(row);
        if (loc) loc._fromServer = true;
        return loc;
    }).filter(Boolean);
}

/**
 * VIN 単位: History_Events を SSOT として localStorage キャッシュを置換
 * @returns {Promise<{ ok: boolean, logs: object[], signature: string }>}
 */
// Authorized history lives only in this document and authenticated session.
var ringHistoryView_ = new Map();
var ringHistoryReads_ = new Map();
var ringHistorySyncInflight_ = new Map();
var ringHistoryContext_ = null;
var ringShopEditHistorySnapshot_ = null;
var ringShopEditHistoryRead_ = 0;

function ringLocalInspectionOwnerKey_() {
    var mode = ringGetActiveMode();
    var slot = ringReadAuthSlot(mode);
    var profile = getCurrentProfile();
    if (!profile || !profile.userId || !slot || !slot.token || !slot.profile ||
        String(slot.profile.userId) !== String(profile.userId) ||
        String(slot.profile.shopId || '') !== String(profile.shopId || '') ||
        !ringProfileMatchesExpectedMode_(profile, mode)) return null;
    if (mode === 'user') return 'user:' + profile.userId;
    return profile.shopId ? JSON.stringify([mode, profile.shopId, profile.userId]) : null;
}

function ringGuardInspectionPage_() {
    var context = ringCaptureRequestContext_();
    var closed = false;
    function closeView() {
        closed = true;
        document.body.replaceChildren();
    }
    function check() {
        if (!ringRequestContextIsCurrent_(context)) { closeView(); location.reload(); }
    }
    window.addEventListener('storage', check);
    window.addEventListener('ring-auth-context-changed', check);
    window.addEventListener('pagehide', closeView);
    window.addEventListener('pageshow', function (event) { if (event.persisted) location.reload(); });
    return () => !closed && ringRequestContextIsCurrent_(context);
}

function ringLocalInspectionsForVin_(vin, shopAuthorized) {
    if (getCurrentProfile()?.shopId && !shopAuthorized) return [];
    var owner = ringLocalInspectionOwnerKey_();
    var key = _normalize(vin);
    if (!owner || !key || (!shopAuthorized && !isVinRegisteredForInspection(vin, getCurrentProfile()))) return [];
    return safeJsonParse(localStorage.getItem(DB_INSPECTIONS), []).filter(function (row) {
        return row && row.ringLocalOwnerKey === owner && _normalize(row.vin) === key;
    });
}

function ringIsLocalDeviceInspectionRow_(row) {
    if (!row) return false;
    var t = String(row.type || '').toLowerCase();
    return t === 'inspection' || t === 'inspection_user';
}

function ringLocalInspectionRowVisible_(row) {
    if (!ringIsLocalDeviceInspectionRow_(row)) return true;
    if (getCurrentProfile()?.shopId) return false; // Shop inspections are displayed by the authorized daily view.
    var ownerKey = ringLocalInspectionOwnerKey_();
    if (!ownerKey) return false;
    var rowKey = row.ringLocalOwnerKey;
    if (!rowKey) return false;
    return String(rowKey) === String(ownerKey) && isVinRegisteredForInspection(row.vin, getCurrentProfile());
}

var ringDetailLoadGeneration_ = 0;

function ringHistoryPageEmergencyClear_(preserveBfDraft) {
    document.getElementById('ringAuthorizedPaper')?.remove();
    ringDetailPreview_?.cancel();
    ringDetailPreviewShown_=false;
    ringDetailLoadGeneration_++;
    ringHistoryView_.clear();
    ringHistoryReads_.clear();
    ringHistorySyncInflight_.clear();
    ringHistoryContext_ = null;
    ringShopEditHistorySnapshot_ = null;
    ++ringShopEditHistoryRead_;
    if (typeof window.ringDetailBlockPage_ === 'function') {
        window.ringDetailBlockPage_('表示を更新しています…', preserveBfDraft === true);
    }
}

let ringHistoryViewResumesInPlace_ = false;
function ringProtectHistoryList_(clear, resume) {
    if (resume) ringHistoryViewResumesInPlace_ = true;
    const context = ringCaptureRequestContext_();
    let closed = false;
    function close() {
        closed = true;
        clear();
    }
    function check() {
        if (closed || ringRequestContextIsCurrent_(context)) return;
        close();
        location.reload();
    }
    window.addEventListener('storage', check);
    window.addEventListener('ring-auth-context-changed', check);
    window.addEventListener('pagehide', close);
    function restore() {
        if (!resume || !ringRequestContextIsCurrent_(context)) { location.reload(); return; }
        if (!closed || document.hidden) return;
        closed = false;
        void resume();
    }
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
    document.addEventListener('visibilitychange', function () {
        if (resume) {
            if (document.hidden && !closed) close();
            else if (!document.hidden) restore();
        } else if (!closed && !document.hidden) {
            close();
            location.reload();
        }
    });
    return () => !closed && !!context.token && ringRequestContextIsCurrent_(context);
}

if (typeof window !== 'undefined' && window.addEventListener) {
    function changeHistoryPrincipal() {
        var hadHistory = !!ringHistoryContext_;
        ringHistoryPageEmergencyClear_();
        if (typeof window.ringDetailPageReloadAfterBfCache_ === 'function') {
            window.ringDetailPageReloadAfterBfCache_();
        } else if (hadHistory) {
            location.reload();
        }
    }
    window.addEventListener('storage', function () {
        var ctx = ringHistoryContext_ || (ringDetailActiveTarget_ && ringDetailActiveTarget_.context);
        if (ctx && !ringRequestContextIsCurrent_(ctx)) changeHistoryPrincipal();
    });
    window.addEventListener('ring-auth-context-changed', changeHistoryPrincipal);
    var reloadHistoryOnRestore = false;
    window.addEventListener('pagehide', function (event) {
        reloadHistoryOnRestore = !!ringHistoryContext_;
        ringHistoryPageEmergencyClear_(event.persisted);
    });
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) {
            if (typeof window.ringDetailPageReloadAfterBfCache_ === 'function') {
                window.ringDetailPageReloadAfterBfCache_();
            } else if (reloadHistoryOnRestore && !ringHistoryViewResumesInPlace_) {
                location.reload();
            }
        }
    });
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () {
        var active = ringDetailActiveTarget_;
        if (!document.hidden && (active ? active.mode !== 'factory_edit' : ringDetailPreviewShown_) &&
            typeof window.ringDetailPageReloadAfterBfCache_ === 'function') {
            window.ringDetailPageReloadAfterBfCache_();
        }
    });
    window.addEventListener('beforeprint', function () {
        var active = ringDetailActiveTarget_;
        if (active && (!ringRequestContextIsCurrent_(active.context) ||
            !ringDetailFindAuthorizedLog_(active.vin, active.logId))) ringHistoryPageEmergencyClear_();
    });
}

var ringDetailActiveTarget_ = null;
var ringDetailSecurityEpoch_ = 0;

function ringDetailFindAuthorizedLog_(vin, logId) {
    if (!vin || logId == null || logId === '') return null;
    var logs = ringReadableHistoryRows_();
  return logs.find(function (l) {
        return _normalize(l.vin) === _normalize(vin) && String(l.log_id) === String(logId);
    }) || null;
}

function ringDetailUserMessageRevoked_() {
    return 'この履歴は表示できません。記録が削除されたか、閲覧権限がない可能性があります。';
}

function ringDetailUserMessageSyncFailed_(syncResult) {
    var msg = ringMaintenanceSyncUserMessage_(syncResult || {});
    return msg || '通信できませんでした。ネットワークを確認してから再読み込みしてください。';
}

function ringDetailTargetMatches_(vin, logId) {
    var target = ringDetailActiveTarget_;
    if (!target || vin == null || logId == null) return false;
    if (!ringRequestContextIsCurrent_(target.context)) return false;
    return target.vin === _normalize(vin) && target.logId === String(logId);
}

function ringDetailBeginAuthorizedView_(vin, logId, options) {
    options = options || {};
    ringDetailSecurityEpoch_++;
    ringDetailActiveTarget_ = {
        vin: _normalize(vin),
        logId: String(logId),
        epoch: ringDetailSecurityEpoch_,
        context: ringCaptureRequestContext_(),
        mode: options.mode || 'view'
    };
    return ringDetailSecurityEpoch_;
}

function ringDetailIsPhotoAllowed_(log) {
    if (!log) return false;
    if (!ringDetailTargetMatches_(log.vin, log.log_id)) return false;
    var auth = ringDetailFindAuthorizedLog_(log.vin, log.log_id);
    if (!auth) return false;
    var mode = ringDetailActiveTarget_ && ringDetailActiveTarget_.mode;
    if (mode === 'factory_edit') return !!auth.historyContentEditable;
    return true;
}

function ringDetailMessageSaveFailed_() {
    return '公開設定の保存を確認できません。表示を更新しています。';
}

let ringDetailPreview_;
let ringDetailPreviewShown_ = false;
async function ringReloadAuthorizedDetail_(vin, logId, options) {
    const previous = ringDetailPreviewShown_ && ringDetailTargetMatches_(vin,logId)
        ? ringDetailFindAuthorizedLog_(vin,logId) : null;
    var generation = ++ringDetailLoadGeneration_;
    var context = ringCaptureRequestContext_();
    if (!ringDetailPreviewShown_) window.ringDetailBlockPage_('履歴の閲覧権限を確認しています…');
    if (!context.token || !getCurrentProfile() || !vin || !logId) {
        window.ringDetailBlockPage_('ログイン状態と対象の履歴を確認してください。');
        return;
    }
    let concluded=false;
    const active=()=>generation===ringDetailLoadGeneration_ && !document.hidden &&
        ringRequestContextIsCurrent_(context);
    async function loadPreview() {
        const key=_normalize(vin);
        const source=await ringReadMaintenanceDetailPreview_(key,logId);
        if (!source || !active() || concluded) return false;
        ringDetailPreview_?.cancel();
        ringDetailPreview_=ringDisplayPreview_(source.kind,source.target,rows=>{
            if (!active() || concluded) return false;
            const row=ringOwnMaintenancePreviewLogs_(rows,getCurrentProfile()).find(r=>r.log_id===String(logId) && _normalize(r.vin)===key);
            if (!row) return false;
            ringDetailPreviewShown_=true;
            options.paintPreview(row);
        },()=>{
            ringDetailPreviewShown_=false;
            window.ringDetailBlockPage_('履歴の閲覧権限を確認しています…');
        });
        return ringDetailPreview_.load(source.entry);
    }
    const pending=options?.paintPreview && !ringDetailPreviewShown_ ? loadPreview() : null;
    var result;
    try { result = await syncMaintenanceHistoryForVin(vin, {force:options?.force,logId}); }
    catch (_) { result = { ok: false, error: 'NETWORK' }; }
    if (generation !== ringDetailLoadGeneration_ || !ringRequestContextIsCurrent_(context)) return;
    if (!result.ok && !ringPreviewDenied_(result.gasError || result.error) &&
        (ringDetailPreviewShown_ || await pending) && ringDetailPreviewShown_ && active()) return;
    if (generation !== ringDetailLoadGeneration_ || !ringRequestContextIsCurrent_(context)) return;
    concluded=true;
    var log = result.ok && ringDetailFindAuthorizedLog_(vin, logId);
    ringDetailPreview_ ||= ringDisplayPreview_(ringMaintenancePreviewKind_(true),JSON.stringify([_normalize(vin),logId]),()=>false,()=>{
        ringDetailPreviewShown_=false;
        window.ringDetailBlockPage_('履歴の閲覧権限を確認しています…');
    });
    if (!log || !ringDetailPreview_.authorize(result.lease,[log])) {
        ringDetailPreview_?.cancel();
        ringDetailPreviewShown_=false;
        window.ringDetailBlockPage_(result.ok ? ringDetailUserMessageRevoked_() : ringDetailUserMessageSyncFailed_(result));
        return;
    }
    ringDetailPreviewShown_=true;
    if (!previous || !ringDetailTargetMatches_(vin,logId) || JSON.stringify(previous) !== JSON.stringify(log))
        window.ringDetailRerenderAuthorized_(log);
}

async function ringPrintAuthorizedDetail_() {
    var target = ringDetailActiveTarget_;
    if (!target || !ringDetailTargetMatches_(target.vin, target.logId)) return;
    var result;
    try { result = await syncMaintenanceHistoryForVin(target.vin, {force:true, logId:target.logId}); }
    catch (_) { result = {ok:false, error:'NETWORK'}; }
    if (target !== ringDetailActiveTarget_ || !ringRequestContextIsCurrent_(target.context)) return;
    if (!result.ok || !ringDetailFindAuthorizedLog_(target.vin, target.logId)) {
        window.ringDetailBlockPage_(result.ok ? ringDetailUserMessageRevoked_() : ringDetailUserMessageSyncFailed_(result));
        return;
    }
    window.ringDetailRerenderAuthorized_(ringDetailFindAuthorizedLog_(target.vin,target.logId));
    ringPrintCurrentDocument_(window, () => ringRequestContextIsCurrent_(target.context) && !!ringDetailFindAuthorizedLog_(target.vin,target.logId));
}

function ringDetailInvalidatePhotos_(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('img').forEach(function (img) {
        img.ringPhotoRequest = { cancelled: true };
        img.removeAttribute('src');
        img.removeAttribute('srcset');
        img.style.display = 'none';
        img.alt = '';
        img.ringDetailEpoch = -1;
    });
}

function ringDetailSetPrintAndEditDisabled_(disabled) {
    document.querySelectorAll('.ring-btn-print-sheet, .edit-btn, #editHistoryLink, #editArea a').forEach(function (el) {
        if (disabled) {
            el.setAttribute('disabled', 'disabled');
            el.setAttribute('aria-hidden', 'true');
            el.style.display = 'none';
            if (el.tagName === 'A') el.removeAttribute('href');
        }
    });
    var visHost = document.getElementById('ring-detail-vis-host');
    if (visHost && disabled) visHost.innerHTML = '';
}

function ringDetailClearView_(options) {
    options = options || {};
    ringDetailActiveTarget_ = null;
    document.getElementById('ringAuthorizedPaper')?.remove();
    ringDetailSecurityEpoch_++;
    ringDetailInvalidatePhotos_(options.root || document);
    ringDetailSetPrintAndEditDisabled_(true);
    var message = options.message || ringDetailUserMessageRevoked_();
    if (options.contentEl) {
        options.contentEl.innerHTML = '<div class="card" role="alert"><div class="value">' + escapeHtml(message) + '</div></div>';
    }
    if (typeof options.afterClear === 'function') options.afterClear();
}

async function ringShowMaintenancePhoto_(log, img) {
    if (!img || !log) return;
    if (!ringDetailIsPhotoAllowed_(log)) return;
    var context = ringCaptureRequestContext_();
    var epoch = ringDetailSecurityEpoch_;
    var request = {};
    img.ringPhotoRequest = request;
    img.ringDetailEpoch = epoch;
    try {
        var url = log.photoUrl || log.partsPhoto;
        if (!url && log.hasPhoto) {
            var res = await sendToGAS_Safe('get_maintenance_photo', {vin:log.vin, log_id:log.log_id});
            url = res.photoUrl;
        }
        if (!url || !ringRequestContextIsCurrent_(context) || img.ringPhotoRequest !== request) return;
        if (img.ringDetailEpoch !== ringDetailSecurityEpoch_ || !ringDetailIsPhotoAllowed_(log)) return;
        img.src = url;
        img.style.display = 'block';
    } catch (err) {
        if (img.ringPhotoRequest === request && ringRequestContextIsCurrent_(context) && img.ringDetailEpoch === ringDetailSecurityEpoch_) {
            img.alt = '写真を取得できません。再読み込みしてください。';
        }
    }
}

function ringReadableHistoryRows_() {
    var inspection = readLogsArray()
        .filter(function (r) { return !isMaintenanceLogType(r); })
        .filter(ringLocalInspectionRowVisible_);
    if (!ringRequestContextIsCurrent_(ringHistoryContext_)) return inspection;
    return inspection.concat(Array.from(ringHistoryView_.values()));
}

async function syncMaintenanceHistoryForVin(vin, options) {
    if (!vin) return { ok: false, logs: [], signature: '0::0' };
    var key = _normalize(vin);
    var id = String(options?.logId || '');
    const demo = ringPublicDemoVehicles_(getCurrentProfile());
    if (demo) {
        const ownVehicle = demo.some(row => _normalize(row.vin) === key);
        const logs = ownVehicle ? readLogsArray().filter(row => isMaintenanceLogType(row) &&
            _normalize(row.vin) === key && (!id || String(row.log_id) === id)) : [];
        ringHistoryView_.clear();
        ringHistoryContext_ = ringCaptureRequestContext_();
        logs.forEach(row => ringHistoryView_.set(row.log_id,row));
        return {ok:true, logs, signature:ringMaintenanceLogsSignature_(logs), empty:!logs.length};
    }
    var inflightKey = JSON.stringify([key, id]);
    var context = ringCaptureRequestContext_();
    const preview=ringPreviewTicket_(ringMaintenancePreviewKind_(id),id?JSON.stringify([key,id]):key);
    var inflight = ringHistorySyncInflight_.get(inflightKey);
    if (!options?.force && inflight && ringRequestContextIsCurrent_(inflight.context) &&
        ringHistoryReads_.get(key) === inflight.request) return inflight.promise;
    var request = {};

    var job = (async function () {
        ringHistoryReads_.set(key, request);
        var fetched = await fetchMaintenanceHistoryFromGas(vin, id);
        if (!ringRequestContextIsCurrent_(context) || ringHistoryReads_.get(key) !== request)
            return { ok: false, error: 'STALE_SESSION', logs: [], empty: false };
        if (!fetched.ok) {
            // Keep the original transport/auth error so callers can retain a
            // still-valid preview on network failure, and revoke only on denial.
            const err = fetched.gasError || fetched.error;
            const accessDenied = ringPreviewAccessDenied_(err);
            if (ringPreviewDenied_(err)) await ringPreviewRevoke_(preview, true);
            // Explicit ACL/auth refusal: drop in-document rows so list fallbacks cannot repaint.
            // Ordinary network failures leave ringHistoryView_ / prior display intact.
            if (accessDenied) ringClearAuthorizedHistoryViewForVin_(key, id);
            return {
                ok: false,
                logs: [],
                signature: '0::0',
                error: fetched.error,
                gasError: fetched.gasError,
                empty: false,
                denied: !!accessDenied
            };
        }
        if (!await ringPreviewReplyCurrent_(preview))
            return {ok:false,error:'STALE_SESSION',logs:[],empty:false};
        const lease = await ringPreviewAuthorization_(preview, fetched.authorizedAt);
        if (!ringRequestContextIsCurrent_(context) || ringHistoryReads_.get(key) !== request)
            return { ok: false, error: 'STALE_SESSION', logs: [], empty: false };
        if (!lease || !ringPreviewValid_(lease, key))
            return {ok:false,error:'PREVIEW_EXPIRED',logs:[],empty:false};
        if (!ringRequestContextIsCurrent_(ringHistoryContext_)) ringHistoryView_.clear();
        ringHistoryContext_ = context;
        ringHistoryView_.forEach(function (row, rowId) {
            if (_normalize(row.vin) === key && (!id || String(rowId) === id)) ringHistoryView_.delete(rowId);
        });
        var logs = mapGasMaintenanceLogsToLocal_(fetched.logs).filter(function (row) {
            return _normalize(row.vin) === key && (!id || String(row.log_id) === id);
        });
        logs.forEach(function (row) { ringHistoryView_.set(row.log_id, row); });
        let previewSaved = false;
        if (id && !logs.length) void ringPreviewRevoke_(preview);
        else {
            const profile = getCurrentProfile();
            // List sync stores slim rows; detail (logId) keeps fuller display rows.
            const previewRows = id
                ? ringOwnMaintenancePreviewLogs_(logs, profile)
                : ringHistoryListSlimRows_(ringHistoryListPreviewEligibleRows_(logs, profile));
            if (previewRows.length) previewSaved = await ringPreviewSave_(lease, previewRows);
            else if (!id) {
                // A new authorized list can contain no rows eligible for preview.
                try {
                    sessionStorage.removeItem(lease.key.entry);
                    previewSaved = true;
                } catch (_) { /* optional storage */ }
            }
            if (!ringRequestContextIsCurrent_(context) || ringHistoryReads_.get(key) !== request ||
                !ringPreviewValid_(lease,key)) return {ok:false,error:'STALE_SESSION',logs:[],empty:false,previewSaved:false};
        }
        return {
            ok: true,
            lease,
            logs: logs,
            signature: ringMaintenanceLogsSignature_(logs),
            empty: !logs.length,
            previewSaved: !!previewSaved || (!id && !logs.length)
        };
    })();

    var entry = {context:context, request:request, promise:job};
    ringHistorySyncInflight_.set(inflightKey, entry);
    try {
        return await job;
    } finally {
        if (ringHistorySyncInflight_.get(inflightKey) === entry) ringHistorySyncInflight_.delete(inflightKey);
    }
}

/** 工場 VIN 履歴検索: 最終同期メタ（将来の課金カウント用フック含む） */
var RING_FACTORY_VIN_SYNC_META_KEY = "ring_factory_vin_sync_meta_v1";
var RING_FACTORY_VIN_SEARCH_FLASH_KEY = "ring_factory_vin_search_flash_v1";

function ringFactoryVinSearchCacheKey_(vin) {
    var n = _normalize(vin);
    return n ? "factory_history:" + n : "";
}

/** 整備履歴キャッシュ有無（日常点検 type は除外） */
function ringFactoryVinHasLocalMaintenanceCache_(vin) {
    if (!vin) return false;
    if (typeof getMaintenanceLogsByVin === "function") {
        return getMaintenanceLogsByVin(vin).length > 0;
    }
    var vinNorm = _normalize(vin);
    return readLogsArray().some(function (l) {
        return _normalize(l.vin) === vinNorm && isMaintenanceLogType(l);
    });
}

/**
 * 検索モード判定（将来: shouldCountAsBillableFetch で新規取得のみ課金カウント可能）
 * @returns {{ mode: 'cache_hit'|'cold_fetch', hadMaintenanceCache: boolean, shouldCountAsBillableFetch: boolean, vinNorm: string }}
 */
function ringFactoryVinSearchClassifyFetch_(vin) {
    var vinNorm = _normalize(vin);
    var hadCache = ringFactoryVinHasLocalMaintenanceCache_(vin);
    return {
        mode: hadCache ? "cache_hit" : "cold_fetch",
        hadMaintenanceCache: hadCache,
        shouldCountAsBillableFetch: !hadCache,
        vinNorm: vinNorm
    };
}

function ringFactoryVinSearchGetSyncMeta_(vin) {
    var n = _normalize(vin);
    if (!n) return null;
    var all = safeJsonParse(localStorage.getItem(RING_FACTORY_VIN_SYNC_META_KEY), {});
    return all[n] || null;
}

function ringFactoryVinSearchSetSyncMeta_(vin, ok) {
    var n = _normalize(vin);
    if (!n) return;
    var all = safeJsonParse(localStorage.getItem(RING_FACTORY_VIN_SYNC_META_KEY), {});
    all[n] = { syncedAt: Date.now(), ok: !!ok };
    try {
        localStorage.setItem(RING_FACTORY_VIN_SYNC_META_KEY, JSON.stringify(all));
    } catch (e) { /* ignore */ }
}

/** 最終同期表示（例: 2026-07-18 10:42） */
function ringFactoryVinSearchFormatSyncedAt_(ms) {
    if (!ms) return "";
    var d = new Date(ms);
    if (isNaN(d.getTime())) return "";
    var y = d.getFullYear();
    var mo = ("0" + (d.getMonth() + 1)).slice(-2);
    var da = ("0" + d.getDate()).slice(-2);
    var hh = ("0" + d.getHours()).slice(-2);
    var mm = ("0" + d.getMinutes()).slice(-2);
    return y + "-" + mo + "-" + da + " " + hh + ":" + mm;
}

function ringFactoryVinSearchSetFlash_(vin, type) {
    var n = _normalize(vin);
    if (!n || !type) return;
    try {
        sessionStorage.setItem(RING_FACTORY_VIN_SEARCH_FLASH_KEY, JSON.stringify({
            vinNorm: n,
            type: String(type),
            at: Date.now()
        }));
    } catch (e) { /* ignore */ }
}

/** 履歴画面表示時に一度だけ消費するフラッシュ（success / empty） */
function ringFactoryVinSearchConsumeFlash_(vin) {
    var n = _normalize(vin);
    if (!n) return null;
    try {
        var raw = sessionStorage.getItem(RING_FACTORY_VIN_SEARCH_FLASH_KEY);
        if (!raw) return null;
        var flash = safeJsonParse(raw, null);
        if (!flash || flash.vinNorm !== n) return null;
        sessionStorage.removeItem(RING_FACTORY_VIN_SEARCH_FLASH_KEY);
        return flash;
    } catch (e) {
        return null;
    }
}

/** 工場・事業者登録: 重複エラー文言（GAS とフロント共通） */
var RING_SHOP_REGISTER_ERR_EMAIL = 'このメールアドレスは既に登録されています。';
var RING_SHOP_REGISTER_ERR_CERT = 'この認証番号（または指定番号）は既に登録されています。';

function ringParseShopRegisterErrorMessage_(err) {
    var msg = String(err || '').trim();
    if (!msg) return '登録に失敗しました。';
    if (/メールアドレス.*既に登録/.test(msg)) return RING_SHOP_REGISTER_ERR_EMAIL;
    if (/認証番号.*指定番号.*既に登録/.test(msg)) return RING_SHOP_REGISTER_ERR_CERT;
    if (msg === 'このメールアドレスは既に登録されています') return RING_SHOP_REGISTER_ERR_EMAIL;
    return msg;
}

/**
 * 工場・事業者登録（GAS register_shop — 重複判定はサーバー側が正本）
 * @returns {Promise<{ ok: boolean, data?: object, error?: string }>}
 */
async function ringRegisterShop_(payload) {
    try {
        var json = await sendToGAS_Safe('register_shop', payload || {}, { silentToast: true });
        if (json && json.success === true) {
            return { ok: true, data: json };
        }
        return {
            ok: false,
            error: ringParseShopRegisterErrorMessage_(json && json.error)
        };
    } catch (eReg) {
        return {
            ok: false,
            error: ringParseShopRegisterErrorMessage_(eReg && eReg.message)
        };
    }
}

/**
 * 将来の課金用: 登録前に GAS へ送る payload を組み立て（shopId はサーバー発行のため送らない）
 */
function ringBuildShopRegisterPayload_(fields) {
    fields = fields || {};
    return {
        shopName: String(fields.shopName || '').trim(),
        loginEmail: String(fields.loginEmail || '').trim(),
        representativeName: String(fields.representativeName || '').trim(),
        shopType: fields.shopType === 'factory' ? 'factory' : 'dealer',
        businessType: String(fields.businessType || '').trim(),
        factoryType: String(fields.factoryType || '').trim(),
        factoryNumber: String(fields.factoryNumber || '').trim(),
        transportBureau: String(fields.transportBureau || '').trim(),
        address: String(fields.address || '').trim(),
        tel: String(fields.tel || '').trim(),
        password: String(fields.password || '')
    };
}

/**
 * 工場登録時の陸運支局＋番号を入力整形（重複判定は GAS register_shop が正本）
 */
function ringNormalizeShopRegisterCertFields_(opts) {
    opts = opts || {};
    var bureau = String(opts.transportBureau || '').trim();
    var num = String(opts.factoryNumberPart || opts.factoryNumber || '').trim();
    if (!bureau || !num) return { factoryNumber: '', transportBureau: bureau };
    return {
        transportBureau: bureau,
        factoryNumber: bureau + ' ' + num
    };
}

/**
 * 工場・事業者登録フォームから GAS register_shop を呼ぶ
 * @returns {Promise<{ ok: boolean, data?: object, error?: string }>}
 */
async function ringSubmitShopRegister_(fields) {
    fields = fields || {};
    var cert = ringNormalizeShopRegisterCertFields_({
        transportBureau: fields.transportBureau,
        factoryNumberPart: fields.factoryNumberPart
    });
    var payload = ringBuildShopRegisterPayload_({
        shopName: fields.shopName,
        loginEmail: fields.loginEmail,
        representativeName: fields.representativeName,
        shopType: fields.shopType,
        businessType: fields.businessType,
        factoryType: fields.factoryType,
        factoryNumber: fields.shopType === 'factory' ? cert.factoryNumber : '',
        transportBureau: fields.shopType === 'factory' ? cert.transportBureau : '',
        address: fields.address,
        tel: fields.tel,
        password: fields.password
    });
    return ringRegisterShop_(payload);
}

/** 会社区分ラベル（販売店 / 認証工場 / 指定工場） */
function ringGetShopDivisionLabel_(profile) {
    profile = profile || {};
    if (String(profile.shopType || '') === 'dealer') return '販売店';
    var ft = String(profile.factoryType || '').trim();
    if (ft === '認証') return '認証工場';
    if (ft === '指定') return '指定工場';
    if (String(profile.shopType || '') === 'factory') return '整備工場';
    return '—';
}

/** targetDivision: dealer | 認証 | 指定 */
function ringParseShopTypeChangeErrorMessage_(err) {
    var msg = String(err || '').trim();
    if (!msg) return '会社区分の変更に失敗しました。';
    if (/認証番号.*指定番号.*既に登録/.test(msg)) return 'この認証番号（または指定番号）は既に登録されています。';
    return msg;
}

/**
 * 会社区分変更（GAS update_shop_type）
 * @returns {Promise<{ ok: boolean, data?: object, error?: string }>}
 */
async function ringUpdateShopType_(payload) {
    try {
        var json = await sendToGAS_Safe('update_shop_type', payload || {}, { silentToast: true });
        if (json && json.success === true) {
            return { ok: true, data: json };
        }
        return {
            ok: false,
            error: ringParseShopTypeChangeErrorMessage_(json && json.error)
        };
    } catch (eUp) {
        return {
            ok: false,
            error: ringParseShopTypeChangeErrorMessage_(eUp && eUp.message)
        };
    }
}

/**
 * 会社区分変更後: 認証スロットを shop/business 間で移行（shop_id・token は維持）
 */
function ringApplyShopTypeChangeSession_(oldProfile, newProfile, authToken) {
    oldProfile = oldProfile || {};
    newProfile = newProfile || {};
    var token = String(authToken || ringResolveActiveAuthToken() || '').trim();
    var oldMode = ringClassifyProfile(oldProfile);
    var newMode = ringClassifyProfile(newProfile);
    var merged = Object.assign({}, oldProfile, newProfile);
    merged.shopId = merged.shopId || oldProfile.shopId || newProfile.shopId;
    if (oldMode !== newMode && token) {
        var oldSlot = ringReadAuthSlot(oldMode);
        if (!token && oldSlot && oldSlot.token) token = oldSlot.token;
        try {
            localStorage.removeItem(ringModeTokenKey(oldMode));
            localStorage.removeItem(ringModeMetaKey(oldMode));
        } catch (eClr) { /* ignore */ }
    }
    ringSaveAuthSlot(merged, token, { verifiedAt: new Date().toISOString() });
    if (typeof window !== 'undefined') {
        window.__ringSessionVerified = true;
    }
    return merged;
}

/**
 * 工場・事業者: 自店7日以内ログを SSOT 同期
 * @returns {Promise<{ ok: boolean, signature: string }>}
 */
async function syncShopMaintenanceLogsForEdit(shopId) {
    var sid = String(shopId || "").trim();
    if (!sid || sid !== String(getCurrentProfile()?.shopId || '')) return { ok: false, signature: "0::0" };

    var context = ringCaptureRequestContext_();
    var read = ++ringShopEditHistoryRead_;
    var fetched = await fetchShopMaintenanceHistoryFromGas({ silentToast: true });
    if (!ringRequestContextIsCurrent_(context) || read !== ringShopEditHistoryRead_) return { ok: false, error: "STALE_SESSION" };
    ringShopEditHistorySnapshot_ = null;
    if (!fetched.ok) return { ok: false, error: fetched.error, signature: '0::0' };
    var serverLogs = mapGasMaintenanceLogsToLocal_(fetched.logs).filter(function (row) { return row.shopId === sid; });
    ringShopEditHistorySnapshot_ = {context:context, shopId:sid, logs:serverLogs};
    return { ok: true, signature: ringMaintenanceLogsSignature_(serverLogs) };
}

function ringGetShopEditHistory_(shopId) {
    var snapshot = ringShopEditHistorySnapshot_;
    return snapshot && snapshot.shopId === shopId && ringRequestContextIsCurrent_(snapshot.context) ? snapshot.logs : [];
}

/**
 * History_Events 上で整備ログを物理削除
 */
async function deleteMaintenanceLogOnServer(logId) {
    return await sendToGAS_Safe("delete_log", { logId: String(logId || "").trim() });
}

/**
 * History_Events 上で整備ログを更新（VIN / 部品 / メモ / 数量）
 */
async function updateMaintenanceLogOnServer(payload) {
    return await sendToGAS_Safe("update_log", payload || {});
}

/** 整備履歴マージ用ユニークキー（log_id 優先、なければ日付+区分+店舗） */
function maintenanceLogMergeKeyOf_(item) {
    const k = String(item.log_id || item.logId || "").trim();
    if (k) return "id:" + k;
    return "fallback:" + _normalize(item.vin) + ":" + String(item.date || "") + ":" +
        String(item.title || "") + ":" + String(item.shopId || "");
}

/**
 * C-04: ローカル inspections とサーバ履歴を log_id で重複排除マージ
 */
function mergeInspectionHistoryLocalAndServer(localList, serverList) {
    const map = new Map();
    function keyOf(item) {
        const k = String(item.log_id || item.logId || "");
        if (k) return "id:" + k;
        return "fallback:" + String(item.createdAt || "") + ":" + String(item.date || "");
    }
    (localList || []).forEach((item) => {
        map.set(keyOf(item), item);
    });
    (serverList || []).forEach((item) => {
        const k = keyOf(item);
        if (k.startsWith("fallback:")) return;
        const copy = Object.assign({}, item, {_fromServer:true});
        const local = map.get(k);
        // Older server rows omitted checks. Keep the authenticated author's local detail.
        if (local) for (const field of ['checks','userChecks']) if (!copy[field] && local[field]) copy[field] = local[field];
        map.set(k, copy);
    });
    return Array.from(map.values());
}

/**
 * 工場・事業者プロフィールか
 */
function ringIsBizProfile_(profile) {
    if (!profile) return false;
    var role = String(profile.shopType || profile.role || '');
    return role === 'factory' || role === 'dealer';
}

/** 事業者: 管理車両・代車の編集可否（master 常に可。F列未設定時は role=staff のみ可＝レガシー） */
function ringCanEditManagedVehicles_(profile) {
    if (!profile || !ringIsBizProfile_(profile)) return true;
    var role = String(profile.role || '').trim().toLowerCase();
    if (role === 'master') return true;
    if (role === 'inspector' || role === 'viewer') return false;
    if (profile.canEditManagedVehicles === true) return true;
    if (profile.canEditManagedVehicles === false) return false;
    return role === 'staff';
}

/** 現プロフィールの所有者に一致するローカル車両行（VINのみで先頭一致しない） */
function ringFindLocalVehicleIndexByOwner_(list, vin, profile) {
    list = list || ringStoredVehicles_();
    var vinNorm = _normalize(vin);
    if (!vinNorm || !profile) return -1;
    for (var idx = 0; idx < list.length; idx++) {
        if (_normalize(list[idx].vin) !== vinNorm) continue;
        if (ringIsMyVehicleRecord_(list[idx], profile)) return idx;
    }
    return -1;
}

/** profile 必須の車両行インデックス（欠落時は VIN-only フォールバックしない） */
function ringFindLocalVehicleIndexForProfile_(list, vin, profile) {
    if (!profile) return -1;
    return ringFindLocalVehicleIndexByOwner_(list, vin, profile);
}

function ringFindLocalVehicleByOwner_(vin, profile, includeUnconfirmed) {
    var list = includeUnconfirmed ? ringStoredVehicles_() : loadVehicles();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    return i >= 0 ? list[i] : null;
}

function ringGetVehicleSaveRev_(car) {
    var n = parseInt(car && car.vehicleSaveRev, 10);
    return isNaN(n) || n < 0 ? 0 : n;
}

function ringNextVehicleSaveRev_(car) {
    return ringGetVehicleSaveRev_(car) + 1;
}

function ringGetVehicleSyncedRev_(car) {
    var n = parseInt(car && car.vehicleSyncedRev, 10);
    return isNaN(n) || n < 0 ? 0 : n;
}

var RING_RETRY_MAX_ATTEMPTS = 5;
var DB_RETRY_QUEUE_TOMBSTONES = 'ring_retry_queue_tombstones_v1';
var __ringRetryFlushVoidItemIds = null;

function ringLoadRetryQueueTombstones_() {
    return safeJsonParse(localStorage.getItem(DB_RETRY_QUEUE_TOMBSTONES), {});
}

function ringIsRetryQueueItemTombstoned_(itemId) {
    if (!itemId) return false;
    if (__ringRetryFlushVoidItemIds && __ringRetryFlushVoidItemIds[String(itemId)]) return true;
    var map = ringLoadRetryQueueTombstones_();
    return !!map[String(itemId)];
}

function ringRetryQueuePushOrKeep_(remaining, item) {
    remaining.push(item);
}

function ringRetryQueueRecordFailure_(item) {
    item.retryCount = (item.retryCount || 0) + 1;
    if (item.retryCount >= RING_RETRY_MAX_ATTEMPTS) {
        item.retryStopped = true;
        item.retryStoppedAt = new Date().toISOString();
    }
}

function ringIsGasVehicleHardDenyError_(msg) {
    return /VEHICLE_ACCESS_DENIED|MANAGED_VEHICLE_EDIT_DENIED|VEHICLE_IN_TRASH/i.test(String(msg || ''));
}

/** Vehicles T列 serverRev（GAS62）。旧 GAS 応答など数値でないものは null */
function ringParseServerRev_(v) {
    if (typeof v === 'number') return (isFinite(v) && v >= 0) ? Math.floor(v) : null;
    var s = String(v == null ? '' : v).trim();
    return /^\d+$/.test(s) ? parseInt(s, 10) : null;
}

/** serverRev は増える一方なので、古い応答で巻き戻さない */
function ringAdvanceVehicleServerRev_(car, rev) {
    var next = ringParseServerRev_(rev);
    if (!car || next == null) return false;
    var cur = ringParseServerRev_(car.serverRev);
    if (cur != null && cur >= next) return false;
    car.serverRev = next;
    return true;
}

/**
 * 端末が最後に確認したサーバー世代。未取得の車両は 0（= 旧データ行のみ上書き可）として送り、
 * 新 GAS 導入後に他端末・整備記録で更新された行を古い内容で上書きしない。
 */
function ringVehicleBaseServerRevForPayload_(car) {
    var rev = ringParseServerRev_(car && car.serverRev);
    return rev == null ? 0 : rev;
}

function ringIsGasVehicleConflictError_(msg) {
    return /VEHICLE_CONFLICT|VEHICLE_BASE_REV_REQUIRED/.test(String(msg || ''));
}

/** 同じ内容を何度送っても結果が変わらない GAS エラー（自動再送しない） */
function ringIsGasPermanentRetryError_(msg) {
    return /LOG_CREATE_ROLE_DENIED|LOG_ID_CONFLICT|DAILY_INSPECTION_LOG_ID_CONFLICT|LOG_ACCESS_DENIED|LOG_EDIT_ROLE_DENIED|LOG_LOCK_EXPIRED|LOG_DATE_REQUIRED|LOG_DATE_OUT_OF_RANGE|LOG_ID_REQUIRED|VIN_MISMATCH|VIN_REQUIRED|INSPECTION_DATE_REQUIRED|INSPECTION_ROLE_DENIED|INSPECTION_EDIT_TODAY_ONLY|AUTH_REQUIRED|MANAGED_VEHICLE_EDIT_DENIED/.test(String(msg || ''));
}

/** 端末に未送信の車両登録・更新が残っている（VEHICLE_NOT_REGISTERED が一時的な可能性） */
function ringVehicleOwnerHasQueuedVehicleWrite_(vin, profile) {
    var vinNorm = _normalize(vin);
    if (!vinNorm) return false;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var q = ringRetryQueueRead_();
    if (!Array.isArray(q)) return false;
    return q.some(function (item) {
        if (!item || item.cancelledAt || (item.action !== 'vehicle' && item.action !== 'update_vehicle')) return false;
        if (item.payload && item.payload.nicknameOnly) return false;
        if (_normalize(item.payload && item.payload.vin) !== vinNorm) return false;
        return !profile || typeof ringRetryQueueItemMayFlush_ !== 'function' ||
            ringRetryQueueItemMayFlush_(item, profile);
    });
}

/**
 * 再送失敗の分類。
 * @returns {'conflict'|'permanent'|'retry'}
 */
function ringClassifyRetryQueueGasError_(item, msg, profile) {
    msg = String(msg || '');
    var action = item && item.action;
    if (ringIsHistoryVisibilityAction_(action) &&
        /^(HISTORY_VISIBILITY_(REVISION_REQUIRED|CONFLICT|COLUMNS_UNAVAILABLE|PHOTO_PROTECTION_FAILED)|HISTORY_SELECTION_CHANGED|OWNER_PLATFORM_INACTIVE|AUTH_(EXPIRED|REQUIRED)|UNKNOWN_ACTION)$/.test(msg)) return 'permanent';
    var isVehicleWrite = (action === 'vehicle' || action === 'update_vehicle') &&
        !(item.payload && item.payload.nicknameOnly);
    if (action === 'log' && /OWNER_PERIOD_CHANGED/.test(msg)) return 'owner_period';
    if (isVehicleWrite && ringIsGasVehicleConflictError_(msg)) return 'conflict';
    if (/VEHICLE_NOT_REGISTERED/.test(msg)) {
        return ringVehicleOwnerHasQueuedVehicleWrite_(item && item.payload && item.payload.vin, profile)
            ? 'retry'
            : 'permanent';
    }
    if (ringIsGasPermanentRetryError_(msg)) return 'permanent';
    return 'retry';
}

/** 自動再送を止め、利用者の判断（再送・破棄・競合解決）を待つ。キューからは消さない */
function ringRetryQueueMarkBlocked_(item, code, kind) {
    delete item.blockedReason;
    if (code === 'PLATE_CLOUD_UNCONFIRMED') {
        item.retryCount = (item.retryCount || 0) + 1;
    }
    item.retryStopped = true;
    item.retryStoppedAt = new Date().toISOString();
    item.blockedKind = kind;
    item.blockedError = String(code || '');
}

function ringRetryQueueItemIsBlocked_(item) {
    return !!(item && item.blockedKind);
}

/** 日本時間の本日（YYYY-MM-DD）。日常点検の当日判定に用いる */
function ringTodayIsoJst_() {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
        }).format(new Date());
    } catch (eJstFmt) {
        var t = new Date();
        var offset = t.getTimezoneOffset() * 60000;
        return new Date(t.getTime() - offset).toISOString().split('T')[0];
    }
}

/** Fleet 車両と工場以外の店舗の新規点検は JST 当日のみ。GAS は車両台帳を別途照合する。 */
function ringManagedShopDailyInspectionCreateOnlyToday_(vin) {
    var p = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!p?.shopId) return false;
    const car = ringFindLocalVehicleByOwner_(vin, p);
    return p.shopType !== 'factory' || ringIsFleetVehicleCategory_(car?.vehicleCategory);
}

function ringShopInspectionDateIsValid_(vin, date) {
    const today = ringTodayIsoJst_();
    if (ringManagedShopDailyInspectionCreateOnlyToday_(vin)) return date === today;
    const start = new Date(today + 'T00:00:00Z');
    start.setUTCDate(start.getUTCDate() - 14);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= start.toISOString().slice(0, 10) && date <= today;
}

function ringRegistrationDenialCode_(code) {
    return /^(OWNER_CLAIM_REQUIRED|VEHICLE_ACCESS_DENIED|MANAGED_VEHICLE_EDIT_DENIED|VEHICLE_IN_TRASH|LIMIT_REACHED|OWNER_CHANGED|CLAIM_TOKEN_[A-Z_]+)$/.test(String(code || ''));
}

function ringRetryQueueItemIsRegistrationSuppressed_(item) {
    return item?.action === 'vehicle' && ringRegistrationDenialCode_(item.serverRegistrationDenial);
}

function ringRetryQueueLegacyRegistrationNeedsReview_(item) {
    return item?.action === 'vehicle' && !ringRetryQueueItemIsRegistrationSuppressed_(item) &&
        (item.registrationDenied === true ||
         (item.blockedKind === 'permanent' && ringRegistrationDenialCode_(item.blockedError)));
}

function ringRetryQueueItemCanRelease_(item) {
    return !!item?.blockedKind && !item.cancelledAt && !item.correctionPending && !ringRetryQueueItemIsRegistrationSuppressed_(item) &&
        !ringRetryQueueLegacyRegistrationNeedsReview_(item) &&
        !['INSPECTION_DATE_REVIEW_REQUIRED','DUPLICATE_NOT_SELECTED','DUPLICATE_CHOICE_REQUIRED'].includes(item.blockedError) &&
        ['review','retry'].includes(item.blockedKind);
}

function ringIsPriorDayInspectionHold_(item) {
    return item?.action === 'save_inspection' &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.payload?.date || '') && item.payload.date < ringTodayIsoJst_() &&
        ['INSPECTION_DATE_REVIEW_REQUIRED','LOG_DATE_OUT_OF_RANGE'].includes(item.blockedError);
}

function ringRetryDuplicateGroups_(queue, profile) {
    // Only compare records with the same principal and operation type. A shared
    // VIN/date alone says nothing about whether two jobs were the same job.
    const keys = new Map();
    const groups = new Map();
    for (const item of queue) {
        if (item.cancelledAt || item.correctionPending || !ringRetryQueueItemMayFlush_(item, profile) || ringRetryQueueItemIsRegistrationSuppressed_(item) ||
            ringRetryQueueLegacyRegistrationNeedsReview_(item) || item.blockedError === 'DUPLICATE_NOT_SELECTED') continue;
        const p = item.payload;
        if (!p || !['log','save_inspection','vehicle','update_vehicle','update_daily_inspection','update_log','correct_log'].includes(item.action)) continue;
        const scope = JSON.stringify([item.action,ringRetryQueueStoredMode_(item),item.queueOwnerUserId,item.queueOwnerShopId,item.dailyStaffId,_normalize(p.vin)]);
        const id = String(p.log_id || p.clientRequestId || '');
        const content = JSON.stringify(p, (key,value) => ['log_id','logId','clientRequestId','ownerResend'].includes(key) ? undefined : value);
        const related = [];
        if (id && !['update_daily_inspection','update_log'].includes(item.action)) related.push('operation:' + id);
        if (p.createdAt && id && ['log','save_inspection'].includes(item.action)) {
            related.push('input:' + ringFleetCacheDigest_(content));
        }
        let group = {items:new Set([item]), edges:[]};
        for (const relation of related) {
            const key = scope + relation;
            const previous = keys.get(key);
            group.edges.push(key);
            if (!previous || previous === group) continue;
            for (const other of previous.items) group.items.add(other);
            group.edges.push(...previous.edges);
        }
        for (const key of group.edges) keys.set(key,group);
    }
    for (const group of new Set(keys.values())) {
        const items = [...group.items];
        if (items.length < 2 || new Set(items.map(item => JSON.stringify(item.payload))).size < 2) continue;
        for (const item of items) groups.set(ringResolveQueueItemId_(item),items);
    }
    return groups;
}

function ringRetryQueueCanSelect_(item, group) {
    if (!item || item.cancelledAt || item.correctionPending || ringRetryQueueItemIsRegistrationSuppressed_(item) ||
        ringRetryQueueLegacyRegistrationNeedsReview_(item) || item.blockedError === 'DUPLICATE_NOT_SELECTED') return false;
    // A conflict with a record already on the server needs the existing
    // conflict recovery path. Selecting a row cannot override it.
    if (/(?:_ID_CONFLICT|VEHICLE_CONFLICT|ROLE_DENIED|ACCESS_DENIED)/.test(item.blockedError || '') ||
        item.blockedKind === 'permanent') return false;
    if (group?.some(candidate => candidate.duplicateChoiceId && candidate.duplicateChoiceId !== ringResolveQueueItemId_(item))) return false;
    return Boolean(group) || ringRetryQueueItemCanRelease_(item);
}

function ringRetryGroupVersion_(items) {
    return JSON.stringify((items || []).map(item => ringFleetCacheDigest_(ringRetrySelectionVersion_(item))).sort());
}

function ringRetrySelectionVersion_(item) {
    if (!item) return '';
    return JSON.stringify([ringResolveQueueItemId_(item), item.action, item.payload, item.queueOwnerMode,
        item.queueOwnerUserId, item.queueOwnerShopId, item.dailyStaffId, item.duplicateResolution]);
}

function ringRetryCancelAllowed_(item) {
    if (!item || item.correctionPending || item.deliveryState === 'unknown') return false;
    return ['unsent','rejected'].includes(item.deliveryState) || ringRetryQueueItemIsRegistrationSuppressed_(item);
}

function ringRetryCancellationRequiresServer_(item, verifiedCancel = false) {
    if (!item || item.cancelledAt || item.correctionPending && !verifiedCancel ||
        !['save_inspection','log'].includes(item.action)) return false;
    const knownUnsent = ringRetryCancelAllowed_(item) || verifiedCancel && ['unsent','rejected'].includes(item.deliveryState);
    const winnerId = item.duplicateResolution?.serverLogId;
    return !knownUnsent || !!item.duplicateResolution && (!winnerId || winnerId === item.payload?.log_id);
}

function ringRetryRegistrationRequest_(item, verifiedCancel = false) {
    if (!ringRetryCancellationRequiresServer_(item,verifiedCancel) || !item.payload?.vin ||
        typeof item.payload.log_id !== 'string' || !/^[A-Za-z0-9_.:+-]{1,160}$/.test(item.payload.log_id)) return null;
    return {kind:item.action,vin:item.payload.vin,log_id:item.payload.log_id};
}

function ringRetryCanRequestCancellation_(item) {
    return ringRetryCancellationRequiresServer_(item) ? !!ringRetryRegistrationRequest_(item) : ringRetryCancelAllowed_(item);
}

function ringRecordRegistrationDenial_(item, code) {
    item.serverRegistrationDenial = code;
    ringRetryQueueMarkBlocked_(item, code, 'permanent');
}

function ringRetryQueueItemCountsAsPending_(item, profile) {
    if (!item || !profile || item.cancelledAt) return false;
    if (item.correctionPending && !(item.maintenanceAwaitingReceiptUntil > 0 &&
        item.maintenanceAwaitingReceiptUntil <= Date.now())) return false;
    if (typeof ringRetryQueueItemMayFlush_ !== 'function' || !ringRetryQueueItemMayFlush_(item, profile)) return false;
    if ((item.blockedKind && !ringIsPriorDayInspectionHold_(item)) || ringRetryQueueLegacyRegistrationNeedsReview_(item)) return false;
    if (ringRetryQueueItemIsRegistrationSuppressed_(item, profile)) return false;
    return true;
}

/** 利用者向けメッセージ（null = 汎用メッセージに任せる） */
function ringGasPermanentErrorMessage_(code) {
    var c = String(code || '');
    if (c === 'HISTORY_VISIBILITY_CONFLICT') return '別の操作で公開設定が変更されました。最新の履歴を開き直してください。';
    if (c === 'HISTORY_SELECTION_CHANGED') return '変更対象または権限が変わりました。最新の履歴を開き直してください。';
    if (c === 'HISTORY_VISIBILITY_PHOTO_PROTECTION_FAILED') return '添付写真の公開リンクを保護できなかったため、非公開に変更できませんでした。';
    if (c === 'HISTORY_VISIBILITY_WRITE_UNCONFIRMED') return '公開設定の保存結果を確認中です。同じ受付番号で再確認します。';
    if (c === 'QUEUE_LOCK_REQUIRED') return 'このブラウザでは公開設定を安全に保存できません。';
    if (c === 'HISTORY_VISIBILITY_COLUMNS_UNAVAILABLE' || c === 'HISTORY_VISIBILITY_REVISION_REQUIRED' ||
        c === 'HISTORY_VISIBILITY_SERVER_UPGRADE_REQUIRED') return '公開設定を安全に保存できるサーバーに更新してください。';
    if (c === 'INSPECTION_DATE_REVIEW_REQUIRED') return '点検日は過去日です。入力内容を保持しています。店舗で確認してください。';
    if (c === 'INSPECTION_SERVER_UPGRADE_REQUIRED') return '点検を送信できるサーバーに更新されるまで、この端末で内容を保持します。';
    if (c === 'DEFERRED_SERVER_UPGRADE_REQUIRED') return '再送に対応するサーバーに更新されるまで、この端末で内容を保持します。';
    if (c === 'DUPLICATE_CHOICE_REQUIRED') return '同じ操作の可能性がある記録です。保存する内容を選択してください。';
    if (c === 'DUPLICATE_NOT_SELECTED') return '別の候補が保存されたため、この候補は端末に保持しています。';
    if (c === 'RETRY_LEGACY_REVIEW_REQUIRED') return '旧画面から追加されたデータです。保存済みか確認してから再送してください。';
    if (c === 'RETRY_REVIEW_REQUIRED') return '保存状態を確認できない変更を保持しています。車両の内容を確認して再保存してください';
    if (/DAILY_INSPECTION_LOG_ID_CONFLICT/.test(c)) return '同じ記録番号の別の日常点検がサーバーにあるため保存できませんでした';
    if (/OWNER_PERIOD_CHANGED/.test(c)) return 'オーナーが交代したため送信を保留しました。入力内容は端末に残っています。';
    if (/LOG_ID_CONFLICT/.test(c)) return '同じ記録番号の別の整備記録がサーバーにあるため保存できませんでした';
    if (/LOG_CREATE_ROLE_DENIED/.test(c)) return 'この権限では整備記録を登録できません（店舗の管理者・スタッフのみ登録できます）';
    if (/VEHICLE_NOT_REGISTERED/.test(c)) return 'この車両がサーバーに登録されていないため保存できませんでした。先に車両を登録してください';
    if (/LOG_DATE_OUT_OF_RANGE/.test(c)) return '作業日が受付できる範囲外のため保存できませんでした';
    if (/LOG_DATE_REQUIRED/.test(c)) return '作業日がサーバーで受理されませんでした';
    if (/INSPECTION_DATE_REQUIRED/.test(c)) return '点検日がサーバーで受理されませんでした';
    if (/INSPECTION_ROLE_DENIED/.test(c)) return 'この権限では日常点検を登録できません';
    if (/INSPECTION_EDIT_TODAY_ONLY/.test(c)) return '日常点検の修正は当日のみ可能です';
    if (/LOG_ACCESS_DENIED|LOG_EDIT_ROLE_DENIED/.test(c)) return 'この記録を保存する権限がありません';
    if (/LOG_LOCK_EXPIRED/.test(c)) return '修正できる期間を過ぎているため保存できませんでした';
    if (/VIN_MISMATCH/.test(c)) return '車台番号が元の記録と一致しないため保存できませんでした';
    if (/VIN_REQUIRED/.test(c)) return '車台番号（VIN）がサーバーで受理されませんでした';
    if (/VEHICLE_CONFLICT|VEHICLE_BASE_REV_REQUIRED/.test(c)) return '他の端末で先に更新されたため保存を保留しています';
    return null;
}

function ringVehicleHasPendingServerSync_(car) {
    if (!car) return false;
    if (car.nicknamePendingCloud === true) return true;
    if (car.plateSuffixPendingCloud === true) return true;
    return ringGetVehicleSaveRev_(car) > ringGetVehicleSyncedRev_(car);
}

function ringGenerateQueueItemId_() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return 'qi-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

/** 整備履歴 log_id（同一ミリ秒の衝突を避ける。再送時は既存 log_id を渡す） */
function ringGenerateMaintenanceLogId_() {
    return 'LOG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

function ringResolveQueueItemId_(item) {
    if (!item) return '';
    if (item.queueItemId) return String(item.queueItemId);
    return 'legacy:' + String(item.key || 'k') + ':' + String(item.queuedAt || '') + ':' + String(item.retryCount || 0);
}

/** 現ログイン所有者のキュー行のみ queueItemId を付与（他アカウント行は不変） */
function ringEnsureQueueItemId_(item, profile) {
    if (!item || item.queueItemId) return item;
    if (profile && typeof ringRetryQueueItemMayFlush_ === 'function' &&
        !ringRetryQueueItemMayFlush_(item, profile)) {
        return item;
    }
    item.queueItemId = ringResolveQueueItemId_(item);
    return item;
}

function ringRetryQueueItemIsForeign_(item, profile) {
    if (!item || !profile || typeof ringRetryQueueItemMayFlush_ !== 'function') return false;
    return !ringRetryQueueItemMayFlush_(item, profile);
}

/** flush 完了後: 送信成功した itemId のみ除外し、同一 key の新規行も保持 */
function ringFinalizeRetryQueueAfterFlush_(remaining, queueAtStart, completedItemIds, profile) {
    const snapshot = new Map(queueAtStart.filter(Boolean).map(item => [ringResolveQueueItemId_(item), item]));
    const results = new Map(remaining.filter(Boolean).map(item => [ringResolveQueueItemId_(item), item]));
    const out = [];
    for (const live of ringRetryQueueRead_()) {
        const id = ringResolveQueueItemId_(live);
        if (!snapshot.has(id) || JSON.stringify(snapshot.get(id)) !== JSON.stringify(live)) {
            out.push(live);
            continue;
        }
        if (!completedItemIds[id]) out.push(results.get(id) || live);
    }
    return out;
}

function ringSnapshotProfileForFlush_(profile) {
    if (!profile) return null;
    return {
        shopId: String(profile.shopId || ''),
        userId: String(profile.userId || ''),
        shopType: String(profile.shopType || ''),
        role: String(profile.role || '')
    };
}

function ringProfileFromFlushSnapshot_(snap) {
    if (!snap) return null;
    return {
        shopId: snap.shopId,
        userId: snap.userId,
        shopType: snap.shopType,
        role: snap.role
    };
}

/** 再送応答反映: 送信開始時の所有者と現ログインが一致するときのみ */
function ringRetryResponseApplyAllowed_(ownerSnap) {
    if (!ownerSnap || !ownerSnap.item) return false;
    var cur = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!cur) return false;
    var pseudoItem = {
        queueOwnerShopId: ownerSnap.item.shopId,
        queueOwnerUserId: ownerSnap.item.userId,
        queueOwnerMode: ownerSnap.item.mode,
        queueOwnerAccountKind: ownerSnap.item.accountKind,
        maintenanceActorUserId: ownerSnap.item.maintenanceActorUserId
    };
    if (typeof ringRetryQueueItemMayFlush_ === 'function' && !ringRetryQueueItemMayFlush_(pseudoItem, cur)) {
        return false;
    }
    if (ownerSnap.profile) {
        if (String(cur.shopId || '') !== String(ownerSnap.profile.shopId || '')) return false;
        if (String(cur.userId || '') !== String(ownerSnap.profile.userId || '')) return false;
    }
    return true;
}

function ringRetryQueueOwnerSnapshotFromItem_(item) {
    item = item || {};
    return {
        shopId: String(item.queueOwnerShopId || ''),
        userId: String(item.queueOwnerUserId || ''),
        mode: String(item.queueOwnerMode || ''),
        accountKind: String(item.queueOwnerAccountKind || ''),
        maintenanceActorUserId: item.maintenanceActorUserId
    };
}

/** 一覧用: ニックネーム等のクラウド未同期 */
function ringVehicleCloudUnsyncPending_(car, profile, pendingQueue) {
    if (!car) return false;
    if (car.nicknamePendingCloud === true) return true;
    var vinNorm = _normalize(car.vin);
    if (!vinNorm) return false;
    var q = pendingQueue || ringRetryQueueRead_();
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    for (var qi = 0; qi < q.length; qi++) {
        var item = q[qi];
        if (item.action !== 'vehicle' && item.action !== 'update_vehicle') continue;
        if (_normalize(item.payload && item.payload.vin) !== vinNorm) continue;
        if (typeof ringRetryQueueItemMayFlush_ === 'function' && profile &&
            !ringRetryQueueItemMayFlush_(item, profile)) {
            continue;
        }
        return true;
    }
    return false;
}

/**
 * 一般ユーザーのローカル専用ニックネーム（レガシー: model に保存されていた値を1回だけ引き継ぐ）
 */
function ringResolveLocalVehicleNickname_(prev, myUserId) {
    prev = prev || {};
    var nick = String(prev.nickname || '').trim();
    if (nick) return nick;
    var uid = String(myUserId || '').trim();
    if (!uid) return '';
    var owner = String(prev.userId || prev.ownerId || '').trim();
    if (owner !== uid) return '';
    return String(prev.model || '').trim();
}

/**
 * ニックネーム文字列の正規化（クラウド保存対象外のプレースホルダを除外）
 */
function ringNormalizeVehicleNicknameValue_(s) {
    var t = String(s != null ? s : '').trim();
    if (!t || t === '名称未設定') return '';
    return t;
}

/**
 * get_vehicles マージ後の nickname / nicknameCloud / nicknamePendingCloud
 */
function ringApplyMergedNicknameState_(prev, serverLoc, opts) {
    prev = prev || {};
    serverLoc = serverLoc || {};
    opts = opts || {};
    var isBiz = !!opts.isBiz;
    var myUserId = String(opts.userId || '').trim();
    var serverHasNickKey = serverLoc.nicknameServerKeyPresent === true;
    var serverCloud = serverHasNickKey
        ? ringNormalizeVehicleNicknameValue_(serverLoc.nickname)
        : ringNormalizeVehicleNicknameValue_(
            serverLoc.nicknameCloud != null ? serverLoc.nicknameCloud : serverLoc.nickname
        );
    var prevNick = ringNormalizeVehicleNicknameValue_(prev.nickname);
    var prevCloud = ringNormalizeVehicleNicknameValue_(prev.nicknameCloud);
    if (prev.nicknamePendingCloud === true) {
        return {
            nickname: prevNick,
            nicknameCloud: prevCloud,
            nicknamePendingCloud: true
        };
    }
    if (serverHasNickKey) {
        return {
            nickname: serverCloud,
            nicknameCloud: serverCloud,
            nicknamePendingCloud: false
        };
    }
    if (serverCloud !== '') {
        return {
            nickname: serverCloud,
            nicknameCloud: serverCloud,
            nicknamePendingCloud: false
        };
    }
    var localNick = prevNick;
    if (!isBiz && !localNick) {
        localNick = ringNormalizeVehicleNicknameValue_(ringResolveLocalVehicleNickname_(prev, myUserId));
    }
    return {
        nickname: localNick,
        nicknameCloud: '',
        nicknamePendingCloud: false
    };
}

/** get_vehicles 1行が現アカウントの車両か（GAS フィルタのクライアント側確認） */
function ringServerVehicleRowMatchesProfile_(row, profile) {
    if (!row || !profile) return false;
    if (ringIsBizProfile_(profile)) {
        var shopId = String(profile.shopId || '').trim();
        return shopId && String(row.shopId || '').trim() === shopId;
    }
    var uid = String(profile.userId || '').trim();
    return uid && !String(row.shopId || '').trim() && String(row.userId || '').trim() === uid;
}

/**
 * マイカー一覧などの表示名（nickname → 事業者M列 model → vehicleName）
 */
function ringVehicleDisplayName_(car) {
    if (!car) return '未設定';
    var nick = ringNormalizeVehicleNicknameValue_(car.nickname);
    if (nick) return nick;
    var model = String(car.model || '').trim();
    if (model) return model;
    var vn = String(car.vehicleName || '').trim();
    if (vn) return vn;
    return '未設定';
}

/**
 * GAS 送信用ペイロード（nickname → S列。M列 model は送信しない）
 */
function ringBuildVehicleGasPayload_(merged, profile) {
    var payload = Object.assign({}, merged);
    delete payload.lastMaint;
    delete payload.registrationConfirmed;
    delete payload.registrationUnconfirmed;
    delete payload.inspectMonths;
    delete payload.legalInspection;
    delete payload.shakenProjectionPending;
    delete payload.shakenProjectionReview;
    delete payload.shopName;
    delete payload.shopType;
    delete payload.ownerId;
    delete payload.bodyShape;
    delete payload.updatedAt;
    delete payload.nicknameCloud;
    delete payload.nicknamePendingCloud;
    delete payload.nicknameRev;
    delete payload.nicknameBase;
    delete payload.vehicleSaveRev;
    delete payload.vehicleSyncedRev;
    delete payload.nicknameServerKeyPresent;
    delete payload.serverRev;
    delete payload.vehicleConflict;
    delete payload.nicknameConflict;
    delete payload.serverBase;
    delete payload.plateKana;
    delete payload.plateSuffix;
    delete payload.plateSuffixCloud;
    delete payload.plateSuffixPendingCloud;
    delete payload.plateSuffixServerKeyPresent;
    delete payload.plateSuffixSaveRev;
    if (typeof merged.fleetOwnerConfirmed === 'boolean') {
        payload.fleetOwnerConfirmed = merged.fleetOwnerConfirmed;
    }
    if (typeof merged.ownerConfirmed === 'boolean') {
        payload.ownerConfirmed = merged.ownerConfirmed;
    }
    if (Object.prototype.hasOwnProperty.call(merged, 'nickname')) {
        payload.nickname = ringNormalizeVehicleNicknameValue_(merged.nickname);
    }
    if (merged.plateSuffixPendingCloud === true &&
        typeof ringIsFleetVehicleCategory_ === 'function' &&
        ringIsFleetVehicleCategory_(merged.vehicleCategory)) {
        payload.plateSuffix = normalizePlateSuffixInput_(merged.plateSuffix);
        payload.plateSuffixSaveRev = ringEffectiveVehiclePlateSuffixSaveRev_(merged);
    }
    delete payload.model;
    payload.baseServerRev = ringVehicleBaseServerRevForPayload_(merged);
    return payload;
}

function ringVehicleGasPayloadIncludesPlate_(payload) {
    return !!(payload && Object.prototype.hasOwnProperty.call(payload, 'plateSuffix') &&
        !payload.plateSuffixOnly);
}

/** success:false + queued:true はオフライン保存成功扱い（ナンバー追従可） */
function ringVehicleSaveAllowsPlateFollowUp_(res) {
    if (!res) return false;
    if (res.queued === true) return true;
    return res.success !== false;
}

function ringVehicleGasPayloadIncludesNickname_(payload) {
    return !!(payload && Object.prototype.hasOwnProperty.call(payload, 'nickname'));
}

/** GAS 応答に nickname が含まれるときのみ nicknameCloud を確定（旧 GAS 互換） */
function ringPersistVehicleNicknameAfterGas_(vin, gasResult, payloadHadNickname, profile, opts) {
    if (!payloadHadNickname) return;
    opts = opts || {};
    var vinNorm = _normalize(vin);
    if (!vinNorm) return;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexForProfile_(list, vinNorm, profile);
    if (i < 0) return;
    var car = list[i];
    if (!ringVehicleNicknameRevMatchesRequest_(car, opts.requestNicknameRev)) {
        return;
    }
    if (gasResult && gasResult.success !== false && Object.prototype.hasOwnProperty.call(gasResult, 'nickname')) {
        var cloud = ringNormalizeVehicleNicknameValue_(gasResult.nickname);
        car.nicknameCloud = cloud;
        car.nickname = cloud;
        car.nicknamePendingCloud = false;
        if (car.serverBase && typeof car.serverBase === 'object') car.serverBase.nickname = cloud;
        if (car.nicknameConflict &&
            ringNormalizeVehicleNicknameValue_(car.nicknameConflict.local) === cloud) {
            delete car.nicknameConflict;
        }
    } else {
        car.nicknamePendingCloud = true;
    }
    list[i] = car;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

var RING_VEHICLE_NICK_MIGRATED_PREFIX = 'ring_vehicle_nick_migrated_v1:';

function ringVehicleNickOwnerScope_(profile) {
    if (!profile) return '';
    if (ringIsBizProfile_(profile)) {
        var sid = String(profile.shopId || '').trim();
        return sid ? ('s:' + sid) : '';
    }
    var uid = String(profile.userId || '').trim();
    return uid ? ('u:' + uid) : '';
}

function ringVehicleNickMigratedStorageKey_(profile, vinNorm) {
    var scope = ringVehicleNickOwnerScope_(profile);
    if (!scope || !vinNorm) return '';
    return RING_VEHICLE_NICK_MIGRATED_PREFIX + scope + ':' + vinNorm;
}

function ringIsVehicleNickMigrated_(profile, vinNorm) {
    var k = ringVehicleNickMigratedStorageKey_(profile, vinNorm);
    if (!k) return false;
    try {
        return localStorage.getItem(k) === '1';
    } catch (eM) {
        return false;
    }
}

function ringMarkVehicleNickMigrated_(profile, vinNorm) {
    var k = ringVehicleNickMigratedStorageKey_(profile, vinNorm);
    if (!k) return;
    try {
        localStorage.setItem(k, '1');
    } catch (eM2) { /* ignore */ }
}

function ringGetVehicleNicknameRev_(car) {
    var n = parseInt(car && car.nicknameRev, 10);
    return isNaN(n) || n < 0 ? 0 : n;
}

/** 未設定(0)は GAS 送信・応答判定とも 1 として扱う（旧形式車両） */
function ringEffectiveVehicleNicknameRev_(car) {
    var n = ringGetVehicleNicknameRev_(car);
    return n > 0 ? n : 1;
}

function ringVehicleNicknameRevMatchesRequest_(car, requestRev) {
    if (requestRev == null) return true;
    var req = parseInt(requestRev, 10);
    if (isNaN(req) || req <= 0) return true;
    return ringEffectiveVehicleNicknameRev_(car) === req;
}

function ringNextVehicleNicknameRev_(car) {
    return ringGetVehicleNicknameRev_(car) + 1;
}

function ringResolveLocalNicknameForMigration_(car, profile) {
    car = car || {};
    profile = profile || {};
    if (ringIsBizProfile_(profile)) {
        return ringNormalizeVehicleNicknameValue_(car.nickname);
    }
    return ringNormalizeVehicleNicknameValue_(ringResolveLocalVehicleNickname_(car, profile.userId));
}

function ringBuildVehicleNicknameOnlyPayload_(vin, nickname, nicknameBase, car) {
    var vinNorm = _normalize(vin) || String(vin || '').trim().toUpperCase();
    return {
        vin: vinNorm,
        nicknameOnly: true,
        nickname: ringNormalizeVehicleNicknameValue_(nickname),
        nicknameBase: ringNormalizeVehicleNicknameValue_(nicknameBase != null ? nicknameBase : ''),
        nicknameRev: ringEffectiveVehicleNicknameRev_(car)
    };
}

function ringApplyVehicleNicknameConflictFromGas_(vin, gasJson, profile, opts) {
    if (!gasJson || String(gasJson.error || '') !== 'NICKNAME_CONFLICT') return;
    opts = opts || {};
    var cloud = ringNormalizeVehicleNicknameValue_(gasJson.nickname);
    var vinNorm = _normalize(vin);
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexForProfile_(list, vinNorm, profile);
    if (i < 0) return;
    if (!ringVehicleNicknameRevMatchesRequest_(list[i], opts.requestNicknameRev)) {
        return;
    }
    var mine = opts.localNickname != null
        ? ringNormalizeVehicleNicknameValue_(opts.localNickname)
        : ringNormalizeVehicleNicknameValue_(list[i].nickname);
    if (mine !== cloud) {
        list[i].nicknameConflict = { local: mine, server: cloud, at: new Date().toISOString() };
    } else {
        delete list[i].nicknameConflict;
    }
    list[i].nicknameCloud = cloud;
    list[i].nickname = cloud;
    list[i].nicknamePendingCloud = false;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

function enqueueRetryVehicleNickname_(payload, profile, deliveryState = 'unknown') {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var scope = ringVehicleNickOwnerScope_(profile);
    var vinNorm = _normalize(payload && payload.vin);
    if (!scope || !vinNorm) {
        enqueueRetry('update_vehicle', payload, profile, undefined, deliveryState);
        return;
    }
    var stableKey = 'update_vehicle_nick:' + scope + ':' + vinNorm;
    var stored = JSON.parse(JSON.stringify(payload || {}));
    delete stored.action;
    var ownerMeta = ringRetryQueueResolveOwner_(profile);
    var entry = {
        key: stableKey,
        queueItemId: ringGenerateQueueItemId_(),
        action: 'update_vehicle',
        payload: stored,
        deliveryState,
        retryCount: 0,
        queuedAt: new Date().toISOString()
    };
    if (ownerMeta) {
        if (ownerMeta.queueOwnerAccountKind) entry.queueOwnerAccountKind = ownerMeta.queueOwnerAccountKind;
        if (ownerMeta.queueOwnerMode) entry.queueOwnerMode = ownerMeta.queueOwnerMode;
        if (ownerMeta.queueOwnerShopId) entry.queueOwnerShopId = ownerMeta.queueOwnerShopId;
        if (ownerMeta.queueOwnerUserId) entry.queueOwnerUserId = ownerMeta.queueOwnerUserId;
    }
    ringRetryQueueAppend_(entry);
    return ringWithRetryQueueWrite_(() => {
        const rows = ringRetryQueueRead_();
        if (rows.some(item => item?.queueItemId === entry.queueItemId)) {
            ringRetryQueueWrite_(rows.filter(item => !item || item.key !== stableKey || item.cancelledAt || item.deliveryState === 'unknown' ||
                item.queueItemId === entry.queueItemId || !ringRetryQueueItemMayFlush_(item, profile) ||
                String(item.queuedAt || '') >= entry.queuedAt));
        }
        try { ringRefreshPendingSyncBanner(); } catch (eR) { /* ignore */ }
    });
}

/**
 * 再送直前（所有者一致時のみ）: nicknameOnly payload を最新化。
 * @returns {{ item: object, drop: boolean }}
 */
function ringRetrySyncVehicleNicknameItem_(item, profile) {
    if (!item || item.action !== 'update_vehicle' || !item.payload || !item.payload.nicknameOnly) {
        return { item: item, drop: false };
    }
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (!profile || typeof ringRetryQueueItemMayFlush_ !== 'function' ||
        !ringRetryQueueItemMayFlush_(item, profile)) {
        return { item: item, drop: false };
    }
    var vinNorm = _normalize(item.payload.vin);
    if (!vinNorm) return { item: item, drop: false };
    var car = ringFindLocalVehicleByOwner_(vinNorm, profile);
    if (!car) return { item: item, drop: false };
    var localRev = ringEffectiveVehicleNicknameRev_(car);
    var payRev = parseInt(item.payload.nicknameRev, 10) || 0;
    if (payRev <= 0) payRev = 1;
    if (payRev > localRev) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    var payNick = ringNormalizeVehicleNicknameValue_(item.payload.nickname);
    var localNick = ringNormalizeVehicleNicknameValue_(car.nickname);
    if (payRev < localRev || payNick !== localNick) {
        item.payload = ringBuildVehicleNicknameOnlyPayload_(
            car.vin,
            car.nickname,
            car.nicknameCloud,
            car
        );
    }
    return { item: item, drop: false };
}

/**
 * 通常 vehicle / update_vehicle 再送: 情報不足は保留、新しい local なら payload 最新化。
 * @returns {{ item: object, drop: boolean }}
 */
function ringRetrySyncVehicleUpdateItem_(item, profile) {
    if (!item || (item.action !== 'update_vehicle' && item.action !== 'vehicle') ||
        !item.payload || item.payload.nicknameOnly || item.payload.plateSuffixOnly) {
        return { item: item, drop: false };
    }
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (!profile || typeof ringRetryQueueItemMayFlush_ !== 'function' ||
        !ringRetryQueueItemMayFlush_(item, profile)) {
        return { item: item, drop: false };
    }
    var vinNorm = _normalize(item.payload.vin);
    if (!vinNorm) return { item: item, drop: false };
    var car = ringFindLocalVehicleByOwner_(vinNorm, profile, true);
    if (!car) return { item: item, drop: false };
    var localRev = ringGetVehicleSaveRev_(car);
    var payRev = parseInt(item.payload.vehicleSaveRev, 10) || 0;
    var syncedRev = ringGetVehicleSyncedRev_(car);
    if (!localRev || !payRev || payRev > localRev) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    if (syncedRev >= payRev && payRev > 0 && car.nicknamePendingCloud !== true &&
        car.plateSuffixPendingCloud !== true) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    if (Object.prototype.hasOwnProperty.call(item.payload, 'plateSuffix') &&
        (!parseInt(car.plateSuffixSaveRev, 10) || !parseInt(item.payload.plateSuffixSaveRev, 10))) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    if (payRev < localRev) {
        var fresh = ringBuildVehicleGasPayload_(car, profile);
        if (item.action === 'vehicle' && typeof item.payload.ownerConfirmed === 'boolean') fresh.ownerConfirmed = item.payload.ownerConfirmed;
        fresh.vehicleSaveRev = localRev;
        item.payload = fresh;
    }
    if (item.payload.baseServerRev == null) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
    } else {
        // Pending merges retain the old base. Only an acknowledged local save or
        // an explicit conflict merge may advance this base (e.g. nickname migration).
        item.payload.baseServerRev = ringVehicleBaseServerRevForPayload_(car);
    }
    return { item: item, drop: false };
}

/**
 * get_vehicles マージ後: キューの自動ドロップは行わない（GAS送信成功時の flush のみで除去）。
 * 再送 payload の鮮度化のみ（所有権一致時）。
 */
function ringReconcileVehicleRetryQueueAfterGetVehicles_(profile) {
    return ringWithRetryQueueWrite_(() => {
        profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
        if (!profile) return { dropped: 0, refreshed: 0 };
        var q = ringRetryQueueRead_();
        if (!Array.isArray(q) || !q.length) return { dropped: 0, refreshed: 0 };
        var refreshed = 0;
      var next = q.map(function (item) {
        if (!item) return item;
        if (typeof ringRetryQueueItemMayFlush_ === 'function' && profile &&
            !ringRetryQueueItemMayFlush_(item, profile)) {
          return item;
        }
        var nick = ringRetrySyncVehicleNicknameItem_(item, profile);
        var base = nick.drop ? item : nick.item;
        if (!nick.drop) {
          var upd = ringRetrySyncVehicleUpdateItem_(base, profile);
          base = upd.drop ? item : upd.item;
          if (!upd.drop) refreshed++;
          var plate = ringRetrySyncVehiclePlateSuffixItem_(base, profile);
          base = plate.drop ? item : plate.item;
          if (!plate.drop && plate.item !== base) refreshed++;
        }
        return base;
      });
        ringRetryQueueWrite_(next);
        return { dropped: 0, refreshed: refreshed };
    });
}

function ringVehicleGasResponseSyncOpts_(payload) {
    payload = payload || {};
    var o = {};
    if (payload.vehicleSaveRev != null) {
        o.requestVehicleSaveRev = parseInt(payload.vehicleSaveRev, 10) || 0;
    }
    if (payload.nicknameRev != null) {
        var nickReq = parseInt(payload.nicknameRev, 10);
        o.requestNicknameRev = (isNaN(nickReq) || nickReq <= 0) ? 1 : nickReq;
    }
    if (payload.plateSuffixSaveRev != null) {
        var psReq = parseInt(payload.plateSuffixSaveRev, 10);
        o.requestPlateSuffixSaveRev = (isNaN(psReq) || psReq <= 0) ? 1 : psReq;
    }
    if (Object.prototype.hasOwnProperty.call(payload, 'plateSuffix')) {
        o.requestPlateSuffixValue = normalizePlateSuffixInput_(payload.plateSuffix);
    }
    if (!payload.nicknameOnly) o.requestSnapshot = ringPickVehicleConflictSnapshot_(payload);
    return o;
}

function ringMarkVehicleSyncedAfterGas_(vin, profile, gasJson, payloadHadNickname, opts) {
    opts = opts || {};
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (!profile) return;
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return;
    if (gasJson && gasJson.success !== false) {
        var dirty = ringAdvanceVehicleServerRev_(list[i], gasJson.serverRev);
        if (gasJson.success === true && !profile.shopId && !ringVehicleRegistrationVisible_(list[i])) {
            list[i].registrationConfirmed = true;
            delete list[i].registrationUnconfirmed;
            dirty = true;
        }
        var savedSnap = gasJson.vehicle && typeof gasJson.vehicle === 'object'
            ? gasJson.vehicle : opts.requestSnapshot;
        if (dirty && savedSnap) ringSetVehicleServerBase_(list[i], savedSnap);
        if (list[i].vehicleConflict) {
            delete list[i].vehicleConflict;
            dirty = true;
        }
        if (payloadHadNickname && list[i].nicknameConflict) {
            delete list[i].nicknameConflict;
            dirty = true;
        }
        if (dirty) localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    var curSaveRev = ringGetVehicleSaveRev_(list[i]);
    if (opts.requestVehicleSaveRev != null && curSaveRev !== opts.requestVehicleSaveRev) {
        return;
    }
    if (gasJson && gasJson.success !== false && opts.requestVehicleSaveRev != null) {
        list[i].vehicleSyncedRev = opts.requestVehicleSaveRev;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    ringPersistVehicleNicknameAfterGas_(vin, gasJson, payloadHadNickname, profile, opts);
    if (gasJson && gasJson.success !== false && opts.requestPlateSuffixSaveRev != null) {
        if (ringGasResponseConfirmsPlateSuffix_(gasJson)) {
            ringApplyFleetPlateSuffixFromGas_(vin, profile, gasJson, {
                requestPlateSuffixSaveRev: opts.requestPlateSuffixSaveRev,
                requestPlateSuffixValue: opts.requestPlateSuffixValue
            });
        }
        var plateCar = ringFindLocalVehicleByOwner_(vin, profile);
        if (!opts.deferPlateQueue && plateCar && plateCar.plateSuffixPendingCloud === true) {
            enqueueRetryVehiclePlateSuffix_(vin, plateCar.plateSuffix, profile, plateCar.serverRev);
        }
    }
}

/**
 * nicknameOnly は行全体の世代を照合しないため、書き込み直前のサーバー世代（previousServerRev）が
 * 端末の基準と一致したときだけ基準を進める（旧GASは previousServerRev なし → +1 のときのみ）。
 * 間に他端末・整備記録の更新が挟まっていれば次の車両更新で VEHICLE_CONFLICT として検出させる。
 */
function ringAdvanceServerRevAfterNicknameOnly_(vin, profile, gasJson) {
    if (!gasJson || gasJson.success === false) return;
    var next = ringParseServerRev_(gasJson.serverRev);
    if (next == null) return;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return;
    var cur = ringParseServerRev_(list[i].serverRev);
    if (cur == null) return;
    var prev = ringParseServerRev_(gasJson.previousServerRev);
    var matches = prev != null ? prev === cur : next === cur + 1;
    if (!matches || next === cur) return;
    list[i].serverRev = next;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

/** update_vehicle が上書きする項目（競合時の比較・表示用） */
var RING_VEHICLE_CONFLICT_FIELDS_ = [
    { key: 'nickname', label: 'ニックネーム' },
    { key: 'vehicleName', label: '車名' },
    { key: 'nextShaken', label: '車検満了日', date: true },
    { key: 'firstRegistration', label: '初度登録年月', date: true },
    { key: 'vehicleModel', label: '型式' },
    { key: 'engine', label: '原動機の型式' },
    { key: 'classification', label: '類別区分番号' },
    { key: 'typeDesignation', label: '型式指定番号' },
    { key: 'vClass', label: '自動車の種別' },
    { key: 'usage', label: '用途' },
    { key: 'ownerType', label: '自家用・事業用の別' },
    { key: 'vehicleCategory', label: '車両区分' }
];

function ringVehicleConflictDateKey_(s) {
    if (/T\d{2}:\d{2}/.test(s)) {
        var d = new Date(s);
        if (!isNaN(d.getTime())) {
            return new Date(d.getTime() + 9 * 3600000).toISOString().slice(0, 10);
        }
    }
    var m = s.match(/^(\d{4})[-\/年.](\d{1,2})(?:[-\/月.](\d{1,2}))?/);
    if (!m) return s;
    var out = m[1] + '-' + ('0' + m[2]).slice(-2);
    if (m[3]) out += '-' + ('0' + m[3]).slice(-2);
    return out;
}

function ringVehicleConflictComparable_(field, v) {
    if (field.key === 'nickname') return ringNormalizeVehicleNicknameValue_(v);
    var s = ringNormalizeVehicleSaveValue_(v);
    if (field.key === 'vehicleCategory') return s || 'managed';
    if (field.date && s) return ringVehicleConflictDateKey_(s);
    return s;
}

function ringVehicleConflictLocalValue_(car, key) {
    if (key === 'classification') return car.classification || car.category || '';
    return car[key];
}

/** 端末の車両とサーバー行の差分（比較できる項目のみ） */
function ringVehicleConflictDiffs_(car, server) {
    car = car || {};
    server = server || {};
    var out = [];
    RING_VEHICLE_CONFLICT_FIELDS_.forEach(function (f) {
        if (f.key === 'nickname' && !Object.prototype.hasOwnProperty.call(server, 'nickname')) return;
        var lv = ringVehicleConflictComparable_(f, ringVehicleConflictLocalValue_(car, f.key));
        var sv = ringVehicleConflictComparable_(f, server[f.key]);
        if (lv !== sv) out.push({ key: f.key, label: f.label, local: lv, server: sv });
    });
    return out;
}

function ringPickVehicleConflictSnapshot_(vehicle) {
    if (!vehicle || typeof vehicle !== 'object') return null;
    var snap = {};
    RING_VEHICLE_CONFLICT_FIELDS_.forEach(function (f) {
        if (Object.prototype.hasOwnProperty.call(vehicle, f.key)) {
            snap[f.key] = vehicle[f.key] == null ? '' : vehicle[f.key];
        }
    });
    return snap;
}

/**
 * serverBase = この端末が最後に確認したサーバーの項目値（競合時の 3 者比較の基準）。
 * 端末内だけに保持し GAS へは送らない。snap にない項目は前回の基準を残す。
 */
function ringSetVehicleServerBase_(car, snap) {
    if (!car) return;
    var picked = ringPickVehicleConflictSnapshot_(snap);
    if (!picked) return;
    var prev = car.serverBase && typeof car.serverBase === 'object' ? car.serverBase : {};
    car.serverBase = Object.assign({}, prev, picked);
}

/**
 * 端末・サーバー・基準（serverBase）の 3 者比較。
 * 端末だけが変えた項目は端末の値、サーバーだけが変わった項目はサーバーの値を使う。
 * 両方が別々の値に変えた項目、または基準がなく食い違う項目は conflicts（利用者に確認）。
 */
function ringPlanVehicleConflictMerge_(car, server) {
    car = car || {};
    server = server || {};
    var base = car.serverBase && typeof car.serverBase === 'object' ? car.serverBase : null;
    var hasOwn = Object.prototype.hasOwnProperty;
    var plan = { takeServer: [], keepLocal: [], conflicts: [] };
    RING_VEHICLE_CONFLICT_FIELDS_.forEach(function (f) {
        if (!hasOwn.call(server, f.key)) return;
        var lv = ringVehicleConflictComparable_(f, ringVehicleConflictLocalValue_(car, f.key));
        var sv = ringVehicleConflictComparable_(f, server[f.key]);
        if (lv === sv) return;
        var hasBase = !!base && hasOwn.call(base, f.key);
        var bv = hasBase ? ringVehicleConflictComparable_(f, base[f.key]) : null;
        if (hasBase && lv === bv) {
            plan.takeServer.push(f.key);
        } else if (hasBase && sv === bv) {
            plan.keepLocal.push(f.key);
        } else {
            plan.conflicts.push({ key: f.key, label: f.label, local: lv, server: sv });
        }
    });
    return plan;
}

/**
 * 端末の車両とサーバー行が同じ登録か（削除→再登録された別の登録には自動で重ねない）。
 * 登録日時（createdAt）が両方読めて 1 秒以上ずれていれば別登録とみなす。
 */
function ringVehicleSameRegistration_(car, serverVehicle) {
    if (!car || !serverVehicle) return true;
    var a = Date.parse(String(car.createdAt || ''));
    var b = Date.parse(String(serverVehicle.createdAt || ''));
    if (isNaN(a) || isNaN(b)) return true;
    return Math.abs(a - b) < 1000;
}

/** plan に従い、サーバー側を採る項目だけ端末の車両へ反映する。choices: { key: 'local'|'server' } */
function ringApplyVehicleConflictMerge_(car, server, plan, choices) {
    choices = choices || {};
    var fromServer = {};
    plan.takeServer.forEach(function (k) { fromServer[k] = server[k]; });
    plan.conflicts.forEach(function (d) {
        if (choices[d.key] === 'server') fromServer[d.key] = server[d.key];
    });
    if (Object.keys(fromServer).length) ringApplyVehicleServerSnapshot_(car, fromServer);
}

/**
 * 競合した車両を「端末の変更＋最新サーバー」で合成し、再送できる状態にする（送信はしない）。
 * 未回答の両方変更項目があれば何も変えず needsChoice を返す。
 * @returns {{ ok: boolean, needsChoice?: boolean, conflicts?: Array, error?: string }}
 */
function ringPrepareVehicleConflictMerge_(vin, profile, choices) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return { ok: false, error: 'VEHICLE_NOT_FOUND_LOCAL' };
    var car = list[i];
    var c = car.vehicleConflict || {};
    if (!c.server) return { ok: false, error: 'VEHICLE_CONFLICT_SERVER_UNKNOWN' };
    var plan = ringPlanVehicleConflictMerge_(car, c.server);
    choices = choices || {};
    var missing = plan.conflicts.filter(function (d) {
        return choices[d.key] !== 'local' && choices[d.key] !== 'server';
    });
    if (missing.length) return { ok: false, needsChoice: true, conflicts: plan.conflicts };
    ringApplyVehicleConflictMerge_(car, c.server, plan, choices);
    var rev = ringParseServerRev_(c.serverRev);
    if (rev != null) car.serverRev = rev;
    ringSetVehicleServerBase_(car, c.server);
    if (Object.prototype.hasOwnProperty.call(c.server, 'nickname')) {
        car.nicknameCloud = ringNormalizeVehicleNicknameValue_(c.server.nickname);
    }
    car.vehicleSaveRev = ringNextVehicleSaveRev_(car);
    delete car.vehicleConflict;
    list[i] = car;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    return { ok: true, conflicts: plan.conflicts };
}

/**
 * VEHICLE_CONFLICT / VEHICLE_BASE_REV_REQUIRED を端末に記録する。端末の変更は消さず未送信のまま残す。
 * サーバー内容が端末と同一なら（自分の整備記録で世代だけ進んだ等）競合扱いせず同期済みにする。
 * opts.allowAutoMerge: 両方が同じ項目を変えていなければ、端末の変更だけを最新サーバー値へ重ねて 'merged'（再送待ち）。
 * @returns {'identical'|'merged'|'conflict'|'none'}
 */
function ringRetryPayloadMatchesServer_(payload, response, profile) {
    var row = response && response.vehicle;
    if (!row || !payload || !profile || _normalize(row.vin) !== _normalize(payload.vin) ||
        !ringServerVehicleRowMatchesProfile_(row, profile) || ringParseServerRev_(response.serverRev) == null) return false;
    var metadata = ['authToken', 'action', 'baseServerRev', 'vehicleSaveRev', 'plateSuffixSaveRev', 'nicknameRev', 'nicknameBase', 'nicknameOnly', 'plateSuffixOnly'];
    return Object.keys(payload).every(function (key) {
        if (metadata.indexOf(key) >= 0) return true;
        var field = key === 'category' ? 'classification' : key;
        if (!Object.prototype.hasOwnProperty.call(row, field)) return false;
        if (field === 'vin') return _normalize(row[field]) === _normalize(payload[key]);
        if (field === 'plateSuffix') return normalizePlateSuffixInput_(row[field]) === normalizePlateSuffixInput_(payload[key]);
        return String(row[field] == null ? '' : row[field]) === String(payload[key] == null ? '' : payload[key]);
    });
}

function ringRecordVehicleConflictFromGas_(vin, gasJson, profile, opts) {
    opts = opts || {};
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return 'none';
    var car = list[i];
    var rev = ringParseServerRev_(gasJson && gasJson.serverRev);
    var snap = ringPickVehicleConflictSnapshot_(gasJson && gasJson.vehicle);
  var sameRequest = opts.requestVehicleSaveRev == null ||
        ringGetVehicleSaveRev_(car) === opts.requestVehicleSaveRev;
    var platePendingMismatch = car.plateSuffixPendingCloud === true && snap &&
        normalizePlateSuffixInput_(ringResolveVehiclePlateSuffix_(car)) !==
        normalizePlateSuffixInput_(snap.plateSuffix);
    if ((!opts.requireQueueProof || ringRetryPayloadMatchesServer_(opts.requestPayload, gasJson, profile)) &&
        snap && rev != null && sameRequest && !platePendingMismatch &&
        ringVehicleConflictDiffs_(car, snap).length === 0) {
        ringAdvanceVehicleServerRev_(car, rev);
        car.vehicleSyncedRev = ringGetVehicleSaveRev_(car);
        if (Object.prototype.hasOwnProperty.call(snap, 'nickname')) {
            car.nicknameCloud = ringNormalizeVehicleNicknameValue_(snap.nickname);
            car.nicknamePendingCloud = false;
        }
        ringSetVehicleServerBase_(car, snap);
        delete car.vehicleConflict;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
        return 'identical';
    }
    car.vehicleConflict = {
        error: String(gasJson && gasJson.error || 'VEHICLE_CONFLICT'),
        serverRev: rev,
        server: snap,
        at: new Date().toISOString()
    };
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    if (opts.allowAutoMerge && snap && rev != null &&
        ringVehicleSameRegistration_(car, gasJson && gasJson.vehicle) &&
        ringPlanVehicleConflictMerge_(car, snap).conflicts.length === 0 &&
        ringPrepareVehicleConflictMerge_(vin, profile, {}).ok) {
        return 'merged';
    }
    return 'conflict';
}

/**
 * 画面が開いた時点の車両コピー（v）で端末側の同期状態を巻き戻さない。
 * serverRev は画面表示時と端末保存値の古い方を基準にし、表示後に取り込んだ他端末の更新を上書きしない。
 * 画面コピーの方が古い場合は、競合時の 3 者比較の基準（serverBase）も画面コピー側を使う
 * （画面で触っていない古い値を「端末で変更した値」と誤判定しない）。
 */
/** 画面由来の v が stale な plate 同期フラグで端末の未送信状態を消さない */
function ringKeepDevicePlateSyncState_(merged, cur, v) {
    cur = cur || {};
    v = v || {};
    if (cur.plateSuffixPendingCloud !== true) return;
    merged.plateSuffixPendingCloud = true;
    if (cur.plateSuffixSaveRev != null) merged.plateSuffixSaveRev = cur.plateSuffixSaveRev;
    if (cur.plateSuffixCloud != null) merged.plateSuffixCloud = cur.plateSuffixCloud;
    if (cur.plateSuffixServerKeyPresent != null) {
        merged.plateSuffixServerKeyPresent = cur.plateSuffixServerKeyPresent;
    }
    if (Object.prototype.hasOwnProperty.call(v, 'plateSuffix')) {
        merged.plateSuffix = normalizePlateSuffixInput_(v.plateSuffix);
    } else if (cur.plateSuffix != null) {
        merged.plateSuffix = cur.plateSuffix;
    }
    if (cur.plateKana) merged.plateKana = cur.plateKana;
}

var RING_GAS_SERVER_FEATURES_KEY = 'ring_gas_server_features_v1';
var ringGasFeaturesSession_ = null;
var ringGasFeaturesReadSerial_ = 0;

function ringGasFeatureScope_() {
    var p = getCurrentProfile() || {};
    return JSON.stringify([GAS_URL, ringResolveActiveAuthToken(), p.userId || '', p.shopId || '', ringGetActiveMode()]);
}

function ringBeginGasFeaturesRead_(token) {
    if (token && token !== ringResolveActiveAuthToken()) return null;
    return { scope: ringGasFeatureScope_(), serial: ++ringGasFeaturesReadSerial_ };
}

function ringRememberGasServerFeatures_(gasJson, request) {
    if (!request || request.serial !== ringGasFeaturesReadSerial_ || request.scope !== ringGasFeatureScope_()) return;
    var wasSupported = ringGasSupportsPlateSuffixDedicated_();
    ringGasFeaturesSession_ = {
        scope: request.scope,
        features: gasJson && gasJson.success === true && gasJson.serverFeatures || {},
        expiresAt: Date.now() + 300000
    };
    ringRetryQueueResumePlateGasBlocks_(!wasSupported);
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function' &&
        typeof window !== 'undefined' && window.ringOwnerPlatformUi && ringGasOwnerPlatformOperational_()) {
        var menu = document.querySelector('#nappy-settings-panel [data-owner-settings]');
        if (menu) window.ringOwnerPlatformUi.appendOwnerSettings(menu);
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
            window.dispatchEvent(new CustomEvent('ring-gas-features-updated'));
        } catch (eFeatEv) { /* ignore */ }
    }
}

function ringReadGasServerFeatures_() {
    return safeJsonParse(localStorage.getItem(RING_GAS_SERVER_FEATURES_KEY), null);
}

function ringGasFeatureEnabled_(key) {
    var rec = ringGasFeaturesSession_;
    if (!rec || rec.scope !== ringGasFeatureScope_() || rec.expiresAt < Date.now()) {
        ringGasFeaturesSession_ = null;
        return false;
    }
    return !!(rec && rec.features && rec.features[key] === true);
}

/** plateSuffixOnly 専用APIが安全に使えると get_vehicles / verify_session で明示されたときのみ true */
function ringGasSupportsPlateSuffixDedicated_() {
    return ringGasFeatureEnabled_('plateSuffixDedicated');
}

/** update_vehicle / vehicle に plateSuffix 同梱が可能（ローカル新GAS） */
function ringGasSupportsPlateSuffixCombined_() {
    return ringGasFeatureEnabled_('plateSuffixCombined');
}

function ringGasOwnerPlatformOperational_() {
    return ringGasFeatureEnabled_('ownerPlatform') && ringGasFeatureEnabled_('ownerPlatformOperational');
}

function ringGasResponseConfirmsPlateSuffix_(gasJson) {
    if (!gasJson || gasJson.success === false) return false;
    if (Object.prototype.hasOwnProperty.call(gasJson, 'plateSuffix')) return true;
    if (gasJson.vehicle && typeof gasJson.vehicle === 'object' &&
        Object.prototype.hasOwnProperty.call(gasJson.vehicle, 'plateSuffix')) {
        return true;
    }
    return false;
}

/** 専用更新がブロックされた plate キューを、GAS対応確認後に再開 */
function ringRetryQueueResumePlateGasBlocks_(resumeUnconfirmed, explicitRetry) {
    return ringWithRetryQueueWrite_(() => {
        if (!ringGasSupportsPlateSuffixDedicated_()) return;
        var queue = ringRetryQueueRead_();
        var dirty = false;
        for (var i = 0; i < queue.length; i++) {
            var item = queue[i];
            if (!item || !item.payload || !item.payload.plateSuffixOnly) continue;
            if (!ringRetryQueueItemMayFlush_(item, getCurrentProfile())) continue;
            if (item.blockedKind === 'conflict') continue;
            var reason = item.blockedError || item.blockedReason;
            if (reason === 'PLATE_GAS_UNSUPPORTED' ||
                (resumeUnconfirmed && reason === 'PLATE_CLOUD_UNCONFIRMED' &&
                    (explicitRetry || (item.retryCount || 0) < RING_RETRY_MAX_ATTEMPTS))) {
                delete item.blockedError;
                delete item.blockedReason;
                delete item.blockedKind;
                item.retryStopped = false;
                dirty = true;
            }
        }
        if (dirty) ringRetryQueueWrite_(queue);
    });
}

/** plateSuffixOnly フォールバック直前: 要求時と現ローカルが一致するか */
function ringPlateOnlyFallbackStillCurrent_(vin, profile, reqRev, reqPlate) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var car = ringFindLocalVehicleByOwner_(vin, profile);
    if (!car || car.plateSuffixPendingCloud !== true) return false;
    var rev = ringEffectiveVehiclePlateSuffixSaveRev_(car);
    if (reqRev != null && rev !== parseInt(reqRev, 10)) return false;
    return normalizePlateSuffixInput_(ringResolveVehiclePlateSuffix_(car)) ===
        normalizePlateSuffixInput_(reqPlate);
}

function ringKeepDeviceVehicleSyncState_(merged, cur, v) {
    cur = cur || {};
    ['vehicleConflict', 'nicknameConflict', 'serverBase'].forEach(function (k) {
        if (cur[k] != null) merged[k] = cur[k];
        else delete merged[k];
    });
    var curRev = ringParseServerRev_(cur.serverRev);
    var viewRev = ringParseServerRev_(v && v.serverRev);
    if (curRev == null) delete merged.serverRev;
    else merged.serverRev = viewRev != null ? Math.min(curRev, viewRev) : curRev;
    if (curRev != null && viewRev != null && viewRev < curRev) {
        if (v.serverBase && typeof v.serverBase === 'object') merged.serverBase = v.serverBase;
        else delete merged.serverBase;
    }
}

/**
 * nicknameOnly で S列のみ更新（移行・再送用）
 */
async function updateVehicleNicknameOnly(vin, nickname, opts) {
    opts = opts || {};
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (ringIsBizProfile_(profile) && !ringCanEditManagedVehicles_(profile)) {
        return { success: false, error: 'MANAGED_VEHICLE_EDIT_DENIED', localSaved: false, serverSaved: false };
    }
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0 || !ringVehicleRegistrationVisible_(list[i])) {
        return { success: false, error: 'VEHICLE_NOT_FOUND_LOCAL', localSaved: false, serverSaved: false };
    }
    var car = list[i];
    var nickNorm = ringNormalizeVehicleNicknameValue_(nickname);
    if (ringNormalizeVehicleNicknameValue_(car.nickname) !== nickNorm) {
        car.nickname = nickNorm;
        list[i] = car;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    var payload = ringBuildVehicleNicknameOnlyPayload_(
        vin,
        nickname,
        opts.nicknameBase != null ? opts.nicknameBase : car.nicknameCloud,
        car
    );
    try {
        var json = await sendToGAS_Safe('update_vehicle', payload, { silentToast: true });
        if (json && String(json.error || '') === 'NICKNAME_CONFLICT') {
            ringApplyVehicleNicknameConflictFromGas_(vin, json, profile, {
                requestNicknameRev: payload.nicknameRev,
                localNickname: payload.nickname
            });
            if (opts.forMigration && profile) {
                ringMarkVehicleNickMigrated_(profile, _normalize(vin));
            }
            return { success: false, error: 'NICKNAME_CONFLICT', serverSaved: false, conflict: true };
        }
        var ok = !!(json && json.success !== false);
        var nickEcho = !!(json && Object.prototype.hasOwnProperty.call(json, 'nickname'));
        if (ok) ringAdvanceServerRevAfterNicknameOnly_(vin, profile, json);
        if (ok && nickEcho) {
            ringPersistVehicleNicknameAfterGas_(vin, json, true, profile, {
                requestNicknameRev: payload.nicknameRev
            });
            if (opts.forMigration && profile) {
                ringMarkVehicleNickMigrated_(profile, _normalize(vin));
            }
        } else if (ok) {
            ringPersistVehicleNicknameAfterGas_(vin, null, true, profile, {
                requestNicknameRev: payload.nicknameRev
            });
        }
        return {
            success: ok && nickEcho,
            localSaved: true,
            serverSaved: ok && nickEcho,
            queued: false
        };
    } catch (err) {
        var msgNick = String(err && err.message ? err.message : err || '');
        if (ringIsGasVehicleHardDenyError_(msgNick)) {
            return { success: false, error: msgNick, queued: false, localSaved: true, serverSaved: false };
        }
        ringPersistVehicleNicknameAfterGas_(vin, null, true, profile, {
            requestNicknameRev: payload.nicknameRev
        });
        enqueueRetryVehicleNickname_(payload, profile, ringRetryInitialDeliveryState_(err));
        return { success: false, error: msgNick, queued: true, localSaved: true, serverSaved: false };
    }
}

/**
 * 初回同期後: ローカル nick のみクラウドへ（nicknameOnly）。S列既存値は上書きしない。
 */
async function ringMigrateLocalNicknamesToCloud_(profile) {
    if (!profile || ringIsDemoGasOffline_()) return;
    if (ringIsBizProfile_(profile) && !ringCanEditManagedVehicles_(profile)) return;
    var requestContext = ringCaptureRequestContext_();
    var list = loadVehicles().filter(function (car) {
        return ringIsMyVehicleRecord_(car, profile);
    });
    for (var idx = 0; idx < list.length; idx++) {
        if (!ringRequestContextIsCurrent_(requestContext)) return;
        var car = list[idx];
        var vinNorm = _normalize(car.vin);
        if (!vinNorm) continue;
        if (ringIsVehicleNickMigrated_(profile, vinNorm)) continue;
        var cloud = ringNormalizeVehicleNicknameValue_(car.nicknameCloud);
        if (cloud !== '') {
            ringMarkVehicleNickMigrated_(profile, vinNorm);
            continue;
        }
        var localNick = ringResolveLocalNicknameForMigration_(car, profile);
        if (localNick === '') {
            ringMarkVehicleNickMigrated_(profile, vinNorm);
            continue;
        }
        await updateVehicleNicknameOnly(car.vin, localNick, {
            nicknameBase: '',
            forMigration: true
        });
    }
}

/**
 * get_vehicles 応答1件をローカル車両オブジェクト形へ（kannsa: サーバ取得の配線）
 */
function mapGasVehicleRowToLocal(row) {
    if (!row || !row.vin) return null;
    const vin = String(row.vin).trim().toUpperCase();
    var hasNickKey = Object.prototype.hasOwnProperty.call(row, 'nickname');
    var cloudNick = hasNickKey
        ? ringNormalizeVehicleNicknameValue_(row.nickname)
        : ringNormalizeVehicleNicknameValue_(row.nickname);
    var out = {
        vin,
        vClass: row.vClass || "",
        usage: row.usage || "",
        ownerType: row.ownerType || "",
        nextShaken: row.nextShaken || "",
        shakenProjectionPending: row.shakenProjectionPending === true,
        shakenProjectionReview: row.shakenProjectionReview === true,
        legalInspection: row.legalInspection || null,
        userId: row.userId || "",
        shopId: row.shopId || "",
        vehicleModel: row.vehicleModel || "",
        engine: row.engine || "",
        classification: row.classification || "",
        category: row.classification || row.category || "",
        typeDesignation: row.typeDesignation || "",
        model: row.model || "",
        vehicleCategory: row.vehicleCategory || "managed",
        firstRegistration: row.firstRegistration || "",
        vehicleName: row.vehicleName || "",
        nickname: hasNickKey ? cloudNick : "",
        nicknameCloud: hasNickKey ? cloudNick : "",
        nicknameServerKeyPresent: hasNickKey,
        nicknamePendingCloud: false,
        createdAt: row.createdAt || ""
    };
    var hasPlateKey = Object.prototype.hasOwnProperty.call(row, 'plateSuffix');
    out.plateSuffixServerKeyPresent = hasPlateKey;
    if (hasPlateKey) {
        out.plateSuffix = normalizePlateSuffixInput_(row.plateSuffix == null ? '' : row.plateSuffix);
    }
    var rev = ringParseServerRev_(row.serverRev);
    if (rev != null) out.serverRev = rev;
    if (Object.prototype.hasOwnProperty.call(row, 'ownerMark')) out.ownerMark = String(row.ownerMark || '').trim();
    if (Object.prototype.hasOwnProperty.call(row, 'ownerClaimRequired')) out.ownerClaimRequired = !!row.ownerClaimRequired;
    if (Object.prototype.hasOwnProperty.call(row, 'ownerPeriodId')) out.ownerPeriodId = String(row.ownerPeriodId || '').trim();
    if (Object.prototype.hasOwnProperty.call(row, 'vehicleArchive')) out.vehicleArchive = String(row.vehicleArchive || '').trim();
    return out;
}

/** plateSuffix 保存用（「あ 12-34」または従来の数字4桁） */
function normalizePlateSuffixInput_(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    if (typeof s.normalize === 'function') s = s.normalize('NFKC');
    var kana = '';
    var mK = s.match(/^[\u3041-\u3096]/);
    if (mK) {
        kana = mK[0];
        s = s.slice(kana.length).trim();
    }
    var digits = s.replace(/\D/g, '').slice(0, 4);
    if (!digits && !kana) return '';
    if (kana && digits.length === 4) {
        return kana + ' ' + digits.slice(0, 2) + '-' + digits.slice(2);
    }
    if (digits.length === 4) return digits;
    if (kana) return kana;
    return digits;
}

function ringParsePlateSuffixToForm_(stored) {
    var s = String(stored || '').trim();
    if (typeof s.normalize === 'function') s = s.normalize('NFKC');
    var kana = '';
    var mK = s.match(/^[\u3041-\u3096]/);
    if (mK) {
        kana = mK[0];
        s = s.slice(kana.length).trim();
    }
    var digits = s.replace(/\D/g, '').slice(0, 4);
    return {
        kana: kana,
        numA: digits.length >= 2 ? digits.slice(0, 2) : '',
        numB: digits.length >= 4 ? digits.slice(2, 4) : ''
    };
}

function ringBuildPlateSuffixFromForm_(kana, numA, numB) {
    var raw = String(kana || '').trim() + String(numA || '') + String(numB || '');
    if (kana && (numA || numB)) {
        raw = String(kana).trim() + ' ' + String(numA || '') + '-' + String(numB || '');
    }
    return normalizePlateSuffixInput_(raw);
}

/** 旧 plateKana + 数字 plateSuffix の互換（plateKana は削除しない） */
function ringResolveVehiclePlateSuffix_(car) {
    if (!car) return '';
    var suf = String(car.plateSuffix || '').trim();
    var legacyKana = String(car.plateKana || '').trim();
    if (legacyKana && suf && !/^[\u3041-\u3096]/.test(suf)) {
        return normalizePlateSuffixInput_(legacyKana + ' ' + suf);
    }
    return normalizePlateSuffixInput_(suf);
}

function ringFormatPlateSuffixDisplay_(stored) {
    var s = ringResolveVehiclePlateSuffix_({ plateSuffix: stored });
    if (!s) return '';
    var parsed = ringParsePlateSuffixToForm_(s);
    if (parsed.kana && parsed.numA && parsed.numB) {
        return parsed.kana + ' ' + parsed.numA + '-' + parsed.numB;
    }
    var digits = (parsed.numA + parsed.numB).replace(/\D/g, '');
    if (digits.length === 4) return digits.slice(0, 2) + '-' + digits.slice(2);
    return s;
}

/** @deprecated 互換エイリアス */
function formatPlateSuffixDisplay_(raw) {
    return ringFormatPlateSuffixDisplay_(raw);
}

/** レンタカー・代車ナンバーのひらがな1文字 */
function normalizeFleetPlateKanaInput_(raw) {
    var t = String(raw == null ? '' : raw).trim();
    if (!t) return '';
    if (typeof t.normalize === 'function') t = t.normalize('NFKC');
    var m = t.match(/[\u3041-\u3096]/);
    return m ? m[0] : '';
}

function ringFormatFleetPlateDisplay_(car) {
    if (!car) return '';
    var stored = ringResolveVehiclePlateSuffix_(car);
    if (!stored) return '';
    return ringFormatPlateSuffixDisplay_(stored);
}

/** フォーム保存前後で plateSuffix が変わったか（正規化後比較） */
function ringFleetPlateSuffixChanged_(prevCarOrSuffix, nextPlateSuffix) {
    var prev = typeof prevCarOrSuffix === 'string'
        ? normalizePlateSuffixInput_(prevCarOrSuffix)
        : ringResolveVehiclePlateSuffix_(prevCarOrSuffix);
    var next = normalizePlateSuffixInput_(nextPlateSuffix);
    return prev !== next;
}

function ringGetVehiclePlateSuffixSaveRev_(car) {
    var n = parseInt(car && car.plateSuffixSaveRev, 10);
    return isNaN(n) || n < 0 ? 0 : n;
}

function ringEffectiveVehiclePlateSuffixSaveRev_(car) {
    var n = ringGetVehiclePlateSuffixSaveRev_(car);
    return n > 0 ? n : 1;
}

function ringNextVehiclePlateSuffixSaveRev_(car) {
    return ringGetVehiclePlateSuffixSaveRev_(car) + 1;
}

function ringVehiclePlateSuffixSaveRevMatchesRequest_(car, requestRev) {
    if (requestRev == null) return true;
    var req = parseInt(requestRev, 10);
    if (isNaN(req) || req <= 0) return true;
    return ringEffectiveVehiclePlateSuffixSaveRev_(car) === req;
}

/**
 * plateSuffixOnly 成功応答をローカルへ反映（serverRev 含む）
 * @returns {boolean} 反映したか
 */
function ringMarkVehiclePlateSuffixPending_(vin, profile, plateSuffix) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return;
    var nextNorm = normalizePlateSuffixInput_(plateSuffix);
    var prevNorm = ringResolveVehiclePlateSuffix_(list[i]);
    list[i].plateSuffix = nextNorm;
    list[i].plateSuffixPendingCloud = true;
    if (prevNorm !== nextNorm || !list[i].plateSuffixSaveRev) {
        list[i].plateSuffixSaveRev = ringNextVehiclePlateSuffixSaveRev_(list[i]);
    }
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

function ringClearVehiclePlateSuffixPending_(vin, profile, plateSuffix) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return;
    var norm = normalizePlateSuffixInput_(plateSuffix == null ? list[i].plateSuffix : plateSuffix);
    list[i].plateSuffix = norm;
    list[i].plateSuffixCloud = norm;
    list[i].plateSuffixPendingCloud = false;
    list[i].plateSuffixServerKeyPresent = true;
    if (list[i].plateSuffix && list[i].plateKana && /^[\u3041-\u3096]/.test(list[i].plateSuffix)) {
        delete list[i].plateKana;
    }
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

function ringApplyFleetPlateSuffixFromGas_(vin, profile, gasJson, opts) {
    opts = opts || {};
    if (!gasJson || gasJson.success === false) return false;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return false;
    if (!ringVehiclePlateSuffixSaveRevMatchesRequest_(list[i], opts.requestPlateSuffixSaveRev)) {
        return false;
    }
    var reqRev = parseInt(opts.requestPlateSuffixSaveRev, 10) || 0;
    if (reqRev > 0 && list[i].plateSuffixPendingCloud === true &&
        ringEffectiveVehiclePlateSuffixSaveRev_(list[i]) > reqRev) {
        return false;
    }
    var raw = list[i].plateSuffix;
    if (!ringGasResponseConfirmsPlateSuffix_(gasJson)) {
        return false;
    }
    if (Object.prototype.hasOwnProperty.call(gasJson, 'plateSuffix')) {
        raw = gasJson.plateSuffix;
    } else {
        raw = gasJson.vehicle.plateSuffix;
    }
    if (opts.requestPlateSuffixValue != null &&
        normalizePlateSuffixInput_(opts.requestPlateSuffixValue) !== normalizePlateSuffixInput_(raw)) {
        return false;
    }
    if (list[i].plateSuffixPendingCloud === true &&
        normalizePlateSuffixInput_(ringResolveVehiclePlateSuffix_(list[i])) !==
        normalizePlateSuffixInput_(raw) &&
        opts.requestPlateSuffixValue != null &&
        normalizePlateSuffixInput_(opts.requestPlateSuffixValue) !==
        normalizePlateSuffixInput_(ringResolveVehiclePlateSuffix_(list[i]))) {
        return false;
    }
    ringClearVehiclePlateSuffixPending_(vin, profile, raw);
    list = ringStoredVehicles_();
    i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return true;
    if (ringAdvanceVehicleServerRev_(list[i], gasJson.serverRev)) {
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    return true;
}

function ringEnqueuePlateAfterVehicleSave_(vin, plateSuffix, profile, baseServerRev) {
    return enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev);
}

function enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev, deliveryState = 'unknown') {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var scope = ringVehicleNickOwnerScope_(profile);
    var vinNorm = _normalize(vin);
    if (!scope || !vinNorm) return;
    var stableKey = 'update_vehicle_plate:' + scope + ':' + vinNorm;
    var car = ringFindLocalVehicleByOwner_(vinNorm, profile);
    var payload = {
        vin: vinNorm,
        plateSuffixOnly: true,
        plateSuffix: normalizePlateSuffixInput_(plateSuffix),
        baseServerRev: baseServerRev != null
            ? baseServerRev
            : (car ? ringVehicleBaseServerRevForPayload_(car) : null),
        plateSuffixSaveRev: car ? ringEffectiveVehiclePlateSuffixSaveRev_(car) : 1
    };
    var ownerMeta = ringRetryQueueResolveOwner_(profile);
    var entry = {
        key: stableKey,
        queueItemId: ringGenerateQueueItemId_(),
        action: 'update_vehicle',
        payload: payload,
        deliveryState,
        retryCount: 0,
        queuedAt: new Date().toISOString()
    };
    if (ownerMeta) {
        if (ownerMeta.queueOwnerAccountKind) entry.queueOwnerAccountKind = ownerMeta.queueOwnerAccountKind;
        if (ownerMeta.queueOwnerMode) entry.queueOwnerMode = ownerMeta.queueOwnerMode;
        if (ownerMeta.queueOwnerShopId) entry.queueOwnerShopId = ownerMeta.queueOwnerShopId;
        if (ownerMeta.queueOwnerUserId) entry.queueOwnerUserId = ownerMeta.queueOwnerUserId;
    }
    if (!ringGasSupportsPlateSuffixDedicated_()) ringRetryQueueMarkBlocked_(entry, 'PLATE_GAS_UNSUPPORTED', 'permanent');
    ringRetryQueueAppend_(entry);
    return ringWithRetryQueueWrite_(() => {
        const rows = ringRetryQueueRead_();
        if (!rows.some(item => item?.queueItemId === entry.queueItemId)) return;
        const pendingVehicle = rows.find(item => item && (item.action === 'vehicle' || item.action === 'update_vehicle') &&
            item.payload && !item.payload.plateSuffixOnly && !item.payload.nicknameOnly &&
            !item.blockedKind && item.deliveryState !== 'unknown' && !item.registrationDenied && !ringRetryQueueItemIsRegistrationSuppressed_(item) &&
            ringRetryQueueItemMayFlush_(item, profile) && _normalize(item.payload.vin) === vinNorm &&
            (Number(item.payload.plateSuffixSaveRev) || 0) <= payload.plateSuffixSaveRev);
        if (pendingVehicle && car) {
            pendingVehicle.payload.plateSuffix = payload.plateSuffix;
            pendingVehicle.payload.plateSuffixSaveRev = payload.plateSuffixSaveRev;
            pendingVehicle.payload.baseServerRev = ringVehicleBaseServerRevForPayload_(car);
        }
        ringRetryQueueWrite_(rows.filter(item => {
            if (!item || !ringRetryQueueItemMayFlush_(item, profile)) return true;
            if (item.queueItemId === entry.queueItemId) return !pendingVehicle || !car;
            return item.key !== stableKey || item.cancelledAt || item.deliveryState === 'unknown' || String(item.queuedAt || '') >= entry.queuedAt;
        }));
        try { ringRefreshPendingSyncBanner(); } catch (eR) { /* ignore */ }
    });
}

/** 再送直前: plateSuffixOnly の baseServerRev と plateSuffix を最新化 */
function ringRetrySyncVehiclePlateSuffixItem_(item, profile) {
    if (!item || item.action !== 'update_vehicle' || !item.payload || !item.payload.plateSuffixOnly) {
        return { item: item, drop: false };
    }
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (!profile || typeof ringRetryQueueItemMayFlush_ !== 'function' ||
        !ringRetryQueueItemMayFlush_(item, profile)) {
        return { item: item, drop: false };
    }
    var vinNorm = _normalize(item.payload.vin);
    if (!vinNorm) return { item: item, drop: false };
    var car = ringFindLocalVehicleByOwner_(vinNorm, profile);
    if (!car) return { item: item, drop: false };
    var localRev = car.plateSuffixPendingCloud === true ? ringEffectiveVehiclePlateSuffixSaveRev_(car) : 0;
    var queuedRev = parseInt(item.payload.plateSuffixSaveRev, 10) || 0;
    if (!localRev || !queuedRev || queuedRev > localRev || car.plateSuffixPendingCloud !== true ||
        item.payload.baseServerRev == null) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    if (queuedRev === localRev && normalizePlateSuffixInput_(item.payload.plateSuffix) !== normalizePlateSuffixInput_(car.plateSuffix)) {
        ringRetryQueueMarkBlocked_(item, 'RETRY_REVIEW_REQUIRED', 'review');
        return { item: item, drop: false };
    }
    item.payload.plateSuffix = normalizePlateSuffixInput_(car.plateSuffix);
    item.payload.plateSuffixSaveRev = ringEffectiveVehiclePlateSuffixSaveRev_(car);
    item.payload.baseServerRev = ringVehicleBaseServerRevForPayload_(car);
    return { item: item, drop: false };
}

function ringParseYmdParts_(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '').trim());
    if (!m) return null;
    return { y: parseInt(m[1], 10), m: parseInt(m[2], 10), d: parseInt(m[3], 10) };
}

function ringYmdFromParts_(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}

function ringDaysInMonth_(y, m) {
    return new Date(y, m, 0).getDate();
}

/** @param {Date} d */
function ringFormatDateToYmdJst_(d) {
    if (!d || isNaN(d.getTime())) return '';
    return new Date(d.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function ringFormatDateToYmdLocal_(d) {
    if (!d || isNaN(d.getTime())) return '';
    return ringYmdFromParts_(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function ringAddMonthsToYmd_(ymd, deltaMonths) {
    var p = ringParseYmdParts_(ymd);
    if (!p) return '';
    var total = (p.y * 12 + (p.m - 1)) + deltaMonths;
    var ny = Math.floor(total / 12);
    var nm = (total % 12) + 1;
    var nd = Math.min(p.d, ringDaysInMonth_(ny, nm));
    return ringYmdFromParts_(ny, nm, nd);
}


function ringComplianceYmd_(value) {
    if (!value) return '';
    var text = String(value).trim().replace(/[０-９]/g, function(ch){return String.fromCharCode(ch.charCodeAt(0)-0xFEE0);});
    if (/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(text)) {
        var date = new Date(text);
        return !ringComplianceYmd_(text.slice(0,10)) || isNaN(date.getTime()) ? '' : ringFormatDateToYmdJst_(date);
    }
    var m = text.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
    if (!m) return '';
    var ymd = m[1] + '-' + m[2].padStart(2,'0') + '-' + m[3].padStart(2,'0');
    var d = new Date(ymd + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0,10) === ymd ? ymd : '';
}

function ringFleetShakenReason_(vehicle,start,end,today) {
    today = today || ringFormatDateToYmdJst_(new Date());
    var expiry = ringComplianceYmd_(vehicle?.nextShaken);
    if (vehicle?.shakenProjectionPending) return 'FLEET_SHAKEN_PENDING';
    if (vehicle?.shakenProjectionReview) return 'FLEET_SHAKEN_REVIEW';
    if (!expiry) return 'FLEET_SHAKEN_REQUIRED';
    if (today > expiry || start > expiry) return 'FLEET_SHAKEN_EXPIRED';
    return end > expiry ? 'FLEET_SHAKEN_END_AFTER_EXPIRY' : '';
}

function ringComplianceMessage_(code) {
    return ({
        FLEET_SHAKEN_REQUIRED:'車検満了日を確認してください',
        FLEET_SHAKEN_EXPIRED:'車検切れ、または貸出開始日が車検満了日を過ぎています',
        FLEET_SHAKEN_END_AFTER_EXPIRY:'返却予定日が車検満了日を超えています',
        FLEET_SHAKEN_PENDING:'車検情報の車両台帳への反映が完了していません',
        SHAKEN_PROJECTION_RETRY:'車検履歴は保存済みです。車両台帳への反映を再試行します。',
        FLEET_SHAKEN_REVIEW:'車検満了日の根拠を確認できません。車両情報から確認してください。',
        STALE_MAINTENANCE_SAVE:'アカウントが変わったため保存を停止しました。元のアカウントで入力内容を確認してください。',
        INSPECTION_SLOT_REQUIRED:'対応する予定日を選ぶか、確認待ちで保存してください。',
        MAINTENANCE_SAVE_LOCK_REQUIRED:'このブラウザでは安全に保存できません。入力を残したまま対応ブラウザを確認してください。',
        MAINTENANCE_RECEIPT_STORAGE_REQUIRED:'送信を開始できませんでした。端末の空き容量を確認してからもう一度保存してください。',
        COMPLIANCE_HISTORY_COLUMN_UNAVAILABLE:'車検・法定点検の記録設定を確認してください',
        COMPLIANCE_CLIENT_UPDATE_REQUIRED:'車検記録を訂正・削除するにはアプリを最新版に更新してください。',
        RETRY_OPERATION_CLOSED:'この操作は登録キャンセル済みです。',
        pending:'整備履歴は保存済みです。車両台帳への反映を再試行します。',
        awaiting_vehicle:'整備履歴は保存済みです。車両登録時に車検実績を照合します。',
        review:'整備履歴は保存済みです。車検満了日は車両情報で確認してください。',
        superseded:'整備履歴は保存済みです。車両台帳には新しい車検情報があります。',
        inspection_review:'整備履歴は保存済みです。対応する法定点検予定を確認してください。',
        shaken_lock_wait:'入力内容をこの端末に保持しました。このブラウザでは安全に送信できません。ホームの未送信データから確認できます。'
    })[code] || '';
}

function ringLegalStateForToday_(state) {
    if (!state?.outstanding) return state || {};
    var today = ringFormatDateToYmdJst_(new Date());
    return {...state,next:state.outstanding.filter(date=>date>=today).at(-1) || '',
        overdue:state.outstanding.find(date=>date<today) || ''};
}

function ringFleetWarningPhase_(vehicle,day) {
    var expiry = ringComplianceYmd_(vehicle?.nextShaken);
    if (!expiry) return '';
    if (day > expiry) return 'overdue';
    if (day === expiry) return 'expiry';
    if (day >= ringAddMonthsToYmd_(expiry,-1)) return 'red';
    if (day >= ringAddMonthsToYmd_(expiry,-2)) return 'pink';
    return '';
}

function ringShakenTwoMonthsBeforeYmd_(nextShaken) {
    var ymd = ringComplianceYmd_(nextShaken);
    return ymd ? ringAddMonthsToYmd_(ymd,-2) : '';
}

function ringYmdCompare_(a, b) {
    a = String(a || '').trim();
    b = String(b || '').trim();
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
}

function ringFleetDateRangesOverlap_(startA, endA, startB, endB) {
    if (ringYmdCompare_(startA, endA) > 0 || ringYmdCompare_(startB, endB) > 0) return false;
    return ringYmdCompare_(startA, endB) <= 0 && ringYmdCompare_(startB, endA) <= 0;
}

function ringFleetBookingBlocksCalendar_(status) {
    var s = String(status || '').trim().toLowerCase();
    return s === 'reserved' || s === 'confirmed' || s === 'out';
}

/** 空車検索・重複判定と同じブロック対象（GAS fleetBookingStatusBlocks_ と一致） */
function ringFleetBookingBlocksAvailability_(status) {
    return ringFleetBookingBlocksCalendar_(status);
}

/**
 * 1件の予約が指定期間の空車を妨げるか（店舗・VINは呼び出し側で絞り込み済み想定）
 * out は返却処理完了まで全期間ブロック（予定返却日経過後も空車にしない）
 */
function ringFleetBookingBlocksVinForRange_(booking, vin, startYmd, endYmd) {
    if (!booking) return false;
    var v = ringNormalizeFleetVin_(vin);
    if (!v || ringNormalizeFleetVin_(booking.vin) !== v) return false;
    var st = String(booking.status || '').trim().toLowerCase();
    if (!ringFleetBookingBlocksAvailability_(st)) return false;
    if (st === 'out') return true;
    return ringFleetDateRangesOverlap_(booking.startDate, booking.endDate, startYmd, endYmd);
}

function ringFleetVinAvailableForRange_(vin, startYmd, endYmd, bookings) {
    if (!ringNormalizeFleetVin_(vin) || !startYmd || !endYmd) return false;
    if (ringYmdCompare_(startYmd, endYmd) > 0) return false;
    var list = Array.isArray(bookings) ? bookings : [];
    for (var i = 0; i < list.length; i++) {
        if (ringFleetBookingBlocksVinForRange_(list[i], vin, startYmd, endYmd)) return false;
    }
    return true;
}

function ringFleetVinHasUncheckedOut_(vin, bookings) {
    var v = ringNormalizeFleetVin_(vin);
    return !!v && (Array.isArray(bookings) ? bookings : []).some(function (b) {
        return b && ringNormalizeFleetVin_(b.vin) === v && String(b.status || '').trim().toLowerCase() === 'out';
    });
}

function ringFleetListActiveOutBookings_(profile, bookings) {
    return ringFleetBookingsShopScoped_(profile, bookings).filter(function (b) {
        return b && String(b.status || '').trim().toLowerCase() === 'out';
    });
}

function ringFleetOutReturnIsOverdue_(booking) {
    if (!booking || String(booking.status || '').toLowerCase() !== 'out') return false;
    var end = String(booking.endDate || '').trim();
    if (!end) return false;
    var today = ringFormatDateToYmdLocal_(new Date());
    return ringYmdCompare_(end, today) < 0;
}

/**
 * 貸出開始（→out）可否。status 判定は「現在の予約状態」を使う（patch 後の out を渡さない）。
 * @param {object} booking 現在の予約行
 * @param {string} [todayYmd]
 * @param {{ fromStatus?: string }} [opts]
 */
function ringFleetCheckoutStartAllowed_(booking, todayYmd, opts) {
    opts = opts || {};
    if (!booking) return { ok: false, error: 'BOOKING_NOT_FOUND' };
    var st = String(opts.fromStatus != null ? opts.fromStatus : booking.status || '').toLowerCase();
    if (st === 'returned' || st === 'cancelled') {
        return { ok: false, error: 'BOOKING_STATUS_INVALID', from: st };
    }
    if (st !== 'reserved' && st !== 'confirmed') {
        return { ok: false, error: 'BOOKING_STATUS_INVALID', from: st };
    }
    var start = String(booking.startDate || '').trim();
    if (!start) return { ok: false, error: 'BOOKING_DATES_REQUIRED' };
    var today = todayYmd || ringFormatDateToYmdJst_(new Date());
    if (ringYmdCompare_(today, start) < 0) {
        return { ok: false, error: 'BOOKING_CHECKOUT_TOO_EARLY', minStartDate: start };
    }
    return { ok: true };
}

function ringFleetBookingsShopScoped_(profile, bookings) {
    var shopKey = ringFleetBookingsShopKey_(profile);
    if (!shopKey) return [];
    return (Array.isArray(bookings) ? bookings : []).filter(function (b) {
        return b && ringFleetBookingShopId_(b) === shopKey;
    });
}

/**
 * 指定期間に空車のフリート車両を返す（表示用。保存時は必ず GAS 重複チェック）
 */
function ringFleetSearchAvailableVehicles_(profile, vehicles, startYmd, endYmd, bookings, categoryTab) {
    var base = Array.isArray(vehicles) ? vehicles : [];
    var tab = categoryTab || 'fleet_all';
    var filtered = typeof ringFilterVehiclesByCategoryTab_ === 'function'
        ? ringFilterVehiclesByCategoryTab_(base, tab) : base;
    filtered = filtered.filter(function (v) {
        return v && typeof ringIsFleetVehicleCategory_ === 'function' && ringIsFleetVehicleCategory_(v.vehicleCategory);
    });
    var shopBookings = ringFleetBookingsShopScoped_(profile, bookings);
    return filtered.filter(function (v) {
        return !ringFleetShakenReason_(v,startYmd,endYmd) && ringFleetVinAvailableForRange_(v.vin, startYmd, endYmd, shopBookings);
    });
}

/** サーバー同期が成功した直後のみ true（キャッシュのみ・オフラインは false） */
function ringFleetBookingsSyncIsFresh_(syncMeta) {
    if (!syncMeta) return false;
    return syncMeta.ok === true && syncMeta.fromCache !== true;
}

/**
 * 空車検索期間をカバーする月の予約をサーバーから同期
 * @returns {Promise<{ok:boolean, bookings:Array, fromCache:boolean}>}
 */
async function ringFleetEnsureBookingsSyncedForRange_(profile, startYmd, endYmd) {
    var requestContext = ringCaptureRequestContext_();
    var currentProfile = getCurrentProfile();
    if (!profile || !currentProfile || String(profile.shopId || '') !== String(currentProfile.shopId || '')) return ringFleetReadFailure_('STALE_SESSION', []);
    var ps = ringParseYmdParts_(startYmd);
    var pe = ringParseYmdParts_(endYmd);
    if (!ps || !pe || !profile || !profile.shopId) {
        return { ok: false, bookings: [], fromCache: true, error: 'BAD_INPUT' };
    }
    var y = ps.y;
    var m = ps.m;
    var endY = pe.y;
    var endM = pe.m;
    var ok = true;
    var guard = 0;
    while (guard < 36) {
        guard++;
        var res = await syncFleetBookingsFromServer(y, m);
        if (!ringRequestContextIsCurrent_(requestContext)) return ringFleetReadFailure_('STALE_SESSION', []);
        if (res?.denied) return res;
        if (!res || !res.ok) ok = false;
        if (y === endY && m === endM) break;
        m++;
        if (m > 12) { m = 1; y++; }
        if (y > endY + 1) break;
    }
    return {
        ok: ok,
        fromCache: !ok,
        bookings: loadFleetBookingsLocal_(profile)
    };
}

function ringFleetBookingOverlapsMonth_(booking, year, month) {
    if (!booking) return false;
    var ms = month < 10 ? '0' + month : String(month);
    var monthStart = year + '-' + ms + '-01';
    var last = ringDaysInMonth_(year, month);
    var monthEnd = year + '-' + ms + '-' + (last < 10 ? '0' + last : String(last));
    return ringFleetDateRangesOverlap_(booking.startDate, booking.endDate, monthStart, monthEnd);
}

/**
 * 月表示用週グリッド（日曜始まり、ローカル日付）
 * @returns {Array<Array<{ymd:string,y:number,m:number,d:number}|null>>}
 */
function ringFleetCalendarWeeksJst_(year, month) {
    var weeks = [];
    var firstDow = new Date(year, month - 1, 1).getDay();
    var dim = ringDaysInMonth_(year, month);
    var day = 1;
    var week = [];
    var i;
    for (i = 0; i < firstDow; i++) week.push(null);
    while (day <= dim) {
        week.push({ y: year, m: month, d: day, ymd: ringYmdFromParts_(year, month, day) });
        if (week.length === 7) {
            weeks.push(week);
            week = [];
        }
        day++;
    }
    if (week.length) {
        while (week.length < 7) week.push(null);
        weeks.push(week);
    }
    return weeks;
}

/**
 * 週内での予約帯（列インデックス 0-6）
 */
function ringFleetBookingBarInWeek_(booking, week) {
    if (!booking || !week || !week.length) return null;
    var start = String(booking.startDate || '').trim();
    var end = String(booking.endDate || '').trim();
    if (!start || !end) return null;
    var startCol = -1;
    var endCol = -1;
    for (var c = 0; c < 7; c++) {
        var cell = week[c];
        if (!cell) continue;
        if (ringYmdCompare_(cell.ymd, start) >= 0 && ringYmdCompare_(cell.ymd, end) <= 0) {
            if (startCol < 0) startCol = c;
            endCol = c;
        }
    }
    if (startCol < 0) return null;
    return { startCol: startCol, endCol: endCol, span: endCol - startCol + 1 };
}

function ringFleetInspectYmdForVehicle_(vehicle) {
    if (!vehicle) return '';
    var d = typeof ringCalcNextLegalInspectionDate_ === 'function'
        ? ringCalcNextLegalInspectionDate_(vehicle)
        : null;
    if (!d) return '';
    return ringFormatDateToYmdJst_(d instanceof Date ? d : new Date(d));
}

function ringFleetBookingsStore_() {
    var raw = safeJsonParse(localStorage.getItem(DB_FLEET_BOOKINGS_BY_SHOP), null);
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function ringFleetBookingsShopKey_(profile) {
    if (!profile) return '';
    var shopId = String(profile.shopId || '').trim();
    if (shopId) return shopId;
    return '';
}

/** Cache namespace digest: never persist credentials in cache keys. SHA-256, UTF-8. */
function ringFleetCacheDigest_(text) {
    var bytes = unescape(encodeURIComponent(text)), words = [], h = [], k = [], prime = 2;
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    while (k.length < 64) {
        var isPrime = true;
        for (var d = 2; d * d <= prime; d++) if (prime % d === 0) { isPrime = false; break; }
        if (isPrime) { if (h.length < 8) h.push((Math.sqrt(prime) * 4294967296) | 0); k.push((Math.cbrt(prime) * 4294967296) | 0); }
        prime++;
    }
    for (var i = 0; i < bytes.length; i++) words[i >> 2] = (words[i >> 2] || 0) | bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    words[bytes.length >> 2] = (words[bytes.length >> 2] || 0) | 0x80 << (24 - (bytes.length % 4) * 8);
    var blocks = Math.ceil((bytes.length + 9) / 64);
    words[blocks * 16 - 1] = bytes.length * 8;
    for (var off = 0; off < blocks * 16; off += 16) {
        var w = [], a = h.slice();
        for (i = 0; i < 64; i++) {
            if (i < 16) w[i] = words[off + i] | 0;
            else { var x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rotr(x,7)^rotr(x,18)^(x>>>3)) + w[i - 7] + (rotr(y,17)^rotr(y,19)^(y>>>10))) | 0; }
            var t1 = (a[7] + (rotr(a[4],6)^rotr(a[4],11)^rotr(a[4],25)) + ((a[4]&a[5])^(~a[4]&a[6])) + k[i] + w[i]) | 0;
            var t2 = ((rotr(a[0],2)^rotr(a[0],13)^rotr(a[0],22)) + ((a[0]&a[1])^(a[0]&a[2])^(a[1]&a[2]))) | 0;
            a = [(t1+t2)|0,a[0],a[1],a[2],(a[3]+t1)|0,a[4],a[5],a[6]];
        }
        for (i = 0; i < 8; i++) h[i] = (h[i] + a[i]) | 0;
    }
    return h.map(function(n){return (n>>>0).toString(16).padStart(8,'0');}).join('');
}

var ringFleetCacheKeyMemo_ = null;
function ringFleetBookingsCacheKey_(profile) {
    var current = getCurrentProfile();
    var ctx = ringCaptureRequestContext_();
    if (!profile || !current || !ctx.token || !profile.shopId || !profile.userId ||
        String(profile.shopId) !== String(current.shopId) || String(profile.userId) !== String(current.userId)) return '';
    if (!ringFleetCacheKeyMemo_ || ringFleetCacheKeyMemo_.scope !== ctx.scope) ringFleetCacheKeyMemo_ = {scope:ctx.scope,key:'session-v2:' + ringFleetCacheDigest_(ctx.scope)};
    return ringFleetCacheKeyMemo_.key;
}

/** Resolve canonical VIN only within the current shop. Never guess between duplicate rows.
 * The original VIN remains the draft/storage key. */
function ringFindFleetVehicleByVin_(list, vin, profile) {
    var sid = String(profile && profile.shopId || '').trim();
    var key = ringNormalizeFleetVin_(vin);
    var matches = (list || []).filter(function(v) {
        return v && sid && key && String(v.shopId || '').trim() === sid && ringNormalizeFleetVin_(v.vin) === key;
    });
    return { vehicle: matches.length === 1 ? matches[0] : null, error: matches.length > 1 ? 'AMBIGUOUS_VIN' : (matches.length ? '' : 'VEHICLE_NOT_FOUND') };
}

/** この店舗の予約を一度でもサーバーから取得・保存済みか（空配列も「取得済み」） */
function ringFleetBookingsHasLocalSnapshot_(profile) {
    var shopKey = ringFleetBookingsCacheKey_(profile);
    if (!shopKey) return false;
    return Array.isArray(ringFleetBookingsStore_()[shopKey]);
}

function ringFleetBookingShopId_(b) {
    return b ? String(b.shopId || '').trim() : '';
}

function ringMergeFleetBookingsDedupe_(baseList, extra) {
    var map = new Map();
    (Array.isArray(baseList) ? baseList : []).forEach(function (b) {
        if (!b) return;
        var id = String(b.bookingId || '').trim();
        if (!id) return;
        map.set(id, Object.assign({}, b));
    });
    (Array.isArray(extra) ? extra : []).forEach(function (b) {
        if (!b) return;
        var id = String(b.bookingId || '').trim();
        if (!id) return;
        if (!map.has(id)) map.set(id, Object.assign({}, b));
    });
    return Array.from(map.values());
}

function migrateLegacyFleetBookingsForShop_(profile) {
    var shopKey = ringFleetBookingsShopKey_(profile);
    if (!shopKey) return;
    var legacy = safeJsonParse(localStorage.getItem(DB_FLEET_BOOKINGS_LEGACY), []);
    if (!Array.isArray(legacy) || !legacy.length) return;
    var store = ringFleetBookingsStore_();
  var legacyByShop = {};
  legacy.forEach(function (b) {
    if (!b) return;
    var sid = ringFleetBookingShopId_(b);
    if (!sid) return;
    if (!legacyByShop[sid]) legacyByShop[sid] = [];
    legacyByShop[sid].push(b);
  });
  var storeChanged = false;
  Object.keys(legacyByShop).forEach(function (sid) {
    var merged = ringMergeFleetBookingsDedupe_(store[sid], legacyByShop[sid]);
    var filtered = merged.filter(function (b) { return ringFleetBookingShopId_(b) === sid; });
    if (filtered.length) {
      store[sid] = filtered;
      storeChanged = true;
    }
  });
  if (storeChanged) {
    localStorage.setItem(DB_FLEET_BOOKINGS_BY_SHOP, JSON.stringify(store));
  }
  var remaining = legacy.filter(function (b) {
    if (!b) return true;
    var sid = ringFleetBookingShopId_(b);
    if (!sid) return true;
    var id = String(b.bookingId || '').trim();
    if (!id) return true;
    var bucket = store[sid];
    if (!Array.isArray(bucket)) return true;
    return !bucket.some(function (x) { return String(x.bookingId || '').trim() === id; });
  });
  if (remaining.length) {
    localStorage.setItem(DB_FLEET_BOOKINGS_LEGACY, JSON.stringify(remaining));
  } else {
    localStorage.removeItem(DB_FLEET_BOOKINGS_LEGACY);
  }
}

const DB_FLEET_CREATE_UNRESOLVED = 'nappy_fleet_create_unresolved_v1';

function ringNormalizeFleetVin_(vin) {
    var s = String(vin == null ? '' : vin).replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });
    return s.toUpperCase().replace(/[-ー－\s]/g, '');
}

/** 貸出先（個人名・法人名）— 前後空白除去・改行禁止・最大60文字 */
function ringFleetNormalizeLendeeName_(raw) {
    if (raw == null) return '';
    var s = String(raw).replace(/[\r\n\u0000-\u001f\u007f<>`]/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length > 60) s = s.slice(0, 60);
    return s;
}

function ringFleetCreateSnapshot_(vin, startDate, endDate, status, lendeeName) {
    return {
        vin: ringNormalizeFleetVin_(vin),
        startDate: String(startDate || '').trim(),
        endDate: String(endDate || '').trim(),
        status: String(status || 'reserved').trim().toLowerCase(),
        lendeeName: ringFleetNormalizeLendeeName_(lendeeName != null ? lendeeName : '')
    };
}

function ringFleetLendeeForSubmit_(input, snapshot) {
    if (input && Object.prototype.hasOwnProperty.call(input, 'lendeeName')) {
        return ringFleetNormalizeLendeeName_(input.lendeeName);
    }
    if (snapshot && snapshot.lendeeName != null) {
        return ringFleetNormalizeLendeeName_(snapshot.lendeeName);
    }
    return '';
}

function ringFleetSnapshotEquals_(a, b) {
    if (!a || !b) return false;
    var sa = ringFleetCreateSnapshot_(a.vin, a.startDate, a.endDate, a.status, a.lendeeName);
    var sb = ringFleetCreateSnapshot_(b.vin, b.startDate, b.endDate, b.status, b.lendeeName);
    return sa.vin === sb.vin && sa.startDate === sb.startDate && sa.endDate === sb.endDate && sa.status === sb.status
        && sa.lendeeName === sb.lendeeName;
}

function ringLoadFleetCreateUnresolvedRoot_() {
    var raw = safeJsonParse(localStorage.getItem(DB_FLEET_CREATE_UNRESOLVED), null);
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function ringSaveFleetCreateUnresolvedRoot_(root) {
    localStorage.setItem(DB_FLEET_CREATE_UNRESOLVED, JSON.stringify(root || {}));
}

function ringGetShopFleetUnresolvedMap_(profile) {
    var shopId = ringFleetBookingsShopKey_(profile);
    if (!shopId) return {};
    var root = ringLoadFleetCreateUnresolvedRoot_();
    var bucket = root[shopId];
    return bucket && typeof bucket === 'object' && !Array.isArray(bucket) ? bucket : {};
}

function ringListFleetUnresolved_(profile) {
    var shopId = ringFleetBookingsShopKey_(profile);
    var map = ringGetShopFleetUnresolvedMap_(profile);
    return Object.keys(map).map(function (k) {
        var u = map[k];
        if (!u || String(u.shopId || '').trim() !== shopId) return null;
        return Object.assign({}, u, {
            snapshot: ringFleetCreateSnapshot_(
                u.snapshot && u.snapshot.vin,
                u.snapshot && u.snapshot.startDate,
                u.snapshot && u.snapshot.endDate,
                u.snapshot && u.snapshot.status,
                u.snapshot && u.snapshot.lendeeName
            )
        });
    }).filter(Boolean);
}

function ringSaveFleetCreateUnresolved_(profile, clientRequestId, snapshot) {
    var shopId = ringFleetBookingsShopKey_(profile);
    if (!shopId || !clientRequestId) return;
    var root = ringLoadFleetCreateUnresolvedRoot_();
    if (!root[shopId]) root[shopId] = {};
    root[shopId][clientRequestId] = {
        clientRequestId: clientRequestId,
        shopId: shopId,
        snapshot: ringFleetCreateSnapshot_(snapshot.vin, snapshot.startDate, snapshot.endDate, snapshot.status, snapshot.lendeeName),
        savedAt: new Date().toISOString()
    };
    ringSaveFleetCreateUnresolvedRoot_(root);
}

function ringClearFleetCreateUnresolved_(profile, clientRequestId) {
    var shopId = ringFleetBookingsShopKey_(profile);
    if (!shopId || !clientRequestId) return;
    var root = ringLoadFleetCreateUnresolvedRoot_();
    if (!root[shopId] || !root[shopId][clientRequestId]) return;
    delete root[shopId][clientRequestId];
    if (!Object.keys(root[shopId]).length) delete root[shopId];
    ringSaveFleetCreateUnresolvedRoot_(root);
}

function ringFleetBookingMatchesSnapshot_(booking, snapshot) {
    if (!booking || !snapshot) return false;
    return ringFleetSnapshotEquals_(ringFleetCreateSnapshot_(booking.vin, booking.startDate, booking.endDate, booking.status), snapshot);
}

function ringFleetRequestFingerprintFromSnapshot_(snapshot) {
    var s = ringFleetCreateSnapshot_(snapshot.vin, snapshot.startDate, snapshot.endDate, snapshot.status);
    return s.vin + '|' + s.startDate + '|' + s.endDate + '|' + s.status;
}

async function lookupFleetBookingByClientRequest_(clientRequestId) {
    try {
        return await sendToGAS_Safe('lookup_fleet_booking_by_client_request', { clientRequestId: clientRequestId }, { silentToast: true });
    } catch (e) {
        return { success: false, error: 'NETWORK', lookupFailed: true };
    }
}

async function invalidateFleetBookingRequest_(clientRequestId, snapshot) {
    var snap = ringFleetCreateSnapshot_(snapshot.vin, snapshot.startDate, snapshot.endDate, snapshot.status);
    try {
        return await sendToGAS_Safe('invalidate_fleet_booking_request', {
            clientRequestId: clientRequestId,
            requestFingerprint: ringFleetRequestFingerprintFromSnapshot_(snap),
            vin: snap.vin,
            startDate: snap.startDate,
            endDate: snap.endDate,
            status: snap.status
        }, { silentToast: true });
    } catch (e) {
        return { success: false, error: 'NETWORK', networkFailure: true };
    }
}

function ringFleetGasFailureFromCatch_(err) {
    var gas = err && err.gasResponse;
    // A missing error field (e.g. truncated/empty JSON) is not a confirmed server rejection.
    if (!gas || typeof gas !== 'object' || gas.success === true || !String(gas.error || '').trim()) return null;
    var out = Object.assign({}, gas);
    out.networkFailure = false;
    if (!out.error && err && err.message) out.error = String(err.message).trim();
    return out.error ? out : null;
}

async function ringFleetPostCreateBooking_(body) {
    try {
        var json = await sendToGAS_Safe('create_fleet_booking', body, { silentToast: true });
        return json;
    } catch (err) {
        var gasFail = ringFleetGasFailureFromCatch_(err);
        if (gasFail) return gasFail;
        return {
            success: false,
            error: 'NETWORK',
            networkFailure: true,
            message: String(err && err.message ? err.message : err || '')
        };
    }
}

/** 通信失敗ではなく、GASが確定拒否した業務エラー */
function ringFleetBookingCreateDefiniteError_(json) {
    if (!json || json.success === true || json.networkFailure) return false;
    var e = String(json.error || '').trim();
    return /^FLEET_SHAKEN_/.test(e) || e === 'BOOKING_OVERLAP' || e === 'FLEET_VEHICLE_OUTSTANDING' || e === 'BOOKING_DATES_INVALID'
        || e === 'BOOKING_DATES_REQUIRED' || e === 'FLEET_VEHICLE_NOT_FOUND' || e === 'FLEET_VEHICLE_CATEGORY_DENIED'
        || e === 'CLIENT_REQUEST_VOIDED' || e === 'CLIENT_REQUEST_ID_MISMATCH' || e === 'VIN_REQUIRED';
}

/**
 * レンタカー予約 API エラーを利用者向け文言へ（内部コードは画面に出さない）
 */
function ringFleetBookingUserMessage_(code, fallback) {
    var e = String(code || '').trim();
    var compliance = ringComplianceMessage_(e);
    if (compliance) return compliance;
    if (!e) return fallback || '処理できませんでした。しばらくしてから再試行してください。';
    if (e === 'BOOKING_OVERLAP' || e === 'FLEET_VEHICLE_OUTSTANDING') {
        return 'この期間は既に予約があるか、車両が未返却の貸出中です。空き状況を更新して選び直してください。';
    }
    if (e === 'BOOKING_CHECKOUT_TOO_EARLY') {
        return '予約開始日の前には貸出開始できません。';
    }
    if (e === 'BOOKING_BASE_REV_REQUIRED' || e === 'BOOKING_CONFLICT') {
        return '他の端末で予約が更新されました。画面を更新してから再試行してください。';
    }
    if (e === 'BOOKING_PATCH_INVALID') {
        return '開始日の変更と貸出開始は同時にできません。先に開始日を保存してください。';
    }
    if (e === 'BOOKING_NOT_FOUND') return '予約が見つかりません。画面を更新してください。';
    if (e === 'BOOKING_STATUS_INVALID') return 'この予約の状態では実行できません。';
    if (e === 'BOOKING_DATES_REQUIRED' || e === 'BOOKING_DATES_INVALID') {
        return '予約の期間を確認してください。';
    }
    if (e === 'FLEET_BOOKINGS_SCHEMA_INVALID' || e === 'BOOKING_ROW_SCHEMA_MISMATCH') {
        return '予約データの形式を確認できませんでした。管理者に連絡してください。';
    }
    if (e === 'CLIENT_REQUEST_VOIDED') return '前回の送信は無効化されています。内容を確認して再度お試しください。';
    if (e === 'OFFLINE' || e === 'OFFLINE_OR_SESSION_CHANGED') {
        return 'オフラインのため操作できません。接続を確認して再試行してください。';
    }
    if (/AUTH_|SESSION_|STALE_SESSION/.test(e)) {
        return 'ログインの有効期限が切れました。もう一度ログインしてください。';
    }
    if (/NETWORK|TIMEOUT|HTTP_|Failed to fetch/i.test(e)) {
        return '通信できませんでした。接続を確認してください。';
    }
    return fallback || '処理できませんでした。しばらくしてから再試行してください。';
}

function ringFleetBookingCreateRejectMessage_(json) {
    var e = json && json.error ? String(json.error).trim() : '';
    if (!e) return '予約を保存できませんでした。';
    return ringFleetBookingUserMessage_(e, '予約を保存できませんでした。');
}

function ringFleetApplyDefiniteCreateReject_(profile, clientRequestId, createJson) {
    if (clientRequestId) ringClearFleetCreateUnresolved_(profile, clientRequestId);
    return {
        outcome: 'definite_reject',
        json: createJson,
        message: ringFleetBookingCreateRejectMessage_(createJson)
    };
}

function ringFleetPersistBookingLocally_(profile, booking) {
    if (!booking) return;
    var list = loadFleetBookingsLocal_(profile);
    var id = String(booking.bookingId || '').trim();
    var idx = list.findIndex(function (b) { return String(b.bookingId) === id; });
    if (idx >= 0) list[idx] = ringFleetNewerBooking_(list[idx], booking);
    else list.push(booking);
    saveFleetBookingsForShop_(profile, list);
}

/**
 * 新規予約フォーム送信（未解決状態・照会・明示選択を含む）
 * @param {object} profile
 * @param {object} input { vin, startDate, endDate, status?, resolveAction?, confirmAddNew? }
 */
async function ringFleetHandleCreateBookingSubmit_(profile, input) {
    input = input || {};
    var requestContext = ringCaptureRequestContext_();
    var currentProfile = getCurrentProfile();
    if (!currentProfile || !profile || String(profile.shopId || '') !== String(currentProfile.shopId || '')) {
        return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { outcome: 'error', json: { success: false, error: 'OFFLINE' } };
    }
    if (input.voidOriginalAndCreate === true && input.confirmProceed === true) {
        var actVoid = ringListFleetUnresolved_(profile)[0];
        if (!actVoid) return { outcome: 'error', message: '未解決の送信がありません' };
        var invVoid = await invalidateFleetBookingRequest_(actVoid.clientRequestId, actVoid.snapshot);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
        if (!invVoid || invVoid.success !== true || invVoid.confirmed !== true) {
            return {
                outcome: 'ambiguous',
                unresolved: actVoid,
                json: invVoid,
                message: '元の送信要求を無効化できませんでした。結果が不明なまま新規登録は行いません。'
            };
        }
        if (invVoid.status === 'already_created' && invVoid.booking) {
            return {
                outcome: 'needs_user_choice',
                unresolved: actVoid,
                existingBooking: invVoid.booking,
                pendingInput: ringFleetCreateSnapshot_(input.vin, input.startDate, input.endDate, input.status, input.lendeeName),
                message: '元の予約はサーバーに既に登録されています。'
            };
        }
        ringClearFleetCreateUnresolved_(profile, actVoid.clientRequestId);
        var nextInput = Object.assign({}, input);
        delete nextInput.voidOriginalAndCreate;
        delete nextInput.confirmProceed;
        delete nextInput.resolveAction;
        return ringFleetHandleCreateBookingSubmit_(profile, nextInput);
    }
    if (input.recheckOnly === true) {
        var only = ringListFleetUnresolved_(profile)[0];
        if (!only) return { outcome: 'none', message: '未解決の送信はありません' };
        var lu = await lookupFleetBookingByClientRequest_(only.clientRequestId);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
        if (!lu || lu.success !== true) {
            return { outcome: 'ambiguous', unresolved: only, message: '予約の保存結果を確認できませんでした', json: lu };
        }
        if (lu.found && lu.booking) {
            return { outcome: 'needs_user_choice', unresolved: only, existingBooking: lu.booking, pendingInput: only.snapshot, message: 'サーバーに前回の予約が見つかりました。' };
        }
        return {
            outcome: 'not_found_confirm',
            unresolved: only,
            pendingInput: only.snapshot,
            message: 'サーバーに予約は見つかりませんが、遅延到着の可能性があります。新規登録の前に元の送信を無効化してください。'
        };
    }
    var snapshot = ringFleetCreateSnapshot_(input.vin, input.startDate, input.endDate, input.status || 'reserved', input.lendeeName);
    var unresolvedList = ringListFleetUnresolved_(profile);
    var active = unresolvedList.length ? unresolvedList[0] : null;

    if (input.resolveAction === 'update_existing' && input.bookingId) {
        var updPayload = {
            bookingId: input.bookingId,
            baseServerRev: input.baseServerRev,
            startDate: snapshot.startDate,
            endDate: snapshot.endDate,
            status: snapshot.status,
            lendeeName: ringFleetLendeeForSubmit_(input, snapshot)
        };
        var upd = await updateFleetBookingOnServer_(updPayload);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
        if (upd && upd.success && active) {
            ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
        }
        return { outcome: upd && upd.success ? 'resolved_update' : 'error', json: upd, snapshot: snapshot };
    }

    if (input.resolveAction === 'add_new' && input.confirmAddNew === true) {
        if (active) {
            var luAdd = await lookupFleetBookingByClientRequest_(active.clientRequestId);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
            if (luAdd && luAdd.success && luAdd.found && luAdd.booking) {
                ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
            } else if (!luAdd || luAdd.success !== true) {
                return {
                    outcome: 'ambiguous',
                    unresolved: active,
                    json: luAdd,
                    snapshot: snapshot,
                    message: '元の予約の確認ができませんでした。'
                };
            } else {
                var invAdd = await invalidateFleetBookingRequest_(active.clientRequestId, active.snapshot);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
                if (!invAdd || invAdd.success !== true || invAdd.confirmed !== true) {
                    return {
                        outcome: 'ambiguous',
                        unresolved: active,
                        json: invAdd,
                        snapshot: snapshot,
                        message: '元の送信を無効化できませんでした。'
                    };
                }
                if (invAdd.status === 'already_created' && invAdd.booking) {
                    ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
                } else {
                    ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
                }
            }
        }
        var newId = ringNewFleetClientRequestId_();
        ringSaveFleetCreateUnresolved_(profile, newId, snapshot);
        var addBody = {
            vin: snapshot.vin,
            startDate: snapshot.startDate,
            endDate: snapshot.endDate,
            status: snapshot.status,
            clientRequestId: newId,
            lendeeName: ringFleetLendeeForSubmit_(input, snapshot)
        };
        var addJson = await ringFleetPostCreateBooking_(addBody);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
        if (addJson && addJson.success && addJson.booking) {
            ringClearFleetCreateUnresolved_(profile, newId);
            ringFleetPersistBookingLocally_(profile, addJson.booking);
            return { outcome: 'resolved_new', json: addJson, snapshot: snapshot };
        }
        if (addJson && addJson.networkFailure) {
            return { outcome: 'ambiguous', json: addJson, unresolved: ringListFleetUnresolved_(profile)[0] || null, snapshot: snapshot };
        }
        if (ringFleetBookingCreateDefiniteError_(addJson)) {
            return ringFleetApplyDefiniteCreateReject_(profile, newId, addJson);
        }
        return { outcome: 'error', json: addJson, snapshot: snapshot };
    }

    if (active) {
        if (ringFleetSnapshotEquals_(active.snapshot, snapshot)) {
            var lookupSame = await lookupFleetBookingByClientRequest_(active.clientRequestId);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
            if (lookupSame && lookupSame.success && lookupSame.found && lookupSame.booking) {
                if (ringFleetBookingMatchesSnapshot_(lookupSame.booking, snapshot)) {
                    ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
                    ringFleetPersistBookingLocally_(profile, lookupSame.booking);
                    return {
                        outcome: 'success',
                        json: { success: true, booking: lookupSame.booking, idempotent: true },
                        snapshot: snapshot,
                        recovered: true
                    };
                }
            }
            if (!lookupSame || lookupSame.success !== true) {
                return {
                    outcome: 'ambiguous',
                    json: lookupSame,
                    unresolved: active,
                    snapshot: snapshot,
                    message: '予約の保存結果を確認できませんでした'
                };
            }
            var retryBody = {
                vin: snapshot.vin,
                startDate: snapshot.startDate,
                endDate: snapshot.endDate,
                status: snapshot.status,
                clientRequestId: active.clientRequestId,
                lendeeName: ringFleetLendeeForSubmit_(input, snapshot)
            };
            var retryJson = await ringFleetPostCreateBooking_(retryBody);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
            if (retryJson && retryJson.success && retryJson.booking) {
                ringClearFleetCreateUnresolved_(profile, active.clientRequestId);
                ringFleetPersistBookingLocally_(profile, retryJson.booking);
                return { outcome: 'success', json: retryJson, snapshot: snapshot, retried: true };
            }
            if (retryJson && retryJson.networkFailure) {
                return {
                    outcome: 'ambiguous',
                    json: retryJson,
                    unresolved: active,
                    snapshot: snapshot,
                    message: '予約の保存結果を確認できませんでした'
                };
            }
            if (ringFleetBookingCreateDefiniteError_(retryJson)) {
                return ringFleetApplyDefiniteCreateReject_(profile, active.clientRequestId, retryJson);
            }
            return { outcome: 'error', json: retryJson, unresolved: active, snapshot: snapshot };
        }

        var lookup = await lookupFleetBookingByClientRequest_(active.clientRequestId);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
        if (!lookup || lookup.success !== true) {
            return {
                outcome: 'ambiguous',
                json: lookup,
                unresolved: active,
                pendingInput: snapshot,
                message: '予約の保存結果を確認できませんでした。接続を確認してから再確認してください。'
            };
        }
        if (lookup.found && lookup.booking) {
            return {
                outcome: 'needs_user_choice',
                unresolved: active,
                pendingInput: snapshot,
                existingBooking: lookup.booking,
                message: '前回の送信内容（' + active.snapshot.startDate + '〜' + active.snapshot.endDate + '）はサーバーに登録済みです。次の操作を選んでください。'
            };
        }
        return {
            outcome: 'not_found_confirm',
            unresolved: active,
            pendingInput: snapshot,
            message: '予約の保存結果は未確定です。新規登録の前に、元の送信要求を無効化してください。'
        };
    }

    var clientRequestId = ringNewFleetClientRequestId_();
    ringSaveFleetCreateUnresolved_(profile, clientRequestId, snapshot);
    var createBody = {
        vin: snapshot.vin,
        startDate: snapshot.startDate,
        endDate: snapshot.endDate,
        status: snapshot.status,
        clientRequestId: clientRequestId,
        lendeeName: ringFleetLendeeForSubmit_(input, snapshot)
    };
    var createJson = await ringFleetPostCreateBooking_(createBody);
        if (!ringRequestContextIsCurrent_(requestContext)) return { outcome: 'error', json: { success: false, error: 'STALE_SESSION' } };
    if (createJson && createJson.success && createJson.booking) {
        if (!ringFleetBookingMatchesSnapshot_(createJson.booking, snapshot)) {
            return {
                outcome: 'needs_user_choice',
                json: createJson,
                unresolved: ringListFleetUnresolved_(profile)[0] || null,
                existingBooking: createJson.booking,
                pendingInput: snapshot,
                message: 'サーバー応答の内容が送信内容と一致しませんでした。'
            };
        }
        ringClearFleetCreateUnresolved_(profile, clientRequestId);
        ringFleetPersistBookingLocally_(profile, createJson.booking);
        return { outcome: 'success', json: createJson, snapshot: snapshot };
    }
    if (createJson && createJson.networkFailure) {
        return {
            outcome: 'ambiguous',
            json: createJson,
            unresolved: ringListFleetUnresolved_(profile)[0] || null,
            snapshot: snapshot,
            message: '予約の保存結果を確認できませんでした'
        };
    }
    if (ringFleetBookingCreateDefiniteError_(createJson)) {
        return ringFleetApplyDefiniteCreateReject_(profile, clientRequestId, createJson);
    }
    ringClearFleetCreateUnresolved_(profile, clientRequestId);
    return { outcome: 'error', json: createJson, snapshot: snapshot };
}

function loadFleetBookingsLocal_(profile) {
    profile = profile || getCurrentProfile();
    var key = ringFleetBookingsCacheKey_(profile);
    if (!key) return [];
    // Old shop-only/unknown-user buckets are retained, but never presented as this user's data.
    var list = ringFleetBookingsStore_()[key];
    return ringFleetBookingsShopScoped_(profile, Array.isArray(list) ? list : []);
}

function saveFleetBookingsForShop_(profile, list) {
    profile = profile || getCurrentProfile();
    var key = ringFleetBookingsCacheKey_(profile);
    if (!key) return;
    var store = ringFleetBookingsStore_();
    store[key] = ringFleetBookingsShopScoped_(profile, list);
    localStorage.setItem(DB_FLEET_BOOKINGS_BY_SHOP, JSON.stringify(store));
}

function ringFleetNewerBooking_(local, incoming) {
    if (!local) return Object.assign({}, incoming);
    var oldRev = Number(local.serverRev), newRev = Number(incoming.serverRev);
    var oldKnown = Number.isSafeInteger(oldRev) && oldRev > 0;
    var newKnown = Number.isSafeInteger(newRev) && newRev > 0;
    // Unknown/equal versions cannot prove that a different snapshot supersedes a known one.
    if ((oldKnown && (!newKnown || newRev <= oldRev)) || (!oldKnown && !newKnown)) return Object.assign({}, local);
    return Object.assign({}, incoming);
}

function mergeFleetBookingsForShop_(serverList, profile) {
    if (!profile || !profile.shopId) return [];
    var map = new Map();
    loadFleetBookingsLocal_(profile).forEach(function(b) { if (b.bookingId) map.set(String(b.bookingId), b); });
    ringFleetBookingsShopScoped_(profile, serverList).forEach(function(b) {
        var id = String(b.bookingId || '').trim();
        if (id) map.set(id, ringFleetNewerBooking_(map.get(id), b));
    });
    // Month reads are partial snapshots, including out rows from other months. Absence is not deletion.
    // Keep returned/cancelled rows as revision tombstones against delayed earlier reads.
    return Array.from(map.values());
}

async function syncFleetBookingsForVinHistory_(vin, calendarRefresh) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!profile || !profile.shopId) return { ok: false, bookings: [], error: 'NO_SHOP' };
    var vinNorm = typeof _normalize === 'function' ? _normalize(vin) : String(vin || '').trim().toUpperCase();
    if (!vinNorm) return { ok: false, bookings: [], error: 'VIN_REQUIRED' };
    var requestContext = ringCaptureRequestContext_();
    const preview=ringPreviewTicket_('rental-history',vinNorm);
    var readKey = requestContext.scope + ':history:' + vinNorm + (calendarRefresh === true ? ':calendar' : ':operation');
    var readSerial = (ringFleetReadSerials_[readKey] || 0) + 1;
    ringFleetReadSerials_[readKey] = readSerial;
    try {
        var json = await sendToGAS_Safe('get_fleet_bookings', { vin: vinNorm, historyAll: true }, { silentToast: true });
        if (!ringRequestContextIsCurrent_(requestContext) || ringFleetReadSerials_[readKey] !== readSerial) {
            return ringFleetReadFailure_('STALE_SESSION', []);
        }
        if (!json || json.success !== true) {
            if (ringPreviewDenied_(json)) void ringPreviewRevoke_(preview);
            return { ok: false, bookings: [], error: (json && json.error) || 'GET_FLEET_BOOKINGS_FAILED' };
        }
        if (!await ringPreviewReplyCurrent_(preview) || ringFleetReadSerials_[readKey] !== readSerial)
            return ringFleetReadFailure_('STALE_SESSION',[]);
        const lease=await ringPreviewAuthorization_(preview,ringPreviewAuthorizedAt_(json,preview.started));
        if (!lease || !ringPreviewValid_(lease,vinNorm) || ringFleetReadSerials_[readKey] !== readSerial)
            return ringFleetReadFailure_('STALE_SESSION',[]);
        var merged = ringFleetBookingsShopScoped_(profile, json.bookings || []);
        const scoped=merged.filter(function (b) {
            return b && ringNormalizeFleetVin_(b.vin) === vinNorm;
        });
        void ringPreviewSave_(lease,scoped);
        return { ok: true, bookings: scoped, lease };
    } catch (e) {
        if (ringPreviewDenied_(e)) void ringPreviewRevoke_(preview,true);
        return ringFleetReadFailure_(ringRequestContextIsCurrent_(requestContext) ? e : 'STALE_SESSION', []);
    }
}

async function syncFleetBookingsFromServer(year, month, calendarRefresh, adjacentMonth) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!profile || !profile.shopId) return { ok: false, fromCache: false, bookings: [], error: 'NO_SHOP' };
    var cachedOnly = loadFleetBookingsLocal_(profile);
    var requestContext = ringCaptureRequestContext_();
    const preview=ringPreviewTicket_('calendar',year+'-'+month);
    // A passive calendar refresh must not cancel an action's fresh read for the same month.
    var readKey = requestContext.scope + ':month:' + year + ':' + month + (calendarRefresh === true ? ':calendar' : ':operation');
    var readSerial = (ringFleetReadSerials_[readKey] || 0) + 1;
    ringFleetReadSerials_[readKey] = readSerial;
    var nextKey = adjacentMonth && requestContext.scope + ':month:' + adjacentMonth.y + ':' + adjacentMonth.m + ':calendar';
    var nextSerial = nextKey ? (ringFleetReadSerials_[nextKey] || 0) + 1 : 0;
    if (nextKey) ringFleetReadSerials_[nextKey] = nextSerial;
    function isCurrent() {
        return ringRequestContextIsCurrent_(requestContext) && ringFleetReadSerials_[readKey] === readSerial &&
            (!nextKey || ringFleetReadSerials_[nextKey] === nextSerial);
    }
    try {
        var payload = {};
        if (year != null && month != null) {
            payload.year = year;
            payload.month = month;
        }
        if (adjacentMonth) payload.calendarPair = 1;
        var json = await sendToGAS_Safe('get_fleet_bookings', payload, { silentToast: true });
        if (!isCurrent()) {
            return ringFleetReadFailure_('STALE_SESSION', []);
        }
        if (!json || json.success !== true) {
            if (ringPreviewDenied_(json)) void ringPreviewRevoke_(preview);
            return ringFleetReadFailure_((json && json.error) || 'GET_FLEET_BOOKINGS_FAILED', cachedOnly);
        }
        let authorizedAt=ringPreviewAuthorizedAt_(json,preview.started);
        var incoming = (json.bookings || []).slice();
        if (adjacentMonth && json.calendarPair !== 1) {
            // An older GAS already returned the first month. Request only the missing month.
            const secondStarted=Date.now();
            var second = await sendToGAS_Safe('get_fleet_bookings', {year:adjacentMonth.y,month:adjacentMonth.m}, {silentToast:true});
            if (!isCurrent()) return ringFleetReadFailure_('STALE_SESSION', []);
            if (!second || second.success !== true) {
                if (ringPreviewDenied_(second)) void ringPreviewRevoke_(preview);
                return ringFleetReadFailure_((second && second.error) || 'GET_FLEET_BOOKINGS_FAILED', cachedOnly);
            }
            const secondAt=ringPreviewAuthorizedAt_(second,secondStarted);
            if (!Number.isSafeInteger(authorizedAt) || !Number.isSafeInteger(secondAt))
                return ringFleetReadFailure_('PREVIEW_EXPIRED', cachedOnly);
            authorizedAt=Math.min(authorizedAt,secondAt);
            incoming = ringMergeFleetBookingsDedupe_(incoming, second.bookings || []);
        }
        const lease=await ringPreviewAuthorization_(preview,authorizedAt);
        if (!isCurrent() || !lease || !ringPreviewValid_(lease,'')) return ringFleetReadFailure_('STALE_SESSION',[]);
        // An out booking may have been returned outside this month's range on another device.
        // Resolve only missing out VINs via the existing history read, instead of treating absence as deletion.
        var missingVins = [];
        const previous=loadFleetBookingsLocal_(profile);
        (lease ? ringPreviewFilterRows_(lease,previous) : previous).forEach(function(b) {
            if (b.status === 'out' && !incoming.some(function(row){return row.bookingId === b.bookingId;}) && missingVins.indexOf(b.vin) < 0) missingVins.push(b.vin);
        });
        for (var vi = 0; vi < missingVins.length; vi++) {
            var history = await syncFleetBookingsForVinHistory_(missingVins[vi], calendarRefresh);
            if (!isCurrent()) return ringFleetReadFailure_('STALE_SESSION', []);
            if (!history.ok && lease && !ringPreviewVinAllowed_(lease.key,_normalize(missingVins[vi]),lease.baseGen,lease.vehicleAcl !== false)) continue;
            if (!history.ok) return ringFleetReadFailure_(history.error || 'GET_FLEET_BOOKINGS_FAILED', loadFleetBookingsLocal_(profile));
            incoming = incoming.concat(history.bookings);
        }
        if (!ringPreviewValid_(lease,'') || !isCurrent()) return ringFleetReadFailure_('STALE_SESSION',[]);
        if (lease) incoming=ringPreviewFilterRows_(lease,incoming);
        var merged = mergeFleetBookingsForShop_(incoming, profile);
        saveFleetBookingsForShop_(profile, merged);
        const visible=lease ? ringPreviewFilterRows_(lease,merged) : merged;
        if (adjacentMonth) {
            const confirmed = new Set(ringFleetBookingsShopScoped_(profile,incoming).map(b=>b.bookingId));
            // Month absence is not a cancellation or a VIN revocation. Keep
            // merging locally for revision checks; renew only confirmed rows.
            const confirmedRows=visible.filter(b=>confirmed.has(b.bookingId));
            void ringPreviewSave_(lease,confirmedRows);
            return {ok:true,fromCache:false,bookings:confirmedRows,lease};
        }
        return { ok: true, fromCache: false, bookings: visible, lease };
    } catch (e) {
        if (ringPreviewDenied_(e)) void ringPreviewRevoke_(preview,true);
        return ringFleetReadFailure_(isCurrent() ? e : 'STALE_SESSION', isCurrent() ? cachedOnly : []);
    }
}

function ringNewFleetClientRequestId_() {
    return 'FBR-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
}

async function createFleetBookingOnServer_(payload) {
    var body = Object.assign({}, payload || {});
    if (!body.clientRequestId) body.clientRequestId = ringNewFleetClientRequestId_();
    var json = await ringFleetPostCreateBooking_(body);
    if (json && json.success && json.booking) {
        var prof = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
        ringClearFleetCreateUnresolved_(prof, body.clientRequestId);
        ringFleetPersistBookingLocally_(prof, json.booking);
    }
    return json;
}

async function updateFleetBookingOnServer_(payload) {
    var requestContext = ringCaptureRequestContext_();
    var prof = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    var json = await sendToGAS_Safe('update_fleet_booking', payload || {}, { silentToast: false });
    if (!ringRequestContextIsCurrent_(requestContext)) throw new Error('STALE_SESSION');
    if (json && json.success && json.booking) {
        var list = loadFleetBookingsLocal_(prof);
        var id = String(json.booking.bookingId || '').trim();
        var idx = list.findIndex(function (b) { return String(b.bookingId) === id; });
        if (idx >= 0) list[idx] = ringFleetNewerBooking_(list[idx], json.booking);
        else list.push(json.booking);
        saveFleetBookingsForShop_(prof, list);
    }
    return json;
}

async function updateFleetPlateSuffixOnServer_(vin, plateSuffix, baseServerRev) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    ringMarkVehiclePlateSuffixPending_(vin, profile, plateSuffix);
    if (!ringGasSupportsPlateSuffixDedicated_()) {
        enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev, 'unsent');
        return {
            success: false,
            serverSaved: false,
            localSaved: true,
            plateCloudUnsupported: true,
            plateDedicatedBlocked: true
        };
    }
    var carPs = ringFindLocalVehicleByOwner_(vin, profile);
    var psRev = carPs ? ringEffectiveVehiclePlateSuffixSaveRev_(carPs) : 1;
    var payload = {
        vin: vin,
        plateSuffixOnly: true,
        plateSuffix: normalizePlateSuffixInput_(plateSuffix),
        baseServerRev: baseServerRev,
        plateSuffixSaveRev: psRev
    };
    var applyOpts = {
        requestPlateSuffixSaveRev: psRev,
        requestPlateSuffixValue: payload.plateSuffix
    };
    try {
        var json = await sendToGAS_Safe('update_vehicle', payload, { silentToast: true });
        var ok = !!(json && json.success !== false);
        var plateAck = ok && ringGasResponseConfirmsPlateSuffix_(json);
        if (ok && plateAck) {
            if (!ringApplyFleetPlateSuffixFromGas_(vin, profile, json, applyOpts)) {
                ok = false;
                plateAck = false;
                enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev);
                return {
                    success: false,
                    serverSaved: false,
                    localSaved: true,
                    queued: true
                };
            }
        } else if (ok && !plateAck) {
            ok = false;
            enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev);
            return {
                success: false,
                serverSaved: false,
                localSaved: true,
                plateCloudUnconfirmed: true,
                queued: true
            };
        } else if (json && ringIsGasVehicleConflictError_(json.error)) {
            ringRecordVehicleConflictFromGas_(vin, json, profile, applyOpts);
            return Object.assign({}, json, { success: false, conflict: true, serverSaved: false });
        } else if (json && !ringIsGasVehicleHardDenyError_(String(json.error || ''))) {
            enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev);
            return Object.assign({}, json || {}, {
                success: false,
                serverSaved: false,
                localSaved: true,
                queued: true
            });
        }
        return Object.assign({}, json || {}, {
            success: ok && plateAck,
            serverSaved: ok && plateAck,
            localSaved: true
        });
    } catch (err) {
        var msg = String(err.message || err);
        enqueueRetryVehiclePlateSuffix_(vin, plateSuffix, profile, baseServerRev, ringRetryInitialDeliveryState_(err));
        return { success: false, error: msg, serverSaved: false, localSaved: true, queued: true };
    }
}

/**
 * 用途・所有者種別から法定点検サイクル（月数）を返す
 * @param {{ usage?: string, ownerType?: string }} vehicle
 * @returns {number}
 */
function ringGetInspectionCycleMonths_(vehicle) {
    vehicle = vehicle || {};
    var cat = String(vehicle.vehicleCategory || '').trim().toLowerCase();
    if (cat === 'rental') return 6;
    var usage = String(vehicle.usage || '').trim();
    var ownerType = String(vehicle.ownerType || '').trim();
    if (ownerType === '事業用' && usage === '乗合') return 3;
    if (ownerType === '事業用' && usage === '貨物') return 3;
    if (ownerType === '事業用') return 6;
    if (ownerType === 'レンタカー') return 6;
    if (usage === '貨物') return 6;
    if (usage === '乗合') return 3;
    if (usage === '特種') return 6;
    return 12;
}

/**
 * @param {{ usage?: string, ownerType?: string }} vehicle
 * @returns {string}
 */
function ringGetInspectionCycleLabel_(vehicle) {
    vehicle = vehicle || {};
    var cat = String(vehicle.vehicleCategory || '').trim().toLowerCase();
    if (cat === 'rental') return '6ヶ月点検（レンタカー区分）';
    var usage = String(vehicle.usage || '').trim();
    var ownerType = String(vehicle.ownerType || '').trim();
    if (ownerType === '事業用' && usage === '乗合') return '3ヶ月点検（事業用乗合・バス）';
    if (ownerType === '事業用' && usage === '貨物') return '3ヶ月点検（事業用貨物・緑ナンバー）';
    if (ownerType === '事業用') return '6ヶ月点検（事業用）';
    if (ownerType === 'レンタカー') return '6ヶ月点検（レンタカー）';
    if (usage === '貨物') return '6ヶ月点検（自家用貨物）';
    if (usage === '乗合') return '3ヶ月点検（乗合・バス）';
    if (usage === '特種') return '6ヶ月点検（特種車両）';
    return '12ヶ月点検（一般乗用車）';
}

/**
 * @param {{ usage?: string, ownerType?: string, inspectMonths?: number }} vehicle
 * @returns {{ months: number, label: string }}
 */
function ringGetInspectionCycle_(vehicle) {
    vehicle = vehicle || {};
    return {
        months: vehicle.inspectMonths || ringGetInspectionCycleMonths_(vehicle),
        label: ringGetInspectionCycleLabel_(vehicle)
    };
}

/**
 * 車検満了日から次回法定点検日を算出（マイカー一覧用）
 * @param {{ nextShaken?: string, inspectMonths?: number, usage?: string, ownerType?: string }} vehicle
 * @returns {Date|null}
 */
function ringCalcNextLegalInspectionDate_(vehicle) {
    vehicle = vehicle || {};
    if (vehicle.legalInspection) {
        var date = ringLegalStateForToday_(vehicle.legalInspection).next;
        return date ? new Date(date + 'T12:00:00+09:00') : null;
    }
    if (!vehicle.nextShaken) return null;
    var months = vehicle.inspectMonths || ringGetInspectionCycleMonths_(vehicle);
    var shaken = new Date(vehicle.nextShaken);
    if (isNaN(shaken.getTime())) return null;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var upcoming = [];
    var i;
    for (i = 1; i <= Math.ceil(60 / months); i++) {
        var key = ringComplianceYmd_(shaken.toISOString());
        var d = new Date(ringAddMonthsToYmd_(key,-months*i) + 'T12:00:00+09:00');
        if (d >= today) upcoming.push(d);
        else break;
    }
    return upcoming.length ? upcoming[upcoming.length - 1] : null;
}

/**
 * @param {Date|string|null} d
 * @returns {number}
 */
function ringDaysUntilDate_(d) {
    if (!d) return Infinity;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var target = d instanceof Date ? d : new Date(d);
    if (isNaN(target.getTime())) return Infinity;
    return Math.ceil((target - today) / 86400000);
}

/**
 * inspectMonths 等の派生フィールドを車両オブジェクトへ反映
 * @param {object} vehicle
 * @returns {object}
 */
function ringApplyVehicleInspectionDerivedFields_(vehicle) {
    if (!vehicle || typeof vehicle !== 'object') return vehicle;
    vehicle.inspectMonths = ringGetInspectionCycleMonths_(vehicle);
    return vehicle;
}

/**
 * 車検満了日から法定点検スケジュール日付群を算出
 * @param {string} expiryVal
 * @param {number} months
 * @returns {{ shaken: Date|null, upcoming: Date[], past: Date[] }}
 */
function ringCalcInspectionScheduleDates_(expiryVal, months) {
    if (!expiryVal || !months) return { shaken: null, upcoming: [], past: [] };
    var shaken = new Date(expiryVal);
    if (isNaN(shaken.getTime())) return { shaken: null, upcoming: [], past: [] };
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var allDates = [];
    var i;
    for (i = 1; i <= Math.ceil(60 / months); i++) {
        var key = ringComplianceYmd_(shaken.toISOString());
        var d = new Date(ringAddMonthsToYmd_(key,-months*i) + 'T12:00:00+09:00');
        allDates.push(d);
    }
    return {
        shaken: shaken,
        upcoming: allDates.filter(function (dt) { return dt >= today; }).reverse().slice(0, 3),
        past: allDates.filter(function (dt) { return dt < today; }).slice(0, 1)
    };
}

/** @param {Date} d */
function ringFormatInspectionScheduleDateJa_(d) {
    if (!d || isNaN(d.getTime())) return '---';
    return d.getFullYear() + '年' +
        String(d.getMonth() + 1).padStart(2, '0') + '月' +
        String(d.getDate()).padStart(2, '0') + '日';
}

/**
 * @param {{ past: Date[], upcoming: Date[], shaken: Date }} schedule
 * @returns {string}
 */
function ringBuildInspectionScheduleDatesHtml_(schedule) {
    schedule = schedule || {};
    var html = '';
    if (schedule.overdue) html += '<div class="ic-date-row"><span class="ic-badge past">点検期限超過</span>' + escapeHtml(schedule.overdue) + '</div>';
    if (schedule.review) html += '<p>法定点検実績の確認待ちがあります。</p>';
    if (schedule.past && schedule.past.length) {
        html += '<div class="ic-date-row"><span class="ic-badge past">前回</span>' +
            ringFormatInspectionScheduleDateJa_(schedule.past[0]) + '</div>';
    }
    (schedule.upcoming || []).forEach(function (d, i) {
        var lbl = i === 0 ? '次回' : i === 1 ? '2回目' : '3回目';
        html += '<div class="ic-date-row"><span class="ic-badge">' + lbl + '</span>' +
            ringFormatInspectionScheduleDateJa_(d) + '</div>';
    });
    if (schedule.shaken) {
        html += '<div class="ic-date-row"><span class="ic-badge" style="background:#6b7280;">車検</span>' +
            ringFormatInspectionScheduleDateJa_(schedule.shaken) + '</div>';
    }
    return html;
}

/**
 * 法定点検スケジュールカード描画（car_add / vehicle_info 共通）
 */
function ringUpdateInspectionSchedulePanel_(opts) {
    opts = opts || {};
    var card = opts.cardEl || (opts.cardId ? document.getElementById(opts.cardId) : null);
    if (!card) return;
    var expiryVal = String(opts.expiryVal != null ? opts.expiryVal : '').trim();
    if (!expiryVal) {
        card.style.display = 'none';
        return;
    }
    var cycle = ringGetInspectionCycle_({
        usage: opts.usage || '',
        ownerType: opts.ownerType || '', vehicleCategory: opts.vehicleCategory || ''
    });
    var schedule = ringCalcInspectionScheduleDates_(expiryVal, cycle.months);
    if (opts.legalInspection) {
        var state = ringLegalStateForToday_(opts.legalInspection);
        var asDate = ymd=>new Date(ymd+'T12:00:00+09:00');
        var today = ringFormatDateToYmdJst_(new Date());
        schedule.past = [];
        schedule.upcoming = (state.outstanding || []).filter(d=>d>=today).reverse().slice(0,3).map(asDate);
        schedule.overdue = state.overdue;
        schedule.review = state.review;
    }
    var cycleEl = opts.cycleEl || (opts.cycleId ? document.getElementById(opts.cycleId) : null);
    var datesEl = opts.datesEl || (opts.datesId ? document.getElementById(opts.datesId) : null);
    if (cycleEl) cycleEl.textContent = '点検サイクル：' + cycle.label;
    if (datesEl) {
        if (!schedule.shaken) {
            datesEl.innerHTML = '<div class="ic-empty">車検日から点検日を計算できませんでした。</div>';
        } else {
            datesEl.innerHTML = ringBuildInspectionScheduleDatesHtml_(schedule);
        }
    }
    card.style.display = 'block';
}

/**
 * 車両1件の同期差分判定用シグネチャ
 */
function ringVehicleRecordSignature_(car) {
    if (!car) return '';
    return String(car.vin || '') + '|' +
        String(car.nextShaken || '') + '|' + JSON.stringify(car.legalInspection || null) + '|' +
        String(car.shakenProjectionPending === true) + '|' + String(car.shakenProjectionReview === true) + '|' +
        String(car.usage || '') + '|' +
        String(car.ownerType || '') + '|' +
        String(car.inspectMonths || '') + '|' +
        String(car.nicknameCloud != null ? car.nicknameCloud : (car.nickname || ''));
}

/**
 * ローカル nappy_vehicles_v1 とサーバ一覧をマージ（現アカウントの VIN のみ上書き、他アカウント行は保持）
 */
function mergeVehiclesLocalAndServer(localList, serverList, opts) {
    opts = opts || {};
    const myUserId = String(opts.userId || '').trim();
    const isBiz = !!opts.isBiz;
    const profile = opts.profile || null;
    var mineLocal = [];
    var otherLocal = [];
    (localList || []).forEach(function (car) {
        if (profile && typeof ringIsMyVehicleRecord_ === 'function' && ringIsMyVehicleRecord_(car, profile)) {
            mineLocal.push(car);
        } else if (!profile) {
            mineLocal.push(car);
        } else {
            otherLocal.push(car);
        }
    });
    const map = new Map();
    mineLocal.forEach(function (car) {
        const k = _normalize(car.vin);
        if (!k) return;
        map.set(k, { ...car });
    });
    (serverList || []).forEach(function (row) {
        if (profile && !ringServerVehicleRowMatchesProfile_(row, profile)) return;
        const loc = mapGasVehicleRowToLocal(row);
        if (!loc) return;
        const k = _normalize(loc.vin);
        const prev = map.get(k) || {};
        const sharedModel = loc.model && String(loc.model).trim() ? loc.model : '';
        var nickState = ringApplyMergedNicknameState_(prev, loc, { isBiz: isBiz, userId: myUserId });
        var pendingSync = ringVehicleHasPendingServerSync_(prev);
        var pendingQueue = profile && typeof ringVehicleOwnerHasPendingVehicleQueue_ === 'function' &&
            ringVehicleOwnerHasPendingVehicleQueue_(prev.vin, profile);
        var protectLocal = pendingSync || pendingQueue;
        var merged;
        if (protectLocal && map.has(k)) {
            merged = Object.assign({}, prev);
            merged.lastMaint = prev.lastMaint;
            // A pending queue is evidence of an unsent edit even if flags were lost.
            merged.nickname = pendingQueue ? prev.nickname : nickState.nickname;
            merged.nicknameCloud = pendingQueue ? prev.nicknameCloud : nickState.nicknameCloud;
            merged.nicknamePendingCloud = pendingQueue ? prev.nicknamePendingCloud : nickState.nicknamePendingCloud;
            merged.shopName = prev.shopName || loc.shopName;
            merged.shopType = prev.shopType || loc.shopType;
            if (loc.serverRev != null) {
                merged.serverRev = ringVehicleBaseServerRevForPayload_(prev);
                if (prev.vehicleConflict && loc.serverRev > (ringParseServerRev_(prev.vehicleConflict.serverRev) || 0)) {
                    merged.vehicleConflict = Object.assign({}, prev.vehicleConflict, {
                        serverRev: loc.serverRev,
                        server: ringPickVehicleConflictSnapshot_(row)
                    });
                }
            } else if (prev.serverRev != null) {
                merged.serverRev = prev.serverRev;
            }
        } else {
            merged = Object.assign({}, prev, loc, {
                model: sharedModel || (isBiz ? (prev.model || '') : (prev.model || loc.model || '')),
                lastMaint: prev.lastMaint,
                nickname: nickState.nickname,
                nicknameCloud: nickState.nicknameCloud,
                nicknamePendingCloud: nickState.nicknamePendingCloud,
                shopName: prev.shopName || loc.shopName,
                shopType: prev.shopType || loc.shopType
            });
            if (merged.vehicleConflict) delete merged.vehicleConflict;
            ringSetVehicleServerBase_(merged, row);
        }
        if (prev.plateSuffixPendingCloud === true || protectLocal) {
            merged.plateSuffix = prev.plateSuffix;
            merged.plateSuffixCloud = prev.plateSuffixCloud;
            merged.plateSuffixPendingCloud = prev.plateSuffixPendingCloud;
            merged.plateSuffixServerKeyPresent = prev.plateSuffixServerKeyPresent;
            if (prev.plateKana) merged.plateKana = prev.plateKana;
        } else if (loc.plateSuffixServerKeyPresent) {
            merged.plateSuffix = loc.plateSuffix;
            merged.plateSuffixServerKeyPresent = true;
            if (loc.plateSuffix && /^[\u3041-\u3096]/.test(loc.plateSuffix)) {
                if (prev.plateKana) delete merged.plateKana;
            }
        } else if (prev.plateSuffixServerKeyPresent || (prev.plateSuffix != null && String(prev.plateSuffix) !== '')) {
            merged.plateSuffix = prev.plateSuffix;
            merged.plateSuffixServerKeyPresent = prev.plateSuffixServerKeyPresent;
            if (prev.plateKana) merged.plateKana = prev.plateKana;
        } else if (prev.plateSuffix != null) {
            merged.plateSuffix = prev.plateSuffix;
        }
        if (profile && !isBiz) {
            merged.registrationConfirmed = true;
            delete merged.registrationUnconfirmed;
        }
        if (!merged.createdAt && prev.createdAt) merged.createdAt = prev.createdAt;
        if (!merged.createdAt) merged.createdAt = new Date().toISOString();
        ringApplyVehicleInspectionDerivedFields_(merged);
        map.set(k, merged);
    });
    var serverVinSet = {};
    (serverList || []).forEach(function (row) {
        if (profile && typeof ringServerVehicleRowMatchesProfile_ === 'function' &&
            !ringServerVehicleRowMatchesProfile_(row, profile)) {
            return;
        }
        var sk = _normalize(row.vin);
        if (sk) serverVinSet[sk] = true;
    });
    map.forEach(function (car, k) {
        if (serverVinSet[k]) return;
        var pendingLocal = typeof ringVehicleHasPendingServerSync_ === 'function' &&
            ringVehicleHasPendingServerSync_(car);
        var pendingNick = typeof ringVehicleCloudUnsyncPending_ === 'function' &&
            ringVehicleCloudUnsyncPending_(car, profile);
        var pendingQueue = typeof ringVehicleOwnerHasPendingVehicleQueue_ === 'function' &&
            ringVehicleOwnerHasPendingVehicleQueue_(car.vin, profile);
        if (profile && !isBiz && (!ringVehicleRegistrationVisible_(car) || pendingLocal || pendingNick || pendingQueue)) {
            car.registrationUnconfirmed = true;
            return;
        }
        if (!pendingLocal && !pendingNick && !pendingQueue) {
            map.delete(k);
        }
    });
    return otherLocal.concat(Array.from(map.values()));
}

/**
 * 車両一覧画面用: get_vehicles でサーバとローカルをマージして保存
 */
async function syncVehiclesFromServer(options) {
    function result(ok, error) { var vehicles = loadVehicles(); return options && options.returnStatus ? {ok:ok, error:error || '', vehicles:vehicles} : vehicles; }
    const demo = ringPublicDemoVehicles_(getCurrentProfile());
    if (demo) {
        const readSerial = ++ringVehicleReadSerial_;
        return options?.returnStatus ? {ok:true, vehicles:demo, authorizedVehicles:demo, readSerial} : demo;
    }
    if (ringIsDemoGasOffline_()) return result(false, 'OFFLINE');
    const token = typeof ringResolveActiveAuthToken === 'function'
        ? ringResolveActiveAuthToken()
        : localStorage.getItem("ring_auth_token");
    if (!token) return result(false, 'AUTH_REQUIRED');
    var requestContext = ringCaptureRequestContext_();
    const preview = ringPreviewTicket_('vehicles');
    var readSerial = ++ringVehicleReadSerial_;
    const profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    const previewKey = await preview.key;
    if (previewKey && preview.baseGen == null) preview.baseGen = ringPreviewRosterGen_(previewKey);
    function currentFailure() {
        return previewKey && ringPreviewLeaseCurrent_(preview,previewKey) &&
            ringPreviewRosterGen_(previewKey) > (Number(preview.baseGen)||0) ? 'STALE_VEHICLE_SNAPSHOT' : 'STALE_SESSION';
    }
    try {
        const known=ringStoredVehicles_().filter(row=>ringServerVehicleRowMatchesProfile_(row,profile) &&
            (profile?.shopId || (ringVehicleRegistrationVisible_(row) && !['other','claim_required'].includes(row.ownerMark))))
            .map(row=>_normalize(row.vin)).filter(Boolean);
        let started=preview.started;
        function current() {
            return ringRequestContextIsCurrent_(requestContext) && readSerial === ringVehicleReadSerial_ &&
                ringPreviewLeaseCurrent_(preview,previewKey) &&
                (!previewKey || !(ringPreviewRosterGen_(previewKey) > (Number(preview.baseGen)||0)));
        }
        function fetchVehicles(query) {
            if (!current()) throw new Error('STALE_SESSION');
            started=Date.now();
            return sendToGAS_Safe('get_vehicles', query, {silentToast:!!options?.silentToast});
        }
        const json = profile && window.ringVehicleSync
            ? await window.ringVehicleSync.get({
                scope:requestContext.scope, current, fetch:fetchVehicles, normalize:_normalize,
                acceptRows:rows=>{
                    if (!previewKey) return true;
                    if (preview.baseGen == null) preview.baseGen = ringPreviewRosterGen_(previewKey);
                    return rows.every(row=>{
                        const revoked=ringPreviewRoster_(previewKey)?.removed?.[_normalize(row.vin)];
                        return !revoked?.missing || (Number(preview.baseGen)||0) >= (Number(revoked.gen)||0);
                    });
                },
                allowed:row => ringServerVehicleRowMatchesProfile_(row,profile)
            })
            : await fetchVehicles({});
        if (!current()) return result(false,currentFailure());
        if (!json || json.success === false || !Array.isArray(json.vehicles)) {
            if (ringPreviewDenied_(json)) void ringPreviewRevoke_(preview);
            return result(false, (json && json.error) || 'GET_VEHICLES_FAILED');
        }
        const lease=await ringPreviewAuthorization_(preview,ringPreviewAuthorizedAt_(json,started));
        if (!current()) return result(false,currentFailure());
        if (!lease || !ringPreviewValid_(lease,'')) return result(false,'PREVIEW_EXPIRED');
        const authorized = json.vehicles.filter(row=>ringServerVehicleRowMatchesProfile_(row,profile));
        const removed = json.vehicleSync?.kind==='delta' && Array.isArray(json.vehicleSync.removed) &&
            Array.isArray(json.vehicleSyncRemoved_) ? json.vehicleSyncRemoved_ : [];
        if (!await ringPreviewApplyVehicleList_(preview,previewKey,authorized,removed,known,current))
            return result(false,currentFailure());
        // This request just produced the latest ACL generation.
        if (previewKey) preview.baseGen = ringPreviewRosterGen_(previewKey);
        if (!current())
            return result(false,currentFailure());
        const visible = lease ? ringPreviewFilterRows_(lease,authorized) : authorized;
        const previewSaved = !!(await ringPreviewSave_(lease,ringVehiclePreviewRows_(visible,profile)));
        if (!current()) return result(false,currentFailure());
        const merged = mergeVehiclesLocalAndServer(ringStoredVehicles_(), visible, {
            profile: profile,
            userId: profile && profile.userId ? String(profile.userId) : '',
            shopId: profile && profile.shopId ? String(profile.shopId) : '',
            isBiz: ringIsBizProfile_(profile)
        });
        const serialized = JSON.stringify(merged);
        if (localStorage.getItem(DB_VEHICLES) !== serialized) localStorage.setItem(DB_VEHICLES, serialized);
        try {
            await ringMigrateLocalNicknamesToCloud_(profile);
        } catch (eMig) { /* ignore */ }
        try {
            if (current() && typeof ringReconcileVehicleRetryQueueAfterGetVehicles_ === 'function') {
                await ringReconcileVehicleRetryQueueAfterGetVehicles_(profile);
            }
        } catch (eRec) { /* ignore */ }
        // Empty authorized list needs no preview shell; non-empty warm waits on previewSaved.
        return current()
            ? (options?.returnStatus
                ? {
                    ok: true,
                    vehicles: loadVehicles(),
                    authorizedVehicles: visible,
                    lease,
                    readSerial: readSerial,
                    previewSaved: !!previewSaved || !visible.length
                }
                : loadVehicles())
            : result(false,currentFailure());
    } catch (e) {
        const error = String(e && e.message || e);
        if (error !== 'STALE_SESSION' && ringPreviewDenied_(e)) void ringPreviewRevoke_(preview,true);
        return result(false,error==='STALE_SESSION' ? currentFailure() : error);
    }
}

var ringVehicleListPending_;
async function ringReadAuthorizedVehicleForVin_(vin, withLease = false) {
    const ctx = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    const target = _normalize(vin);
    if (!target || !ctx.token || !profile) return null;
    const demo = ringPublicDemoVehicles_(profile);
    if (demo) {
        const vehicle=demo.find(row=>_normalize(row.vin)===target) || null;
        return withLease ? {vehicle,lease:null} : vehicle;
    }
    const result = await ringSyncVehiclesForList_().catch(() => null);
    if (!result?.ok || result.readSerial !== ringVehicleReadSerial_ || !ringRequestContextIsCurrent_(ctx)) return null;
    const vehicle=result.authorizedVehicles.find(row => _normalize(row.vin) === target &&
        ringServerVehicleRowMatchesProfile_(row, profile)) || null;
    return withLease ? {vehicle,lease:result.lease} : vehicle;
}

function ringHistoryVehicleHeading_(current, clear, paint, preview = false) {
    let generation = 0;
    let displayed = '';
    let stop;
    let watcher;
    function reset() { stop?.(); watcher?.cancel(); displayed = ''; clear(); }
    function show(vehicle) {
        const signature = JSON.stringify([vehicle.vin, ringVehicleDisplayName_(vehicle)]);
        if (signature !== displayed) { paint(vehicle); displayed = signature; }
    }
    return function begin(vin) {
        const request = ++generation;
        const active = () => request === generation && current() && !document.hidden;
        if (!vin || !active()) { reset(); return; }
        // Start both reads independently; the caller still controls the history/daily gate.
        const key = _normalize(vin);
        const lookup = preview ? ringSyncVehiclesForList_().catch(error=>({ok:false,error}))
            : ringReadAuthorizedVehicleForVin_(vin,true).catch(() => null);
        let cached;
        if (preview && !displayed) {
            watcher?.cancel();
            watcher = ringDisplayPreview_('vehicles','',rows=>{
                if (!active()) return false;
                const row = ringVehiclePreviewRows_(rows,getCurrentProfile()).find(vehicle=>_normalize(vehicle.vin)===key);
                if (!row) return false;
                show(row);
            }, reset, key);
            cached = watcher.load();
        }
        return async function finish(allowed, error) {
            if (!active()) return;
            if (!allowed && (!preview || ringPreviewDenied_(error))) { reset(); return; }
            const found = await lookup;
            if (!active()) return;
            if (preview && !found?.ok) {
                if (ringPreviewDenied_(found?.error)) reset();
                return;
            }
            const vehicle = preview ? found.authorizedVehicles.find(row=>_normalize(row.vin)===key) : found?.vehicle;
            if (!vehicle || !ringPreviewValid_(found.lease,key)) { reset(); return; }
            if (!allowed) return;
            await cached;
            if (!active() || !ringPreviewValid_(found.lease,key) || (preview && found.readSerial !== ringVehicleReadSerial_)) return;
            watcher?.cancel();
            show(vehicle);
            stop?.();
            stop=found.lease && ringWatchPreview_(found.lease,[],key,reset);
        };
    };
}

async function ringSyncVehiclesForList_() {
    const ctx = ringCaptureRequestContext_();
    // Publish the pending entry before the first await so overlapping callers
    // reuse one job instead of invalidating each other via readSerial.
    if (ringVehicleListPending_ && ringRequestContextIsCurrent_(ringVehicleListPending_.context))
        return ringVehicleListPending_.job;
    const entry = {context:ctx, job:null};
    ringVehicleListPending_ = entry;
    entry.job = (async () => {
        try { return await syncVehiclesFromServer({returnStatus:true, silentToast:true}); }
        finally { if (ringVehicleListPending_ === entry) ringVehicleListPending_ = null; }
    })();
    return entry.job;
}

// Priority display warm (P0 vehicles → P1 calendar → P2 slim history).
// No wall-clock TTL / no VIN count cap. Progress is session-scoped so navigation resumes.
const RING_WARM_PROGRESS_PREFIX_ = 'ring_warm_display_v1:';
const RING_WARM_SETTINGS_PREFIX_ = 'ring_warm_settings_v1:';
const RING_WARM_CONCURRENCY_ = 2;
var ringWarmDisplayJob_ = null;
var ringWarmDisplayContext_ = null;
var ringWarmScheduleTimer_ = 0;

function ringWarmEmptyProgress_() {
    return {
        version: RING_PREVIEW_DISPLAY_VERSION_,
        phase: 'p0',
        vehicles: false,
        fleet: false,
        vinFingerprint: '',
        vins: Object.create(null),
        done: false
    };
}

function ringWarmProgressStorageKey_() {
    const context = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    if (!context?.token || !profile?.userId || ringIsDemoSession_({token:context.token, profile})) return '';
    return RING_WARM_PROGRESS_PREFIX_ + encodeURIComponent(String(context.scope || ''));
}

function ringWarmSettingsStorageKey_() {
    const context = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    if (!context?.token || !profile?.userId || ringIsDemoSession_({token:context.token, profile})) return '';
    return RING_WARM_SETTINGS_PREFIX_ + encodeURIComponent(String(context.scope || ''));
}

function ringReadWarmProgress_() {
    const key = ringWarmProgressStorageKey_();
    if (!key) return null;
    try {
        const raw = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (!raw || raw.version !== RING_PREVIEW_DISPLAY_VERSION_) return ringWarmEmptyProgress_();
        if (!raw.vins || typeof raw.vins !== 'object') raw.vins = Object.create(null);
        return Object.assign(ringWarmEmptyProgress_(), raw, { vins: raw.vins });
    } catch (_) {
        return ringWarmEmptyProgress_();
    }
}

function ringWriteWarmProgress_(progress) {
    const key = ringWarmProgressStorageKey_();
    if (!key || !progress) return;
    try {
        sessionStorage.setItem(key, JSON.stringify(progress));
    } catch (_) { /* optional storage */ }
}

function ringReadWarmSettings_() {
    const key = ringWarmSettingsStorageKey_();
    if (!key) return null;
    try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (_) { return null; }
}

function ringWriteWarmSettings_(patch) {
    const key = ringWarmSettingsStorageKey_();
    if (!key || !patch) return;
    try {
        const prev = ringReadWarmSettings_() || {};
        sessionStorage.setItem(key, JSON.stringify(Object.assign({}, prev, patch, {
            version: RING_PREVIEW_DISPLAY_VERSION_,
            at: Date.now()
        })));
    } catch (_) { /* optional storage */ }
}

function ringWarmNextMonth_(year, month) {
    return month >= 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
}

function ringWarmCurrentMonth_() {
    const iso = ringTodayIsoJst_();
    const parts = String(iso || '').split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
        const now = new Date();
        return { y: now.getFullYear(), m: now.getMonth() + 1 };
    }
    return { y: year, m: month };
}

async function ringWarmRunPool_(tasks, limit) {
    const queue = tasks.filter(Boolean);
    if (!queue.length) return;
    const width = Math.max(1, Math.min(limit || RING_WARM_CONCURRENCY_, queue.length));
    let index = 0;
    async function worker() {
        while (index < queue.length) {
            const task = queue[index++];
            try { await task(); } catch (_) { /* keep warming other domains */ }
        }
    }
    await Promise.all(Array.from({ length: width }, () => worker()));
}

/** All authorized VINs. Managed first, then fleet. No count cap. */
function ringWarmPickVins_(vehicles, profile) {
    const managed = [];
    const fleet = [];
    const seen = new Set();
    (vehicles || []).forEach(function (row) {
        const vin = _normalize(row && row.vin);
        if (!vin || seen.has(vin)) return;
        if (!ringServerVehicleRowMatchesProfile_(row, profile)) return;
        seen.add(vin);
        if (ringIsFleetVehicleCategory_(row.vehicleCategory)) fleet.push(vin);
        else managed.push(vin);
    });
    return managed.concat(fleet);
}

function ringWarmVinFingerprint_(vins) {
    return (vins || []).slice().sort().join(',');
}

function ringWarmFleetVinSet_(vehicles, profile) {
    const set = new Set();
    (vehicles || []).forEach(function (row) {
        if (!ringServerVehicleRowMatchesProfile_(row, profile)) return;
        if (!ringIsFleetVehicleCategory_(row.vehicleCategory)) return;
        const vin = _normalize(row.vin);
        if (vin) set.add(vin);
    });
    return set;
}

async function ringWarmStaffList_() {
    const profile = getCurrentProfile();
    const shopId = String(profile?.shopId || '').trim();
    if (!shopId) return false;
    const key = 'nappy_staff_' + shopId;
    try {
        const json = await sendToGAS_Safe('get_staff', { shopId: shopId }, { silentToast: true });
        if (!json || json.success !== true || !Array.isArray(json.staffList)) return false;
        const local = safeJsonParse(localStorage.getItem(key), []);
        const gasIds = new Set(json.staffList.map(function (s) { return s && s.loginId; }));
        const merged = json.staffList.concat((local || []).filter(function (s) {
            return s && s.loginId && !gasIds.has(s.loginId);
        }));
        localStorage.setItem(key, JSON.stringify(merged));
        ringWriteWarmSettings_({
            staff: {
                shopId: shopId,
                count: merged.length,
                roles: merged.map(function (s) {
                    return {
                        loginId: s.loginId,
                        role: s.role,
                        canEditManagedVehicles: s.canEditManagedVehicles
                    };
                })
            }
        });
        return true;
    } catch (_) {
        return false;
    }
}

async function ringWarmUserPrefs_() {
    const profile = getCurrentProfile();
    if (!profile || !ringIsUserAccountProfile(profile)) return false;
    try {
        const json = await sendToGAS_Safe('owner_get_user_prefs', {}, { silentToast: true });
        if (!json || json.success !== true) return false;
        ringWriteWarmSettings_({
            prefs: {
                defaultHistoryVisibility: json.defaultHistoryVisibility || 'public',
                raw: json
            }
        });
        return true;
    } catch (_) {
        return false;
    }
}

async function ringWarmSharedVehicles_() {
    const profile = getCurrentProfile();
    if (!profile || !ringIsUserAccountProfile(profile)) return false;
    try {
        const json = await sendToGAS_Safe('owner_list_shared_vehicles', {}, { silentToast: true });
        if (!json || json.success !== true) return false;
        ringWriteWarmSettings_({
            shared: { vins: Array.isArray(json.vins) ? json.vins.slice() : [] }
        });
        return true;
    } catch (_) {
        return false;
    }
}

function ringWarmCaptureProfileSettings_(profile) {
    if (!profile) return false;
    ringWriteWarmSettings_({
        profile: {
            userId: profile.userId || '',
            loginId: profile.loginId || '',
            userName: profile.userName || '',
            shopId: profile.shopId || '',
            shopName: profile.shopName || '',
            shopType: profile.shopType || '',
            staffId: profile.staffId || '',
            staffName: profile.staffName || '',
            displayName: profile.displayName || '',
            role: profile.role || '',
            canEditManagedVehicles: profile.canEditManagedVehicles
        }
    });
    return true;
}

/**
 * Background warm for authenticated sessions. Does not block home paint.
 * P0: vehicle lists → P1: fleet calendar → P2: slim maintenance history (concurrency 2).
 * Settings / staff / daily / shop-edit are not required warm phases (on-demand OK).
 * Resumes across same-tab navigations via session progress markers.
 */
async function ringWarmDisplayCaches_() {
    const context = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    if (!context?.token || !profile?.userId) return null;
    if (ringIsDemoSession_({ token: context.token, profile: profile })) return null;
    if (ringWarmDisplayJob_ && ringWarmDisplayContext_ &&
        ringRequestContextIsCurrent_(ringWarmDisplayContext_)) {
        return ringWarmDisplayJob_;
    }
    const progress = ringReadWarmProgress_();
    if (!progress) return null;

    ringWarmDisplayContext_ = context;
    const job = (async function () {
        function stillCurrent() {
            return ringRequestContextIsCurrent_(context) &&
                ringWarmProgressStorageKey_() !== '';
        }
        if (!stillCurrent()) return;

        // —— P0: vehicle lists (マイカー / 管理 / レンタカー / 代車 / 社用) ——
        progress.phase = 'p0';
        ringWriteWarmProgress_(progress);
        if (!progress.vehicles) {
            const vehicles = await ringSyncVehiclesForList_().catch(function () { return null; });
            if (!stillCurrent()) return;
            if (vehicles && vehicles.ok && (vehicles.previewSaved ||
                !(vehicles.authorizedVehicles && vehicles.authorizedVehicles.length))) {
                progress.vehicles = true;
                ringWriteWarmProgress_(progress);
            } else {
                // Keep prior display; do not treat failure as empty completion.
                return;
            }
        }

        // —— P1: fleet calendar (current + next month; rental/loaner fast path) ——
        progress.phase = 'p1';
        ringWriteWarmProgress_(progress);
        if (profile.shopId && !progress.fleet && typeof syncFleetBookingsFromServer === 'function') {
            const month = ringWarmCurrentMonth_();
            const next = ringWarmNextMonth_(month.y, month.m);
            const fleet = await syncFleetBookingsFromServer(month.y, month.m, true, next)
                .catch(function () { return null; });
            if (!stillCurrent()) return;
            if (fleet && fleet.ok) {
                progress.fleet = true;
                ringWriteWarmProgress_(progress);
            }
            // Calendar failure leaves fleet open for resume; still proceed to history.
        } else if (!profile.shopId) {
            progress.fleet = true;
            ringWriteWarmProgress_(progress);
        }

        // —— P2: slim maintenance history per authorized VIN (no count cap) ——
        progress.phase = 'p2';
        ringWriteWarmProgress_(progress);

        const authorized = (typeof loadVehicles === 'function' ? loadVehicles() : [])
            .filter(function (row) { return ringServerVehicleRowMatchesProfile_(row, profile); });
        const vins = ringWarmPickVins_(authorized, profile);
        const fingerprint = ringWarmVinFingerprint_(vins);
        if (progress.vinFingerprint && progress.vinFingerprint !== fingerprint) {
            progress.done = false;
        }
        progress.vinFingerprint = fingerprint;
        ringWriteWarmProgress_(progress);
        if (progress.done) return;

        const fleetVins = ringWarmFleetVinSet_(authorized, profile);
        const vinTasks = vins.map(function (vin) {
            return async function () {
                if (!stillCurrent()) return;
                const mark = progress.vins[vin] || (progress.vins[vin] = {});
                const needsRental = fleetVins.has(vin);
                if (!mark.history && typeof syncMaintenanceHistoryForVin === 'function') {
                    const hist = await syncMaintenanceHistoryForVin(vin)
                        .catch(function (error) { return { ok: false, error: error }; });
                    if (!stillCurrent()) return;
                    // Complete only when slim list is saved + readable, or ACL-denied, or authorized empty.
                    if (hist && hist.ok && (hist.previewSaved || hist.empty)) {
                        mark.history = true;
                        ringWriteWarmProgress_(progress);
                    } else if (ringPreviewDenied_(hist && (hist.gasError || hist.error))) {
                        mark.history = true;
                        ringWriteWarmProgress_(progress);
                    }
                }
                if (!stillCurrent()) return;
                // Optional rental history for fleet VINs (keep rental fast path; not blocking done).
                if (needsRental && !mark.rental && typeof syncFleetBookingsForVinHistory_ === 'function') {
                    const rental = await syncFleetBookingsForVinHistory_(vin, true)
                        .catch(function () { return { ok: false }; });
                    if (!stillCurrent()) return;
                    if (rental && rental.ok) {
                        mark.rental = true;
                        ringWriteWarmProgress_(progress);
                    } else if (ringPreviewDenied_(rental && rental.error)) {
                        mark.rental = true;
                        ringWriteWarmProgress_(progress);
                    }
                } else if (!needsRental) {
                    mark.rental = true;
                }
            };
        });
        await ringWarmRunPool_(vinTasks, RING_WARM_CONCURRENCY_);
        if (!stillCurrent()) return;

        const pendingVin = vins.some(function (vin) {
            const mark = progress.vins[vin] || {};
            return !mark.history || (fleetVins.has(vin) && !mark.rental);
        });
        if (!pendingVin && progress.vehicles && (progress.fleet || !profile.shopId)) {
            progress.done = true;
            progress.phase = 'done';
            ringWriteWarmProgress_(progress);
        }
    })();

    ringWarmDisplayJob_ = job;
    job.finally(function () {
        if (ringWarmDisplayJob_ === job) {
            ringWarmDisplayJob_ = null;
            ringWarmDisplayContext_ = null;
        }
    });
    return job;
}

function ringScheduleWarmDisplayCaches_() {
    if (ringWarmScheduleTimer_) return;
    ringWarmScheduleTimer_ = 1;
    ringDeferAfterPaint_(function () {
        ringWarmScheduleTimer_ = 0;
        void ringWarmDisplayCaches_();
    });
}

/**
 * vehicleCategory 正規化（未知・空は managed。既存行の loaner はそのまま）
 * @param {*} raw
 * @returns {'managed'|'loaner'|'rental'}
 */
function ringNormalizeVehicleCategory_(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (s === 'loaner' || s === 'rental' || s === 'managed') return s;
    return 'managed';
}

/** @param {*} raw */
function ringIsFleetVehicleCategory_(raw) {
    var s = ringNormalizeVehicleCategory_(raw);
    return s === 'loaner' || s === 'rental';
}

/** @param {*} raw */
function ringIsManagedVehicleCategory_(raw) {
    return !ringIsFleetVehicleCategory_(raw);
}

/** @param {*} raw */
function ringVehicleCategoryLabelJa_(raw) {
    var s = ringNormalizeVehicleCategory_(raw);
    if (s === 'loaner') return '代車';
    if (s === 'rental') return 'レンタカー';
    return '管理車両';
}

/** 一覧検索用（大文字小文字・全角半角・空白ハイフン吸収） */
function ringNormalizeVehicleSearchText_(s) {
    var t = String(s || '').trim();
    if (!t) return '';
    if (typeof t.normalize === 'function') t = t.normalize('NFKC');
    t = t.toLowerCase();
    t = t.replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });
    t = t.replace(/[\s\u3000\-‐‑–—ー·・]/g, '');
    return t;
}

function ringNormalizeVehicleSearchDigits_(s) {
    var t = ringNormalizeVehicleSearchText_(s);
    return t.replace(/\D/g, '');
}

/** @param {object} car */
function ringVehicleListDisplayName_(car) {
    if (typeof ringVehicleDisplayName_ === 'function') {
        return ringVehicleDisplayName_(car);
    }
    return String(car.nickname || car.vehicleName || car.model || '未設定').trim() || '未設定';
}

/**
 * @param {object} car
 * @param {string} normalizedQuery ringNormalizeVehicleSearchText_ 済み
 */
function ringVehicleMatchesListSearch_(car, normalizedQuery) {
    if (!normalizedQuery) return true;
    var parts = [
        ringVehicleListDisplayName_(car),
        car.vin,
        car.vehicleModel,
        car.model,
        car.vehicleName,
        car.nickname,
        car.engine,
        car.typeDesignation,
        car.classification,
        car.plateSuffix,
        car.plateKana,
        typeof ringFormatFleetPlateDisplay_ === 'function' ? ringFormatFleetPlateDisplay_(car) : '',
        typeof ringResolveVehiclePlateSuffix_ === 'function' ? ringResolveVehiclePlateSuffix_(car) : ''
    ];
    var i;
    for (i = 0; i < parts.length; i++) {
        var n = ringNormalizeVehicleSearchText_(parts[i]);
        if (n && n.indexOf(normalizedQuery) >= 0) return true;
    }
    var qDigits = ringNormalizeVehicleSearchDigits_(normalizedQuery);
    var plateResolved = typeof ringResolveVehiclePlateSuffix_ === 'function'
        ? ringResolveVehiclePlateSuffix_(car) : String(car.plateSuffix || '');
    var plateDigits = plateResolved.replace(/\D/g, '');
    var qKana = normalizeFleetPlateKanaInput_(normalizedQuery);
    var carKana = normalizeFleetPlateKanaInput_(plateResolved || car.plateKana || '');
    if (qDigits.length >= 2 && plateDigits) {
        if (qKana && carKana && qKana !== carKana) {
            /* クエリに別のひらがながあるときは数字だけでは一致させない */
        } else if (qDigits === plateDigits) {
            return true;
        } else if (!qKana && (plateDigits.indexOf(qDigits) >= 0 || qDigits.indexOf(plateDigits) >= 0)) {
            return true;
        } else if (qKana && carKana && qKana === carKana &&
            (qDigits === plateDigits || plateDigits.indexOf(qDigits) >= 0)) {
            return true;
        }
    }
    return false;
}

/** @param {object} car */
function ringEnrichVehicleListRow_(car) {
    var c = car && typeof ringApplyVehicleInspectionDerivedFields_ === 'function'
        ? ringApplyVehicleInspectionDerivedFields_(Object.assign({}, car))
        : Object.assign({}, car || {});
    return Object.assign({}, c, {
        _nextInspect: typeof ringCalcNextLegalInspectionDate_ === 'function'
            ? ringCalcNextLegalInspectionDate_(c)
            : null
    });
}

/**
 * @param {object[]} vehicles
 * @param {string} sortType inspect_near|shaken_near|created_new|history_old
 */
function ringSortVehicleList_(vehicles, sortType) {
    var list = (vehicles || []).slice();
    var FAR = new Date('9999-12-31');
    list.sort(function (a, b) {
        if (sortType === 'inspect_near') {
            return (a._nextInspect || FAR) - (b._nextInspect || FAR);
        }
        if (sortType === 'shaken_near') {
            return ringVehicleDateSortKey_(a.nextShaken).localeCompare(ringVehicleDateSortKey_(b.nextShaken));
        }
        if (sortType === 'created_new') {
            return (new Date(b.createdAt || 0)) - (new Date(a.createdAt || 0));
        }
        if (sortType === 'history_old') {
            return (new Date(a.lastMaint || 0)) - (new Date(b.lastMaint || 0));
        }
        return 0;
    });
    return list;
}

/** @param {object} profile */
function ringLoadMyVehicles_(profile) {
    var all = typeof loadVehicles === 'function' ? loadVehicles() : safeJsonParse(localStorage.getItem(DB_VEHICLES), []);
    if (!profile || typeof ringIsMyVehicleRecord_ !== 'function') return [];
    return (Array.isArray(all) ? all : []).filter(function (v) {
        return ringIsMyVehicleRecord_(v, profile);
    });
}

/**
 * @param {object[]} vehicles ringLoadMyVehicles_ 済み想定
 * @param {'managed'|'loaner'|'rental'|'fleet_all'} filter
 */
function ringFilterVehiclesByCategoryTab_(vehicles, filter) {
    var list = vehicles || [];
    if (filter === 'fleet_all') {
        return list.filter(function (v) { return ringIsFleetVehicleCategory_(v.vehicleCategory); });
    }
    if (filter === 'managed') {
        return list.filter(function (v) { return ringIsManagedVehicleCategory_(v.vehicleCategory); });
    }
    if (filter === 'loaner' || filter === 'rental') {
        return list.filter(function (v) {
            return ringNormalizeVehicleCategory_(v.vehicleCategory) === filter;
        });
    }
    return list.slice();
}

/**
 * プロフィールに紐づく自車両レコードか（事業者は shopId 一致。一般は shopId 空＋ userId）
 */
function ringIsMyVehicleRecord_(v, profile) {
    if (!v || !profile) return false;
    var myShopId = String(profile.shopId || '').trim();
    var myUserId = String(profile.userId || '').trim();
    var shopType = String(profile.shopType || '').trim();
    var isBiz = shopType && shopType !== 'user';
    if (isBiz) {
        if (!myShopId) return false;
        return String(v.shopId || '').trim() === myShopId;
    }
    if (!myUserId) return false;
    if (String(v.shopId || '').trim()) return false;
    return String(v.userId || '').trim() === myUserId ||
        String(v.ownerId || '').trim() === myUserId;
}

/**
 * localStorage のマイカー一覧から VIN 一致行のみ除去（サーバー通信なし）
 */
/**
 * GAS delete_vehicle（事業者は管理車両編集権限必須。一般ユーザーは従来どおり）
 */
/** 当該所有者の vehicle / update_vehicle 未送信キュー件数（整備・点検キューは除外） */
function ringVehicleOwnerHasPendingVehicleQueue_(vin, profile) {
    var vinNorm = _normalize(vin);
    if (!vinNorm) return false;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var q = ringRetryQueueRead_();
    if (!Array.isArray(q) || !q.length) return false;
    for (var i = 0; i < q.length; i++) {
        var item = q[i];
        if (!item || (item.action !== 'vehicle' && item.action !== 'update_vehicle')) continue;
        if (_normalize(item.payload && item.payload.vin) !== vinNorm) continue;
        if (typeof ringRetryQueueItemMayFlush_ === 'function' && profile &&
            !ringRetryQueueItemMayFlush_(item, profile)) {
            continue;
        }
        return true;
    }
    return false;
}

function ringCountVehicleOwnerPendingQueue_(vin, profile) {
    var vinNorm = _normalize(vin);
    if (!vinNorm) return 0;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var q = ringRetryQueueRead_();
    if (!Array.isArray(q)) return 0;
    var n = 0;
    q.forEach(function (item) {
        if (!item || (item.action !== 'vehicle' && item.action !== 'update_vehicle')) return;
        if (_normalize(item.payload && item.payload.vin) !== vinNorm) return;
        if (typeof ringRetryQueueItemMayFlush_ === 'function' && profile &&
            !ringRetryQueueItemMayFlush_(item, profile)) {
            return;
        }
        n++;
    });
    return n;
}

/** 削除確定時のみ: 明示 abandon 後に当該 VIN の車両キューを除去 */
function ringAbandonRetryQueueForVehicleOwner_(vin, profile) {
    return ringWithRetryQueueWrite_(() => {
        var vinNorm = _normalize(vin);
        if (!vinNorm) return;
        profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
        var q = ringRetryQueueRead_();
        if (!Array.isArray(q) || !q.length) return;
        var removed = [];
        var next = q.filter(function (item) {
            if (!item || (item.action !== 'vehicle' && item.action !== 'update_vehicle')) return true;
            if (_normalize(item.payload && item.payload.vin) !== vinNorm) return true;
            if (typeof ringRetryQueueItemMayFlush_ === 'function' && profile &&
                !ringRetryQueueItemMayFlush_(item, profile)) {
                return true;
            }
            removed.push(item);
            return false;
        });
        if (next.length !== q.length) {
            ringRetryQueueWrite_(next);
            try { ringRefreshPendingSyncBanner(); } catch (eQ) { /* ignore */ }
        }
    });
}

function ringVehicleOwnerHasPendingVehicleChanges_(vin, profile) {
    if (ringVehicleOwnerHasPendingVehicleQueue_(vin, profile)) return true;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var car = typeof ringFindLocalVehicleByOwner_ === 'function'
        ? ringFindLocalVehicleByOwner_(vin, profile)
        : null;
    if (!car) return false;
    return typeof ringVehicleHasPendingServerSync_ === 'function' && ringVehicleHasPendingServerSync_(car);
}

function ringClearLocalVehiclePendingForRestore_(vin, profile) {
    var vinNorm = _normalize(vin);
    if (!vinNorm) return;
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = typeof ringFindLocalVehicleIndexByOwner_ === 'function'
        ? ringFindLocalVehicleIndexByOwner_(list, vin, profile)
        : -1;
    if (i < 0) return;
    list[i].nicknamePendingCloud = false;
    var saveRev = ringGetVehicleSaveRev_(list[i]);
    list[i].vehicleSyncedRev = saveRev;
    delete list[i].vehicleConflict;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
}

async function ringDeleteVehicleViaGas_(vin, profile, opts) {
    opts = opts || {};
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (ringIsBizProfile_(profile) && !ringCanEditManagedVehicles_(profile)) {
        return { success: false, ok: false, error: 'MANAGED_VEHICLE_EDIT_DENIED' };
    }
    var pendingN = ringCountVehicleOwnerPendingQueue_(vin, profile);
    var pendingChanges = typeof ringVehicleOwnerHasPendingVehicleChanges_ === 'function' &&
        ringVehicleOwnerHasPendingVehicleChanges_(vin, profile);
    if ((pendingN > 0 || pendingChanges) && !opts.abandonPendingVehicleQueue) {
        return {
            success: false,
            ok: false,
            error: 'PENDING_SYNC_BLOCKS_DELETE',
            pendingCount: pendingN > 0 ? pendingN : 1
        };
    }
    var response = await sendToGAS_Safe('delete_vehicle', { vin: vin }, { silentToast: true });
    if (response && response.ok === true && opts.abandonPendingVehicleQueue) {
        await ringAbandonRetryQueueForVehicleOwner_(vin, profile);
    }
    return response;
}

async function ringListTrashedVehiclesFromGas_() {
    try {
        var json = await sendToGAS_Safe('list_trashed_vehicles', {}, { silentToast: true });
        if (!json || json.success === false) {
            return { ok: false, items: [], error: json && json.error };
        }
        return { ok: true, items: Array.isArray(json.items) ? json.items : [] };
    } catch (eList) {
        return { ok: false, items: [], error: String(eList.message || eList) };
    }
}

async function ringRestoreVehicleViaGas_(trashId, profile) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    if (ringIsBizProfile_(profile) && !ringCanEditManagedVehicles_(profile)) {
        return { success: false, error: 'MANAGED_VEHICLE_EDIT_DENIED' };
    }
    var id = String(trashId || '').trim();
    if (!id) return { success: false, error: 'TRASH_ID_REQUIRED' };
    try {
        return await sendToGAS_Safe('restore_vehicle', { trashId: id }, { silentToast: true });
    } catch (eRes) {
        return { success: false, error: String(eRes.message || eRes) };
    }
}

async function ringSyncAfterVehicleRestore_(vin) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (typeof ringClearLocalVehiclePendingForRestore_ === 'function') {
        ringClearLocalVehiclePendingForRestore_(vin, profile);
    }
    if (typeof syncVehiclesFromServer === 'function') {
        await syncVehiclesFromServer();
    }
    var vinNorm = _normalize(vin);
    if (vinNorm && typeof syncMaintenanceHistoryForVin === 'function') {
        try {
            await syncMaintenanceHistoryForVin(vinNorm);
        } catch (eM) { /* ignore */ }
    }
    if (vinNorm && typeof fetchDailyHistoryFromGas === 'function') {
        try {
            await fetchDailyHistoryFromGas(vinNorm);
        } catch (eD) { /* ignore */ }
    }
}

function ringRemoveLocalVehicleFromList_(rawVin, profile) {
    var vinNorm = _normalize(rawVin);
    if (!vinNorm) return { removed: false, reason: 'VIN_EMPTY' };
    var list = ringStoredVehicles_();
    var updated = list.filter(function (v) {
        if (_normalize(v.vin) !== vinNorm) return true;
        if (!profile || !ringIsMyVehicleRecord_(v, profile)) return true;
        return false;
    });
    if (updated.length === list.length) return { removed: false, reason: 'NOT_IN_LOCAL' };
    localStorage.setItem(DB_VEHICLES, JSON.stringify(updated));
    return { removed: true };
}

/**
 * delete_vehicle が NOT_FOUND のとき、サーバー本人一覧に無い場合のみ local から除去
 */
async function ringTryRemoveLocalVehicleAfterDeleteNotFound_(rawVin) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    var vinNorm = _normalize(rawVin);
    if (!vinNorm) return { removed: false, reason: 'VIN_EMPTY' };
    try {
        var json = await sendToGAS_Safe('get_vehicles', {}, { silentToast: true });
        if (!json || json.success !== true || !Array.isArray(json.vehicles)) {
            return { removed: false, reason: 'GET_VEHICLES_FAILED' };
        }
        var onServer = json.vehicles.some(function (row) {
            return _normalize(row.vin) === vinNorm;
        });
        if (onServer) {
            return { removed: false, reason: 'STILL_ON_SERVER' };
        }
        return ringRemoveLocalVehicleFromList_(rawVin, profile);
    } catch (e) {
        return { removed: false, reason: 'ERROR' };
    }
}

/**
 * 整備履歴（History_Events 系）のみ。日常点検タイプは除外（C-04 / factory_history 用）
 */
function isMaintenanceLogType(log) {
    const t = log && log.type;
    if (t === "inspection" || t === "inspection_user") return false;
    return true;
}

/**
 * PWA インストール案内（1回スキップ可能）
 */
function ringTryShowPwaInstallBanner() {
    try {
        if (localStorage.getItem('ring_pwa_install_dismissed') === '1') return;
        var el = document.getElementById('ringPwaInstallBanner');
        if (!el) return;
        if (!ringDeferredInstallPrompt) return;
        el.style.display = 'block';
    } catch (e) { /* ignore */ }
}

function ringDismissPwaInstallBanner() {
    try {
        localStorage.setItem('ring_pwa_install_dismissed', '1');
        var el = document.getElementById('ringPwaInstallBanner');
        if (el) el.style.display = 'none';
    } catch (e) { /* ignore */ }
}

function ringRunPwaInstallPrompt() {
    if (!ringDeferredInstallPrompt) {
        if (typeof showToast === 'function') showToast('info', 'このブラウザではホーム画面追加が利用できないか、既にインストール済みです。');
        return;
    }
    ringDeferredInstallPrompt.prompt();
    ringDeferredInstallPrompt.userChoice.finally(function () {
        ringDeferredInstallPrompt = null;
        ringDismissPwaInstallBanner();
    });
}

/** 運用監視ログ（System_Logs / GAS system_log） */
function ringParseBrowserName_(ua) {
    ua = String(ua || '');
    if (/Line\//i.test(ua)) return 'LINE';
    if (/Edg\//i.test(ua)) return 'Edge';
    if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
    if (/CriOS\//i.test(ua)) return 'Chrome(iOS)';
    if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
    if (/Firefox\//i.test(ua)) return 'Firefox';
    return 'Other';
}

function ringGetSystemLogContext() {
    var page = '';
    var device = 'desktop';
    try {
        page = String(window.location.pathname || '');
        var w = window.innerWidth || 0;
        if (w > 0 && w < 768) device = 'mobile';
        else if (w > 0 && w < 1024) device = 'tablet';
    } catch (eP) { /* ignore */ }
    var network = 'unknown';
    try {
        var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn && conn.effectiveType) network = String(conn.effectiveType);
    } catch (eN) { /* ignore */ }
    var user_id = '';
    var shop_id = '';
    try {
        var p = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
        if (p) {
            user_id = String(p.userId || p.staffId || '');
            shop_id = String(p.shopId || '');
        }
    } catch (eU) { /* ignore */ }
    return {
        page: page,
        device: device,
        browser: ringParseBrowserName_(typeof navigator !== 'undefined' ? navigator.userAgent : ''),
        network: network,
        user_id: user_id,
        shop_id: shop_id
    };
}

function ringBuildSystemLogPayload(logAction, opts) {
    opts = opts || {};
    var ctx = ringGetSystemLogContext();
    var body = {
        action: 'system_log',
        logAction: logAction,
        page: opts.page != null ? String(opts.page) : ctx.page,
        device: ctx.device,
        browser: ctx.browser,
        network: ctx.network,
        user_id: ctx.user_id,
        shop_id: ctx.shop_id,
        error_message: String(opts.error_message || opts.errorMessage || '').slice(0, 2000),
        payload: opts.payload || {}
    };
    try {
        var tok = ringResolveActiveAuthToken();
        if (tok) body.authToken = tok;
    } catch (eT) { /* ignore */ }
    return body;
}

function ringLogSystemEvent(logAction, opts, useBeacon) {
    try {
        if (!logAction || typeof GAS_URL === 'undefined' || ringIsDemoGasOffline_()) return;
        var body = ringBuildSystemLogPayload(logAction, opts || {});
        var json = JSON.stringify(body);
        if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
            navigator.sendBeacon(GAS_URL, new Blob([json], { type: 'text/plain' }));
            return;
        }
        fetch(GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: json,
            keepalive: !!useBeacon
        }).catch(function () { /* ignore */ });
    } catch (e) { /* ignore */ }
}

var __ringUiExitState = { startedAt: 0, saved: false, sent: false, hadInteraction: false, page: '' };

function ringInitUiExitWatch(pageId) {
    __ringUiExitState = {
        startedAt: Date.now(),
        saved: false,
        sent: false,
        hadInteraction: false,
        page: pageId || ringGetSystemLogContext().page
    };
    function onInteract() { __ringUiExitState.hadInteraction = true; }
    document.addEventListener('click', onInteract, { passive: true });
    document.addEventListener('input', onInteract, { passive: true });
    function tryExit(trigger) {
        if (__ringUiExitState.saved || __ringUiExitState.sent) return;
        var dwellMs = Date.now() - __ringUiExitState.startedAt;
        if (dwellMs < 3000) return;
        __ringUiExitState.sent = true;
        ringLogSystemEvent('UI_EXIT', {
            payload: {
                dwellMs: dwellMs,
                exitTrigger: trigger,
                hadInteraction: __ringUiExitState.hadInteraction,
                page: __ringUiExitState.page
            }
        }, true);
    }
    window.addEventListener('pagehide', function () { tryExit('pagehide'); });
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') tryExit('visibility');
    });
}

function ringMarkPageSaved() {
    __ringUiExitState.saved = true;
}

function ringInitSystemMonitoring() {
    var fn = '';
    try {
        fn = String(window.location.pathname || '').split('/').pop() || '';
    } catch (e) { return; }
    var watchPages = ['maintenance_input.html', 'factory_input.html', 'dealer_input.html', 'car_add.html'];
    if (watchPages.indexOf(fn) !== -1) {
        ringInitUiExitWatch(fn.replace('.html', ''));
    }
}

/** 簡易アクセスログ（管理者ダッシュボード用） */
function ringLogClientAccess(surface) {
    try {
        var p = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
        if (ringIsDemoGasOffline_() || Math.random() > 0.06) return;
        var payload = {
            action: 'log_client_access',
            surface: String(surface || ''),
            userId: p && p.userId ? String(p.userId) : '',
            role: p && p.role ? String(p.role) : '',
            shopType: p && p.shopType ? String(p.shopType) : ''
        };
        fetch(GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        }).catch(function () { /* ignore */ });
    } catch (e) { /* ignore */ }
}

var RING_USER_VEHICLE_MAX = 5;

/** role === "user" の一般ユーザー（shop / business / admin は除外） */
function ringIsFreePlanUserRole_(profile) {
    if (!profile) return false;
    var role = String(profile.role || '').trim().toLowerCase();
    if (role !== 'user') return false;
    var shopType = String(profile.shopType || 'user').trim().toLowerCase();
    return shopType === 'user' || shopType === '';
}

function ringCountLocalUserVehicles_(profile) {
    if (!profile) return 0;
    var uid = String(profile.userId || '').trim();
    if (!uid) return 0;
    return ringLoadMyVehicles_(profile).length;
}

function ringUserOwnsVinLocal_(profile, vin) {
    if (!profile || !vin) return false;
    var uid = String(profile.userId || '').trim();
    var norm = _normalize(vin);
    return ringLoadMyVehicles_(profile).some(function (v) {
        return _normalize(v.vin) === norm;
    });
}

/** 新規登録のみブロック（同一 VIN の更新は通す） */
function ringUserVehicleLimitBlocksNew_(profile, vin) {
    if (!ringIsFreePlanUserRole_(profile)) return false;
    if (vin && ringUserOwnsVinLocal_(profile, vin)) return false;
    return ringCountLocalUserVehicles_(profile) >= RING_USER_VEHICLE_MAX;
}

function ringShowVehicleLimitReachedModal_() {
    var id = 'ring-vehicle-limit';
    var old = document.getElementById(id);
    if (old) old.remove();
    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card">' +
        '<div class="ring-save-confirm__title">登録上限に達しました</div>' +
        '<p class="ring-save-confirm__lead" style="margin-top:0">無料プランでは最大5台まで登録できます。不要な車両を削除すると新しい車両を登録できます。</p>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-ring-action="close">閉じる</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var el = document.getElementById(id);
    function close() { if (el && el.parentNode) el.remove(); }
    el.querySelector('[data-ring-action="close"]').onclick = close;
    el.querySelector('.ring-save-confirm__backdrop').onclick = close;
}

/** UI 用：上限時はモーダル表示して false を返す */
function ringGuardUserVehicleLimitBeforeAdd_(vin) {
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!ringUserVehicleLimitBlocksNew_(profile, vin)) return true;
    ringShowVehicleLimitReachedModal_();
    return false;
}

/**
 * 画面からの保存が VEHICLE_CONFLICT になったとき。端末の変更は未送信のまま残し、利用者に選んでもらう。
 */
function ringHandleForegroundVehicleConflict_(vin, err, profile, gasPayload, gasAction, opts) {
    opts = opts || {};
    var depth = parseInt(opts.autoMergeDepth, 10) || 0;
    var state = ringRecordVehicleConflictFromGas_(vin, err && err.gasResponse, profile,
        Object.assign(ringVehicleGasResponseSyncOpts_(gasPayload), { allowAutoMerge: depth < 2 }));
    if (state === 'identical') {
        return { success: true, vin: vin, localSaved: true, serverSaved: true, queued: false, alreadyUpToDate: true };
    }
    if (state === 'merged') {
        return updateVehicle({ vin: vin }, { autoMergeDepth: depth + 1 }).then(function (r) {
            if (r && r.success) r.autoMerged = true;
            return r;
        });
    }
    ringLogSystemEvent('SAVE_FAIL', {
        error_message: String(err && err.message || 'VEHICLE_CONFLICT'),
        payload: { gasAction: gasAction, queued: false, conflict: true }
    });
    ringScheduleVehicleConflictDialog_(vin);
    try { ringRefreshPendingSyncBanner(); } catch (eCf) { /* ignore */ }
    return {
        success: false,
        error: 'VEHICLE_CONFLICT',
        conflict: true,
        vin: vin,
        localSaved: true,
        serverSaved: false,
        queued: false
    };
}

/**
 * 車両の追加・更新
 * @param {object} v
 */
function ringHoldDeniedRegistration_(sentPayload, profile, reason, snapshot) {
    return ringWithRetryQueueWrite_(() => {
        const queue = ringRetryQueueRead_();
        let changed = false;
        for (const item of queue) {
            if (item?.action !== 'vehicle' || _normalize(item.payload?.vin) !== _normalize(sentPayload.vin) ||
                !ringRetryQueueItemMayFlush_(item, profile)) continue;
            if (snapshot.get(ringResolveQueueItemId_(item)) !== JSON.stringify(item)) continue;
            if (item.payload.ownerConfirmed !== sentPayload.ownerConfirmed || item.payload.claimToken) continue;
            ringRecordRegistrationDenial_(item, reason);
            changed = true;
        }
        if (changed) ringRetryQueueWrite_(queue);
    });
}

async function ringRegisterPersonalVehicle_(draft, ownerChoice, profile, previous, opts) {
    const ctx = ringCaptureRequestContext_();
    const fail = error => ({success:false, error, localSaved:false, serverSaved:false, queued:false});
    if (!ctx.token || !profile?.userId || !ringIsMyVehicleRecord_(draft, profile)) return fail('AUTH_REQUIRED');
    const payload = ringBuildVehicleGasPayload_(draft, profile);
    if (typeof ownerChoice === 'boolean') payload.ownerConfirmed = ownerChoice;
    payload.vehicleSaveRev = ringGetVehicleSaveRev_(draft);
    const queuedBeforeRequest = new Map(ringRetryQueueRead_().filter(Boolean)
        .map(item => [ringResolveQueueItemId_(item), JSON.stringify(item)]));
    let challenge = false;
    let response;
    function storeDraft(approved) {
        const rows = ringStoredVehicles_();
        const i = ringFindLocalVehicleIndexByOwner_(rows, draft.vin, profile);
        const cur = i >= 0 ? rows[i] : null;
        if (JSON.stringify(cur) !== JSON.stringify(previous)) return false;
        const next = Object.assign({}, draft);
        next.registrationConfirmed = approved || ringVehicleRegistrationVisible_(cur);
        next.registrationUnconfirmed = !next.registrationConfirmed;
        if (i < 0) rows.push(next); else rows[i] = next;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(rows));
        return true;
    }
    try {
        response = await sendToGAS_Safe('vehicle', payload);
        if (!ringRequestContextIsCurrent_(ctx)) return fail('STALE_SESSION');
        if (response?.error === 'OWNER_CLAIM_REQUIRED') {
            challenge = true;
            await ringHoldDeniedRegistration_(payload, profile, response.error, queuedBeforeRequest);
            if (ownerChoice === false || !window.ringOwnerPlatformUi?.showOwnerClaimModal) return fail(response.error);
            const proof = await window.ringOwnerPlatformUi.showOwnerClaimModal(draft.vin);
            if (!ringRequestContextIsCurrent_(ctx)) return fail('STALE_SESSION');
            if (!proof?.claimToken) return fail('OWNER_CLAIM_REQUIRED');
            response = await sendToGAS_Safe('vehicle', {...payload, claimToken:proof.claimToken});
        }
    } catch (err) {
        if (!ringRequestContextIsCurrent_(ctx)) return fail('STALE_SESSION');
        if (ringIsGasVehicleConflictError_(err.message) && ringVehicleRegistrationVisible_(previous)) {
            return ringHandleForegroundVehicleConflict_(draft.vin, err, profile, payload, 'vehicle', opts);
        }
        const transportFailure = !err.gasResponse && /^(NETWORK_ERROR|REQUEST_TIMEOUT|OFFLINE|HTTP_(408|429|5\d\d))$/.test(err.message);
        if (challenge || !transportFailure) {
            if (err.gasResponse?.success === false && ringRegistrationDenialCode_(err.gasResponse.error)) {
                await ringHoldDeniedRegistration_(payload, profile, err.gasResponse.error, queuedBeforeRequest);
            }
            return fail(err.message);
        }
        if (!storeDraft(false)) return fail('車両情報が更新されました。一覧から再確認してください。');
        enqueueRetry('vehicle', payload, profile, undefined, ringRetryInitialDeliveryState_(err));
        return {success:false, error:err.message, queued:true, localSaved:true, serverSaved:false};
    }
    if (!ringRequestContextIsCurrent_(ctx)) return fail('STALE_SESSION');
    if (response?.success !== true) return fail(response?.error || 'VEHICLE_NOT_CONFIRMED');
    ++ringVehicleReadSerial_;
    if (storeDraft(true)) {
        ringMarkVehicleSyncedAfterGas_(draft.vin, profile, response,
            ringVehicleGasPayloadIncludesNickname_(payload), ringVehicleGasResponseSyncOpts_(payload));
    } else {
        await syncVehiclesFromServer({silentToast:true});
    }
    return {success:true, vin:draft.vin, localSaved:true, serverSaved:true, queued:false};
}

async function addVehicle(v, opts) {
    var profileGuard = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (ringIsBizProfile_(profileGuard) && !ringCanEditManagedVehicles_(profileGuard)) {
        return { success: false, error: 'MANAGED_VEHICLE_EDIT_DENIED', localSaved: false, serverSaved: false, queued: false };
    }
    const list = ringStoredVehicles_();
    const i = ringFindLocalVehicleIndexByOwner_(list, v.vin, profileGuard);
    if (i === -1) {
        var profile = profileGuard;
        if (ringUserVehicleLimitBlocksNew_(profile, v.vin)) {
            return { success: false, error: 'LIMIT_REACHED', localSaved: false, serverSaved: false, queued: false };
        }
    }
    var backupAdd = i !== -1 ? JSON.parse(JSON.stringify(list[i])) : null;
    const merged = i !== -1 ? { ...list[i], ...v } : { ...v };
    if (ringPublicDemoVehicles_(profileGuard)) merged.__demoTag = DEMO_DATA_TAG;
    delete merged.ownerConfirmed;
    ringKeepDeviceVehicleSyncState_(merged, i !== -1 ? list[i] : null, v);
    merged.createdAt = merged.createdAt || new Date().toISOString();
    merged.vehicleSaveRev = ringNextVehicleSaveRev_(i !== -1 ? list[i] : {});
    if (merged.vehicleName != null) merged.vehicleName = ringNormalizeVehicleSaveValue_(merged.vehicleName);
    if (merged.firstRegistration != null) merged.firstRegistration = ringNormalizeVehicleSaveValue_(merged.firstRegistration);
    if (Object.prototype.hasOwnProperty.call(v, 'nickname')) {
        merged.nickname = ringNormalizeVehicleNicknameValue_(v.nickname);
        var prevNickAdd = ringNormalizeVehicleNicknameValue_(i !== -1 ? list[i].nickname : '');
        if (merged.nickname !== prevNickAdd) {
            merged.nicknameRev = ringNextVehicleNicknameRev_(i !== -1 ? list[i] : {});
        } else if (i !== -1 && list[i].nicknameRev != null) {
            merged.nicknameRev = ringGetVehicleNicknameRev_(list[i]);
        }
    }
    if (!ringIsBizProfile_(profileGuard)) {
        return ringRegisterPersonalVehicle_(merged, v.ownerConfirmed, profileGuard, backupAdd, opts);
    }
    if (i !== -1) list[i] = merged; else list.push(merged);
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (merged.plateSuffix != null && String(merged.plateSuffix).trim() !== '' &&
        typeof ringIsFleetVehicleCategory_ === 'function' &&
        ringIsFleetVehicleCategory_(merged.vehicleCategory)) {
        ringMarkVehiclePlateSuffixPending_(merged.vin, profile, merged.plateSuffix);
    }
    var carForGasAdd = ringFindLocalVehicleByOwner_(merged.vin, profile) || merged;
    var gasPayload = ringBuildVehicleGasPayload_(carForGasAdd, profile);
    if (typeof v.ownerConfirmed === 'boolean') gasPayload.ownerConfirmed = v.ownerConfirmed;
    gasPayload.vehicleSaveRev = ringGetVehicleSaveRev_(merged);
    var payloadHadNickname = ringVehicleGasPayloadIncludesNickname_(gasPayload);
    try {
        const json = await sendToGAS_Safe('vehicle', gasPayload);
        if (json && json.error === 'OWNER_CLAIM_REQUIRED' && json.ownerClaimRequired) {
            if (v.ownerConfirmed !== false && typeof window.ringOwnerPlatformUi !== 'undefined' && window.ringOwnerPlatformUi.showOwnerClaimModal) {
                var claimRes = await window.ringOwnerPlatformUi.showOwnerClaimModal(merged.vin);
                if (claimRes && claimRes.claimToken) gasPayload.claimToken = claimRes.claimToken;
                if (claimRes && claimRes.claimToken) {
                    const json2 = await sendToGAS_Safe('vehicle', gasPayload);
                    if (json2 && json2.success !== false) {
                        ringMarkVehicleSyncedAfterGas_(merged.vin, profile, json2, payloadHadNickname,
                            ringVehicleGasResponseSyncOpts_(gasPayload));
                        return { success: true, vin: merged.vin, localSaved: true, serverSaved: true, queued: false };
                    }
                }
            }
            return { success: false, error: 'OWNER_CLAIM_REQUIRED', ownerClaimRequired: true, localSaved: true, serverSaved: false, queued: false };
        }
        var ok = !!(json && json.success !== false);
        if (ok) {
            ringMarkVehicleSyncedAfterGas_(merged.vin, profile, json, payloadHadNickname,
                ringVehicleGasResponseSyncOpts_(gasPayload));
        }
        return {
            success: ok,
            vin: merged.vin,
            error: ok ? undefined : (json && json.error),
            localSaved: true,
            serverSaved: ok,
            queued: false
        };
    } catch (err) {
        const msg = String(err.message || '');
        if (ringIsGasVehicleConflictError_(msg)) {
            return ringHandleForegroundVehicleConflict_(merged.vin, err, profile, gasPayload, 'vehicle', opts);
        }
        if (/LIMIT_REACHED/i.test(msg)) {
            if (i === -1) {
                const revertList = ringStoredVehicles_();
                const ri = ringFindLocalVehicleIndexByOwner_(revertList, v.vin, profileGuard);
                if (ri !== -1) {
                    revertList.splice(ri, 1);
                    localStorage.setItem(DB_VEHICLES, JSON.stringify(revertList));
                }
            }
            return { success: false, error: 'LIMIT_REACHED', localSaved: false, serverSaved: false, queued: false };
        }
        if (ringIsGasVehicleHardDenyError_(msg)) {
            var revListA = ringStoredVehicles_();
            var riA = ringFindLocalVehicleIndexByOwner_(revListA, v.vin, profileGuard);
            if (riA >= 0 && ringGetVehicleSaveRev_(revListA[riA]) === gasPayload.vehicleSaveRev) {
                if (i === -1) {
                    revListA.splice(riA, 1);
                } else if (backupAdd) {
                    revListA[riA] = backupAdd;
                }
                localStorage.setItem(DB_VEHICLES, JSON.stringify(revListA));
            }
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'vehicle', queued: false }
            });
            return { success: false, error: msg, localSaved: false, serverSaved: false, queued: false };
        }
        if (/VIN_REQUIRED/i.test(msg)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'vehicle', queued: false }
            });
            return { success: false, error: msg, localSaved: true, serverSaved: false, queued: false };
        }
        ringPersistVehicleNicknameAfterGas_(merged.vin, null, payloadHadNickname, profile);
        enqueueRetry('vehicle', gasPayload, profile, undefined, ringRetryInitialDeliveryState_(err));
        return { success: false, error: err.message, queued: true, localSaved: true, serverSaved: false };
    }
}

/**
 * 既存車両の編集更新（GAS update_vehicle — シート行上書き専用、画像なし）
 * @param {object} v
 */
async function updateVehicle(v, opts) {
    if (!v || !v.vin) {
        return { success: false, error: 'VIN_REQUIRED', localSaved: false, serverSaved: false };
    }
    var profileGuardUpd = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (ringIsBizProfile_(profileGuardUpd) && !ringCanEditManagedVehicles_(profileGuardUpd)) {
        return { success: false, error: 'MANAGED_VEHICLE_EDIT_DENIED', localSaved: false, serverSaved: false };
    }
    const list = ringStoredVehicles_();
    const i = ringFindLocalVehicleIndexByOwner_(list, v.vin, profileGuardUpd);
    if (i < 0 || !ringVehicleRegistrationVisible_(list[i])) {
        return { success: false, error: 'VEHICLE_NOT_FOUND_LOCAL', localSaved: false, serverSaved: false };
    }
    const backupRow = JSON.parse(JSON.stringify(list[i]));
    const merged = { ...list[i], ...v };
    ringKeepDeviceVehicleSyncState_(merged, list[i], v);
    ringKeepDevicePlateSyncState_(merged, list[i], v);
    merged.vin = _normalize(merged.vin) || String(merged.vin || '').trim().toUpperCase();
    if (merged.vehicleName != null) merged.vehicleName = ringNormalizeVehicleSaveValue_(merged.vehicleName);
    if (merged.firstRegistration != null) merged.firstRegistration = ringNormalizeVehicleSaveValue_(merged.firstRegistration);
    if (merged.nextShaken != null) merged.nextShaken = ringNormalizeVehicleSaveValue_(merged.nextShaken);
    if (Object.prototype.hasOwnProperty.call(v, 'nickname')) {
        merged.nickname = ringNormalizeVehicleNicknameValue_(v.nickname);
        var prevNickUpd = ringNormalizeVehicleNicknameValue_(list[i].nickname);
        if (merged.nickname !== prevNickUpd) {
            merged.nicknameRev = ringNextVehicleNicknameRev_(list[i]);
        } else if (list[i].nicknameRev != null) {
            merged.nicknameRev = ringGetVehicleNicknameRev_(list[i]);
        }
    }
    merged.updatedAt = new Date().toISOString();
    merged.vehicleSaveRev = ringNextVehicleSaveRev_(list[i]);
    list[i] = merged;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));

    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (Object.prototype.hasOwnProperty.call(v, 'plateSuffix') &&
        typeof ringIsFleetVehicleCategory_ === 'function' &&
        ringIsFleetVehicleCategory_(merged.vehicleCategory) &&
        ringFleetPlateSuffixChanged_(backupRow, v.plateSuffix)) {
        ringMarkVehiclePlateSuffixPending_(merged.vin, profile, v.plateSuffix);
        list[i] = ringFindLocalVehicleByOwner_(merged.vin, profile) || merged;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    var carForGasUpd = ringFindLocalVehicleByOwner_(merged.vin, profile) || merged;
    var gasPayload = ringBuildVehicleGasPayload_(carForGasUpd, profile);
    gasPayload.vehicleSaveRev = ringGetVehicleSaveRev_(carForGasUpd);
    var payloadHadNickname = ringVehicleGasPayloadIncludesNickname_(gasPayload);

    try {
        const json = await sendToGAS_Safe('update_vehicle', gasPayload);
        var ok = !!(json && json.success !== false);
        if (ok) {
            ringMarkVehicleSyncedAfterGas_(merged.vin, profile, json, payloadHadNickname,
                ringVehicleGasResponseSyncOpts_(gasPayload));
        }
        return {
            success: ok,
            vin: merged.vin,
            error: ok ? undefined : (json && json.error),
            localSaved: true,
            serverSaved: ok,
            queued: false
        };
    } catch (err) {
        const msg = String(err.message || '');
        if (ringIsGasVehicleConflictError_(msg)) {
            return ringHandleForegroundVehicleConflict_(merged.vin, err, profile, gasPayload, 'update_vehicle', opts);
        }
        if (ringIsGasVehicleHardDenyError_(msg)) {
            var revList = ringStoredVehicles_();
            var ri = ringFindLocalVehicleIndexByOwner_(revList, v.vin, profileGuardUpd);
            if (ri >= 0 && ringGetVehicleSaveRev_(revList[ri]) === gasPayload.vehicleSaveRev) {
                revList[ri] = backupRow;
                localStorage.setItem(DB_VEHICLES, JSON.stringify(revList));
            }
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'update_vehicle', queued: false }
            });
            return { success: false, error: msg, localSaved: false, serverSaved: false, queued: false };
        }
        if (/VIN_REQUIRED|VEHICLE_NOT_FOUND/i.test(msg)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'update_vehicle', queued: false }
            });
            return { success: false, error: msg, localSaved: true, serverSaved: false, queued: false };
        }
        ringPersistVehicleNicknameAfterGas_(merged.vin, null, payloadHadNickname, profile);
        enqueueRetry('update_vehicle', gasPayload, profile, undefined, ringRetryInitialDeliveryState_(err));
        return { success: false, error: err.message, queued: true, localSaved: true, serverSaved: false };
    }
}

/**
 * 整備ログの保存
 */

var ringMaintenanceFormOwner_ = '';
function ringMaintenanceOwnerKey_() {
    const p = getCurrentProfile();
    return p?.userId ? JSON.stringify([GAS_URL,ringGetActiveMode(),p.userId,p.shopId || '',p.shopType || '']) : '';
}

function ringBindMaintenanceFormOwner_() {
    if (!/(?:factory_input|dealer_input|maintenance_input)\.html$/.test(location.pathname)) return;
    const content = document.querySelector('.container');
    if (!content) return;
    let locked = false;
    const notice = document.createElement('p');
    notice.hidden = true;
    notice.setAttribute('role','status');
    notice.textContent = 'アカウントが変わったため入力を非表示にしています。元のアカウントに戻ると確認できます。';
    content.before(notice);
    const update = () => {
        const current = ringMaintenanceOwnerKey_();
        if (!ringMaintenanceFormOwner_ && current) ringMaintenanceFormOwner_ = current;
        const hide = !!ringMaintenanceFormOwner_ && current !== ringMaintenanceFormOwner_;
        if (hide === locked) return;
        locked = hide;
        content.inert = hide;
        content.style.visibility = hide ? 'hidden' : '';
        notice.hidden = !hide;
    };
    for (const event of ['storage','ring-auth-context-changed','pageshow']) window.addEventListener(event,update);
    update();
}

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded',ringBindMaintenanceFormOwner_);

async function saveLog(d) {
    const context = ringCaptureRequestContext_();
    const stopped = () => ({localSaved:false,serverSaved:false,error:'STALE_MAINTENANCE_SAVE'});
    if (!context.token || !ringRequestContextIsCurrent_(context) ||
        ringMaintenanceFormOwner_ && ringMaintenanceOwnerKey_() !== ringMaintenanceFormOwner_) return stopped();
    const newLogId = String(d.log_id || d.logId || '').trim() || ringGenerateMaintenanceLogId_();
    d.log_id = newLogId;
    const profile = {...getCurrentProfile()};
    const cleanVin = (d.vin || "").toUpperCase();

    const newEntry = {
        ...d,
        vin: cleanVin,
        log_id: newLogId,
        shopId: d.shopId || profile.shopId || "",
        shopName: d.shopName || profile.shopName || "",
        shopType: d.shopType || profile.shopType || "",
        factoryType: d.factoryType || profile.factoryType || "",
        factoryNumber: d.factoryNumber || profile.factoryNumber || ""
    };
    var ownedCar = ringFindLocalVehicleByOwner_(cleanVin, profile);
    if (ownedCar && ownedCar.ownerPeriodId) newEntry.ownerPeriodId = ownedCar.ownerPeriodId;
    newEntry.createdAt = newEntry.createdAt || new Date().toISOString();
    if (newEntry.title === '法定点検' && profile.shopId && !ownedCar && newEntry.legalInspectionDue == null) {
        const choice = await ringShowChoiceDialog_({title:'実施した法定点検の予定日',context,closeOnAuthStorage:true,
            bodyHtml:'<p>整備依頼書などで対応する予定日を確認できる場合に入力してください。</p>' +
                '<label for="ringLegalDueExternal">法定点検予定日</label><input type="date" id="ringLegalDueExternal">',
            choices:[{id:'selected',label:'入力した予定で保存',primary:true},{id:'review',label:'確認待ちで保存'}],
            getChoiceValue: id => id==='selected' ? document.getElementById('ringLegalDueExternal')?.value : id});
        if (!ringRequestContextIsCurrent_(context) || choice == null) return stopped();
        if (choice !== 'review' && !/^\d{4}-\d{2}-\d{2}$/.test(choice))
            return {localSaved:false,serverSaved:false,error:'INSPECTION_SLOT_REQUIRED'};
        newEntry.legalInspectionDue = choice === 'review' ? '' : choice;
    }
    if (newEntry.title === '法定点検' && ownedCar?.legalInspection?.outstanding?.length) {
        const slots = ownedCar.legalInspection.outstanding;
        if (!slots.includes(newEntry.date)) {
            const today = ringFormatDateToYmdJst_(new Date());
            const next = ringLegalStateForToday_(ownedCar.legalInspection).next;
            const selectable = slots.filter(due => due < today || due === next);
            const html = '<p>対応する予定日を選んでください。判断できない場合は確認待ちで保存できます。</p>' +
                '<label for="ringLegalDueChoice">法定点検予定日</label><select id="ringLegalDueChoice" style="width:100%;min-height:44px">' +
                '<option value="">選択してください</option>' + selectable.map(due =>
                    '<option value="'+escapeHtml(due)+'">'+escapeHtml(due)+'</option>').join('') + '</select>';
            if (selectable.length) {
                if (!ringRequestContextIsCurrent_(context)) return stopped();
                const choice = await ringShowChoiceDialog_({title:'実施した法定点検の予定日',context,closeOnAuthStorage:true,bodyHtml:html,
                    choices:[{id:'selected',label:'選択した予定で保存',primary:true},{id:'review',label:'確認待ちで保存'}],
                    getChoiceValue: id => id==='selected' ? document.getElementById('ringLegalDueChoice')?.value : id});
                if (!ringRequestContextIsCurrent_(context) || choice == null) return stopped();
                if (selectable.includes(choice)) newEntry.legalInspectionDue = choice;
                else if (choice === 'review') newEntry.legalInspectionDue = '';
                else return {localSaved:false,serverSaved:false,error:'INSPECTION_SLOT_REQUIRED'};
            }
        }
    }

    const store = () => {
        if (!ringRequestContextIsCurrent_(context)) return false;
        const list = readLogsArray();
        if (!list.some(entry => entry.log_id === newLogId && entry.vin === cleanVin &&
            String(entry.shopId || '') === String(newEntry.shopId || '') &&
            String(entry.userId || '') === String(newEntry.userId || ''))) list.push(newEntry);
        localStorage.setItem(DB_LOGS, JSON.stringify(list));
        return true;
    };
    const isShaken = newEntry.title === '車検';
    if (isShaken && !navigator.locks?.request && !ringIsDemoGasOffline_()) {
        try {
            const id = await ringStoreDurableMaintenance_('log',{...newEntry,ownerResend:true},profile,context);
            const result = navigator.onLine === false ? null : await ringSendDurableMaintenance_(id,context).catch(() => null);
            if (!ringRequestContextIsCurrent_(context)) return {detached:true};
            return {logId:newLogId,localSaved:true,serverSaved:!!result?.acknowledged,
                queued:!result?.acknowledged,compliance:result?.receipt?.compliance};
        } catch (_) {
            if (!ringRequestContextIsCurrent_(context)) return {detached:true};
            return {logId:newLogId,localSaved:false,serverSaved:false,error:'MAINTENANCE_RECEIPT_STORAGE_REQUIRED'};
        }
    }
    if (!navigator.locks?.request && newEntry.title === '法定点検')
        return {localSaved:false,serverSaved:false,error:'MAINTENANCE_SAVE_LOCK_REQUIRED'};
    const stored = navigator.locks?.request ? await navigator.locks.request('ring-maintenance-log-write',store) : store();
    if (!stored || !ringRequestContextIsCurrent_(context)) return stopped();

    const queueSave = (deliveryState, silent = false, awaitingReceiptUntil = 0) => enqueueRetry(
        'log', {...newEntry, ownerResend:true}, profile, undefined, deliveryState,
        {maintenanceActor:isShaken || silent, silent, awaitingReceiptUntil}
    );
    // Keep the complete operation before dispatch so a document discarded by
    // logout or navigation cannot lose the receipt or the original owner.
    let stagedId;
    if (isShaken && !ringIsDemoGasOffline_()) {
        try {
            stagedId = queueSave('unknown', true, Date.now() + 65000);
        } catch (error) {
            return {logId:newLogId,localSaved:true,serverSaved:false,error:'MAINTENANCE_RECEIPT_STORAGE_REQUIRED'};
        }
        if (stagedId === null) return {logId:newLogId,localSaved:true,serverSaved:false,error:'RETRY_OPERATION_CLOSED'};
        if (!stagedId) return {logId:newLogId,localSaved:true,serverSaved:false,queued:true};
    }
    const settle = async (retry, deliveryState) => {
        if (!stagedId) {
            if (retry) {
                try {
                    queueSave(deliveryState, detached);
                } catch (error) {
                    if (!detached) throw error;
                }
            }
            return;
        }
        try {
            await ringWithRetryQueueWrite_(() => {
                const rows = ringRetryQueueRead_();
                const item = rows.find(row => row?.queueItemId === stagedId);
                if (!item?.maintenanceAwaitingReceiptUntil || item.cancelledAt) return;
                if (!retry) {
                    ringRetryQueueWrite_(rows.filter(row => row !== item));
                    return;
                }
                item.deliveryState = deliveryState;
                delete item.maintenanceAwaitingReceiptUntil;
                delete item.correctionPending;
                ringRetryQueueWrite_(rows);
            });
        } catch (error) {
            // The staged copy remains recoverable by the originating principal.
        }
    };
    let detached = false;
    let detachedSettlement;
    const retainDetachedSave = (receipt, deliveryState = 'unknown') => {
        detached = true;
        const code = String(receipt?.error || '');
        const retry = code !== 'RETRY_OPERATION_CLOSED' && !/^AUTH_/.test(code) &&
            !ringIsGasPermanentRetryError_(code) && (receipt?.success !== true || receipt.compliance === 'pending');
        detachedSettlement = settle(retry, deliveryState);
    };
    try {
        const receipt = await sendToGAS_Safe('log', newEntry, {
            authToken:context.token, onDetachedMaintenance:retainDetachedSave
        });
        if (!ringRequestContextIsCurrent_(context)) {
            retainDetachedSave(receipt);
            await detachedSettlement;
            return {detached:true};
        }
        await settle(receipt.compliance === 'pending', 'unknown');
        if (!ringRequestContextIsCurrent_(context)) return {detached:true};
        if (stagedId && receipt.compliance === 'pending') ringRefreshPendingSyncBanner();
        return {logId:newLogId,localSaved:true,serverSaved:true,compliance:receipt.compliance};
    } catch (err) {
        if (!ringRequestContextIsCurrent_(context) || detached) {
            if (!detached && err.message !== 'STALE_SESSION') {
                retainDetachedSave(err.gasResponse, ringRetryInitialDeliveryState_(err));
            }
            await detachedSettlement;
            return {detached:true};
        }
        const msg = String(err && err.message ? err.message : err || '');
        if (msg === 'RETRY_OPERATION_CLOSED' || /VIN_REQUIRED|LOG_DATE_REQUIRED/i.test(msg) ||
            ringClassifyRetryQueueGasError_({ action: 'log', payload: newEntry }, msg, profile) === 'permanent') {
            await settle(false);
            if (!ringRequestContextIsCurrent_(context)) return {detached:true};
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'log', queued: false }
            });
            return { logId: newLogId, localSaved: true, serverSaved: false, error: msg, queued: false };
        }
        await settle(true, ringRetryInitialDeliveryState_(err));
        if (!ringRequestContextIsCurrent_(context)) return {detached:true};
        if (stagedId) ringRefreshPendingSyncBanner();
        return { logId: newLogId, localSaved: true, serverSaved: false, error: err.message, queued: true };
    }
}

/** 整備履歴 saveLog のバリデーション失敗（再送キューなし） */
function ringIsMaintenanceLogSaveHardFail_(logResult) {
    if (!logResult) return true;
    var err = String(logResult.error || '');
    if (!err || logResult.queued) return false;
    return /VIN_REQUIRED|LOG_DATE_REQUIRED|STALE_MAINTENANCE_SAVE|MAINTENANCE_SAVE_LOCK_REQUIRED|MAINTENANCE_RECEIPT_STORAGE_REQUIRED|INSPECTION_SLOT_REQUIRED|RETRY_OPERATION_CLOSED/i.test(err) ||
        ringIsGasPermanentRetryError_(err) || /VEHICLE_NOT_REGISTERED/.test(err);
}

/**
 * 整備履歴保存成功後: 管理車両未登録なら確認モーダル → 完了遷移（saveLog 本体は触らない）
 * @param {string} vin
 * @param {object} logResult saveLog の戻り値
 * @param {string} dest location.replace 先
 */
async function ringAfterMaintenanceSaveComplete_(vin, logResult, dest) {
    if (logResult?.detached) return;
    if (ringIsMaintenanceLogSaveHardFail_(logResult)) {
        if (typeof showToast === 'function') {
            var errMsg = String(logResult && logResult.error || '');
            showToast('error', ringComplianceMessage_(errMsg) || ringGasPermanentErrorMessage_(errMsg) || '車台番号（VIN）がサーバーで受理されませんでした');
        }
        return;
    }

    var doComplete = function () {
        var queued = !!(logResult && logResult.queued);
        var detail = ringComplianceMessage_(logResult?.compliance);
        var variant = queued ? 'queued' : 'success';
        if (detail) {
            if (typeof ringMarkPageSaved === 'function') ringMarkPageSaved();
            if (typeof showToast === 'function') showToast('info',detail);
            setTimeout(() => location.replace(dest),2200);
            return;
        }
        if (typeof ringMarkPageSaved === 'function') ringMarkPageSaved();
        if (typeof showRingSavedSplash === 'function') {
            showRingSavedSplash({
                variant: variant,
                onDone: function () { location.replace(dest); }
            });
        } else if (typeof showToast === 'function') {
            showToast(
                queued ? 'info' : 'success',
                queued ? '未送信です。接続後に送信します。' : '保存しました'
            );
            setTimeout(function () { location.replace(dest); }, 1200);
        } else {
            location.replace(dest);
        }
    };

    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (typeof isVinRegisteredForInspection === 'function' && isVinRegisteredForInspection(vin, profile)) {
        doComplete();
        return;
    }

    if (typeof showRingConfirm === 'function') {
        var goRegister = await showRingConfirm({
            title: '管理車両へ登録',
            message: 'この車両を管理車両に登録しますか？\n\n登録すると、\n車両一覧からいつでも検索・管理できます。',
            okLabel: '登録する',
            cancelLabel: 'あとで'
        });
        if (goRegister) {
            location.replace('car_add.html');
            return;
        }
    }
    doComplete();
}

/**
 * VINに基づいたログの抽出
 * 正規化比較を行い、日付の降順でソートして返す
 */
function getLogsByVin(vin) { 
    const searchTarget = _normalize(vin);
    return ringReadableHistoryRows_().filter(l => {
        return _normalize(l.vin) === searchTarget;
    }).sort((a,b) => new Date(b.date)-new Date(a.date)); 
}

/** 整備履歴のみ（日常点検 type を除外）。C-04 */
function getMaintenanceLogsByVin(vin) {
    return getLogsByVin(vin).filter(isMaintenanceLogType);
}

/**
 * GAS / ネットワークエラーをユーザー向け日本語メッセージへ変換
 * @param {string} errMsg
 * @param {string} [actionType]
 * @returns {string|null} トースト表示すべきメッセージ（null=呼び出し元に委譲）
 */
function ringGasErrorToUserMessage_(errMsg, actionType) {
    var msg = String(errMsg || '').trim();
    var compliance = ringComplianceMessage_(msg);
    if (compliance) return compliance;
    if (/LIMIT_REACHED/i.test(msg)) return null;
    if (/API_RATE_LIMIT|GEMINI_HTTP_429|HTTP_429|\b429\b|RATE_LIMIT/i.test(msg)) {
        return 'サーバーが混み合っています。少し待ってから再度お試しください';
    }
    if (/REQUEST_TIMEOUT|タイムアウト|AbortError|TIMED_OUT/i.test(msg)) {
        return 'サーバー応答がタイムアウトしました。電波の良い場所で再試行してください';
    }
    if (/NETWORK_ERROR|Failed to fetch|NetworkError|Network request failed|Load failed|net::ERR/i.test(msg)) {
        return '通信に失敗しました。電波の良い場所で再試行してください';
    }
    if (/HTTP_5\d{2}|GEMINI_HTTP_5|502|503|504|500/i.test(msg)) {
        return 'サーバーが混み合っています。少し待ってから再度お試しください';
    }
    if (/INVALID_JSON|HTTP_4\d{2}/i.test(msg) && actionType !== 'verify_session') {
        return 'サーバーからの応答を処理できませんでした。しばらくしてから再度お試しください';
    }
    if (/AUTH_EXPIRED/i.test(msg)) {
        return 'ログインの有効期限が切れました。もう一度ログインしてください。';
    }
    if (/AUTH_REQUIRED|AUTH_INVALID/i.test(msg)) {
        return 'ログインが必要です。もう一度ログインしてください。';
    }
    if (/STALE_SESSION|SESSION_/i.test(msg)) {
        return '別の画面に切り替わったため、この操作は完了しませんでした。もう一度お試しください。';
    }
    if (/^OFFLINE$/i.test(msg)) {
        return 'オフラインのためサーバーに保存できません。接続を確認してください。';
    }
    if (/GAS保存に失敗|GAS_OCR_FAIL/i.test(msg)) {
        return 'サーバーへの保存に失敗しました。しばらくしてから再度お試しください。';
    }
    if (/OCR_CANCELLED/i.test(msg)) return null;
    if (/OCR_|GEMINI_/.test(msg) && !/DISABLED|NOT_CONFIGURED/.test(msg)) {
        return '書類の読み取りに失敗しました。画像を確認して再試行してください。';
    }
    return null;
}

/**
 * GAS：fetch タイムアウト（H-01）
 */
async function fetchJsonWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs != null ? timeoutMs : 60000;
    if (typeof AbortController === 'undefined') {
        try {
            const res = await fetch(url, options || {});
            if (!res.ok) throw new Error('HTTP_' + res.status);
            const text = await res.text();
            return safeJsonParse(text, {});
        } catch (e) {
            var m0 = String(e && e.message ? e.message : e || '');
            if (/Failed to fetch|NetworkError|network/i.test(m0)) throw new Error('NETWORK_ERROR');
            throw e;
        }
    }
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, ms);
    try {
        const res = await fetch(url, Object.assign({}, options || {}, { signal: controller.signal }));
        if (!res.ok) throw new Error('HTTP_' + res.status);
        const text = await res.text();
        return safeJsonParse(text, {});
    } catch (e) {
        if (e && e.name === 'AbortError') {
            throw new Error('REQUEST_TIMEOUT');
        }
        var m = String(e && e.message ? e.message : e || '');
        if (/Failed to fetch|NetworkError|network/i.test(m)) {
            throw new Error('NETWORK_ERROR');
        }
        throw e;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * GAS送信処理
 * @param {string} actionType
 * @param {object} [data]
 * @param {{ timeoutMs?: number }} [opts]
 */
async function sendToGAS_Safe(actionType, data, opts) {
    var ocrSessionId = opts && opts.ocrSessionId;
    if (ocrSessionId && !ringOcrShouldConsumeResult_(ocrSessionId)) throw new Error('OCR_CANCELLED');
    if (ringIsDemoGasOffline_()) {
        return ringDemoGasStubResponse_(actionType);
    }
    var requestContext = ringCaptureRequestContext_();
    let requestSent = false;
    let receipt;
    try {
    const payload = JSON.parse(JSON.stringify(data || {}));
    const dailyWireActions = {
        get_daily_history: 'get_daily_history_v635',
        save_inspection: (getCurrentProfile()?.shopId || opts?.deferredWrite) ? 'save_daily_inspection_v642' : 'save_daily_inspection_v635',
        update_daily_inspection: 'update_daily_inspection_v635',
        get_maintenance_history: 'get_maintenance_history_v635', get_shop_maintenance_history: 'get_shop_maintenance_history_v635',
        get_maintenance_photo: 'get_maintenance_photo_v635'
    };
    payload.action = dailyWireActions[actionType] || actionType;
    if (['log','update_log','correct_log','correct_log_v68r7','correct_retry_log_v642r1','delete_log'].includes(actionType)) payload.complianceReceipts = 1;
    if (opts?.deferredWrite && ['save_inspection','update_log','correct_log','correct_log_v68r7'].includes(actionType)) payload.deferredWrite = true;
    if (opts?.deferredWrite && actionType === 'log') payload.action = 'log_replay_v642';

    if (actionType === 'vehicle') {
        delete payload.number;
    }
    if (actionType === 'log' && payload.partsPhoto && !payload.photoUrl) {
        payload.photoUrl = payload.partsPhoto;
    }
    if (['correct_log','correct_log_v68r7'].includes(actionType) && payload.partsPhoto && !payload.photoUrl) {
        payload.photoUrl = payload.partsPhoto;
    }

    var authToken = (opts && opts.authToken != null && String(opts.authToken).trim() !== '')
        ? String(opts.authToken).trim()
        : ringResolveActiveAuthToken();
    if (authToken !== requestContext.token) throw new Error('STALE_SESSION');
    if (navigator.onLine === false && /^(vehicle|update_vehicle|log|save_inspection|update_daily_inspection|correct_log_v68r7)$/.test(actionType)) {
        const offline = new Error('OFFLINE');
        offline.ringNotSent = true;
        throw offline;
    }
    if (/^(create_fleet_booking|update_fleet_booking|invalidate_fleet_booking_request)$/.test(actionType) &&
        typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('OFFLINE');
    if (authToken) payload.authToken = authToken;

    if (payload.plateSuffixOnly &&
        (authToken !== ringResolveActiveAuthToken() || !ringGasSupportsPlateSuffixDedicated_())) {
        throw new Error('PLATE_GAS_UNSUPPORTED');
    }
    var featureRequest = (actionType === 'get_vehicles' || actionType === 'get_maintenance_history')
        ? ringBeginGasFeaturesRead_(authToken) : null;
    const timeoutMs = opts && opts.timeoutMs != null ? opts.timeoutMs : 60000;
    const body = JSON.stringify(payload);
    requestSent = true;
    const json = receipt = await fetchJsonWithTimeout(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body
    }, timeoutMs);
    if (!ringRequestContextIsCurrent_(requestContext)) throw new Error('STALE_SESSION');
    if (featureRequest) ringRememberGasServerFeatures_(json, featureRequest);
    if (!json || json.success !== true) {
        if (actionType === 'ocr_vin' && json && (json.fields || json.ocrText || json.registration || json.error === 'OCR_DISABLED')) {
            return json;
        }
        if (actionType === 'ocr_vin_search' && json && (Array.isArray(json.candidates) || /VIN_NOT_FOUND|OCR_NOT_CONFIGURED|IMAGE_REQUIRED/i.test(String(json.error || '')))) {
            return json;
        }
        if (actionType === 'update_vehicle' && json && String(json.error || '') === 'NICKNAME_CONFLICT') {
            return json;
        }
        if (actionType === 'vehicle' && json && json.error === 'OWNER_CLAIM_REQUIRED') return json;
        var gasErr = (json && json.error) ? String(json.error) : 'GAS保存に失敗しました';
        if (['save_daily_inspection_v642','log_replay_v642'].includes(payload.action) &&
            (gasErr === 'UNKNOWN_ACTION' || gasErr === '不明なアクションです: ' + payload.action)) {
            gasErr = 'DEFERRED_SERVER_UPGRADE_REQUIRED';
        }
        var gasErrObj = new Error(gasErr);
        if (json && typeof json === 'object') gasErrObj.gasResponse = json;
        throw gasErrObj;
    }
    if ((actionType === 'save_inspection' || actionType === 'update_daily_inspection') && json.dailyAclVersion !== 1) throw new Error('DAILY_SERVER_VERSION_REQUIRED');
    return json;
    } catch (err) {
        if (!ringRequestContextIsCurrent_(requestContext) || String(err && err.message) === 'STALE_SESSION') {
            if (actionType === 'log' && (requestSent || err.ringNotSent)) {
                opts?.onDetachedMaintenance?.(receipt, requestSent ? 'unknown' : 'unsent');
            }
            throw new Error('STALE_SESSION');
        }
        if (ocrSessionId && !ringOcrShouldConsumeResult_(ocrSessionId)) throw err;
        var errMsg = String(err && err.message ? err.message : err || '');
        if (/AUTH_EXPIRED/i.test(errMsg) && actionType !== 'verify_session') {
            ringHandleAuthExpired_(requestContext.mode, actionType);
            err.ringAuthHandled = true;
        }
        if (actionType !== 'system_log') {
            if ((actionType === 'ocr_vin' || actionType === 'ocr_vin_search' || actionType === 'ocr_gemini_shaken' || actionType === 'ocr_invoice') && /AUTH_/i.test(errMsg)) {
                ringLogSystemEvent('AUTH_ERROR', {
                    error_message: errMsg,
                    payload: { gasAction: actionType }
                });
            } else if (!(actionType === 'ocr_vin' && /VIN_NOT_FOUND|NO_FIELDS|OCR_DISABLED/i.test(errMsg))
                && !(actionType === 'ocr_vin_search' && /VIN_NOT_FOUND|OCR_NOT_CONFIGURED|IMAGE_REQUIRED/i.test(errMsg))
                && !(actionType === 'ocr_gemini_shaken' && /GEMINI_|IMAGE_REQUIRED|PROMPT_REQUIRED|NO_IMAGES/i.test(errMsg))
                && !(actionType === 'ocr_invoice' && /GEMINI_|IMAGE_REQUIRED|NO_IMAGES|GAS_OCR_FAIL/i.test(errMsg))) {
                ringLogSystemEvent('GAS_ERROR', {
                    error_message: errMsg,
                    payload: { gasAction: actionType }
                });
            }
        }
        var userMsg = ringGasErrorToUserMessage_(errMsg, actionType);
        if (userMsg && !(opts && opts.silentToast) && typeof showToast === 'function') {
            var toastType = /API_RATE_LIMIT|429|混み合|HTTP_5/i.test(errMsg) ? 'warning' : 'warning';
            showToast(toastType, userMsg);
        }
        throw err;
    }
    // OCR overlay lifetime belongs to the UI session, never to shared transport.
}

/**
 * 再送キュー item の所有者メタ（enqueue 時のみ付与）。
 * 事業者: ringIsBizProfile_ + shopId。一般: ringIsUserAccountProfile_ + userId。
 * 復旧: queueOwner* が無い既存 item は自動 flush 対象外。同一端末で元アカウント再ログイン後に
 * 手動再送するか、将来の管理 UI / 移行処理で所有者を付与してから flush する。
 */
function ringRetryQueueResolveOwner_(profile) {
    if (!profile) return null;
    if (ringIsBizProfile_(profile)) {
        var shopId = String(profile.shopId || '').trim();
        if (!shopId) return null;
        return {
            queueOwnerAccountKind: 'biz',
            queueOwnerMode: ringClassifyProfile(profile),
            queueOwnerShopId: shopId
        };
    }
    if (typeof ringIsUserAccountProfile === 'function' && ringIsUserAccountProfile(profile)) {
        var userId = String(profile.userId || '').trim();
        if (!userId) return null;
        return {
            queueOwnerAccountKind: 'user',
            queueOwnerMode: 'user',
            queueOwnerUserId: userId
        };
    }
    return null;
}

function ringRetryQueueStoredMode_(item) {
    const mode = String(item.queueOwnerMode || '').trim();
    if (mode.startsWith('maintenance:')) {
        const staffMode = mode.slice('maintenance:'.length);
        return item.maintenanceActorUserId && ['shop','business'].includes(staffMode) ? staffMode : '';
    }
    return mode ? ringNormalizeMode(mode) : '';
}

/** flush 可能か（所有者一致 + アカウント種別一致 + モード一致）。所有者不明・レガシー item は false */
function ringRetryQueueItemMayFlush_(item, profile) {
    if (!item || !profile) return false;
    if (item.maintenanceActorUserId && item.maintenanceActorUserId !== String(profile.userId || '')) return false;
    if (ringIsHistoryVisibilityAction_(item.action) &&
        (!item.visibilityActorUserId || item.visibilityActorUserId !== String(profile.userId || ''))) return false;
    if (item.action === 'log' && ringIsLocalDeviceInspectionRow_(item.payload)) return false;
    if (profile.shopId && (item.action === 'save_inspection' || item.action === 'update_daily_inspection') &&
        (!item.dailyStaffId || String(item.dailyStaffId) !== String(profile.userId))) return false;
    var shopOwner = String(item.queueOwnerShopId || '').trim();
    var userOwner = String(item.queueOwnerUserId || '').trim();
    if (!shopOwner && !userOwner) return false;

    var currentMode = ringClassifyProfile(profile);
    if (currentMode !== 'user' && currentMode !== 'shop' && currentMode !== 'business') return false;

    var storedMode = ringRetryQueueStoredMode_(item);
    if (!storedMode) return false;
    if (storedMode !== ringNormalizeMode(currentMode)) return false;

    var activeMode = ringNormalizeMode(ringGetActiveMode());
    if (activeMode !== ringNormalizeMode(currentMode)) return false;
    if (activeMode !== storedMode) return false;

    var ownerKind = String(item.queueOwnerAccountKind || '').trim();
    var profileIsBiz = ringIsBizProfile_(profile);
    var profileIsUser = typeof ringIsUserAccountProfile === 'function' && ringIsUserAccountProfile(profile);

    if (shopOwner) {
        if (ownerKind === 'user') return false;
        if (!profileIsBiz) return false;
        var profileShopId = String(profile.shopId || '').trim();
        if (!profileShopId) return false;
        return shopOwner === profileShopId;
    }
    if (userOwner) {
        if (ownerKind === 'biz') return false;
        if (profileIsBiz) return false;
        if (!profileIsUser) return false;
        var profileUserId = String(profile.userId || '').trim();
        if (!profileUserId) return false;
        return userOwner === profileUserId;
    }
    return false;
}

/**
 * 再送直前の所有者・モード・token を固定（アカウント切替と sendToGAS の TOCTOU 防止）
 * @returns {{ ok: boolean, token?: string }}
 */
function ringRetryQueueBuildFlushContext_(item) {
    if (!item) return { ok: false };
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!ringRetryQueueItemMayFlush_(item, profile)) return { ok: false };
    var token = ringResolveActiveAuthToken();
    if (!token) return { ok: false };
    profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!ringRetryQueueItemMayFlush_(item, profile)) return { ok: false };
    return { ok: true, token: token };
}

/**
 * GAS 失敗分を再送キューへ（C-01）
 */
function enqueueRetry(action, payload, sourceProfile, reviewReason, deliveryState = 'unsent', options = {}) {
    let key = action + ':' + (payload.log_id
        ? payload.log_id
        : (payload.originalLogId
            ? payload.originalLogId
            : (String(payload.vin || '') + ':' + String(payload.createdAt || ''))));
    if (!payload.log_id && !payload.createdAt) {
        key += ':' + Date.now();
    }
    var profile = sourceProfile === undefined ? getCurrentProfile() : sourceProfile;
    if (action === 'save_inspection' || action === 'update_daily_inspection') {
        key += ':' + JSON.stringify([profile?.shopType, profile?.shopId || '', profile?.userId]);
    }
    const stored = JSON.parse(JSON.stringify(payload || {}));
    delete stored.action;
    var ownerMeta = ringRetryQueueResolveOwner_(profile);
    var entry = {
        key,
        queueItemId: ringGenerateQueueItemId_(),
        action,
        payload: stored,
        retryCount: 0,
        deliveryState,
        queuedAt: new Date().toISOString()
    };
    if (profile && profile.shopId && (action === 'save_inspection' || action === 'update_daily_inspection')) entry.dailyStaffId = profile.userId;
    if (ringIsHistoryVisibilityAction_(action)) {
        if (!ownerMeta || !profile?.userId) throw new Error('AUTH_REQUIRED');
        entry.visibilityActorUserId = String(profile.userId);
    }
    if (options.maintenanceActor) {
        if (!ownerMeta || !profile?.userId) throw new Error('AUTH_REQUIRED');
        entry.maintenanceActorUserId = String(profile.userId);
    }
    if (options.awaitingReceiptUntil) {
        entry.maintenanceAwaitingReceiptUntil = options.awaitingReceiptUntil;
        entry.correctionPending = true;
    }
    if (ownerMeta) {
        if (ownerMeta.queueOwnerAccountKind) entry.queueOwnerAccountKind = ownerMeta.queueOwnerAccountKind;
        if (ownerMeta.queueOwnerMode) entry.queueOwnerMode = ownerMeta.queueOwnerMode;
        if (ownerMeta.queueOwnerShopId) entry.queueOwnerShopId = ownerMeta.queueOwnerShopId;
        if (ownerMeta.queueOwnerUserId) entry.queueOwnerUserId = ownerMeta.queueOwnerUserId;
    }
    // Pre-r6 tabs treat unknown modes as user and will not dispatch a shop
    // item whose newer format also requires the originating staff identity.
    if (options.maintenanceActor && entry.queueOwnerShopId) entry.queueOwnerMode = 'maintenance:' + entry.queueOwnerMode;
    if ((action === 'vehicle' || action === 'update_vehicle') && stored.vin && profile) {
        var carQ = ringFindLocalVehicleByOwner_(stored.vin, profile);
        if (carQ && stored.vehicleSaveRev == null) {
            stored.vehicleSaveRev = ringGetVehicleSaveRev_(carQ);
        }
    }
    if (reviewReason) ringRetryQueueMarkBlocked_(entry, reviewReason, 'review');
    const sameScope = item => item && item.key === key &&
        item.queueOwnerShopId === entry.queueOwnerShopId && item.queueOwnerUserId === entry.queueOwnerUserId &&
        ringRetryQueueStoredMode_(item) === ringRetryQueueStoredMode_(entry) &&
        (!item.maintenanceActorUserId || item.maintenanceActorUserId === entry.maintenanceActorUserId);
    const matches = ringRetryQueueRead_().filter(sameScope);
    if (options.maintenanceActor && matches.some(item => item.cancelledAt &&
        _normalize(item.payload?.vin) === _normalize(stored.vin))) return null;
    const duplicate = matches.some(item => !item.blockedKind && !item.registrationDenied &&
        item.maintenanceActorUserId === entry.maintenanceActorUserId && JSON.stringify(item.payload) === JSON.stringify(stored));
    if (duplicate) return;
    ringRetryQueueAppend_(entry, options.silent);
    if (options.silent) return entry.queueItemId;
    try { ringRefreshPendingSyncBanner(); } catch (eR) { /* ignore */ }
    if (!ringIsHistoryVisibilityAction_(action)) {
        ringLogSystemEvent('SAVE_FAIL', {
            error_message: 'retry_queued',
            payload: { gasAction: action, queued: true, key: key }
        });
    }
    return entry.queueItemId;
}

function ringIsHistoryVisibilityAction_(action) {
    return action === 'owner_set_history_visibility_v68' || action === 'owner_bulk_history_visibility_v68';
}

function ringHistoryVisibilityReceiptMatches_(payload, receipt) {
    if (!receipt || receipt.success !== true || receipt.visibilityOperationId !== payload.visibilityOperationId ||
        receipt.visibility !== payload.visibility || !Array.isArray(receipt.receipts)) return false;
    const ids = payload.log_ids || [payload.log_id];
    const revisions = payload.expectedRevisions || [payload.expectedRevision];
    return receipt.updated === ids.length && receipt.receipts.length === ids.length &&
        ids.every((id, index) => receipt.receipts.some(row => row.log_id === id && row.revision === revisions[index] + 1));
}

async function ringQueueHistoryVisibility_(action, payload) {
    const context = ringCaptureRequestContext_();
    const profile = getCurrentProfile();
    if (!context.token || !profile?.userId) throw new Error('AUTH_REQUIRED');
    if (!navigator.locks?.request) throw new Error('QUEUE_LOCK_REQUIRED');
    payload = Object.assign({}, payload, {visibilityOperationId: ringGenerateQueueItemId_()});
    const id = enqueueRetry(action, payload, profile);
    const result = await flushRetryQueue({targetQueueItemId:id});
    if (!ringRequestContextIsCurrent_(context)) throw new Error('STALE_SESSION');
    const attempt = result.results.find(row => row.id === id);
    if (attempt?.receipt && ringHistoryVisibilityReceiptMatches_(payload, attempt.receipt)) return attempt.receipt;
    throw new Error(attempt?.code || 'HISTORY_VISIBILITY_WRITE_UNCONFIRMED');
}

function ringRetryInitialDeliveryState_(error) {
    if (error?.ringNotSent) return 'unsent';
    if (error?.gasResponse && /^(INSPECTION_DATE_REVIEW_REQUIRED|INSPECTION_DATE_OUT_OF_RANGE|VEHICLE_NOT_REGISTERED|DEFERRED_SERVER_UPGRADE_REQUIRED|VEHICLE_CONFLICT|LOG_ID_CONFLICT|DAILY_INSPECTION_LOG_ID_CONFLICT)$/.test(error.message)) return 'rejected';
    return 'unknown';
}

/**
 * 日常点検を GAS へ送信。VIN/車両エラーはキューに載せず、それ以外は再送キューへ（C-04 続き）
 */
async function saveInspectionToGasWithRetry(payload) {
    const sourceProfile = getCurrentProfile();
    const data = payload && typeof payload === 'object'
        ? JSON.parse(JSON.stringify(payload))
        : {};
    if (sourceProfile?.shopId) {
        var inspDate = String(data.date || '').trim().slice(0, 10);
        if (!ringShopInspectionDateIsValid_(data.vin, inspDate)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: 'INSPECTION_DATE_OUT_OF_RANGE',
                payload: { gasAction: 'save_inspection', queued: false, date: inspDate }
            });
            return { serverSaved: false, hardFail: true, error: 'INSPECTION_DATE_OUT_OF_RANGE' };
        }
    }
    try {
        await sendToGAS_Safe('save_inspection', data);
        return { serverSaved: true };
    } catch (err) {
        const msg = String(err && err.message ? err.message : err || '');
        if (msg === 'INSPECTION_DATE_REVIEW_REQUIRED') {
            enqueueRetry('save_inspection', data, sourceProfile, msg, ringRetryInitialDeliveryState_(err));
            return { serverSaved: false, queued: true, error: msg };
        }
        if (/VEHICLE_NOT_REGISTERED/.test(msg) && ringVehicleOwnerHasQueuedVehicleWrite_(data.vin)) {
            enqueueRetry('save_inspection', data, sourceProfile, undefined, ringRetryInitialDeliveryState_(err));
            return { serverSaved: false, queued: true, error: msg };
        }
        if (/DAILY_INSPECTION_LOG_ID_CONFLICT/.test(msg)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'save_inspection', queued: false }
            });
            return { serverSaved: false, hardFail: true, error: msg };
        }
        if (/VEHICLE_NOT_REGISTERED|VIN_REQUIRED|INSPECTION_DATE_REQUIRED|INSPECTION_ROLE_DENIED/i.test(msg)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'save_inspection', queued: false }
            });
            return { serverSaved: false, hardFail: true, error: msg };
        }
        enqueueRetry('save_inspection', data, sourceProfile, undefined, ringRetryInitialDeliveryState_(err));
        return { serverSaved: false, queued: true, error: msg };
    }
}

/**
 * 当日限定：日常点検の既存行を GAS で上書き
 * @param {object} payload
 */
async function updateDailyInspectionToGasWithRetry(payload) {
    const sourceProfile = getCurrentProfile();
    const data = payload && typeof payload === 'object'
        ? JSON.parse(JSON.stringify(payload))
        : {};
    try {
        await sendToGAS_Safe('update_daily_inspection', data);
        return { serverSaved: true };
    } catch (err) {
        const msg = String(err && err.message ? err.message : err || '');
        if (/VEHICLE_NOT_REGISTERED|VIN_REQUIRED|INSPECTION_DATE_REQUIRED|DAILY_INSPECTION_NOT_FOUND|INSPECTION_EDIT_TODAY_ONLY|INSPECTION_ROLE_DENIED/i.test(msg)) {
            ringLogSystemEvent('SAVE_FAIL', {
                error_message: msg,
                payload: { gasAction: 'update_daily_inspection', queued: false }
            });
            return { serverSaved: false, hardFail: true, error: msg };
        }
        enqueueRetry('update_daily_inspection', data, sourceProfile, undefined, ringRetryInitialDeliveryState_(err));
        return { serverSaved: false, queued: true, error: msg };
    }
}

let __ringRetryFlushBusy = false;

/**
 * オンライン復帰などで再送キューを空に近づける（C-01）
 */
async function flushRetryQueue(opts) {
    opts = opts || {};
    if (ringIsDemoGasOffline_()) return {results:[], unavailable:'offline'};
    const context = ringCaptureRequestContext_();
    const durableResults = [];
    let durableUnavailable = false;
    try {
        await ringReadDurableMaintenance_();
        if (!navigator.locks?.request) await ringAdoptLocklessShakenQueue_(context);
        const items = await ringReadDurableMaintenance_();
        if (navigator.onLine !== false) for (const item of items) {
            if (!ringRequestContextIsCurrent_(context)) return {results:[],unavailable:'session'};
            if (item.cancelRequestedAt && ringRetryQueueItemMayFlush_(item,getCurrentProfile()))
                await ringFinishDurableCancellation_(item.queueItemId,context);
        }
        if (navigator.onLine !== false) for (const item of items) {
            if (!ringRequestContextIsCurrent_(context)) return {results:[],unavailable:'session'};
            if (item.cancelRequestedAt) continue;
            if (opts.targetQueueItemId && opts.targetQueueItemId !== item.queueItemId ||
                opts.selected && !Object.hasOwn(opts.selected,item.queueItemId)) continue;
            if (!ringRetryQueueItemMayFlush_(item,getCurrentProfile())) continue;
            const result = await ringSendDurableMaintenance_(item.queueItemId,context,!!(opts.resumeStopped || opts.selected));
            if (result) durableResults.push(result);
        }
    } catch (_) { durableUnavailable = true; }
    if (!ringRequestContextIsCurrent_(context)) return {results:[],unavailable:'session'};
    if (!navigator.locks?.request) {
        const unavailable = durableUnavailable || (!ringDurableMaintenanceForProfile_().length && !durableResults.length);
        return {results:durableResults,unavailable:unavailable ? 'locks' : undefined};
    }
    const legacy = await navigator.locks.request('ring-retry-queue-send-v640', {ifAvailable:true}, lock => {
        if (!ringRequestContextIsCurrent_(context)) return {results:[], unavailable:'session'};
        if (!lock) return {results:[], unavailable:'busy'};
        return ringFlushRetryQueueLocked_(opts, context);
    });
    if (!ringRequestContextIsCurrent_(context)) return {results:[],unavailable:'session'};
    return {...legacy,results:durableResults.concat(legacy.results)};
}

async function ringFlushRetryQueueLocked_(opts, flushRequestContext) {
    opts = opts || {};
    await ringRetryQueueResumePlateGasBlocks_(!!opts.resumeStopped, !!opts.resumeStopped);
    if (ringIsDemoGasOffline_()) return {results:[], unavailable:'offline'};
    if (!ringRequestContextIsCurrent_(flushRequestContext)) return {results:[], unavailable:'session'};
    if (__ringRetryFlushBusy) return {results:[], unavailable:'busy'};
    __ringRetryFlushBusy = true;
    try {
        const profile = getCurrentProfile();
        const receiptExpired = item => item?.maintenanceAwaitingReceiptUntil &&
            item.maintenanceAwaitingReceiptUntil <= Date.now() && !item.cancelledAt && ringRetryQueueItemMayFlush_(item,profile);
        if (ringRetryQueueRead_().some(receiptExpired)) await ringWithRetryQueueWrite_(() => {
            if (!ringRequestContextIsCurrent_(flushRequestContext)) return;
            const rows = ringRetryQueueRead_();
            for (const item of rows.filter(receiptExpired)) {
                delete item.maintenanceAwaitingReceiptUntil;
                delete item.correctionPending;
            }
            ringRetryQueueWrite_(rows);
        });
        if (!ringRequestContextIsCurrent_(flushRequestContext)) return {results:[], unavailable:'session'};
        const selected = opts.selected || null;
        if (selected) await ringWithRetryQueueWrite_(() => {
            if (!ringRequestContextIsCurrent_(flushRequestContext)) return;
            const rows = ringRetryQueueRead_();
            const groups = ringRetryDuplicateGroups_(rows, profile);
            let changed = false;
            for (const item of rows) {
                const id = ringResolveQueueItemId_(item);
                const group = groups.get(id);
                if (!group || !Object.hasOwn(selected,id) || selected[id].item !== ringRetrySelectionVersion_(item) ||
                    selected[id].group !== ringRetryGroupVersion_(group) || !ringRetryQueueCanSelect_(item,group) ||
                    group.filter(candidate => Object.hasOwn(selected,ringResolveQueueItemId_(candidate))).length !== 1) continue;
                // Save the user's choice before sending. If the response is lost, only the same
                // operation can be retried, even when the alternative has a different operation ID.
                for (const candidate of group) candidate.duplicateChoiceId = id;
                changed = true;
            }
            if (changed) ringRetryQueueWrite_(rows);
        });
        var tombMapAtFlush = ringLoadRetryQueueTombstones_();
        __ringRetryFlushVoidItemIds = {};
        Object.keys(tombMapAtFlush).forEach(function (tk) {
            __ringRetryFlushVoidItemIds[tk] = true;
        });
        const queue = ringRetryQueueRead_();
        if (!queue.length) {
            try { ringRefreshPendingSyncBanner(); } catch (eEmpty) { /* ignore */ }
            return {results:[]};
        }
        var flushProfileAtStart = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
        const queueAtStart = JSON.parse(JSON.stringify(queue));
        queue.sort((a,b) => Number(b?.action === 'vehicle') - Number(a?.action === 'vehicle'));
        const duplicateGroups = ringRetryDuplicateGroups_(queueAtStart, flushProfileAtStart);
        let remaining = [];
        var completedItemIds = {};
        const attempts = new Map();
        for (const item of queue) {
            if (item.cancelledAt || item.correctionPending) continue;
            const id = ringResolveQueueItemId_(item);
            if (opts.targetQueueItemId && id !== opts.targetQueueItemId) continue;
            const startingItem = queueAtStart.find(row => ringResolveQueueItemId_(row) === id);
            const latestItem = ringRetryQueueRead_().find(row => ringResolveQueueItemId_(row) === id);
            if (JSON.stringify(startingItem) !== JSON.stringify(latestItem)) continue;
            if (!ringRequestContextIsCurrent_(flushRequestContext)) break;
            if (ringRetryQueueItemIsForeign_(item, flushProfileAtStart)) {
                continue;
            }
            if (ringRetryQueueItemIsRegistrationSuppressed_(item) || ringRetryQueueLegacyRegistrationNeedsReview_(item)) {
                ringRetryQueuePushOrKeep_(remaining, item);
                continue;
            }
            const group = duplicateGroups.get(id);
            if (selected && (!Object.hasOwn(selected,id) || selected[id].item !== ringRetrySelectionVersion_(startingItem) ||
                selected[id].group !== ringRetryGroupVersion_(group) ||
                !(ringRetryQueueCanSelect_(item,group) || !group && ringRetryQueueItemCountsAsPending_(item,flushProfileAtStart)))) continue;
            if (group && (!selected || group.filter(candidate => Object.hasOwn(selected,ringResolveQueueItemId_(candidate))).length !== 1)) {
                ringRetryQueueMarkBlocked_(item, 'DUPLICATE_CHOICE_REQUIRED', 'review');
                ringRetryQueuePushOrKeep_(remaining,item);
                continue;
            }
            if (item.blockedError === 'DUPLICATE_NOT_SELECTED') continue;
            if (ringIsPriorDayInspectionHold_(item) ||
                (selected && ringRetryQueueCanSelect_(item,group)) ||
                (item.blockedError === 'DUPLICATE_CHOICE_REQUIRED' && !group)) {
                delete item.blockedKind;
                delete item.blockedError;
                item.retryStopped = false;
            }
            if (item.blockedKind) continue;
            if (!selected && !opts.resumeStopped && Number(item.nextAttemptAt || 0) > Date.now()) continue;
            if (!selected && navigator.onLine === false) break;
            if (['log','save_inspection'].includes(item.action) && item.payload?.vin) {
                const vin = _normalize(item.payload.vin);
                const source = queueAtStart.find(candidate => candidate?.action === 'vehicle' &&
                    _normalize(candidate.payload?.vin) === vin && ringRetryQueueItemMayFlush_(candidate,flushProfileAtStart) &&
                    !completedItemIds[ringResolveQueueItemId_(candidate)]);
                if (source && !ringFindLocalVehicleByOwner_(vin,flushProfileAtStart)) {
                    if (source.cancelledAt || ringRetryQueueItemIsRegistrationSuppressed_(source) ||
                        ringRetryQueueLegacyRegistrationNeedsReview_(source)) {
                        ringRetryQueueMarkBlocked_(item,'VEHICLE_NOT_REGISTERED','review');
                        ringRetryQueuePushOrKeep_(remaining,item);
                    }
                    continue;
                }
            }
            ringEnsureQueueItemId_(item, flushProfileAtStart);
            var tombIdEarly = ringResolveQueueItemId_(item);
            if (ringIsRetryQueueItemTombstoned_(tombIdEarly)) {
                completedItemIds[tombIdEarly] = true;
                continue;
            }
            var flushCtx = ringRetryQueueBuildFlushContext_(item);
            if (!flushCtx.ok) {
                ringRetryQueuePushOrKeep_(remaining, item);
                continue;
            }
            var sendProfile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
            var nickPrep = ringRetrySyncVehicleNicknameItem_(item, sendProfile);
            if (nickPrep.drop) {
                completedItemIds[ringResolveQueueItemId_(item)] = true;
                continue;
            }
            var updPrep = ringRetrySyncVehicleUpdateItem_(nickPrep.item, sendProfile);
            if (updPrep.drop) {
                completedItemIds[ringResolveQueueItemId_(updPrep.item)] = true;
                continue;
            }
            var platePrep = ringRetrySyncVehiclePlateSuffixItem_(updPrep.item, sendProfile);
            if (platePrep.drop) {
                completedItemIds[ringResolveQueueItemId_(platePrep.item)] = true;
                continue;
            }
            var flushItem = platePrep.item;
            ringEnsureQueueItemId_(flushItem, sendProfile);
            if (flushItem.action === 'vehicle' && !sendProfile?.shopId) {
                const live = ringRetryQueueRead_().find(entry =>
                    ringResolveQueueItemId_(entry) === ringResolveQueueItemId_(flushItem));
                if (ringRetryQueueItemIsRegistrationSuppressed_(live) || flushItem.payload?.claimToken) {
                    ringRetryQueueMarkBlocked_(flushItem, 'RETRY_REVIEW_REQUIRED', 'review');
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
            }
            if (flushItem.retryStopped) {
                if (!ringRetryQueueItemIsBlocked_(flushItem)) {
                    flushItem.retryStopped = false;
                } else {
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
            }
            var flushSyncOpts = ringVehicleGasResponseSyncOpts_(flushItem.payload);
            var flushOwnerSnap = {
                profile: ringSnapshotProfileForFlush_(sendProfile),
                item: ringRetryQueueOwnerSnapshotFromItem_(flushItem)
            };
            var sentItemId = ringResolveQueueItemId_(flushItem);
            if (flushItem.action === 'update_vehicle' && flushItem.payload && flushItem.payload.plateSuffixOnly &&
                !ringGasSupportsPlateSuffixDedicated_()) {
                ringRetryQueueMarkBlocked_(flushItem, 'PLATE_GAS_UNSUPPORTED', 'permanent');
                ringRetryQueuePushOrKeep_(remaining, flushItem);
                continue;
            }
            const previousDelivery = startingItem.deliveryState;
            try {
                var resend = flushItem.action === 'log' ? Object.assign({}, flushItem.payload, {ownerResend: true}) : flushItem.payload;
                const prepared = await ringWithRetryQueueWrite_(() => {
                    if (!ringRequestContextIsCurrent_(flushRequestContext)) return false;
                    const rows = ringRetryQueueRead_();
                    const live = rows.find(row => ringResolveQueueItemId_(row) === sentItemId);
                    if (!live || JSON.stringify(live) !== JSON.stringify(startingItem)) return false;
                    live.deliveryState = 'unknown';
                    ringRetryQueueWrite_(rows);
                    return true;
                });
                if (!prepared || !ringRequestContextIsCurrent_(flushRequestContext)) continue;
                startingItem.deliveryState = flushItem.deliveryState = 'unknown';
                attempts.set(sentItemId, {label:ringDescribeRetryQueueItem_(flushItem), item:flushItem});
                var flushJson = await sendToGAS_Safe(flushItem.action, resend, {
                    authToken: flushCtx.token,
                    silentToast: true,
                    deferredWrite: true
                });
                if (!ringRequestContextIsCurrent_(flushRequestContext) || !ringRetryResponseApplyAllowed_(flushOwnerSnap)) {
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                const attempt = attempts.get(sentItemId);
                attempt.acknowledged = flushJson?.success === true;
                attempt.code = flushJson?.error || '';
                attempt.serverLogId = flushJson?.log_id;
                if (['log','update_log','correct_log'].includes(flushItem.action) && flushJson?.compliance === 'pending') {
                    attempt.acknowledged = false;
                    attempt.code = 'FLEET_SHAKEN_PENDING';
                    ringRetryQueueRecordFailure_(flushItem);
                    ringRetryQueuePushOrKeep_(remaining,flushItem);
                    continue;
                }
                if (ringIsHistoryVisibilityAction_(flushItem.action)) {
                    attempt.acknowledged = ringHistoryVisibilityReceiptMatches_(resend, flushJson);
                    if (attempt.acknowledged) {
                        attempt.receipt = flushJson;
                        completedItemIds[sentItemId] = true;
                    } else {
                        attempt.code = 'HISTORY_VISIBILITY_WRITE_UNCONFIRMED';
                        ringRetryQueueRecordFailure_(flushItem);
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                    }
                    continue;
                }
                if (attempt.acknowledged && ['log','save_inspection'].includes(flushItem.action) && resend.log_id &&
                    String(attempt.serverLogId || '') !== String(resend.log_id)) {
                    attempt.acknowledged = false;
                    attempt.code = 'SAVE_RECEIPT_ID_MISMATCH';
                    ringRetryQueueMarkBlocked_(flushItem,attempt.code,'review');
                    ringRetryQueuePushOrKeep_(remaining,flushItem);
                    continue;
                }
                var applyProfile = ringProfileFromFlushSnapshot_(flushOwnerSnap.profile) || sendProfile;
                var flushVin = flushItem.payload && flushItem.payload.vin;
                if (flushItem.action === 'vehicle' && flushJson?.error === 'OWNER_CLAIM_REQUIRED') {
                    ringRecordRegistrationDenial_(flushItem, flushJson.error);
                    if (previousDelivery !== 'unknown') flushItem.deliveryState = 'rejected';
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                var flushHadNick = ringVehicleGasPayloadIncludesNickname_(flushItem.payload);
                if (flushItem.action === 'update_vehicle' && flushItem.payload && flushItem.payload.nicknameOnly) {
                    if (flushJson && ringIsGasVehicleHardDenyError_(String(flushJson.error || ''))) {
                        ringRetryQueueMarkBlocked_(flushItem, String(flushJson.error), 'permanent');
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                        continue;
                    }
                    if (flushJson && String(flushJson.error || '') === 'NICKNAME_CONFLICT') {
                        ringApplyVehicleNicknameConflictFromGas_(flushVin, flushJson, applyProfile,
                            Object.assign({ localNickname: flushItem.payload.nickname }, flushSyncOpts));
                        if (applyProfile) {
                            ringMarkVehicleNickMigrated_(applyProfile, _normalize(flushVin));
                        }
                        completedItemIds[sentItemId] = true;
                        continue;
                    }
                    if (flushJson && flushJson.success === true) {
                        ringAdvanceServerRevAfterNicknameOnly_(flushVin, applyProfile, flushJson);
                    }
                    if (flushJson && flushJson.success === true && Object.prototype.hasOwnProperty.call(flushJson, 'nickname')) {
                        ringPersistVehicleNicknameAfterGas_(flushVin, flushJson, true, applyProfile, flushSyncOpts);
                        if (applyProfile) {
                            ringMarkVehicleNickMigrated_(applyProfile, _normalize(flushVin));
                        }
                        completedItemIds[sentItemId] = true;
                        continue;
                    }
                    ringPersistVehicleNicknameAfterGas_(flushVin, null, true, applyProfile, flushSyncOpts);
                    ringRetryQueueRecordFailure_(flushItem);
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if (flushItem.action === 'update_vehicle' && flushItem.payload && flushItem.payload.plateSuffixOnly) {
                    if (!ringGasSupportsPlateSuffixDedicated_()) {
                        ringRetryQueueMarkBlocked_(flushItem, 'PLATE_GAS_UNSUPPORTED', 'permanent');
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                        continue;
                    }
                    if (flushJson && ringIsGasVehicleHardDenyError_(String(flushJson.error || ''))) {
                        ringRetryQueueMarkBlocked_(flushItem, String(flushJson.error), 'permanent');
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                        continue;
                    }
                    if (flushJson && ringIsGasVehicleConflictError_(String(flushJson.error || ''))) {
                        if (ringRetryResponseApplyAllowed_(flushOwnerSnap)) {
                            ringRecordVehicleConflictFromGas_(flushVin, flushJson, applyProfile, flushSyncOpts);
                        }
                        ringRetryQueueMarkBlocked_(flushItem, String(flushJson.error || ''), 'conflict');
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                        continue;
                    }
                    if (flushJson && flushJson.success === true) {
                        if (ringGasResponseConfirmsPlateSuffix_(flushJson) &&
                            ringApplyFleetPlateSuffixFromGas_(flushVin, applyProfile, flushJson, flushSyncOpts)) {
                            completedItemIds[sentItemId] = true;
                        } else {
                            ringRetryQueueMarkBlocked_(flushItem, 'PLATE_CLOUD_UNCONFIRMED', 'permanent');
                            ringRetryQueuePushOrKeep_(remaining, flushItem);
                        }
                        continue;
                    }
                    ringRetryQueueRecordFailure_(flushItem);
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if ((flushItem.action === 'update_vehicle' || flushItem.action === 'vehicle') && flushJson &&
                    flushJson.success === true) {
                    if (flushItem.action === 'vehicle') ++ringVehicleReadSerial_;
                    ringMarkVehicleSyncedAfterGas_(flushVin, applyProfile, flushJson, flushHadNick,
                        Object.assign({}, flushSyncOpts, { deferPlateQueue: true }));
                    var pendingPlate = ringFindLocalVehicleByOwner_(flushVin, applyProfile);
                    if (pendingPlate && pendingPlate.plateSuffixPendingCloud === true) {
                        // A newer screen save may already have persisted this plate while the
                        // old request was in flight. Keep that queue, not a duplicate fallback.
                        var livePlateQueue = ringRetryQueueRead_();
                        var plateAlreadyQueued = livePlateQueue.some(function (newer) {
                            var id = ringResolveQueueItemId_(newer);
                            var p = newer && newer.payload;
                            return id && id !== sentItemId && !completedItemIds[id] &&
                                !ringIsRetryQueueItemTombstoned_(id) &&
                                (newer.action === 'vehicle' || newer.action === 'update_vehicle') &&
                                p && !p.nicknameOnly && ringRetryQueueItemMayFlush_(newer, applyProfile) &&
                                _normalize(p.vin) === _normalize(flushVin) &&
                                parseInt(p.plateSuffixSaveRev, 10) === ringEffectiveVehiclePlateSuffixSaveRev_(pendingPlate) &&
                                Object.prototype.hasOwnProperty.call(p, 'plateSuffix') &&
                                normalizePlateSuffixInput_(p.plateSuffix) === normalizePlateSuffixInput_(pendingPlate.plateSuffix);
                        });
                        if (plateAlreadyQueued) {
                            completedItemIds[sentItemId] = true;
                            continue;
                        }
                        flushItem.action = 'update_vehicle';
                        flushItem.key = 'update_vehicle_plate:' + ringVehicleNickOwnerScope_(applyProfile) + ':' + _normalize(flushVin);
                        flushItem.payload = {
                            vin: _normalize(flushVin), plateSuffixOnly: true,
                            plateSuffix: normalizePlateSuffixInput_(pendingPlate.plateSuffix),
                            plateSuffixSaveRev: ringEffectiveVehiclePlateSuffixSaveRev_(pendingPlate),
                            baseServerRev: pendingPlate.serverRev
                        };
                        ringRetryQueueMarkBlocked_(flushItem,
                            ringGasSupportsPlateSuffixDedicated_() ? 'PLATE_CLOUD_UNCONFIRMED' : 'PLATE_GAS_UNSUPPORTED', 'permanent');
                        ringRetryQueuePushOrKeep_(remaining, flushItem);
                        continue;
                    }
                    completedItemIds[sentItemId] = true;
                    continue;
                }
                if (flushJson && flushJson.success === true) {
                    completedItemIds[sentItemId] = true;
                    continue;
                }
                if (flushJson && ringIsGasVehicleHardDenyError_(String(flushJson.error || ''))) {
                    ringRetryQueueMarkBlocked_(flushItem, String(flushJson.error), 'permanent');
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                ringRetryQueueRecordFailure_(flushItem);
                ringRetryQueuePushOrKeep_(remaining, flushItem);
            } catch (e) {
                if (!ringRequestContextIsCurrent_(flushRequestContext)) {
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                var flushErrMsg = String(e && e.message ? e.message : e || '');
                if (!attempts.has(sentItemId)) throw e;
                attempts.get(sentItemId).code = flushErrMsg;
                if (flushErrMsg === 'RETRY_OPERATION_CLOSED' && ['log','save_inspection'].includes(flushItem.action) &&
                    e.gasResponse?.log_id === flushItem.payload.log_id) {
                    flushItem.cancelledAt = new Date().toISOString();
                    ringRetryQueueMarkBlocked_(flushItem,'RETRY_CANCELLED_BY_USER','cancelled');
                    ringRetryQueuePushOrKeep_(remaining,flushItem);
                    continue;
                }
                if (previousDelivery && previousDelivery !== 'unknown' && ringRetryInitialDeliveryState_(e) === 'rejected')
                    flushItem.deliveryState = 'rejected';
                if (flushItem.action === 'vehicle' && e.gasResponse?.success === false &&
                    ringRegistrationDenialCode_(e.gasResponse.error)) {
                    ringRecordRegistrationDenial_(flushItem, e.gasResponse.error);
                    if (previousDelivery && previousDelivery !== 'unknown') flushItem.deliveryState = 'rejected';
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if (flushErrMsg === 'INSPECTION_DATE_REVIEW_REQUIRED' || flushErrMsg === 'INSPECTION_DATE_OUT_OF_RANGE') {
                    ringRetryQueueMarkBlocked_(flushItem, flushErrMsg, 'review');
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if (['INSPECTION_SERVER_UPGRADE_REQUIRED','DEFERRED_SERVER_UPGRADE_REQUIRED'].includes(flushErrMsg)) {
                    flushItem.lastRetryError = flushErrMsg;
                    flushItem.nextAttemptAt = Date.now() + 60000;
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                var flushErrKind = ringClassifyRetryQueueGasError_(flushItem, flushErrMsg, sendProfile);
                if (ringIsHistoryVisibilityAction_(flushItem.action) && e.gasResponse?.success === false &&
                    flushErrMsg === 'HISTORY_VISIBILITY_CONFLICT') {
                    // This operation can no longer satisfy the same revision check.
                    // Canceling its local entry does not undo any server writes.
                    flushItem.deliveryState = 'rejected';
                }
                if (flushErrKind === 'conflict') {
                    if (ringRetryResponseApplyAllowed_(flushOwnerSnap)) {
                        var autoMerges = parseInt(flushItem.autoMergeCount, 10) || 0;
                        var conflictState = ringRecordVehicleConflictFromGas_(flushItem.payload.vin,
                            e && e.gasResponse,
                            ringProfileFromFlushSnapshot_(flushOwnerSnap.profile) || sendProfile,
                            Object.assign({}, flushSyncOpts, { allowAutoMerge: autoMerges < 2, requireQueueProof: true, requestPayload: flushItem.payload }));
                        if (conflictState === 'identical') {
                            completedItemIds[sentItemId] = true;
                            continue;
                        }
                        if (conflictState === 'merged') {
                            flushItem.autoMergeCount = autoMerges + 1;
                            queue.push(flushItem);
                            continue;
                        }
                    }
                    ringRetryQueueMarkBlocked_(flushItem, flushErrMsg, 'conflict');
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if (flushErrKind === 'permanent' || flushErrKind === 'owner_period') {
                    ringRetryQueueMarkBlocked_(flushItem, flushErrMsg, flushErrKind);
                    ringRetryQueuePushOrKeep_(remaining, flushItem);
                    continue;
                }
                if (ringRetryResponseApplyAllowed_(flushOwnerSnap) &&
                    flushItem.action === 'update_vehicle' && flushItem.payload && flushItem.payload.nicknameOnly) {
                    ringPersistVehicleNicknameAfterGas_(flushItem.payload.vin, null, true,
                        ringProfileFromFlushSnapshot_(flushOwnerSnap.profile) || sendProfile, flushSyncOpts);
                }
                ringRetryQueueRecordFailure_(flushItem);
                flushItem.lastRetryError = flushErrMsg;
                flushItem.nextAttemptAt = Date.now() + Math.min(300000, 15000 * Math.pow(2,Math.min(5,flushItem.retryCount || 0)));
                ringRetryQueuePushOrKeep_(remaining, flushItem);
            }
        }
        const duplicateLeft = [];
        await ringWithRetryQueueWrite_(() => {
            // Acknowledgement and exclusion of the other choices share the same
            // queue transaction, and never replace a record changed by another tab.
            const resolved = selected ? Array.from(attempts).filter(([id, attempt]) =>
                attempt.acknowledged && completedItemIds[id] && duplicateGroups.has(id)) : [];
            for (const [id] of resolved) for (const candidate of duplicateGroups.get(id)) {
                const otherId = ringResolveQueueItemId_(candidate);
                if (otherId === id) continue;
                const live = ringRetryQueueRead_().find(row => ringResolveQueueItemId_(row) === otherId);
                if (JSON.stringify(live) !== JSON.stringify(candidate)) continue;
                const winner = attempts.get(id);
                const kept = {...live,duplicateResolution:{selectedId:id,resolvedAt:new Date().toISOString(),
                    serverLogId:String(winner.serverLogId || ''), action:winner.item.action, date:winner.item.payload.date || ''}};
                ringRetryQueueMarkBlocked_(kept,'DUPLICATE_NOT_SELECTED','review');
                duplicateLeft.push({id:otherId,item:ringRetrySelectionVersion_(kept)});
                remaining.push(kept);
            }
            ringRetryQueueWrite_(ringFinalizeRetryQueueAfterFlush_(remaining, queueAtStart, completedItemIds, flushProfileAtStart));
        });
        try { ringRefreshPendingSyncBanner(); } catch (eR2) { /* ignore */ }
        if (!ringRequestContextIsCurrent_(flushRequestContext)) return {results:[], unavailable:'session'};
        const liveIds = new Set(ringRetryQueueRead_().map(ringResolveQueueItemId_));
        const results = Array.from(attempts, ([id, attempt]) => {
            const item = attempt.item;
            let status = '未送信';
            if (attempt.acknowledged && completedItemIds[id] && !liveIds.has(id)) status = '送信完了';
            else if (item.cancelledAt) status = '登録キャンセル済み';
            else if (ringRetryQueueItemIsRegistrationSuppressed_(item)) status = '登録拒否';
            else if (/AUTH_|ROLE_DENIED|ACCESS_DENIED|EDIT_DENIED/.test(item.blockedError || attempt.code)) status = '権限エラー';
            else if (item.blockedKind === 'conflict' || /CONFLICT/.test(attempt.code)) status = '競合';
            else if (attempt.code === 'SAVE_RECEIPT_ID_MISMATCH') status = '保存結果未確認';
            else if (/^(NETWORK_ERROR|REQUEST_TIMEOUT|HTTP_)/.test(attempt.code)) status = '通信失敗・保存結果未確認';
            else if (/^OFFLINE$/.test(attempt.code)) status = '通信失敗・未送信';
            else if (item.blockedKind) status = '確認待ち';
            return {id, label:attempt.label, status, code:item.blockedError || attempt.code,
                receipt:status === '送信完了' ? attempt.receipt : undefined};
        });
        if (selected) for (const item of queueAtStart) {
            const id = ringResolveQueueItemId_(item);
            if (Object.hasOwn(selected,id) && !attempts.has(id) && ringRetryQueueItemMayFlush_(item,flushProfileAtStart)) {
                results.push({label:ringDescribeRetryQueueItem_(item),status:item.deliveryState === 'unknown'
                    ? '保存結果未確認' : '選択後に状態が変わりました。内容を確認してください。',code:''});
            }
        }
        return {results,duplicateLeft};
    } finally {
        __ringRetryFlushVoidItemIds = null;
        __ringRetryFlushBusy = false;
    }
}

/** The queue runs on every page. Its summary belongs on the account home. */
function ringShouldAttachPendingSyncBanner() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    const f = (window.location.pathname || '').split('/').pop() || '';
    return /^(user_home|factory_home|dealer_home|admin_dashboard)\.html$/i.test(f);
}

/** 切替・ログアウト直後に未送信案内 DOM を消す（件数再計算前） */
function ringClearPendingSyncUi_() {
    var el = document.getElementById('ring-pending-sync-banner');
    if (el) el.remove();
    document.body?.classList.remove('ring-has-pending-sync');
    var pbar = document.getElementById('ringPendingSyncBar');
    if (pbar) {
        pbar.style.display = 'none';
        pbar.textContent = '';
    }
}

/** user / factory / dealer ホームの #ringPendingSyncBar（getPendingRetryCount と同基準） */
function ringRefreshPendingSyncHomeBar_() {
    var pbar = document.getElementById('ringPendingSyncBar');
    if (!pbar) return;
    var n = typeof getPendingRetryCount === 'function' ? getPendingRetryCount() : 0;
    if (!n) {
        pbar.style.display = 'none';
        pbar.textContent = '';
        return;
    }
    pbar.style.display = 'block';
    pbar.textContent = '未送信のデータがあります（' + n + '件）。' + (ringRetryDispatchAvailable_()
        ? '接続後に送信します。' : 'この画面では自動送信できないため、端末に保持しています。');
}

/**
 * GAS 再送キュー件数があるときトップに注意バーを出し、手動で flushRetryQueue 可能にする。
 */
function ringRefreshPendingSyncBanner() {
    if (!ringShouldAttachPendingSyncBanner()) {
        ringClearPendingSyncUi_();
        return;
    }
    try { ringRefreshPendingSyncHomeBar_(); } catch (eHomeBar) { /* ignore */ }
    var n = getPendingRetryCount();
    var attn = 0;
    try { attn = ringCountSyncAttention_(); } catch (eAttn) { attn = 0; }
    var id = 'ring-pending-sync-banner';
    var el = document.getElementById(id);
    if (!n && !attn) {
        if (el) el.remove();
        document.body?.classList.remove('ring-has-pending-sync');
        return;
    }
    if (!el) {
        if (!document.body) return;
        el = document.createElement('div');
        el.className = 'ring-pending-sync-banner';
        el.id = id;
        el.setAttribute('role', 'status');
        const homeAnchor = document.getElementById('ringPendingSyncBar');
        if (homeAnchor) homeAnchor.after(el);
        else {
            const heading = document.querySelector('body > header, main > header, .page-wrap > header');
            if (heading) heading.after(el);
            else {
                el.classList.add('ring-pending-sync-banner--below-ribbons');
                document.body.prepend(el);
            }
        }
    }
    document.body.classList.add('ring-has-pending-sync');
    var label = n
        ? '<strong>未送信データが' + n + '件あります</strong><br>' +
          (ringRetryDispatchAvailable_() ? '通信が復旧すると、再送できる記録からサーバーへ保存されます。'
              : 'この画面では安全に自動送信できないため、入力内容を端末に保持しています。')
        : null;
    ringRenderPendingSyncBannerRow_(el, 'pending', label, 'ring-pending-sync-send', '今すぐ再送', async function (btn) {
        btn.dataset.sending = 'true';
        btn.disabled = true;
        btn.textContent = '送信中…';
        try {
            await ringRunManualRetry_({resumeStopped:true});
        } finally {
            delete btn.dataset.sending;
            ringRefreshPendingSyncBanner();
        }
    });
    const send = el.querySelector('#ring-pending-sync-send');
    if (send) {
        if (send.dataset.sending === 'true') send.textContent = '送信中…';
        send.disabled = !ringRetryDispatchAvailable_() || send.dataset.sending === 'true';
    }
    const attention = attn && ringCollectSyncAttention_();
    const reasons = attention ? [...new Set([
        ...(attention.vehicles.length || attention.nicknames.length ? ['車両情報の競合'] : []),
        ...attention.blocked.map(item => item.cancelRequestedAt ? '取消確認待ち'
            : item.correctionPending || item.deliveryState === 'unknown' ? '保存結果未確認'
            : /^DUPLICATE_/.test(item.blockedError || '') ? '重複候補'
            : ringRetryQueueItemIsRegistrationSuppressed_(item) ? '登録拒否'
            : /AUTH_|ROLE_DENIED|ACCESS_DENIED/.test(item.blockedError || '') ? '権限の確認' : '再送の確認')])].join('・') : '';
    var attnLabel = attn ? '<strong>未送信データの保存確認</strong><br>' + escapeHtml(reasons) + ' ' + attn + '件' : null;
    const recoveryLabel = attnLabel || (n
        ? '未送信の内容はこの端末で確認・保存できます。' : null);
    ringRenderPendingSyncBannerRow_(el, 'attention', recoveryLabel, 'ring-sync-attention-open', '確認する', function () {
        ringOpenSyncAttentionDialog_();
    });
}

function ringRenderPendingSyncBannerRow_(host, rowKey, labelHtml, btnId, btnLabel, onClick) {
    var row = host.querySelector('[data-ring-sync-row="' + rowKey + '"]');
    if (!labelHtml) {
        if (row) row.remove();
        return;
    }
    if (!row) {
        row = document.createElement('div');
        row.className = 'ring-pending-sync-banner__inner';
        row.setAttribute('data-ring-sync-row', rowKey);
        row.innerHTML = '<p class="ring-pending-sync-banner__text"></p>' +
            '<button type="button" class="ring-pending-sync-banner__btn" id="' + btnId + '">' + btnLabel + '</button>';
        if (rowKey === 'pending') host.insertBefore(row, host.firstChild);
        else host.appendChild(row);
        var btn = row.querySelector('button');
        btn.addEventListener('click', function () { onClick(btn); });
    }
    if (rowKey !== 'pending') row.style.marginTop = host.firstChild === row ? '' : '8px';
    row.querySelector('.ring-pending-sync-banner__text').innerHTML = labelHtml;
}

/** 利用者の判断が必要な同期の問題（車両の競合・ニックネーム競合・自動再送を止めた送信） */
function ringCollectSyncAttention_(profile) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var out = { vehicles: [], nicknames: [], blocked: [] };
    if (!profile) return out;
    var conflictVins = {};
    loadVehicles().forEach(function (car) {
        if (!car || !ringIsMyVehicleRecord_(car, profile)) return;
        if (car.vehicleConflict) {
            out.vehicles.push(car);
            conflictVins[_normalize(car.vin)] = true;
        }
        if (car.nicknameConflict) out.nicknames.push(car);
    });
    var q = ringRetryQueueRead_();
    (Array.isArray(q) ? q : []).forEach(function (item) {
        if (item?.cancelledAt || ringIsPriorDayInspectionHold_(item)) return;
        if (!ringRetryQueueItemIsBlocked_(item) && !ringRetryQueueLegacyRegistrationNeedsReview_(item) &&
            !ringRetryQueueItemIsRegistrationSuppressed_(item)) return;
        if (!ringRetryQueueItemMayFlush_(item, profile)) return;
        if (item.blockedKind === 'conflict' && conflictVins[_normalize(item.payload && item.payload.vin)]) return;
        out.blocked.push(item);
    });
    out.blocked.push(...ringDurableMaintenanceForProfile_(profile).filter(item => item.blockedKind));
    return out;
}

function ringCountSyncAttention_(profile) {
    var a = ringCollectSyncAttention_(profile);
    return a.vehicles.length + a.nicknames.length + a.blocked.length;
}

function ringDescribeRetryQueueItem_(item) {
    var p = (item && item.payload) || {};
    var names = {
        log: '整備記録',
        save_inspection: '日常点検',
        update_daily_inspection: '日常点検の修正',
        update_log: '整備記録の修正',
        correct_log: '整備記録の訂正',
        correct_log_v68r7: '車検に関する整備記録の訂正',
        owner_set_history_visibility_v68: '整備履歴の公開設定',
        owner_bulk_history_visibility_v68: '整備履歴の一括公開設定',
        vehicle: '車両の登録',
        update_vehicle: '車両情報の更新'
    };
    var label = names[item && item.action] || '送信データ';
    var d = String(p.date || p.inspectionDate || p.inspection_date || '').slice(0, 10);
    var vin = String(p.vin || '');
    return label + (d ? '（' + d + '）' : '') + (vin ? ' / 車台番号 ' + vin : '');
}

function ringRetryQueueReviewLabel_(item) {
    if (ringRetryQueueItemIsRegistrationSuppressed_(item)) {
        const code = item.serverRegistrationDenial;
        const reason = code === 'OWNER_CLAIM_REQUIRED' ? 'オーナー確認が必要です。'
            : code === 'LIMIT_REACHED' ? '登録台数の上限に達しました。'
            : 'サーバーが車両登録を拒否しました。';
        return '登録拒否・再送停止　' + reason;
    }
    if (ringRetryQueueLegacyRegistrationNeedsReview_(item)) {
        return '確認待ち　旧版に登録拒否の印が残っています。再登録する場合は車両登録画面で確認してください。';
    }
    const code = item.blockedError || item.lastRetryError;
    return (item.blockedKind === 'conflict' ? '競合　' : item.blockedKind ? '確認待ち　' : '未送信　') +
        (ringGasPermanentErrorMessage_(code) || (code ? '保存状態を確認してください。' : 'サーバーへの保存が完了していません。'));
}

function ringRetryQueueReviewItem_(id, context) {
    if (!context.token || !ringRequestContextIsCurrent_(context)) return null;
    const profile = getCurrentProfile();
    const item = ringRetryQueueRead_().concat(ringDurableMaintenanceRows_).find(row => ringResolveQueueItemId_(row) === id);
    if (item?.cancelledAt || !ringRetryQueueItemMayFlush_(item, profile) || !ringRetryQueueBuildFlushContext_(item).ok) return null;
    if (profile.shopId && !['master','staff','inspector'].includes(profile.role)) return null;
    return item;
}

function ringRetryQueueExport_(item) {
    // The report is local. Exclude credentials even if an older payload retained them.
    const data = JSON.stringify({status:'未送信の端末内データ', reason:ringRetryQueueReviewLabel_(item),
        action:item.action, queuedAt:item.queuedAt, payload:item.payload}, (key, value) =>
        /^(authToken|claimToken|sessionToken|token|password|secret|apiKey|receipt)$/i.test(key) ? undefined : value, 2);
    const url = URL.createObjectURL(new Blob([data], {type:'application/json;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = '車のお薬手帳-未送信-' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function ringOpenRetryQueueItem_(id, context) {
    const item = ringRetryQueueReviewItem_(id, context);
    if (!item) return;
    const p = item.payload || {};
    const profile = getCurrentProfile();
    const car = ringFindLocalVehicleByOwner_(String(p.vin || ''), profile);
    const labels = {
        e1:'エンジンオイル量', e2:'冷却水量', e3:'エンジン始動状態', e4:'異音確認', e5:'排気の色',
        ba1:'バッテリー液量', ba2:'バッテリー端子', be1:'ベルト張り', be2:'ベルト損傷',
        t1:'タイヤ空気圧', t2:'タイヤ亀裂・損傷', t3:'タイヤ摩耗', t4:'タイヤ溝深さ',
        b1:'ブレーキ液量', b2:'ブレーキペダル', b3:'駐車ブレーキ',
        l1:'前照灯', l2:'制動灯', l3:'方向指示器', l4:'尾灯・車幅灯', w1:'ワイパー', w2:'ウォッシャー液',
        o1:'エアタンク', o2:'異臭', o3:'その他異常'
    };
    const checks = Object.entries(p.checks || p.userChecks || {});
    const attachments = Object.keys(p).filter(key => /photo|image|attach/i.test(key) && p[key]);
    const lines = [
        ringRetryQueueReviewLabel_(item),
        '対象車両　' + ([car && ringVehicleDisplayName_(car), p.vin].filter(Boolean).join(' / ') || '記録なし'),
        '元の点検日　' + (p.date || p.inspectionDate || p.inspection_date || '記録なし'),
        '走行距離　' + (p.mileage == null || p.mileage === '' ? '記録なし' : p.mileage + ' km'),
        '点検項目と結果',
        ...(checks.length ? checks.map(([key, value]) => (labels[key] || key) + '　' + value) : ['記録なし']),
        'メモ　' + (p.memo || '記録なし'),
        '添付情報　' + (attachments.length ? 'あり（保存ファイルに含みます）' : '記録なし')
    ];
    const choice = await ringShowChoiceDialog_({id:'ring-sync-item-detail',title:'この端末の未送信内容',context,
        bodyHtml:'<p style="white-space:pre-wrap;overflow-wrap:anywhere">' + escapeHtml(lines.join('\n')) + '</p>',
        choices:[{id:'save',label:'内容をファイルに保存'},{id:'close',label:'戻る'}]});
    const current = ringRetryQueueReviewItem_(id, context);
    if (choice === 'save' && current) ringRetryQueueExport_(current);
}

async function ringRunManualRetry_(opts) {
    const context = ringCaptureRequestContext_();
    let report;
    try {
        report = await flushRetryQueue(opts);
    } catch (_) {
        if (ringRequestContextIsCurrent_(context)) showToast('warning', '再送の結果を確定できません。端末の記録を確認してください。');
        return;
    }
    if (!ringRequestContextIsCurrent_(context)) return;
    const problem = {locks:'この環境では安全に再送できません。内容は端末に保持しています。',
        busy:'別の画面で送信中です。',offline:'接続を確認してください。'};
    if (!report?.results.length) {
        showToast('info', problem[report?.unavailable] || '送信が完了した項目はありません。');
        return;
    }
    const body = report.results.map(result => '<p>' + escapeHtml(result.label) + '　' +
        escapeHtml(result.status) + (result.code && ringGasPermanentErrorMessage_(result.code)
            ? '　' + escapeHtml(ringGasPermanentErrorMessage_(result.code)) : '') + '</p>').join('');
    const title = report.results.every(result => result.status === '送信完了')
        ? 'サーバーへの保存が完了しました' : 'サーバーへの保存結果';
    await ringShowChoiceDialog_({id:'ring-sync-send-result',title,bodyHtml:body,context,
        choices:[{id:'close',label:'閉じる'}]});
    if (!report.duplicateLeft?.length || !ringRequestContextIsCurrent_(context)) return;
    const left = report.duplicateLeft.filter(choice => ringRetryCanRequestCancellation_(ringRetryQueueReviewItem_(choice.id,context)));
    if (!left.length) return;
    const saved = report.results.filter(result => result.status === '送信完了').length;
    const next = await ringShowChoiceDialog_({id:'ring-sync-duplicates-saved',title:'保存後の重複データ',context,
        bodyHtml:'<p>選択した' + saved + '件の保存が完了しました。選択しなかった重複データ' + left.length + '件の登録をキャンセルしますか？</p>',
        choices:[{id:'cancel',label:'残り' + left.length + '件の登録をキャンセルする'},
            {id:'review',label:'内容を確認する'},{id:'close',label:'戻る'}]});
    if (next === 'cancel') await ringConfirmRetryCancellation_(left,context);
    if (next === 'review') await ringOpenSyncAttentionDialog_();
}

function ringWithRetryReviewLock_(context, work) {
    if (!navigator.locks?.request) return Promise.resolve(null);
    return navigator.locks.request('ring-retry-queue-send-v640', {ifAvailable:true}, lock =>
        lock && ringRequestContextIsCurrent_(context) ? work() : null);
}

function ringRetryCancellationVerified_(item, verified) {
    if (verified?.id !== ringResolveQueueItemId_(item)) return false;
    return !item.correctionPending ? item.payload?.log_id === verified.request.log_id
        : item.correctionPending === verified.expectedOld && verified.revision !== verified.expectedOld &&
          item.duplicateResolution?.serverLogId === verified.request.log_id;
}

async function ringConfirmRetryCancellation_(choices, context, verified) {
    const ok = await ringShowChoiceDialog_({id:'ring-sync-cancel-confirm',title:'登録キャンセルの確認',context,
        bodyHtml:'<p>選択した' + choices.length + '件の未送信データの登録をキャンセルしますか？ サーバーに保存済みの記録は削除されません。</p>' +
            '<p>サーバーで保存状態を確認する候補は、元の操作による後からの新規登録も停止します。</p>',
        choices:[{id:'cancel',label:'登録をキャンセルする',danger:true},{id:'back',label:'戻る'}]});
    if (ok !== 'cancel' || !ringRequestContextIsCurrent_(context)) return;
    let count = 0, awaitingConfirmation = 0;
    const reasons = new Set();
    const durable = new Map(choices.filter(choice => ringDurableMaintenanceRows_.some(row =>
        row.queueItemId === choice.id)).map(choice => [choice.id,choice.item]));
    const legacy = choices.filter(choice => !durable.has(choice.id));
    const requested = new Map(legacy.map(choice => [choice.id,choice.item]));
    if (durable.size) {
        try {
            const result = await ringRequestDurableCancellations_(durable,context);
            count += result.closed;
            awaitingConfirmation = result.pending.length;
            for (const id of result.pending) {
                if (!ringRequestContextIsCurrent_(context)) return;
                if (await ringFinishDurableCancellation_(id,context)) {
                    count++;
                    awaitingConfirmation--;
                }
            }
        } catch (error) { reasons.add(ringRetryRegistrationFailure_(error)); }
    }
    try {
        const legacyCount = legacy.length ? await ringWithRetryReviewLock_(context, async () => {
            if (verified) {
                const current = await sendToGAS_Safe('review_retry_record_v642r1',verified.request,{silentToast:true});
                if (current.revision !== verified.revision) {
                    reasons.add('保存済み記録が更新されました。比較し直してください。');
                    return 0;
                }
            }
            const checked = new Set();
            for (const choice of legacy) {
                const item = ringRetryQueueReviewItem_(choice.id,context);
                if (!item || ringRetrySelectionVersion_(item) !== choice.item) continue;
                const verifiedCancel = ringRetryCancellationVerified_(item,verified);
                const request = ringRetryRegistrationRequest_(item,verifiedCancel);
                if (!request) {
                    if (ringRetryCancellationRequiresServer_(item,verifiedCancel) || !(ringRetryCancelAllowed_(item) || verifiedCancel))
                        reasons.add('この操作は安全に照会できないため保持しました。');
                    continue;
                }
                try {
                    let current = await ringGetRetryRegistrationState_(request);
                    if (!current.registrationClosed) {
                        if (!ringRequestContextIsCurrent_(context)) return 0;
                        const another = current.state === 'not_found' && ringRetryQueueRead_().some(other => !other.cancelledAt &&
                            ringResolveQueueItemId_(other) !== choice.id && ringRetryQueueItemMayFlush_(other,getCurrentProfile()) &&
                            other.action === item.action && _normalize(other.payload?.vin) === _normalize(request.vin) &&
                            other.payload?.log_id === request.log_id && requested.get(ringResolveQueueItemId_(other)) !== ringRetrySelectionVersion_(other));
                        if (another) {
                            reasons.add('同じ操作IDの候補が残っています。登録を停止する場合は、同じ操作IDの候補をすべて選んでください。');
                            continue;
                        }
                        current = await ringGetRetryRegistrationState_(request,true);
                    }
                    if (current.registrationClosed) checked.add(choice.id);
                } catch (error) { reasons.add(ringRetryRegistrationFailure_(error)); }
            }
            return ringWithRetryQueueWrite_(() => {
                if (!ringRequestContextIsCurrent_(context)) return 0;
                const rows = ringRetryQueueRead_();
                const targets = rows.filter(item => {
                    const id = ringResolveQueueItemId_(item);
                    if (item.cancelledAt || requested.get(id) !== ringRetrySelectionVersion_(item) || !ringRetryQueueBuildFlushContext_(item).ok) return false;
                    const verifiedCancel = ringRetryCancellationVerified_(item,verified);
                    return ringRetryCancellationRequiresServer_(item,verifiedCancel) ? checked.has(id) : ringRetryCancelAllowed_(item) || verifiedCancel;
                });
                for (const item of targets) {
                    item.cancelledAt = new Date().toISOString();
                    ringRetryQueueMarkBlocked_(item,'RETRY_CANCELLED_BY_USER','cancelled');
                }
                if (targets.length) ringRetryQueueWrite_(rows);
                return targets.length;
            });
        }) : 0;
        if (legacyCount == null) reasons.add(!navigator.locks?.request
            ? '従来方式の記録はこの環境で安全に取り消せないため保持しました。'
            : '従来方式の記録は別の画面で処理中です。時間をおいてお試しください。');
        else count += legacyCount;
    } catch (error) { reasons.add(ringRetryRegistrationFailure_(error)); }
    if (!ringRequestContextIsCurrent_(context)) return;
    ringRefreshPendingSyncBanner();
    if (count === choices.length) showToast('success', count + '件の登録をキャンセルしました。');
    else {
        if (awaitingConfirmation) reasons.add(awaitingConfirmation + '件の取消はサーバー確認待ちです。確認できるまで再送しません。');
        showToast('warning', (count ? count + '件をキャンセルしました。' : '') +
            (Array.from(reasons).join(' ') || '内容や状態が変わった記録は保持しています。開き直して確認してください。'));
    }
}

async function ringGetRetryRegistrationState_(request, close = false) {
    const receipt = await sendToGAS_Safe('retry_registration_state_v642r3',{...request,close},{silentToast:true});
    if (receipt.operationId !== request.log_id || !['saved','not_found','closed'].includes(receipt.state) ||
        typeof receipt.registrationClosed !== 'boolean' ||
        receipt.state !== 'saved' && receipt.registrationClosed !== (receipt.state === 'closed') ||
        close && !receipt.registrationClosed)
        throw new Error('RETRY_REGISTRATION_STATE_UNKNOWN');
    return receipt;
}

function ringRetryRegistrationFailure_(error) {
    const reason = String(error?.message || '');
    if (/AUTH_|ROLE_DENIED|ACCESS_DENIED|VEHICLE_NOT_REGISTERED/.test(reason)) return '現在のアカウントでは照会できないため、端末の記録を保持しています。';
    if (/不明なアクション|UNKNOWN_ACTION/.test(reason)) return '接続先が登録状態の照会に未対応のため、端末の記録を保持しています。';
    if (reason === 'RETRY_RECORD_SCOPE_UNCONFIRMED') return '店舗の保存済み整備記録との対応を確認できないため、端末の候補を保持しています。';
    if (/NETWORK_ERROR|REQUEST_TIMEOUT|OFFLINE|HTTP_/.test(reason)) return '通信が途切れて登録状態を確認できませんでした。端末の記録は保持しています。';
    return 'サーバーと端末の状態を確定できませんでした。端末の記録は保持しています。';
}

async function ringInspectRetryRegistration_(id, context) {
    const item = ringRetryQueueReviewItem_(id,context);
    const request = ringRetryRegistrationRequest_(item);
    if (!request) return;
    let receipt;
    try { receipt = await ringGetRetryRegistrationState_(request); }
    catch (error) {
        if (ringRequestContextIsCurrent_(context)) showToast('warning',ringRetryRegistrationFailure_(error));
        return;
    }
    if (!ringRequestContextIsCurrent_(context)) return;
    const descriptions = {saved:receipt.registrationClosed ? '保存済み記録があり、同じ操作の新規登録は停止済みです。保存済み記録はそのまま残ります。'
        : '同じ操作IDの記録が保存済みです。候補をキャンセルすると保存済み記録を保持し、同じ操作による後からの新規登録を停止します。',
        closed:'この操作はサーバーで登録停止済みです。端末の候補をキャンセルできます。',
        not_found:'この操作IDの保存済み記録は確認できませんでした。キャンセルする場合は、サーバーで元の操作の登録を停止してから端末の候補を取り消します。'};
    const choice = await ringShowChoiceDialog_({id:'ring-sync-registration-state',title:'サーバーの登録状態',context,
        bodyHtml:'<p>'+escapeHtml(descriptions[receipt.state])+'</p>',choices:[
            ...(navigator.locks?.request ? [{id:'cancel',label:'この候補の登録をキャンセル'}] : []),{id:'close',label:'戻る'}]});
    if (choice === 'cancel') await ringConfirmRetryCancellation_([{id,item:ringRetrySelectionVersion_(item)}],context);
}

function ringRetryRecordSummary_(p) {
    return [p.date ? '記録日　' + p.date : '', p.createdAt ? '端末入力日時　' + p.createdAt : '',
        p.mileage != null && p.mileage !== '' ? '走行距離　' + p.mileage + ' km' : '', p.title || '', p.parts || '', p.memo || '',
        p.works?.length ? '作業内容　' + JSON.stringify(p.works) : '',
        p.partsItems?.length ? '交換部品　' + JSON.stringify(p.partsItems) : '',
        p.nextShaken ? '次回車検　' + p.nextShaken : '',
        p.checks || p.userChecks ? '点検結果　' + Object.entries(p.checks || p.userChecks).map(([key,value]) => key + ' ' + value).join('、') : '',
        p.hasPhoto || p.photoUrl || p.partsPhoto ? '写真あり' : ''].filter(Boolean).join('\n');
}

async function ringCompareRetryRecord_(id, context) {
    const item = ringRetryQueueReviewItem_(id,context);
    if (!item || !['save_inspection','log'].includes(item.action)) return;
    const p = item.payload;
    const winner = item.duplicateResolution;
    const request = {kind:item.action,vin:p.vin,log_id:winner?.serverLogId || p.log_id,date:winner?.date || p.date};
    const version = ringRetrySelectionVersion_(item);
    let snapshot;
    try { snapshot = await sendToGAS_Safe('review_retry_record_v642r1',request,{silentToast:true}); }
    catch (_) {
        if (ringRequestContextIsCurrent_(context)) showToast('warning',winner && !winner.serverLogId
            ? '以前の版では保存済み候補のIDが記録されていません。候補の「登録状態を照会」で、候補自身の操作IDを確認できます。'
            : '保存済み記録を確認できません。通信と閲覧権限を確認してください。端末の内容は保持しています。');
        return;
    }
    if (!ringRequestContextIsCurrent_(context)) return;
    const canCorrect = snapshot.editable && winner?.serverLogId && !item.correctionPending &&
        snapshot.record.date === p.date && navigator.locks?.request;
    const why = item.correctionPending ? '前回の訂正結果を確認できていません。表示中のサーバー記録を確認してください。'
        : !winner?.serverLogId ? '以前の版で保存された候補の対応を確認できないため、この画面から訂正できません。'
        : snapshot.record.date !== p.date ? '記録の日付が異なるため訂正できません。'
        : snapshot.reason ? ringGasPermanentErrorMessage_(snapshot.reason) || '現在の権限または編集期間では訂正できません。' : '';
    const choices = [{id:'close',label:'戻る'}];
    if (canCorrect) choices.unshift({id:'correct',label:'この内容で保存済み記録を訂正',primary:true});
    const correctionResultKnown = typeof item.correctionPending === 'string' && snapshot.revision !== item.correctionPending;
    if (navigator.locks?.request && (correctionResultKnown || !item.correctionPending && (ringRetryCancelAllowed_(item) || p.log_id === request.log_id)))
        choices.splice(-1,0,{id:'cancel',label:'未送信候補の登録をキャンセル'});
    const choice = await ringShowChoiceDialog_({id:'ring-sync-compare',title:'保存済み記録との比較',context,reviewLayout:true,
        bodyHtml:'<h3>サーバーに保存済み</h3><p class="ring-queue-review-detail">'+escapeHtml(ringRetryRecordSummary_(snapshot.record))+
            '</p><h3>端末に残っている候補</h3><p class="ring-queue-review-detail">'+escapeHtml(ringRetryRecordSummary_(p))+'</p>'+
            (why ? '<p>'+escapeHtml(why)+'</p>' : '<p>訂正すると、保存済みの1件にこの候補の内容を反映します。</p>'), choices});
    if (choice === 'cancel') return ringConfirmRetryCancellation_([{id,item:version}],context,{id,request,revision:snapshot.revision,
        expectedOld:correctionResultKnown ? item.correctionPending : null});
    if (choice !== 'correct') return;
    const confirmed = await ringShowChoiceDialog_({id:'ring-sync-correct-confirm',title:'訂正の確認',context,
        bodyHtml:'<p>表示した候補で保存済み記録を訂正しますか？ 記録日は維持されます。</p>',
        choices:[{id:'confirm',label:'訂正する',primary:true},{id:'close',label:'戻る'}]});
    if (confirmed !== 'confirm') return;
    const patch = {...p, vin:request.vin, log_id:request.log_id, originalLogId:request.log_id,
        expectedRevision:snapshot.revision, removePhoto:false};
    const action = item.action === 'log' ? 'correct_retry_log_v642r1' : 'correct_retry_daily_v642r1';
    const update = (pending, cancelled) => ringWithRetryQueueWrite_(() => {
        const live = ringRetryQueueReviewItem_(id,context);
        if (!live || ringRetrySelectionVersion_(live) !== version) return false;
        live.correctionPending = pending;
        if (cancelled) {
            live.cancelledAt = new Date().toISOString();
            ringRetryQueueMarkBlocked_(live,'RETRY_CANCELLED_BY_USER','cancelled');
        }
        ringRetryQueueWrite_(ringRetryQueueRead_());
        return true;
    });
    let result;
    try {
        result = await ringWithRetryReviewLock_(context, async () => {
            const current = ringRetryQueueReviewItem_(id,context);
            if (!current || current.correctionPending || !await update(snapshot.revision,false) || !ringRequestContextIsCurrent_(context)) return '';
            try {
                const response = await sendToGAS_Safe(action,patch,{silentToast:true});
                if (response.log_id !== request.log_id || !await update(false,true)) return '';
                return '保存済み記録を訂正しました。';
            } catch (error) {
                if (error.gasResponse && /CONFLICT|MISMATCH|DENIED|EXPIRED|EDIT_|NOT_FOUND|不明なアクション/.test(error.message)) await update(false,false);
                return ringGasPermanentErrorMessage_(error.message) || (error.message === 'REVIEW_RECORD_CONFLICT'
                    ? '保存済み記録が変更されました。比較し直してください。' : '訂正を確認できません。候補は端末に保持しています。');
            }
        });
    } catch (_) { /* keep the uncertain marker */ }
    if (!ringRequestContextIsCurrent_(context)) return;
    ringRefreshPendingSyncBanner();
    showToast(result === '保存済み記録を訂正しました。' ? 'success' : 'warning',result || '現在の保存状態を確認できません。候補は端末に保持しています。');
}

/** 利用者が明示的に選んだときだけ再送キューから外す（端末内の記録は残す） */
function ringDiscardRetryQueueItem_(queueItemId, profile) {
    return ringWithRetryQueueWrite_(() => {
        profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
        var q = ringRetryQueueRead_();
        if (!Array.isArray(q)) return false;
        var removed = [];
        var next = q.filter(function (item) {
            if (ringResolveQueueItemId_(item) !== String(queueItemId)) return true;
            if (!ringRetryQueueItemMayFlush_(item, profile)) return true;
            removed.push(item);
            return false;
        });
        if (!removed.length) return false;
        ringRetryQueueWrite_(next);
        return true;
    });
}

/** 保留中の送信を 1 回だけ再送対象に戻す（再び失敗すれば再度保留） */
function ringReleaseBlockedRetryItems_(items, profile) {
    return ringWithRetryQueueWrite_(() => {
        profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
        var ids = {};
        (items || []).forEach(function (it) { ids[ringResolveQueueItemId_(it)] = true; });
        var q = ringRetryQueueRead_();
        if (!Array.isArray(q)) return;
        q.forEach(function (item) {
            if (!item || !ids[ringResolveQueueItemId_(item)]) return;
            if (!ringRetryQueueItemMayFlush_(item, profile)) return;
            if (!ringRetryQueueItemCanRelease_(item)) return;
            ringEnsureQueueItemId_(item, profile);
            delete item.blockedKind;
            delete item.blockedError;
            delete item.retryStoppedAt;
            item.retryStopped = false;
            item.retryCount = 0;
        });
        ringRetryQueueWrite_(q);
    });
}

function ringApplyVehicleServerSnapshot_(car, snap) {
    ['vClass', 'usage', 'ownerType', 'nextShaken', 'vehicleModel', 'engine', 'classification',
        'typeDesignation', 'vehicleCategory', 'firstRegistration', 'vehicleName'].forEach(function (k) {
        if (Object.prototype.hasOwnProperty.call(snap, k)) car[k] = snap[k] == null ? '' : snap[k];
    });
    if (!car.vehicleCategory) car.vehicleCategory = 'managed';
    car.category = car.classification || '';
    if (Object.prototype.hasOwnProperty.call(snap, 'nickname')) {
        var nick = ringNormalizeVehicleNicknameValue_(snap.nickname);
        car.nickname = nick;
        car.nicknameCloud = nick;
    }
    if (typeof ringApplyVehicleInspectionDerivedFields_ === 'function') ringApplyVehicleInspectionDerivedFields_(car);
}

/** 競合解決: この端末の変更を破棄し、サーバーの最新内容に合わせる */
async function ringResolveVehicleConflictUseServer_(vin, profile) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i < 0) return { success: false, error: 'VEHICLE_NOT_FOUND_LOCAL' };
    var car = list[i];
    var c = car.vehicleConflict || {};
    if (c.server) {
        ringApplyVehicleServerSnapshot_(car, c.server);
        ringAdvanceVehicleServerRev_(car, c.serverRev);
        ringSetVehicleServerBase_(car, c.server);
    }
    car.vehicleSyncedRev = ringGetVehicleSaveRev_(car);
    car.nicknamePendingCloud = false;
    delete car.vehicleConflict;
    list[i] = car;
    localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    await ringAbandonRetryQueueForVehicleOwner_(vin, profile);
    if (typeof syncVehiclesFromServer === 'function' && !ringIsDemoGasOffline_()) {
        try { await syncVehiclesFromServer(); } catch (eSync) { /* オフライン時は次回同期で取得 */ }
    }
    return { success: true };
}

/**
 * 競合解決: この端末で変更した項目だけを最新サーバー内容へ重ねて保存する。
 * 他の端末・整備記録だけが変えた項目はサーバーの値を残す。両方が変えた項目は choices（key → 'local'|'server'）で指定。
 * 未指定の両方変更項目があれば送信せず needsChoice と conflicts を返す。
 */
async function ringResolveVehicleConflictKeepLocal_(vin, profile, choices) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var car = ringFindLocalVehicleByOwner_(vin, profile);
    if (!car) return { success: false, error: 'VEHICLE_NOT_FOUND_LOCAL' };
    var prep = ringPrepareVehicleConflictMerge_(vin, profile, choices);
    if (!prep.ok) {
        return {
            success: false,
            error: prep.needsChoice ? 'VEHICLE_CONFLICT_CHOICE_REQUIRED' : prep.error,
            needsChoice: !!prep.needsChoice,
            conflicts: prep.conflicts || []
        };
    }
    await ringAbandonRetryQueueForVehicleOwner_(vin, profile);
    return await updateVehicle({ vin: car.vin });
}

/** ニックネーム競合の解決。useLocal=true でこの端末の入力を保存し直す */
async function ringResolveNicknameConflict_(vin, useLocal, profile) {
    profile = profile || (typeof getCurrentProfile === 'function' ? getCurrentProfile() : null);
    var car = ringFindLocalVehicleByOwner_(vin, profile);
    if (!car || !car.nicknameConflict) return { success: true };
    var res = { success: true };
    if (useLocal) {
        res = await updateVehicleNicknameOnly(car.vin, car.nicknameConflict.local, {
            nicknameBase: car.nicknameCloud != null ? car.nicknameCloud : car.nicknameConflict.server
        });
        if (!res || !res.success) return res;
    }
    var list = ringStoredVehicles_();
    var i = ringFindLocalVehicleIndexByOwner_(list, vin, profile);
    if (i >= 0 && list[i].nicknameConflict) {
        delete list[i].nicknameConflict;
        localStorage.setItem(DB_VEHICLES, JSON.stringify(list));
    }
    return res;
}

function ringShowChoiceDialog_(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
        var id = opts.id || 'ring-choice-dialog';
        var prev = document.getElementById(id);
        if (prev) prev.remove();
        var btns = (opts.choices || []).map(function (c) {
            var cls = 'ring-save-confirm__btn ' + (c.danger
                ? 'ring-save-confirm__btn--danger'
                : (c.primary ? 'ring-save-confirm__btn--primary' : 'ring-save-confirm__btn--secondary'));
            return '<button type="button" class="' + cls + '" data-choice="' + escapeHtml(String(c.id)) + '">' +
                escapeHtml(String(c.label)) + '</button>';
        }).join('');
        var html = '<div class="ring-save-confirm' + (opts.reviewLayout ? ' ring-sync-review-dialog' : '') + '" id="' + id + '" role="dialog" aria-modal="true" aria-labelledby="'+id+'-title">' +
            '<div class="ring-save-confirm__backdrop"></div>' +
            '<div class="ring-save-confirm__card" style="overflow-y:auto">' +
            '<div class="ring-save-confirm__title" id="'+id+'-title">' + escapeHtml(opts.title || '確認') + '</div>' +
            (opts.reviewLayout ? '<div class="ring-sync-review-form">'+(opts.bodyHtml || '')+'</div>' : (opts.bodyHtml || '')) +
            '<div class="ring-save-confirm__actions" style="flex-wrap:wrap">' + btns + '</div>' +
            '</div></div>';
        document.body.insertAdjacentHTML('beforeend', html);
        var el = document.getElementById(id);
        var card = el.querySelector('.ring-save-confirm__card');
        var detachVv = typeof ringAttachVisualViewportCard === 'function'
            ? ringAttachVisualViewportCard(card, function () {
                var vv = window.visualViewport;
                var h = vv ? vv.height : window.innerHeight;
                card.style.maxHeight = Math.max(160, Math.min(h * 0.85, h - 48)) + 'px';
            })
            : function () {};
        function finish(val) {
            detachVv();
            for (const event of ['storage','pagehide','ring-auth-context-changed']) {
                window.removeEventListener(event, closeIfStale);
            }
            if (el && el.parentNode) el.remove();
            resolve(val);
        }
        function closeIfStale(event) {
            const authStorage = event.type === 'storage' && (event.key === null || /^(ring_.*(?:token|profile|mode)|nappy_current_user|nappy_profile_v1)$/.test(event.key));
            if (event.type === 'pagehide' || opts.closeOnAuthStorage && authStorage || !ringRequestContextIsCurrent_(opts.context)) finish(null);
        }
        if (opts.context) for (const event of ['storage','pagehide','ring-auth-context-changed']) {
            window.addEventListener(event, closeIfStale);
        }
        el.addEventListener('click', function (ev) {
            var t = ev.target && ev.target.closest ? ev.target.closest('[data-choice]') : null;
            if (t) {
                const id = t.getAttribute('data-choice');
                finish(opts.getChoiceValue ? opts.getChoiceValue(id) : id);
        return;
    }
            if (ev.target && ev.target.classList && ev.target.classList.contains('ring-save-confirm__backdrop')) finish(null);
        });
        if (typeof opts.onOpen === 'function') opts.onOpen(el);
    });
}

function ringVehicleConflictDisplayValue_(key, v) {
    var s = String(v == null ? '' : v);
    if (key === 'vehicleCategory') {
        if (s === 'managed') return '管理車両';
        if (s === 'loaner') return '代車';
        if (s === 'rental') return 'レンタカー';
    }
    return s || '（未入力）';
}

function ringBuildVehicleConflictBodyHtml_(car) {
    var c = car.vehicleConflict || {};
    var p = 'class="ring-save-confirm__lead" style="margin-top:0;white-space:pre-line"';
    var html = '<p ' + p + '>' + escapeHtml(
        '「' + ringVehicleDisplayName_(car) + '」は、他の端末または整備記録によって先に更新されていました。\n' +
        'この端末の変更はサーバーに保存されていません（端末内には残っています）。') + '</p>';
    if (!c.server) {
        return html + '<p ' + p + '>' +
            escapeHtml('サーバーの最新内容を確認できませんでした。「サーバーの最新情報を使う」を選ぶと最新内容を取得し直します。') +
            '</p>';
    }
    var diffs = ringVehicleConflictDiffs_(car, c.server);
    if (!diffs.length) {
        return html + '<p ' + p + '>' + escapeHtml('表示できる項目に違いはありません。') + '</p>';
    }
    var plan = ringPlanVehicleConflictMerge_(car, c.server);
    var cell = 'style="text-align:left;padding:4px 6px;border-top:1px solid rgba(0,0,0,0.08);vertical-align:top"';
    var rows = diffs.map(function (d) {
        var use = plan.takeServer.indexOf(d.key) >= 0 ? 'サーバー'
            : (plan.keepLocal.indexOf(d.key) >= 0 ? 'この端末' : '確認');
        return '<tr><th ' + cell + '>' + escapeHtml(d.label) + '</th>' +
            '<td ' + cell + '>' + escapeHtml(ringVehicleConflictDisplayValue_(d.key, d.local)) + '</td>' +
            '<td ' + cell + '>' + escapeHtml(ringVehicleConflictDisplayValue_(d.key, d.server)) + '</td>' +
            '<td ' + cell + '>' + escapeHtml(use) + '</td></tr>';
    }).join('');
    html += '<table style="width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 8px">' +
        '<thead><tr><th ' + cell + '></th><th ' + cell + '>この端末</th><th ' + cell + '>サーバー</th>' +
        '<th ' + cell + '>保存時</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>';
    html += '<p ' + p + '>' + escapeHtml(
        '「この端末の変更を反映して保存」では、この端末で変更した項目だけを保存し、' +
        '他の端末や整備記録で更新された項目はサーバーの値を残します。' +
        (plan.conflicts.length ? '\n「確認」の項目は両方で変更されているため、保存前にどちらを使うか確認します。' : '')) + '</p>';
    if (diffs.some(function (d) { return d.key === 'nextShaken'; })) {
        html += '<p ' + p + '>' + escapeHtml('車検満了日は、整備工場の記録によって更新された可能性があります。') + '</p>';
    }
    return html;
}

/** 両方で変更された項目ごとに、どちらの値を使うか確認する。途中でやめたら null */
async function ringAskVehicleConflictFieldChoices_(conflicts) {
    var picks = {};
    var p = 'class="ring-save-confirm__lead" style="margin-top:0;white-space:pre-line"';
    for (var n = 0; n < (conflicts || []).length; n++) {
        var d = conflicts[n];
        var ch = await ringShowChoiceDialog_({
            id: 'ring-vehicle-conflict-field',
            title: '「' + d.label + '」が両方で変更されています',
            bodyHtml: '<p ' + p + '>' + escapeHtml(
                'この端末: ' + ringVehicleConflictDisplayValue_(d.key, d.local) + '\n' +
                'サーバー: ' + ringVehicleConflictDisplayValue_(d.key, d.server) + '\n\n' +
                'どちらの値で保存しますか？') + '</p>',
            choices: [
                { id: 'local', label: 'この端末の値', primary: true },
                { id: 'server', label: 'サーバーの値' },
                { id: 'cancel', label: 'やめる' }
            ]
        });
        if (ch !== 'local' && ch !== 'server') return null;
        picks[d.key] = ch;
    }
    return picks;
}

var __ringVehicleConflictDialogOpen = false;

function ringScheduleVehicleConflictDialog_(vin) {
    if (typeof document === 'undefined' || !document.body) return;
    setTimeout(function () { ringShowVehicleConflictDialog_(vin); }, 0);
}

async function ringShowVehicleConflictDialog_(vin) {
    if (typeof document === 'undefined' || !document.body) return null;
    if (__ringVehicleConflictDialogOpen) return null;
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    var car = ringFindLocalVehicleByOwner_(vin, profile);
    if (!car || !car.vehicleConflict) return null;
    __ringVehicleConflictDialogOpen = true;
    var choice = null;
    try {
        choice = await ringShowChoiceDialog_({
            id: 'ring-vehicle-conflict',
            title: '他の端末で更新されています',
            bodyHtml: ringBuildVehicleConflictBodyHtml_(car),
            choices: [
                { id: 'server', label: 'サーバーの最新情報を使う' },
                { id: 'local', label: 'この端末の変更を反映して保存' },
                { id: 'later', label: 'あとで決める' }
            ]
        });
        if (choice === 'server') {
            var okDiscard = typeof showRingConfirm === 'function'
                ? await showRingConfirm({
                    title: 'この端末の変更を破棄しますか？',
                    message: 'サーバーの最新情報に合わせ、この端末でまだ送信していない車両情報の変更は破棄されます。',
                    okLabel: '破棄して合わせる',
                    cancelLabel: '戻る',
                    danger: true
                })
                : true;
            if (!okDiscard) {
                choice = 'later';
            } else {
                await ringResolveVehicleConflictUseServer_(vin, profile);
                if (typeof showToast === 'function') showToast('success', 'サーバーの最新情報に合わせました');
            }
        } else if (choice === 'local') {
            var res = await ringResolveVehicleConflictKeepLocal_(vin, profile);
            if (res && res.needsChoice) {
                var picks = await ringAskVehicleConflictFieldChoices_(res.conflicts);
                res = picks ? await ringResolveVehicleConflictKeepLocal_(vin, profile, picks) : null;
                if (!picks) choice = 'later';
            }
            if (choice === 'local' && typeof showToast === 'function') {
                if (res && res.success) showToast('success', '保存しました');
                else if (res && res.queued) showToast('info', '未送信です。接続後に送信します。');
                else if (!(res && res.conflict)) showToast('error', '保存できませんでした。時間をおいて再度お試しください。');
            }
        }
        if ((choice === 'server' || choice === 'local') && typeof window !== 'undefined' &&
            typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('ring:vehicle-conflict-resolved', { detail: { vin: vin, choice: choice } }));
        }
    } finally {
        __ringVehicleConflictDialogOpen = false;
        try { ringRefreshPendingSyncBanner(); } catch (eRb) { /* ignore */ }
    }
    return choice;
}

async function ringOpenSyncAttentionDialog_() {
    const profile = getCurrentProfile();
    const context = ringCaptureRequestContext_();
    if (!context.token) return;
    await ringReadDurableMaintenance_().catch(() => {});
    if (!ringRequestContextIsCurrent_(context)) return;
    const state = ringCollectSyncAttention_(profile);
    const queue = ringRetryQueueRead_().filter(item => ringRetryQueueItemMayFlush_(item, profile) &&
        ringRetryQueueReviewItem_(ringResolveQueueItemId_(item),context));
    const groups = ringRetryDuplicateGroups_(queue,profile);
    const durableItems = ringDurableMaintenanceForProfile_(profile).filter(item => ringRetryQueueReviewItem_(item.queueItemId,context));
    const durableIds = new Set(durableItems.map(item => item.queueItemId));
    const rows = queue.concat(durableItems);
    if (!rows.length && !state.vehicles.length && !state.nicknames.length) return;
    const byVehicle = new Map();
    for (const item of rows) {
        const vin = _normalize(item.payload?.vin) || '車台番号未記録';
        if (!byVehicle.has(vin)) byVehicle.set(vin,[]);
        byVehicle.get(vin).push(item);
    }
    const selected = Object.create(null);
    const selections = new Map();
    const isDurable = item => durableIds.has(ringResolveQueueItemId_(item));
    const canCompare = item => !isDurable(item) && ['save_inspection','log'].includes(item.action) &&
        !!(item.duplicateResolution?.serverLogId || item.payload?.log_id) &&
        (item.blockedError === 'DUPLICATE_NOT_SELECTED' || item.deliveryState === 'unknown' || item.correctionPending);
    const canSave = item => isDurable(item) ? !item.cancelRequestedAt && !item.blockedKind && !(item.leaseUntil > Date.now())
        : !!navigator.locks?.request && !item.correctionPending &&
          (ringRetryQueueCanSelect_(item,groups.get(ringResolveQueueItemId_(item))) ||
           ringRetryQueueItemCountsAsPending_(item,profile) && !groups.has(ringResolveQueueItemId_(item)));
    const canCancel = item => isDurable(item) ? !item.cancelRequestedAt && !!ringDurableCancellationRequest_(item)
        : !!navigator.locks?.request && ringRetryCanRequestCancellation_(item);
    const wrap = '<div class="ring-queue-review-row">';
    let body = '<p>通信異常により保存できなかった記録が残っています。内容を確認し、登録するかキャンセルするかを選択してください。</p>';
    if (groups.size) body += '<p>重複候補を保存するときは、同じ組から1件を選んでください。</p>';
    if (rows.some(item => item.blockedError === 'DUPLICATE_NOT_SELECTED')) body += '<p>別の候補が保存済みの記録は、比較して訂正するか、残った候補の登録をキャンセルできます。</p>';
    if (!navigator.locks?.request && queue.length)
        body += '<p>従来方式の一部の未送信データは、この端末で内容の確認・保存ができます。</p>';
    if (rows.some(item => canSave(item) || canCancel(item) || canCompare(item)))
        body += '<p><label><input type="checkbox" data-retry-select-all>操作できる項目をすべて選択</label></p>';
    for (const [vin, items] of byVehicle) {
        const car = ringFindLocalVehicleByOwner_(vin,profile);
        const plate = car?.number || (car?.plateSuffix ? ringFormatPlateSuffixDisplay_(car.plateSuffix) : '');
        body += '<section class="ring-queue-review-vehicle"><h3>' + escapeHtml(
            [car && ringVehicleDisplayName_(car),plate,vin].filter(Boolean).join(' / ')) + '</h3>';
        for (const item of items) {
            const id = ringResolveQueueItemId_(item), group = groups.get(id);
            const p = item.payload || {};
            selections.set(id,item);
            const title = ringDescribeRetryQueueItem_(item).split(' / 車台番号 ')[0];
            body += wrap;
            body += '<label class="ring-queue-review-select"><input type="checkbox" value="' +
                escapeHtml(id) + '"' + (canSave(item) || canCancel(item) || canCompare(item) ? '' : ' disabled') +
                '> ' + escapeHtml(title) + '</label>';
            const reason = item.cancelRequestedAt ? '取消確認待ち。確認できるまで再送しません。'
                : item.duplicateChoiceId && group
                ? (item.duplicateChoiceId === id ? '先に選択した記録です。サーバーへの保存結果を確認するため、この記録を再送できます。'
                    : '先に選択した記録の保存結果を確認するまで、この候補は送信しません。')
                : group ? '重複候補' : item.correctionPending || item.deliveryState === 'unknown'
                    ? '保存結果未確認' : item.blockedKind ? ringRetryQueueReviewLabel_(item) : '送信待ち';
            body += '<p>' + escapeHtml(reason) + '</p>';
            if (!p.createdAt && item.queuedAt) body += '<p>端末保存日時　' + escapeHtml(item.queuedAt) + '</p>';
            if (canCompare(item)) body += '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-choice="compare:'+
                escapeHtml(id)+'">保存済み記録と比較する</button>';
            if (!isDurable(item) && ringRetryRegistrationRequest_(item)) body += '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-choice="inspect:'+
                escapeHtml(id)+'">登録状態を照会</button>';
            body += '<details><summary>記録の詳細</summary><p class="ring-queue-review-detail">' + escapeHtml(ringRetryRecordSummary_(p)) + '</p>';
            const photo = p.photoUrl || p.partsPhoto;
            if (typeof photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(photo)) {
                body += '<img alt="端末に保存された添付写真" loading="lazy" class="ring-queue-review-photo" src="' + photo + '">';
            } else if (photo) body += '<p>添付情報あり</p>';
            body += '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-choice="review:' +
                escapeHtml(id) + '">予備機能：ファイルに保存</button></details></div>';
        }
        body += '</section>';
    }
    if (navigator.locks?.request) {
        for (const car of state.vehicles) body += '<p><button type="button" data-choice="vehicle:' +
            escapeHtml(car.vin) + '">車両情報の競合を確認 ' + escapeHtml(car.vin) + '</button></p>';
        for (const car of state.nicknames) body += '<p>' + escapeHtml('ニックネームの競合 ' + car.vin) +
            '　<button type="button" data-choice="nick-local:' + escapeHtml(car.vin) + '">端末の名前で保存</button>' +
            '　<button type="button" data-choice="nick-server:' + escapeHtml(car.vin) + '">サーバーの名前を使う</button></p>';
    }
    const choices = [{id:'save-selected',label:'選択した0件をサーバーへ保存',primary:true},
        {id:'cancel-selected',label:'選択した0件の登録をキャンセル'},{id:'close',label:'戻る'}];
    const choice = await ringShowChoiceDialog_({id:'ring-sync-attention',title:'未送信データの保存確認',context,bodyHtml:body,choices,
        reviewLayout:true,
        onOpen(dialog) {
            const save = dialog.querySelector('[data-choice="save-selected"]');
            const cancel = dialog.querySelector('[data-choice="cancel-selected"]');
            const all = dialog.querySelector('[data-retry-select-all]');
            const boxes = Array.from(dialog.querySelectorAll('.ring-queue-review-select input:not(:disabled)'));
            save.disabled = cancel.disabled = true;
            dialog.addEventListener('change',event => {
                if (event.target === all) for (const box of boxes) box.checked = all.checked;
                else if (!boxes.includes(event.target)) return;
                for (const box of boxes) {
                    const item = selections.get(box.value);
                    if (box.checked) selected[box.value] = {id:box.value,item:ringRetrySelectionVersion_(item),group:ringRetryGroupVersion_(groups.get(box.value))};
                    else delete selected[box.value];
                }
                const ids = Object.keys(selected);
                const count = ids.length;
                if (all) {
                    all.checked = count === boxes.length;
                    all.indeterminate = count > 0 && count < boxes.length;
                }
                const onePerGroup = ids.every(id => !(groups.get(id) || []).some(other =>
                    ringResolveQueueItemId_(other) !== id && Object.hasOwn(selected,ringResolveQueueItemId_(other))));
                const compareInstead = count === 1 && selections.get(ids[0])?.blockedError === 'DUPLICATE_NOT_SELECTED' && canCompare(selections.get(ids[0]));
                save.textContent = compareInstead ? '保存済み記録と比較する' : '選択した' + count + '件をサーバーへ保存';
                cancel.textContent = '選択した' + count + '件の登録をキャンセル';
                save.disabled = !count || (!compareInstead && (!onePerGroup || !ids.every(id => canSave(selections.get(id)))));
                cancel.disabled = !count || !ids.every(id => canCancel(selections.get(id)));
            });
        }
    });
    if (!choice || choice === 'close' || !ringRequestContextIsCurrent_(context)) return;
    const split = choice.indexOf(':');
    const ids = Object.keys(selected);
    if (choice === 'save-selected' && ids.length === 1 && selections.get(ids[0])?.blockedError === 'DUPLICATE_NOT_SELECTED')
        await ringCompareRetryRecord_(ids[0],context);
    else if (choice === 'save-selected' && ids.length) await ringRunManualRetry_({selected});
    else if (choice === 'cancel-selected' && ids.length) await ringConfirmRetryCancellation_(Object.values(selected),context);
    else if (choice.startsWith('compare:')) await ringCompareRetryRecord_(choice.slice(split+1),context);
    else if (choice.startsWith('inspect:')) await ringInspectRetryRegistration_(choice.slice(split+1),context);
    else if (choice.startsWith('review:')) await ringOpenRetryQueueItem_(choice.slice(split+1),context);
    else if (choice.startsWith('vehicle:')) await ringShowVehicleConflictDialog_(choice.slice(split+1));
    else if (/^nick-(local|server):/.test(choice)) {
        await ringResolveNicknameConflict_(choice.slice(split+1),choice.startsWith('nick-local:'),profile);
    }
    if (ringRequestContextIsCurrent_(context)) ringRefreshPendingSyncBanner();
}

if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
        flushRetryQueue({resumeStopped:true}).catch(() => {}).finally(function () {
            try { ringRefreshPendingSyncBanner(); } catch (eOn) { /* ignore */ }
        });
    });
    window.addEventListener('load', () => {
        ringObserveDurableMaintenance_();
        ringReadDurableMaintenance_().then(ringRefreshPendingSyncBanner).catch(() => {});
        if (navigator.onLine) flushRetryQueue().catch(() => {});
        try { ringRefreshPendingSyncBanner(); } catch (eB) { /* ignore */ }
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted && ringShouldAttachPendingSyncBanner()) ringRefreshPendingSyncBanner();
    });
    window.addEventListener('storage', event => {
        if (ringShouldAttachPendingSyncBanner() && (event.key === null || event.key === DB_RETRY_QUEUE ||
            event.key === RING_RETRY_ACTIVE_KEY || event.key.startsWith(RING_RETRY_INBOX_PREFIX)))
            ringRefreshPendingSyncBanner();
    });
    window.setInterval(() => {
        if (!document.hidden && navigator.onLine &&
            (getPendingRetryCount() || ringDurableMaintenanceForProfile_().some(item => item.cancelRequestedAt)))
            flushRetryQueue().catch(() => {});
    }, 30000);
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && navigator.onLine) {
                flushRetryQueue().finally(function () {
                    try { ringRefreshPendingSyncBanner(); } catch (eVis) { /* ignore */ }
                });
            }
        });
        document.addEventListener('DOMContentLoaded', () => {
            try { ringRefreshPendingSyncBanner(); } catch (eC) { /* ignore */ }
        });
    }
}

/**
 * HTMLエスケープ処理
 */
function escapeHtml(s) { return s ? String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#039;"}[c])) : ""; }

/**
 * XSS対策：innerHTML に流す前に必ずエスケープする（escapeHtml より広いセット）
 */
function safeText(value) {
    return String(value == null ? '' : value).replace(/[&<>"'`=/]/g, function (s) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
                 "'": '&#39;', '`': '&#x60;', '=': '&#x3D;', '/': '&#x2F;' }[s];
    });
}

/**
 * 整備履歴の論理削除（物理削除しない）
 */
function markLogVoided(logId, reason) {
    const profile = getCurrentProfile() || {};
    const logs = readLogsArray();
    const next = logs.map(function (log) {
        if (log.log_id !== logId) return log;
        if (log.shopId && profile.shopId && log.shopId !== profile.shopId) return log;
        return {
            ...log,
            voidedAt: new Date().toISOString(),
            voidedBy: profile.staffId || profile.loginId || profile.userId || '',
            voidReason: reason || '入力元による取消'
        };
    });
    localStorage.setItem(DB_LOGS, JSON.stringify(next));
}

/**
 * 最低表示時間付きローディングラッパー
 */
function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
async function withLoading(title, text, task) {
    showLoading(title, text);
    try {
        const results = await Promise.all([task(), delay(300)]);
        return results[0];
    } finally {
        hideLoading();
    }
}

/**
 * ボタン二重送信防止ガード
 */
async function runOnce(button, task) {
    if (!button || button.dataset.busy === '1') return;
    button.dataset.busy = '1';
    button.disabled = true;
    try {
        return await task();
    } finally {
        button.dataset.busy = '0';
        button.disabled = false;
    }
}

function ringFavoriteLocalKey_() {
    var p = getCurrentProfile();
    if (!p || !p.userId || !ringIsUserAccountProfile(p) || !ringResolveActiveAuthToken()) return '';
    return 'nappy_fav_shops_v2:' + encodeURIComponent(GAS_URL) + ':' + encodeURIComponent(p.userId);
}

function loadFavShops() {
    var key = ringFavoriteLocalKey_();
    return key ? safeJsonParse(localStorage.getItem(key), []) : [];
}

// Only rows returned by the authenticated list represent a server membership.
var ringFavoriteReadGeneration_ = 0;
async function ringRefreshFavoriteShops_() {
    var context = ringCaptureRequestContext_();
    var generation = ++ringFavoriteReadGeneration_;
    var result = await sendToGAS_Safe('owner_list_favorite_shops', {});
    if (!ringRequestContextIsCurrent_(context) || generation !== ringFavoriteReadGeneration_) throw new Error('STALE_FAVORITE_READ');
    if (!result || result.success !== true || !Array.isArray(result.favorites)) throw new Error('FAVORITES_UNAVAILABLE');
    var registered = result.favorites.filter(row => !row.vin).map(row => Object.assign({}, row, {favoriteSource:'gas'}));
    var contacts = loadFavShops().filter(row => row && row.favoriteSource !== 'gas')
        .map(function (row) {
            var id = String(row.shopId || '');
            if (!id.startsWith('FAV-LOCAL-')) id = 'FAV-LOCAL-' + ringGenerateMaintenanceLogId_();
            return Object.assign({}, row, {shopId:id, favoriteSource:'manual'});
        });
    var display = registered.concat(contacts);
    ringSaveFavShops_(display);
    return {shops:display, favorites:result.favorites};
}

// Cached contacts are display-only while offline. An auth error must never reveal a cached list.
function ringShowFavoriteReadFailure_(container, context) {
    if (!ringRequestContextIsCurrent_(context)) return;
    container.textContent = '現在の登録・閲覧許可を確認できません。通信を確認して再読み込みしてください。';
    if (navigator.onLine || !ringFavoriteLocalKey_()) return;
    var rows = loadFavShops();
    if (!rows.length) return;
    var title = document.createElement('p');
    title.textContent = 'この端末に保存された連絡先（オフライン表示）';
    var list = document.createElement('ul');
    rows.forEach(function (row) {
        var item = document.createElement('li');
        item.textContent = [row.shopName, row.tel].filter(Boolean).join('　');
        list.appendChild(item);
    });
    container.append(title, list);
}

function ringSaveFavShops_(rows) {
    var key = ringFavoriteLocalKey_();
    if (!key) throw new Error('LOGIN_REQUIRED');
    localStorage.setItem(key, JSON.stringify(rows));
}

/**
 * 日常点検の読み込み（旧キーからマイグレーション付き）
 */
function loadInspections() {
    const primary = safeJsonParse(localStorage.getItem(DB_INSPECTIONS), []);
    const legacy  = safeJsonParse(localStorage.getItem('nappy_inspections_v1'), []);
    if (legacy.length) {
        const seen = new Set(primary.map(function (x) { return x.log_id || x.logId; }));
        legacy.forEach(function (x) {
            const id = x.log_id || x.logId;
            if (!seen.has(id)) primary.push(x);
        });
        localStorage.setItem(DB_INSPECTIONS, JSON.stringify(primary));
        localStorage.removeItem('nappy_inspections_v1');
    }
    return primary;
}

/** 保存前確認用：長文を省略 */
function truncateRingConfirm(s, max) {
    if (s == null || s === '') return '';
    var t = String(s);
    if (t.length <= (max || 200)) return t;
    return t.slice(0, max || 200) + '…';
}

/** 確認モーダル1行 */
function ringConfirmRow(label, value, confidence) {
    var v = (value === undefined || value === null || String(value).trim() === '') ? '—' : String(value);
    var low = confidence === 'low';
    return '<div class="ring-save-confirm__row' + (low ? ' ring-save-confirm__row--low-conf' : '') + '">' +
        '<span class="ring-save-confirm__k">' + escapeHtml(label) +
        (low ? ' <span class="ring-ocr-review__conf">要確認</span>' : '') +
        '</span><span class="ring-save-confirm__v">' + escapeHtml(v) + '</span></div>';
}

function ringNormalizeVehicleSaveValue_(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s || s === '-' || s === '不明' || /^N\/A$/i.test(s)) return '';
    return s;
}

/**
 * 車検満了日等の ISO / 日付文字列を JST 表示用に整形（YYYY年MM月DD日）
 * @param {string} iso
 * @returns {string}
 */
function ringFormatVehicleDateJst_(iso) {
    var s = String(iso || '').trim();
    if (!s) return '---';
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
        return m[1] + '年' + m[2] + '月' + m[3] + '日';
    }
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    try {
        var parts = new Intl.DateTimeFormat('ja-JP', {
            timeZone: 'Asia/Tokyo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(d);
        var y = '', mo = '', dy = '';
        parts.forEach(function (p) {
            if (p.type === 'year') y = p.value;
            if (p.type === 'month') mo = p.value;
            if (p.type === 'day') dy = p.value;
        });
        if (y && mo && dy) return y + '年' + mo + '月' + dy + '日';
    } catch (e1) { /* fall through */ }
    return d.getFullYear() + '年' +
        String(d.getMonth() + 1).padStart(2, '0') + '月' +
        String(d.getDate()).padStart(2, '0') + '日';
}

/** ソート用: 日付 ISO プレフィックス（TZ ずれ回避） */
function ringVehicleDateSortKey_(iso) {
    var s = String(iso || '').trim();
    var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : s;
}

/** 西暦年 → 和暦表示（例: 2021 → 令和3年） */
function ringFormatWarekiYearLabel_(westernYear) {
    var y = parseInt(westernYear, 10);
    if (isNaN(y)) return String(westernYear || '');
    if (y >= 2019) return '令和' + (y - 2018) + '年';
    if (y >= 1989) return '平成' + (y - 1988) + '年';
    if (y >= 1926) return '昭和' + (y - 1925) + '年';
    return y + '年';
}

/** #firstRegMonth の 1〜12 月 option を生成 */
function ringBuildFirstRegMonthOptions_(monthSel) {
    if (!monthSel) return;
    monthSel.innerHTML = '<option value="">月</option>';
    for (var m = 1; m <= 12; m++) {
        var mm = m < 10 ? '0' + m : String(m);
        var opt = document.createElement('option');
        opt.value = mm;
        opt.textContent = m + '月';
        monthSel.appendChild(opt);
    }
}

/** #firstRegEraYear の昭和〜令和 option（value=西暦年）を生成 */
function ringBuildFirstRegEraYearOptions_(eraYearSel) {
    if (!eraYearSel) return;
    var nowYear = new Date().getFullYear();
    var startYear = 1926;
    eraYearSel.innerHTML = '<option value="">年</option>';
    for (var y = nowYear; y >= startYear; y--) {
        var opt = document.createElement('option');
        opt.value = String(y);
        opt.textContent = ringFormatWarekiYearLabel_(y);
        eraYearSel.appendChild(opt);
    }
}

/** YYYY-MM を年・月セレクトへ反映（change イベントは発火しない） */
function ringSyncFirstRegHiddenToSelects_(hidden, eraYearSel, monthSel) {
    if (!hidden || !eraYearSel || !monthSel) return;
    var raw = String(hidden.value || '').trim().replace(/\//g, '-');
    var m = raw.match(/^(\d{4})-(\d{1,2})$/);
    if (m) {
        eraYearSel.value = m[1];
        var mo = parseInt(m[2], 10);
        monthSel.value = mo >= 1 && mo <= 12 ? (mo < 10 ? '0' + mo : String(mo)) : '';
    } else {
        eraYearSel.value = '';
        monthSel.value = '';
    }
}

/** 年・月セレクト → #inFirstReg(hidden) へ YYYY-MM 同期 */
function ringSyncFirstRegSelectsToHidden_(hidden, eraYearSel, monthSel) {
    if (!hidden || !eraYearSel || !monthSel) return;
    var protoVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    var y = eraYearSel.value;
    var mo = monthSel.value;
    var next = (y && mo) ? (y + '-' + mo) : '';
    if (protoVal.get.call(hidden) === next) return;
    protoVal.set.call(hidden, next);
    hidden.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * 初度登録年月: 和暦セレクト + hidden(#inFirstReg) プロキシ初期化
 * @param {string=} hiddenId
 */
function ringInitFirstRegWareki_(hiddenId) {
    hiddenId = hiddenId || 'inFirstReg';
    var hidden = document.getElementById(hiddenId);
    var eraYearSel = document.getElementById('firstRegEraYear');
    var monthSel = document.getElementById('firstRegMonth');
    if (!hidden || !eraYearSel || !monthSel || hidden.dataset.warekiInit === '1') return;

    ringBuildFirstRegEraYearOptions_(eraYearSel);
    ringBuildFirstRegMonthOptions_(monthSel);

    eraYearSel.addEventListener('change', function () {
        ringSyncFirstRegSelectsToHidden_(hidden, eraYearSel, monthSel);
    });
    monthSel.addEventListener('change', function () {
        ringSyncFirstRegSelectsToHidden_(hidden, eraYearSel, monthSel);
    });

    var protoVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(hidden, 'value', {
        get: function () { return protoVal.get.call(this); },
        set: function (v) {
            protoVal.set.call(this, v);
            ringSyncFirstRegHiddenToSelects_(hidden, eraYearSel, monthSel);
        },
        configurable: true
    });

    ringSyncFirstRegHiddenToSelects_(hidden, eraYearSel, monthSel);
    hidden.dataset.warekiInit = '1';
}

/** OCR 等から #inFirstReg へプログラム反映する際の公開 API */
function ringSetFirstRegValue_(value) {
    var hidden = document.getElementById('inFirstReg');
    if (!hidden) return;
    if (hidden.dataset.warekiInit !== '1') ringInitFirstRegWareki_('inFirstReg');
    hidden.value = value == null ? '' : String(value);
}

/**
 * 保存完了のフルスクリーン演出（成功／オフラインキュー）
 * @param {{ variant?: 'success'|'queued'|'warning', message?: string, durationMs?: number, onDone?: () => void }} opts
 */
function showRingSavedSplash(opts) {
    opts = opts || {};
    var variant = 'success';
    if (opts.variant === 'queued') variant = 'queued';
    else if (opts.variant === 'warning') variant = 'warning';
    var msg = opts.message;
    if (!msg) {
        if (variant === 'queued') msg = '未送信です。接続後に送信します。';
        else if (variant === 'warning') msg = '要確認です';
        else msg = '保存しました';
    }
    var durationMs = opts.durationMs != null ? opts.durationMs : 1400;
    var old = document.getElementById('ring-saved-splash');
    if (old) old.remove();
    var orbMark = variant === 'warning' ? '!' : (variant === 'queued' ? '⏳' : '✓');
    var html = '<div class="ring-saved-splash ring-saved-splash--' + variant + '" id="ring-saved-splash">' +
        '<div class="ring-saved-splash__orb" aria-hidden="true">' + orbMark + '</div>' +
        '<div class="ring-saved-splash__msg">' + escapeHtml(msg) + '</div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    try {
        if (navigator.vibrate) navigator.vibrate(80);
    } catch (e) { /* ignore */ }
    var el = document.getElementById('ring-saved-splash');
    setTimeout(function () {
        if (el && el.parentNode) el.remove();
        if (typeof opts.onDone === 'function') opts.onDone();
    }, durationMs);
}

function ringAttachVisualViewportCard(cardEl, syncFn) {
    if (!cardEl || typeof syncFn !== 'function') return function () {};
    var vv = window.visualViewport;
    syncFn();
    if (!vv) return function () {};
    vv.addEventListener('resize', syncFn);
    vv.addEventListener('scroll', syncFn);
    return function () {
        vv.removeEventListener('resize', syncFn);
        vv.removeEventListener('scroll', syncFn);
    };
}

/**
 * 整備入力・車両登録など共通：保存前確認オーバーレイ
 * @param {{ title?: string, lead?: string|null, bodyHtml: string, confirmLabel?: string, onConfirm: () => void, onCancel?: () => void }} opts
 *        lead: 空文字ならリード文を出さない。未指定時は保存前確認のデフォルト文。
 */
function showRingSaveConfirm(opts) {
    var id = 'ring-save-confirm';
    var old = document.getElementById(id);
    if (old) old.remove();
    var title = opts.title || '保存前の確認';
    var confirmLabel = opts.confirmLabel || 'この内容で登録する';
    var leadBlock = '';
    if (opts.lead !== '') {
        var leadText = (opts.lead !== undefined && opts.lead !== null)
            ? opts.lead
            : (typeof ringGetPreSaveLeadText === 'function' ? ringGetPreSaveLeadText() : '個人情報・金額など誤りがないかご確認ください。問題なければ登録してください。');
        leadBlock = '<p class="ring-save-confirm__lead">' + escapeHtml(leadText) + '</p>';
    }
    var piiBlock = opts.piiWarningHtml ? ('<div class="ring-save-confirm__pii-warn">' + opts.piiWarningHtml + '</div>') : '';
    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card">' +
        '<div class="ring-save-confirm__title">' + escapeHtml(title) + '</div>' +
        piiBlock +
        leadBlock +
        '<div class="ring-save-confirm__body">' + opts.bodyHtml + '</div>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-ring-action="cancel">戻って修正</button>' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-ring-action="confirm">' + escapeHtml(confirmLabel) + '</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var el = document.getElementById(id);
    var card = el.querySelector('.ring-save-confirm__card');
    function syncCardMaxHeight() {
        if (!card) return;
        var vv = window.visualViewport;
        var h = vv ? vv.height : window.innerHeight;
        var reserve = 48;
        var mx = Math.max(160, Math.min(h * 0.8, h - reserve));
        card.style.maxHeight = mx + 'px';
    }
    var detachVv = ringAttachVisualViewportCard(card, syncCardMaxHeight);
    function close() {
        detachVv();
        if (el && el.parentNode) el.remove();
    }
    el.querySelector('[data-ring-action="cancel"]').onclick = function () { close(); if (opts.onCancel) opts.onCancel(); };
    el.querySelector('[data-ring-action="confirm"]').onclick = function () { close(); opts.onConfirm(); };
    el.querySelector('.ring-save-confirm__backdrop').onclick = function () { close(); if (opts.onCancel) opts.onCancel(); };
}

/**
 * 汎用確認（confirm 代替）。Promise で true / false を返す。
 * @param {{ title?: string, message: string, okLabel?: string, cancelLabel?: string, danger?: boolean }} opts
 */
function showRingConfirm(opts) {
    return new Promise(function (resolve) {
        var id = 'ring-generic-confirm';
        var prev = document.getElementById(id);
        if (prev) prev.remove();
        var title = opts.title || '確認';
        var okLabel = opts.okLabel || 'OK';
        var cancelLabel = opts.cancelLabel || 'キャンセル';
        var okClass = opts.danger
            ? 'ring-save-confirm__btn ring-save-confirm__btn--danger'
            : 'ring-save-confirm__btn ring-save-confirm__btn--primary';
        var html = '<div class="ring-save-confirm" id="' + id + '">' +
            '<div class="ring-save-confirm__backdrop"></div>' +
            '<div class="ring-save-confirm__card">' +
            '<div class="ring-save-confirm__title">' + escapeHtml(title) + '</div>' +
            '<p class="ring-save-confirm__lead" style="margin-top:0;white-space:pre-line">' + escapeHtml(opts.message || '') + '</p>' +
            '<div class="ring-save-confirm__actions">' +
            '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-rc="cancel">' + escapeHtml(cancelLabel) + '</button>' +
            '<button type="button" class="' + okClass + '" data-rc="ok">' + escapeHtml(okLabel) + '</button>' +
            '</div></div></div>';
        document.body.insertAdjacentHTML('beforeend', html);
        var el = document.getElementById(id);
        var card = el.querySelector('.ring-save-confirm__card');
        function syncCardMaxHeight() {
            if (!card) return;
            var vv = window.visualViewport;
            var h = vv ? vv.height : window.innerHeight;
            var reserve = 48;
            card.style.maxHeight = Math.max(160, Math.min(h * 0.8, h - reserve)) + 'px';
        }
        var detachVv = ringAttachVisualViewportCard(card, syncCardMaxHeight);
        function finish(val) {
            detachVv();
            if (el && el.parentNode) el.remove();
            resolve(val);
        }
        el.querySelector('[data-rc="cancel"]').onclick = function () { finish(false); };
        el.querySelector('[data-rc="ok"]').onclick = function () { finish(true); };
        el.querySelector('.ring-save-confirm__backdrop').onclick = function () { finish(false); };
    });
}

/**
 * OCR 用：画像を JPEG 化して長辺 maxSide 以下にし、base64（プレフィックスなし）を返す
 */
function fileToVisionBase64(file, maxSide) {
    maxSide = maxSide || 2400;
    return new Promise(function (resolve, reject) {
        function fallbackRead() {
            var r = new FileReader();
            r.onload = function () {
                var s = String(r.result || '');
                var i = s.indexOf('base64,');
                resolve(i >= 0 ? s.slice(i + 7) : '');
            };
            r.onerror = function () { reject(new Error('read_fail')); };
            r.readAsDataURL(file);
        }
        if (typeof createImageBitmap === 'function' && typeof document !== 'undefined') {
            createImageBitmap(file).then(function (bmp) {
                try {
                    var w = bmp.width;
                    var h = bmp.height;
                    var tw = w;
                    var th = h;
                    if (Math.max(w, h) > maxSide) {
                        var sc = maxSide / Math.max(w, h);
                        tw = Math.round(w * sc);
                        th = Math.round(h * sc);
                    }
                    var c = document.createElement('canvas');
                    c.width = tw;
                    c.height = th;
                    c.getContext('2d').drawImage(bmp, 0, 0, tw, th);
                    bmp.close();
                    var dataUrl = c.toDataURL('image/jpeg', 0.85);
                    resolve((dataUrl.split(',')[1] || ''));
                } catch (e) {
                    try { bmp.close(); } catch (x) { /* ignore */ }
                    fallbackRead();
                }
            }).catch(function () { fallbackRead(); });
        } else {
            fallbackRead();
        }
    });
}

/**
 * 単枚 OCR の GAS 送信コア（リサイズ → 認証 → ocr_vin）
 * @param {File|Blob} file
 * @param {string=} fileName
 */
async function ringOcrVinRequest_(file, fileName, opts) {
    opts = opts || {};
    fileName = fileName || (file && file.name) || 'image';
    var b64;
    try {
        b64 = await fileToVisionBase64(file, 2400);
    } catch (e) {
        ringReportOcrAbort_('image_encode', e, { payload: { fileName: fileName }, toast: false });
        throw e;
    }
    if (!b64) {
        var emptyErr = new Error('IMAGE_ENCODE_EMPTY');
        ringReportOcrAbort_('image_encode', emptyErr, { payload: { fileName: fileName }, toast: false });
        throw emptyErr;
    }
    try {
        await ringEnsureAuthForOcr();
        var payload = { imageBase64: b64 };
        if (opts.documentType) payload.documentType = opts.documentType;
        return await sendToGAS_Safe('ocr_vin', payload);
    } finally {
        b64 = null;
    }
}

var RING_OCR_FAIL_KEY = 'ring_ocr_consecutive_failures';

function resetOcrFailureCount() {
    try { sessionStorage.removeItem(RING_OCR_FAIL_KEY); } catch (e) { /* ignore */ }
}

function incrementOcrFailureCount() {
    try {
        var n = parseInt(sessionStorage.getItem(RING_OCR_FAIL_KEY) || '0', 10) + 1;
        sessionStorage.setItem(RING_OCR_FAIL_KEY, String(n));
        return n;
    } catch (e) {
        return 1;
    }
}

var __ringOcrOverlayInterval = null;

/** OCR 実行ごとに増える。キャンセル・新規開始で古い応答を無効化 */
function ringOcrBeginSession_() {
    if (typeof window === 'undefined') return 0;
    window.__ringOcrSessionSeq = (window.__ringOcrSessionSeq || 0) + 1;
    window.__ringOcrActiveSession = window.__ringOcrSessionSeq;
    window.__ringOcrCancelled = false;
    window.__ringOcrCancelledSessionId = 0;
    window.__ringOcrContext = {
        token: typeof ringResolveActiveAuthToken === 'function' ? ringResolveActiveAuthToken() : null,
        mode: typeof ringGetActiveMode === 'function' ? ringGetActiveMode() : null,
        url: typeof GAS_URL !== 'undefined' ? GAS_URL : null
    };
    return window.__ringOcrActiveSession;
}

function ringOcrCancelSession_(sessionId) {
    if (typeof window === 'undefined') return;
    if (sessionId && sessionId !== window.__ringOcrActiveSession) return;
    window.__ringOcrCancelled = true;
    if (window.__ringOcrActiveSession) {
        window.__ringOcrCancelledSessionId = window.__ringOcrActiveSession;
    }
    window.__ringShakenOcrBusy = false;
    var cleanup = window.__ringOcrCancelCleanup;
    if (cleanup && cleanup.sessionId === window.__ringOcrActiveSession) cleanup.run();
}

/**
 * @param {number} [sessionId]
 * @returns {boolean}
 */
function ringOcrShouldConsumeResult_(sessionId) {
    if (typeof window === 'undefined') return true;
    if (sessionId && window.__ringOcrCancelledSessionId === sessionId) return false;
    if (sessionId && window.__ringOcrActiveSession && sessionId !== window.__ringOcrActiveSession) return false;
    var ctx = window.__ringOcrContext;
    if (sessionId && ctx) {
        if (ctx.token != null && ctx.token !== ringResolveActiveAuthToken()) return false;
        if (ctx.mode != null && ctx.mode !== ringGetActiveMode()) return false;
        if (ctx.url != null && ctx.url !== GAS_URL) return false;
    }
    return !window.__ringOcrCancelled;
}

function hideOcrAnalyzingOverlay(sessionId) {
    if (sessionId && window.__ringOcrOverlaySessionId !== sessionId) return;
    if (__ringOcrOverlayInterval) {
        clearInterval(__ringOcrOverlayInterval);
        __ringOcrOverlayInterval = null;
    }
    var el = document.getElementById('ring-ocr-overlay');
    if (el) {
        el.classList.remove('show');
        el.remove();
    }
}

/**
 * OCR 待機：プレビュー・段階メッセージ・キャンセル（解析 fetch は打ち切れないため結果だけ無視）
 * @param {{ previewDataUrl?: string, messages?: string[], title?: string }} opts
 */
function showOcrAnalyzingOverlay(opts) {
    opts = opts || {};
    hideOcrAnalyzingOverlay();
    var sessionId = opts.sessionId;
    if (!sessionId && typeof ringOcrBeginSession_ === 'function') {
        sessionId = ringOcrBeginSession_();
    } else if (!sessionId && typeof window !== 'undefined') {
        window.__ringOcrCancelled = false;
    }
    window.__ringOcrOverlaySessionId = sessionId;
    var messages = opts.messages || ['画像を読み込み中…', '読み取り中…', '内容を確認中…'];
    var title = opts.title || '読み取り中';
    var html = '<div class="ring-ocr-overlay show" id="ring-ocr-overlay">' +
        '<div class="loading-arrows" aria-hidden="true">' +
        '<div class="loading-arrow arrow-blue"></div>' +
        '<div class="loading-arrow arrow-red"></div>' +
        '<div class="loading-arrow arrow-yellow"></div>' +
        '</div>' +
        '<div class="ring-ocr-overlay__title">' + escapeHtml(title) + '</div>' +
        '<div class="ring-ocr-overlay__sub" id="ring-ocr-overlay-sub">' + escapeHtml(messages[0]) + '</div>' +
        '<button type="button" class="ring-ocr-overlay__cancel" id="ring-ocr-overlay-cancel">キャンセル（手入力へ）</button>' +
        '</div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var rootEl = document.getElementById('ring-ocr-overlay');
    if (opts.previewDataUrl && rootEl) {
        var pv = document.createElement('img');
        pv.className = 'ring-ocr-overlay__preview';
        pv.alt = '';
        pv.src = opts.previewDataUrl;
        rootEl.insertBefore(pv, rootEl.firstChild);
    }
    var subEl = document.getElementById('ring-ocr-overlay-sub');
    var i = 0;
    __ringOcrOverlayInterval = setInterval(function () {
        i += 1;
        if (subEl) subEl.textContent = messages[i % messages.length];
    }, 850);
    var cancelBtn = document.getElementById('ring-ocr-overlay-cancel');
    if (cancelBtn) {
        cancelBtn.onclick = function () {
            if (typeof ringOcrCancelSession_ === 'function') ringOcrCancelSession_(sessionId);
            else if (typeof window !== 'undefined') window.__ringOcrCancelled = true;
            hideOcrAnalyzingOverlay(sessionId);
        };
    }
    return sessionId || 0;
}

function wasOcrAnalyzingCancelled() {
    return !!(typeof window !== 'undefined' && window.__ringOcrCancelled);
}

window.RING_OCR_SESSION_API_VERSION = 2;
window.ringOcrBeginSession_ = ringOcrBeginSession_;
window.ringOcrCancelSession_ = ringOcrCancelSession_;
window.ringOcrShouldConsumeResult_ = ringOcrShouldConsumeResult_;

/**
 * OCR 複数項目：チェックされたキーだけ applyFn に渡す（デモ全項目向け）
 * @param {Record<string, *>} res
 * @param {{ key: string, label: string, getCurrent?: () => string }[]} descriptors
 * @param {(picked: Record<string, *>) => void} onApply
 */
function showOcrApplyConfirm(res, descriptors, onApply) {
    if (!res || !res.vin) return;
    var descByKey = {};
    (descriptors || []).forEach(function (d) {
        if (d && d.key) descByKey[d.key] = d;
    });
    var order = ['vin', 'vehicleName', 'shaken', 'firstRegistration', 'mileage', 'parts', 'model', 'engine', 'class', 'typeDesignation'];
    var keysToShow = [];
    order.forEach(function (k) {
        if (!descByKey[k]) return;
        if (k === 'vin') {
            keysToShow.push(k);
            return;
        }
        var v = res[k];
        if (v != null && String(v).trim() !== '') keysToShow.push(k);
    });
    if (keysToShow.length === 0) {
        if (typeof onApply === 'function') onApply({});
        return;
    }
    var rowsHtml = keysToShow.map(function (k) {
        var d = descByKey[k];
        var ocrVal = String(res[k] == null ? '' : res[k]);
        var cur = typeof d.getCurrent === 'function' ? String(d.getCurrent() || '').trim() : '';
        var overwrite = cur !== '' && cur !== String(ocrVal).trim();
        var chkId = 'ring-ocr-chk-' + k;
        return '<div class="ring-ocr-apply__row' + (overwrite ? ' ring-ocr-apply__row--warn' : '') + '">' +
            '<label class="ring-ocr-apply__chkwrap" for="' + chkId + '">' +
            '<input type="checkbox" id="' + chkId + '" class="ring-ocr-apply__chk" checked data-key="' + escapeHtml(k) + '">' +
            '<span>' + escapeHtml(d.label || k) + '</span></label>' +
            '<div class="ring-ocr-apply__vals">' +
            '<div><span class="ring-ocr-apply__sub">読み取り</span> <span class="ring-ocr-apply__ocr">' + escapeHtml(ocrVal) + '</span></div>' +
            '<div><span class="ring-ocr-apply__sub">現在の入力</span> <span class="ring-ocr-apply__cur">' + escapeHtml(cur || '—') + '</span></div>' +
            (overwrite ? '<div class="ring-ocr-apply__warn">上書きします</div>' : '') +
            '</div></div>';
    }).join('');

    var id = 'ring-ocr-apply';
    var old = document.getElementById(id);
    if (old) old.remove();
    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card">' +
        '<div class="ring-save-confirm__title">読み取り結果の確認</div>' +
        '<p class="ring-save-confirm__lead">反映する項目だけチェックを付けたままにしてください。チェックを外した項目は入力欄を変更しません。</p>' +
        '<div class="ring-save-confirm__body ring-ocr-apply__body">' + rowsHtml + '</div>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-act="cancel">キャンセル</button>' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-act="apply">選択した項目を反映</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var el = document.getElementById(id);
    var card = el.querySelector('.ring-save-confirm__card');
    function syncCardMaxHeight() {
        if (!card) return;
        var vv = window.visualViewport;
        var h = vv ? vv.height : window.innerHeight;
        var reserve = 48;
        card.style.maxHeight = Math.max(160, Math.min(h * 0.8, h - reserve)) + 'px';
    }
    var detachVv = ringAttachVisualViewportCard(card, syncCardMaxHeight);
    function close() {
        detachVv();
        if (el && el.parentNode) el.remove();
    }
    el.querySelector('[data-act="cancel"]').onclick = function () { close(); };
    el.querySelector('.ring-save-confirm__backdrop').onclick = function () { close(); };
    el.querySelector('[data-act="apply"]').onclick = function () {
        var out = {};
        el.querySelectorAll('.ring-ocr-apply__chk:checked').forEach(function (c) {
            var key = c.getAttribute('data-key');
            if (key && Object.prototype.hasOwnProperty.call(res, key)) out[key] = res[key];
        });
        close();
        if (typeof onApply === 'function') onApply(out);
    };
}

function ringCorrectVinOcrMisread_(vin) {
    if (!vin) return '';
    return String(vin).toUpperCase().replace(/I/g, '1').replace(/O/g, '0').replace(/Q/g, '0');
}

/** 整備区分プルダウン選択肢（入力画面共通） */
var RING_WORK_TITLE_OPTIONS = [
    { value: '', label: '選択してください', placeholder: true },
    { value: '車検', label: '車検' },
    { value: '法定点検', label: '法定点検' },
    { value: '一般整備・故障修理', label: '一般整備・故障修理' },
    { value: '鈑金・塗装', label: '鈑金・塗装' },
    { value: 'その他', label: 'その他' }
];

function ringAutoGrowTextarea_(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.overflowY = 'hidden';
    el.style.resize = 'none';
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
}

/** 値をプログラムからセットした直後など、レイアウト確定後に高さを再計算 */
function ringAutoGrowTextareaSoon_(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    ringAutoGrowTextarea_(el);
    requestAnimationFrame(function () {
        ringAutoGrowTextarea_(el);
        requestAnimationFrame(function () { ringAutoGrowTextarea_(el); });
    });
}

function ringInitAutoGrowTextareas(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var list = scope.querySelectorAll
        ? scope.querySelectorAll('textarea.ring-auto-grow, textarea.ring-ocr-review__input')
        : [];
    list.forEach(function (ta) {
        ringAutoGrowTextareaSoon_(ta);
        if (ta.__ringAutoGrowBound) return;
        ta.__ringAutoGrowBound = true;
        ta.addEventListener('input', function () { ringAutoGrowTextarea_(ta); });
    });
}

/** iOS Safari: テキストエリア focus 時の画面ジャンプ軽減（visualViewport 非依存） */
function ringInitIosTextareaKeyboardFix_(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var list = scope.querySelectorAll ? scope.querySelectorAll('textarea') : [];
    list.forEach(function (ta) {
        if (ta.__ringIosKbdFixBound) return;
        ta.__ringIosKbdFixBound = true;
        ta.addEventListener('focus', function () {
            document.body.classList.add('ring-ios-kbd-open');
            setTimeout(function () {
                try {
                    ta.scrollIntoView({ block: 'center', behavior: 'smooth' });
                } catch (e) {
                    try { ta.scrollIntoView(true); } catch (e2) { /* ignore */ }
                }
            }, 320);
        });
        ta.addEventListener('blur', function () {
            document.body.classList.remove('ring-ios-kbd-open');
        });
    });
}

function ringInitWorkTitleSelect(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    RING_WORK_TITLE_OPTIONS.forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.placeholder) {
            o.disabled = true;
            o.selected = true;
        }
        selectEl.appendChild(o);
    });
    selectEl.required = true;
}

function ringSetWorkTitleSelectValue(selectEl, savedTitle) {
    if (!selectEl) return;
    ringInitWorkTitleSelect(selectEl);
    var val = String(savedTitle || '').trim();
    if (!val) return;
    var found = false;
    var i;
    for (i = 0; i < selectEl.options.length; i++) {
        if (selectEl.options[i].value === val) {
            found = true;
            break;
        }
    }
    if (found) {
        selectEl.value = val;
        return;
    }
    var orphan = document.createElement('option');
    orphan.value = val;
    orphan.textContent = val + '（旧データ）';
    selectEl.appendChild(orphan);
    selectEl.value = val;
}

function ringValidateWorkTitleSelect(selectEl, errElId) {
    var el = selectEl || document.getElementById('inTitle');
    if (!el) return true;
    var ok = String(el.value || '').trim() !== '';
    var err = document.getElementById(errElId || 'errTitle');
    if (err) err.style.display = ok ? 'none' : 'block';
    return ok;
}

/** 整備区分が「車検」かどうか */
function ringIsShakenWorkTitle_(titleVal) {
    return String(titleVal || '').trim() === '車検';
}

/** 整備区分に応じて車検満了日ブロックの表示・必須を切り替え */
function ringSyncShakenExpiryBlock_() {
    var block = document.getElementById('shakenExpiryBlock');
    if (!block) return;
    var titleEl = document.getElementById('inTitle');
    var isShaken = ringIsShakenWorkTitle_(titleEl ? titleEl.value : '');
    block.style.display = isShaken ? '' : 'none';
    var labelEl = block.querySelector('.shaken-expiry-label');
    if (labelEl) labelEl.textContent = isShaken ? '車検満了日 ※必須' : '車検満了日';
    ['expiryYear', 'expiryMonth', 'expiryDay'].forEach(function (id) {
        var sel = document.getElementById(id);
        if (!sel) return;
        if (isShaken) sel.setAttribute('required', 'required');
        else sel.removeAttribute('required');
    });
    if (!isShaken) {
        var errSh = document.getElementById('errShaken');
        if (errSh) errSh.style.display = 'none';
        if (typeof ringCarAddMarkDateFieldsError === 'function') ringCarAddMarkDateFieldsError('expiry', false);
    }
}

/** 整備区分が車検のときのみ車検満了日を必須チェック */
function ringValidateShakenExpiryIfRequired_() {
    var titleEl = document.getElementById('inTitle');
    if (!ringIsShakenWorkTitle_(titleEl ? titleEl.value : '')) return true;
    if (typeof ringCarAddSyncAllDateHidden === 'function') ringCarAddSyncAllDateHidden();
    var shaken = String((document.getElementById('inExpiry') || {}).value || '').trim();
    var ok = !!shaken;
    var errSh = document.getElementById('errShaken');
    if (errSh) errSh.style.display = ok ? 'none' : 'block';
    if (typeof ringCarAddMarkDateFieldsError === 'function') ringCarAddMarkDateFieldsError('expiry', !ok);
    return ok;
}

/**
 * VIN からサーバー上の車両基本情報を取得してフォームへ反映（読み取り専用 API）
 * @returns {Promise<{found: boolean, vehicle?: object, applied?: boolean}>}
 */
async function ringFetchAndApplyVehicleInfoByVin_(rawVin, opts) {
    opts = opts || {};
    var vin = typeof ringFormatVinDisplayValue_ === 'function'
        ? ringFormatVinDisplayValue_(rawVin)
        : String(rawVin || '').trim().toUpperCase();
    if (!vin) return { found: false };

    try {
        var json = await sendToGAS_Safe('get_vehicle_info', { vin: vin });
        if (!json || json.found !== true) return { found: false };

        var v = json.vehicle || {};
        var applied = false;

        function setField(id, val) {
            if (val == null || String(val).trim() === '') return;
            var el = document.getElementById(id);
            if (!el || el.readOnly) return;
            el.value = String(val).trim();
            applied = true;
        }

        setField('inModel', v.vehicleModel || v.model);
        setField('inEngine', v.engine);
        setField('inClass', v.classification);
        setField('inTypeDesig', v.typeDesignation);

        if (v.nextShaken) {
            var expiryEl = document.getElementById('inExpiry');
            if (expiryEl && !String(expiryEl.value || '').trim() && typeof ringCarAddSetExpiryFromIso === 'function') {
                ringCarAddSetExpiryFromIso(v.nextShaken);
                applied = true;
            }
        }

        if (applied && opts.toast !== false && typeof showToast === 'function') {
            showToast('success', '過去の登録データを反映しました');
        }
        if (typeof opts.onApplied === 'function') opts.onApplied(v, applied);
        return { found: true, vehicle: v, applied: applied };
    } catch (e) {
        return { found: false };
    }
}

window.ringIsShakenWorkTitle_ = ringIsShakenWorkTitle_;
window.ringSyncShakenExpiryBlock_ = ringSyncShakenExpiryBlock_;
window.ringValidateShakenExpiryIfRequired_ = ringValidateShakenExpiryIfRequired_;
window.ringFetchAndApplyVehicleInfoByVin_ = ringFetchAndApplyVehicleInfoByVin_;

function ringHasOcrResult_(res) {
    if (!res || typeof res !== 'object') return false;
    if (res.partial === true) return true;
    var keys = ['vin', 'vehicleName', 'mileage', 'shaken', 'firstRegistration', 'model', 'engine', 'class', 'typeDesignation', 'parts', 'memo'];
    var i;
    for (i = 0; i < keys.length; i++) {
        var v = res[keys[i]];
        if (v != null && String(v).trim() !== '') return true;
    }
    if (res.fields && typeof res.fields === 'object') {
        var f = res.fields;
        if (f.mileage != null && !isNaN(f.mileage)) return true;
        if (f.shaken) return true;
        if (f.model || f.engine || f.class || f.typeDesignation) return true;
        if (f.vehicleName || f.firstRegistration) return true;
        if (f.parts && f.parts.length) return true;
    }
    return false;
}

function ringNormalizeOcrResultPayload_(res) {
    if (!res) return {};
    if (res.fields && typeof res.fields === 'object' && !res.vin && !res.mileage) {
        var flat = {};
        if (res.fields.mileage != null) flat.mileage = res.fields.mileage;
        if (res.fields.shaken) flat.shaken = res.fields.shaken;
        if (res.fields.model) flat.model = res.fields.model;
        if (res.fields.engine) flat.engine = res.fields.engine;
        if (res.fields.class) flat.class = res.fields.class;
        if (res.fields.typeDesignation) flat.typeDesignation = res.fields.typeDesignation;
        if (res.fields.vehicleName) flat.vehicleName = res.fields.vehicleName;
        if (res.fields.firstRegistration) flat.firstRegistration = res.fields.firstRegistration;
        if (res.fields.parts && res.fields.parts.length) flat.parts = res.fields.parts.join('\n');
        if (res.partial) flat.partial = true;
        return flat;
    }
    var out = {};
    Object.keys(res).forEach(function (k) {
        if (k === 'fields') return;
        out[k] = res[k];
    });
    if (out.vin) out.vin = ringCorrectVinOcrMisread_(String(out.vin).replace(/\s+/g, ''));
    if (res.partial === true) out.partial = true;
    if (res.ocrStatus) out.ocrStatus = res.ocrStatus;
    return out;
}

function ringBuildOcrConfirmBodyHtml_(payload) {
    var html = '';
    var conf = payload._confidence || {};
    var vinNotice = '<p class="ring-vin-input-notice" style="font-size:11px;color:var(--muted,#64748b);font-weight:700;margin:4px 0 10px;line-height:1.55;">※車台番号（VIN）は車検証・記録事項の「車台番号」を入力してください。<br>左下の「車両ID」ではありません。</p>';
    function row(label, key) {
        if (payload[key] == null || String(payload[key]).trim() === '') return;
        html += ringConfirmRow(label, payload[key], conf[key]);
    }
    row('車名', 'vehicleName');
    row('車台番号 (VIN)', 'vin');
    html += vinNotice;
    row('車検満了日', 'shaken');
    row('初度登録年月', 'firstRegistration');
    row('走行距離(km)', 'mileage');
    row('型式', 'model');
    row('原動機型式', 'engine');
    row('類別区分', 'class');
    row('型式指定', 'typeDesignation');
    if (payload.parts) html += ringConfirmRow('部品', payload.parts, conf.parts);
    return html || ringConfirmRow('読取項目', '（内容をご確認ください）');
}

/**
 * 画面別 OCR オートフィル
 * @param {'factory'|'dealer'|'car'} scope
 */
function ringApplyOcrToForm(scope, payload, opts) {
    opts = opts || {};
    if (!payload) return;
    payload = ringNormalizeOcrResultPayload_(payload);
    var vinEl, ro;
    if (payload.vin) {
        vinEl = document.getElementById('inVin');
        if (vinEl) {
            ro = vinEl.readOnly;
            if (!ro) vinEl.value = String(payload.vin).toUpperCase();
        }
    }
    if (scope === 'car') {
        if (payload.vehicleName) { var vn = document.getElementById('inVehicleName'); if (vn) vn.value = payload.vehicleName; }
        if (payload.shaken) {
            if (typeof ringCarAddSetExpiryFromIso === 'function') ringCarAddSetExpiryFromIso(payload.shaken);
            else { var ex = document.getElementById('inExpiry'); if (ex) ex.value = payload.shaken; }
        }
        if (payload.firstRegistration) {
            if (typeof ringCarAddSetFirstRegFromIso === 'function') ringCarAddSetFirstRegFromIso(payload.firstRegistration);
            else if (typeof ringSetFirstRegValue_ === 'function') ringSetFirstRegValue_(payload.firstRegistration);
            else { var fr = document.getElementById('inFirstReg'); if (fr) fr.value = payload.firstRegistration; }
        }
        if (payload.model) { var mo = document.getElementById('inModel'); if (mo) mo.value = payload.model; }
        if (payload.engine) { var en = document.getElementById('inEngine'); if (en) en.value = payload.engine; }
        if (payload.class) { var ca = document.getElementById('inCategory'); if (ca) ca.value = payload.class; }
        if (payload.typeDesignation) { var td = document.getElementById('inTypeDesig'); if (td) td.value = payload.typeDesignation; }
        var det = document.querySelector('.card details');
        if (det && (payload.model || payload.engine || payload.class || payload.typeDesignation || payload.vehicleName)) det.open = true;
        if (typeof opts.onAfter === 'function') opts.onAfter(payload);
    } else {
        if (payload.mileage != null) { var mi = document.getElementById('inMileage'); if (mi) mi.value = payload.mileage; }
        if (payload.shaken) {
            if (typeof ringCarAddSetExpiryFromIso === 'function' && document.getElementById('inExpiry')) {
                ringCarAddSetExpiryFromIso(payload.shaken);
            } else {
                var sh = document.getElementById('inShaken'); if (sh) sh.value = payload.shaken;
            }
        }
        if (payload.model) { var mo2 = document.getElementById('inModel'); if (mo2) mo2.value = payload.model; }
        if (payload.engine) { var en2 = document.getElementById('inEngine'); if (en2) en2.value = payload.engine; }
        if (payload.class) { var cl = document.getElementById('inClass'); if (cl) cl.value = payload.class; }
        if (payload.typeDesignation) { var td2 = document.getElementById('inTypeDesig'); if (td2) td2.value = payload.typeDesignation; }
        if (scope === 'factory') {
            if (payload.parts) { var pa = document.getElementById('inParts'); if (pa) pa.value = payload.parts; }
            if (payload.memo) { var me = document.getElementById('inMemo'); if (me) me.value = payload.memo; }
            if (payload.vin && typeof lookupVehicle === 'function') lookupVehicle(payload.vin);
            var det2 = document.querySelector('.note-card details');
            if (det2 && (payload.model || payload.engine || payload.class || payload.typeDesignation)) det2.open = true;
            ringInitAutoGrowTextareas();
        }
        if (typeof opts.onAfter === 'function') opts.onAfter(payload);
    }
    if (typeof window !== 'undefined') window.__ringOcrAppliedThisSession = true;
    if (typeof ringClearOcrImageMemory === 'function') ringClearOcrImageMemory(opts.clearMemoryOpts || opts);
}

/**
 * C-05: OCR で得た結果を確認モーダル経由でだけ反映。デモ時は項目別チェック（showOcrApplyConfirm）。
 * @param {Record<string, *>} res
 * @param {(picked: Record<string, *>) => void} applyFn
 * @param {{ key: string, label: string, getCurrent?: () => string }[]=} ocrFieldDescriptors
 */
function handleOcrVinResultForForm(res, applyFn, ocrFieldDescriptors) {
    if (!ringHasOcrResult_(res)) {
        var n = incrementOcrFailureCount();
        ringLogSystemEvent('OCR_FAIL', {
            error_message: res ? 'no_fields' : 'ocr_no_result',
            payload: { consecutiveFailures: n }
        });
        if (typeof showToast === 'function') {
            showToast('warning', '読み取れませんでした。再撮影してください。');
            if (n >= 2) {
                showToast('info', '手入力でも続行できます。車台番号欄に直接入力してください。');
            }
        }
        return;
    }

    var payload = ringNormalizeOcrResultPayload_(res);
    var ocrStatus = res && res.ocrStatus ? res.ocrStatus : null;
    var demo = ringIsOcrDemoMode_();
    var extraKeys = ['vehicleName', 'shaken', 'firstRegistration', 'mileage', 'parts', 'model', 'engine', 'class', 'typeDesignation'].filter(function (k) {
        var v = payload[k];
        return v != null && String(v).trim() !== '';
    });
    var useGrid = demo && ocrFieldDescriptors && ocrFieldDescriptors.length && (payload.vin || extraKeys.length > 0);
    if (useGrid) {
        showOcrApplyConfirm(payload, ocrFieldDescriptors, function (picked) {
            resetOcrFailureCount();
            if (typeof applyFn === 'function') applyFn(picked);
        });
        return;
    }

    showRingSaveConfirm({
        title: payload.partial ? '読み取り結果の確認（一部）' : '読み取り結果の確認',
        lead: payload.vin
            ? 'OCRで読み取った内容です。お車の表示と一致するかご確認のうえ反映してください。'
            : '車台番号は読み取れませんでしたが、他の項目を検出しました。内容をご確認のうえ反映してください。',
        bodyHtml: ringBuildOcrConfirmBodyHtml_(payload),
        confirmLabel: '入力欄に反映する',
        onConfirm: function () {
            resetOcrFailureCount();
            if (ocrStatus && typeof ringLogSystemEvent === 'function') {
                ringLogSystemEvent('OCR_SUCCESS', { payload: ocrStatus });
            }
            if (typeof applyFn === 'function') applyFn(payload);
        },
        onCancel: function () {}
    });
}

var RING_OCR_BATCH_MAX = 5;

/** OCR 書類選択キュー（サムネイル表示用・Drive 保存なし） */
var ringOcrQueueState = { files: [], objectUrls: [] };

function ringOcrClearQueue() {
    ringOcrQueueState.objectUrls.forEach(function (u) {
        try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ }
    });
    ringOcrQueueState.files = [];
    ringOcrQueueState.objectUrls = [];
}

function ringClearOcrImageMemory(opts) {
    opts = opts || {};
    ringOcrClearQueue();
    if (opts.previewImg) {
        opts.previewImg.removeAttribute('src');
        opts.previewImg.src = '';
    }
    if (opts.previewArea) opts.previewArea.style.display = 'none';
    if (opts.moreBadge) {
        opts.moreBadge.textContent = '';
        opts.moreBadge.style.display = 'none';
    }
    if (opts.discardNotice) opts.discardNotice.style.display = 'none';
    var strip = document.getElementById('ocrThumbStrip');
    if (strip) strip.innerHTML = '';
    var loadBtn = document.getElementById('ocrLoadBtn');
    if (loadBtn) loadBtn.disabled = true;
}

function ringRenderOcrThumbnails(container, files) {
    if (!container) return;
    container.innerHTML = '';
    ringOcrClearQueue();
    var list = Array.from(files || []).slice(0, RING_OCR_BATCH_MAX);
    ringOcrQueueState.files = list;
    list.forEach(function (file, idx) {
        var url = URL.createObjectURL(file);
        ringOcrQueueState.objectUrls.push(url);
        var wrap = document.createElement('div');
        wrap.className = 'ring-ocr-thumb';
        wrap.innerHTML = '<img src="' + url + '" alt=""><span class="ring-ocr-thumb__label">' + escapeHtml(ringShortFileName(file.name)) + '</span>' +
            '<button type="button" class="ring-ocr-thumb__remove" data-idx="' + idx + '" aria-label="削除">×</button>';
        container.appendChild(wrap);
    });
    container.style.display = list.length ? 'grid' : 'none';
}

function ringOcrEnqueueFiles(fileList, opts) {
    opts = opts || {};
    var incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    var merged = ringOcrQueueState.files.concat(incoming).slice(0, RING_OCR_BATCH_MAX);
    if (incoming.length + ringOcrQueueState.files.length > RING_OCR_BATCH_MAX && typeof showToast === 'function') {
        showToast('info', '一度に読み取れるのは最大' + RING_OCR_BATCH_MAX + '枚です。');
    }
    var strip = opts.thumbStrip || document.getElementById('ocrThumbStrip');
    ringRenderOcrThumbnails(strip, merged);
    var loadBtn = opts.loadBtn || document.getElementById('ocrLoadBtn');
    if (loadBtn) loadBtn.disabled = merged.length === 0;
    if (opts.discardNotice) opts.discardNotice.style.display = merged.length ? 'block' : 'none';
}

function ringInitOcrDocPicker(opts) {
    opts = opts || {};
    var docInput = opts.docInputId ? document.getElementById(opts.docInputId) : null;
    var loadBtn = opts.loadBtnId ? document.getElementById(opts.loadBtnId) : document.getElementById('ocrLoadBtn');
    var strip = opts.stripId ? document.getElementById(opts.stripId) : document.getElementById('ocrThumbStrip');
    if (!docInput) return;
    docInput.addEventListener('change', function (e) {
        var files = e.target.files;
        if (!files || !files.length) return;
        ringOcrEnqueueFiles(files, {
            thumbStrip: strip,
            loadBtn: loadBtn,
            discardNotice: opts.discardNotice ? document.getElementById(opts.discardNotice) : null
        });
        e.target.value = '';
    });
    if (strip) {
        strip.addEventListener('click', function (e) {
            var btn = e.target.closest('.ring-ocr-thumb__remove');
            if (!btn) return;
            var idx = parseInt(btn.getAttribute('data-idx'), 10);
            if (isNaN(idx)) return;
            var next = ringOcrQueueState.files.filter(function (_, i) { return i !== idx; });
            ringRenderOcrThumbnails(strip, next);
            if (loadBtn) loadBtn.disabled = next.length === 0;
        });
    }
    if (loadBtn) {
        loadBtn.addEventListener('click', async function () {
            if (!ringOcrQueueState.files.length) return;
            if (typeof ringHandleBatchDocumentScan !== 'function') return;
            await ringHandleBatchDocumentScan(Object.assign({}, opts.scanOpts || {}, {
                files: ringOcrQueueState.files.slice(),
                clearMemoryOpts: {
                    previewImg: opts.previewImg ? document.getElementById(opts.previewImg) : null,
                    previewArea: opts.previewArea ? document.getElementById(opts.previewArea) : null,
                    moreBadge: opts.moreBadge ? document.getElementById(opts.moreBadge) : null,
                    discardNotice: opts.discardNotice ? document.getElementById(opts.discardNotice) : null
                }
            }));
        });
    }
}

function ringOcrConfIsLow_(conf) {
    return conf === 'low' || conf === 'medium';
}

/** GAS が OCR 無効スタブを返したか */
function ringIsOcrDisabledResponse_(json) {
    return !!(json && String(json.error || '') === 'OCR_DISABLED');
}

function ringNotifyOcrDisabled_() {
    if (typeof showToast === 'function') {
        showToast('info', 'OCRは現在準備中です。手入力で続行してください。');
    }
}

function ringShowAuthErrorForOcr_(alreadyShown) {
    if (alreadyShown) return true;
    if (ringIsDemoGasOffline_()) return true;
    ringHandleAuthExpired_(ringGetActiveMode(), 'ocr_batch');
    return true;
}

function ringShortFileName(name) {
    var s = String(name || 'image');
    return s.length > 22 ? s.slice(0, 10) + '…' + s.slice(-8) : s;
}

function isPiiOrBillingMetaLine_(line) {
    var t = String(line || '').trim();
    if (!t) return true;
    if (/¥|円\s*$|合計|小計|税込|請求額|御請求|(?:\d{1,3}(?:,\d{3})+|\d{4,})\s*円/.test(t)) return true;
    if (/TEL|FAX|Tel|℡|電話/i.test(t)) return true;
    if (/\(?0\d{1,4}\)?[-‐－]?\d{1,4}[-‐－]?\d{3,4}/.test(t)) return true;
    if (/〒|都道府県|[都道府県]$|市区町村|丁目|番地|号室|住所|所在地|ビル|マンション/.test(t)) return true;
    if (/請求先|御中|連絡先|メール|@|E-mail|e-mail/i.test(t)) return true;
    if (/口座|振込|銀行|支店|普通預金|当座/.test(t)) return true;
    if (/お客様|顧客名|氏名|ご住所|様\s*$/.test(t) && t.length < 40) return true;
    return false;
}

function normalizePartName_(s) {
    var t = String(s || '').trim();
    if (!t) return '';
    t = t.replace(/^[\d\s.]+/, '').trim();
    if (/^E\/G\s*オイル|^EGオイル/i.test(t)) return 'エンジンオイル';
    if (/^LLC$/i.test(t)) return 'ロングライフクーラント';
    return t;
}

function mergeOCRResults(pageResults) {
    var merged = {
        vin: null, vinCandidates: [],
        mileage: null, shaken: null, model: null, engine: null, class: null, typeDesignation: null,
        parts: [],
        stats: { total: pageResults.length, successCount: 0, failCount: 0, failedFiles: [] }
    };
    var partKeys = {};
    var mileMax = -1;
    pageResults.forEach(function (pr) {
        var p = pr.parsed || {};
        var hasData = !!(p.vin || p.mileage || p.shaken || p.model || p.engine || p.class || p.typeDesignation ||
            (p.parts && p.parts.length));
        if (pr.ok || hasData) merged.stats.successCount++;
        else {
            merged.stats.failCount++;
            merged.stats.failedFiles.push(pr.fileName);
        }
        if (p.vin) {
            merged.vinCandidates.push(p.vin);
            if (!merged.vin) merged.vin = p.vin;
        }
        if (p.mileage && p.mileage.value != null) {
            var mv = Number(p.mileage.value);
            if (!isNaN(mv) && mv > mileMax) { mileMax = mv; merged.mileage = p.mileage; }
        }
        ['shaken', 'model', 'engine', 'class', 'typeDesignation'].forEach(function (k) {
            if (p[k] && !merged[k]) merged[k] = p[k];
        });
        (p.parts || []).forEach(function (pt) {
            var pk = normalizePartName_(pt.value).toLowerCase();
            if (!partKeys[pk]) { partKeys[pk] = true; merged.parts.push(pt); }
        });
    });
    if (merged.vinCandidates.length > 1) {
        var uniq = {};
        merged.vinCandidates = merged.vinCandidates.filter(function (v) {
            var k = v.value;
            if (uniq[k]) return false;
            uniq[k] = true;
            return true;
        });
    }
    return merged;
}

function ringMergedToFlatApply_(merged) {
    var flat = {};
    if (merged.vin) flat.vin = ringCorrectVinOcrMisread_(String(merged.vin.value).replace(/\s+/g, ''));
    if (merged.mileage) flat.mileage = String(merged.mileage.value);
    if (merged.shaken) flat.shaken = merged.shaken.value;
    if (merged.model) flat.model = merged.model.value;
    if (merged.engine) flat.engine = merged.engine.value;
    if (merged.class) flat.class = merged.class.value;
    if (merged.typeDesignation) flat.typeDesignation = merged.typeDesignation.value;
    if (merged.parts.length) flat.parts = merged.parts.map(function (p) { return p.value; }).join('\n');
    return flat;
}

async function analyzeDocumentSingle(file, fileIndex) {
    var fileName = file.name || ('image_' + (fileIndex + 1));
    if (ringIsOcrDemoMode_()) {
        await delay(700);
        var stubs = [
            { vin: 'ZVW50-5012847', shaken: '2026-12-15', mileage: '124000', parts: 'オイルエレメント', model: 'DBA-ZVW50', engine: '2ZR-FXE', class: '12001', typeDesignation: '17456' },
            { mileage: '124000', parts: 'ワイパーゴム\nエアフィルター' },
            { shaken: '2026-12-15', model: 'DBA-ZVW50' }
        ];
        var stub = stubs[fileIndex % stubs.length] || stubs[0];
        var parsed = { parts: [] };
        if (stub.vin) parsed.vin = { value: String(stub.vin).toUpperCase(), source: fileName };
        if (stub.mileage) parsed.mileage = { value: parseInt(stub.mileage, 10), source: fileName };
        if (stub.shaken) parsed.shaken = { value: stub.shaken, source: fileName };
        if (stub.model) parsed.model = { value: stub.model, source: fileName };
        if (stub.engine) parsed.engine = { value: stub.engine, source: fileName };
        if (stub.class) parsed.class = { value: stub.class, source: fileName };
        if (stub.typeDesignation) parsed.typeDesignation = { value: stub.typeDesignation, source: fileName };
        if (stub.parts) {
            stub.parts.split(/[\n,]/).forEach(function (p) {
                if (p.trim()) parsed.parts.push({ value: p.trim(), source: fileName });
            });
        }
        return { fileName: fileName, ok: true, partial: false, parsed: parsed };
    }
    try {
        var json = await ringOcrVinRequest_(file, fileName);
        if (ringIsOcrDisabledResponse_(json)) {
            if (fileIndex === 0) ringNotifyOcrDisabled_();
            return { fileName: fileName, ok: false, partial: false, parsed: { parts: [] }, ocrDisabled: true };
        }
        ringLogSystemEvent('OCR_FAIL', {
            error_message: (json && json.error) || 'NO_FIELDS',
            payload: { stage: 'batch_page', fileName: fileName }
        });
        return { fileName: fileName, ok: false, partial: false, parsed: { parts: [] } };
    } catch (e) {
        ringReportOcrAbort_('batch_page', e, {
            payload: { fileName: fileName },
            toast: /AUTH_/i.test(String(e && e.message ? e.message : e || '')) || fileIndex === 0
        });
        var msg = String(e && e.message ? e.message : e || '');
        return { fileName: fileName, ok: false, partial: false, parsed: { parts: [] }, authError: /AUTH_/i.test(msg) };
    }
}

function hideOcrBatchProgressOverlay() {
    hideOcrAnalyzingOverlay();
    var el = document.getElementById('ring-ocr-batch-overlay');
    if (el) el.remove();
    if (typeof window !== 'undefined') {
        window.__ringOcrRunning = false;
        window.removeEventListener('beforeunload', ringOcrBeforeUnload_);
    }
}

function ringOcrBeforeUnload_(e) {
    e.preventDefault();
    e.returnValue = '';
}

function updateOcrBatchProgressOverlay(state) {
    var sub = document.getElementById('ring-ocr-batch-sub');
    var bar = document.getElementById('ring-ocr-batch-bar');
    var queue = document.getElementById('ring-ocr-batch-queue');
    var failEl = document.getElementById('ring-ocr-batch-fail');
    if (sub) sub.textContent = (state.current || 0) + ' / ' + (state.total || 0) + ' 枚';
    if (bar && state.total) bar.style.width = Math.round(((state.current || 0) / state.total) * 100) + '%';
    if (failEl) failEl.textContent = '読み取りできなかった枚数: ' + (state.failCount || 0);
    if (queue && state.items) {
        queue.innerHTML = state.items.map(function (it) {
            var icon = it.status === 'done' ? '☑' : (it.status === 'processing' ? '🔄' : (it.status === 'fail' ? '✕' : '⏳'));
            var cls = 'ring-ocr-batch__qi ring-ocr-batch__qi--' + it.status;
            return '<div class="' + cls + '">' + icon + ' ' + escapeHtml(ringShortFileName(it.name)) + '</div>';
        }).join('');
    }
}

function showOcrBatchProgressOverlay(opts) {
    opts = opts || {};
    hideOcrBatchProgressOverlay();
    var sessionId = opts.sessionId;
    if (!sessionId && typeof ringOcrBeginSession_ === 'function') {
        sessionId = ringOcrBeginSession_();
    } else if (typeof window !== 'undefined') {
        window.__ringOcrCancelled = false;
    }
    if (typeof window !== 'undefined') {
        window.__ringOcrRunning = true;
        window.addEventListener('beforeunload', ringOcrBeforeUnload_);
    }
    var html = '<div class="ring-ocr-overlay show" id="ring-ocr-batch-overlay">' +
        '<div class="ring-ocr-overlay__title">読み取り中</div>' +
        '<div class="ring-ocr-batch__count" id="ring-ocr-batch-sub">0 / 0 枚</div>' +
        '<div class="ring-ocr-batch__barwrap"><div class="ring-ocr-batch__bar" id="ring-ocr-batch-bar"></div></div>' +
        '<div class="ring-ocr-batch__fail" id="ring-ocr-batch-fail"></div>' +
        '<div class="ring-ocr-batch__queue" id="ring-ocr-batch-queue"></div>' +
        '<button type="button" class="ring-ocr-overlay__cancel" id="ring-ocr-batch-cancel">キャンセル（手入力へ）</button>' +
        '</div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var cancelBtn = document.getElementById('ring-ocr-batch-cancel');
    if (cancelBtn) {
        cancelBtn.onclick = function () {
            if (typeof ringOcrCancelSession_ === 'function') ringOcrCancelSession_();
            else if (typeof window !== 'undefined') window.__ringOcrCancelled = true;
            hideOcrBatchProgressOverlay();
        };
    }
    updateOcrBatchProgressOverlay(opts.state || { current: 0, total: opts.total || 0, failCount: 0, items: [] });
    return sessionId || 0;
}

async function runBatchOcrPipeline(files, onProgress) {
    var failCount = 0;
    var authToastShown = false;
    var items = files.map(function (f) {
        return { name: f.name, status: 'processing' };
    });
    if (onProgress) onProgress({ current: 0, total: files.length, failCount: 0, items: items.slice() });
    var settled = 0;
    var promises = files.map(function (file, i) {
        return analyzeDocumentSingle(file, i).then(function (pr) {
            settled++;
            if (!pr.ok) failCount++;
            if (pr.authError) authToastShown = ringShowAuthErrorForOcr_(authToastShown);
            items[i].status = pr.ok ? 'done' : 'fail';
            if (onProgress) {
                onProgress({
                    current: settled,
                    total: files.length,
                    failCount: failCount,
                    items: items.slice(),
                    fileName: file.name
                });
            }
            return pr;
        });
    });
    var results = await Promise.all(promises);
    return { pageResults: results, failCount: failCount };
}

function showOcrBatchReviewModal(merged, opts) {
    opts = opts || {};
    var mode = opts.mode || 'factory';
    var id = 'ring-ocr-batch-review';
    var old = document.getElementById(id);
    if (old) old.remove();
    var flat = ringMergedToFlatApply_(merged);
    var vinCands = merged.vinCandidates || [];
    var vinRadio = '';
    if (vinCands.length > 1) {
        vinRadio = '<div class="ring-ocr-review__cands">' + vinCands.map(function (v, idx) {
            return '<label class="ring-ocr-review__rad"><input type="radio" name="ringVinPick" value="' + escapeHtml(v.value) + '"' +
                (idx === 0 ? ' checked' : '') + '> ' + escapeHtml(v.value) + ' <span class="ring-ocr-review__src">(' + escapeHtml(ringShortFileName(v.source)) + ')</span></label>';
        }).join('') + '</div>';
    }
    function confClass(conf) {
        return ringOcrConfIsLow_(conf) ? ' ring-ocr-review__input--low-conf' : '';
    }
    function fieldRow(key, label, type, val, source, conf) {
        var srcHint = source ? ('<span class="ring-ocr-review__src">' + escapeHtml(ringShortFileName(source)) + ' より</span>') : '<span class="ring-ocr-review__src ring-ocr-review__src--none">未検出</span>';
        var confHint = ringOcrConfIsLow_(conf) ? ' <span class="ring-ocr-review__conf">要確認</span>' : '';
        var inpType = type === 'date' ? 'date' : (type === 'number' ? 'number' : 'text');
        var tag = type === 'textarea' ? ('<textarea class="ring-ocr-review__input' + confClass(conf) + '" data-key="' + key + '" rows="3">' + escapeHtml(val || '') + '</textarea>') :
            ('<input class="ring-ocr-review__input' + confClass(conf) + '" data-key="' + key + '" type="' + inpType + '"' + ringVinInputExtraAttrs_(key) + ' value="' + escapeHtml(val || '') + '">');
        return '<div class="ring-ocr-review__row"><label class="ring-ocr-review__lbl">' + escapeHtml(label) + ' ' + srcHint + confHint + '</label>' + tag + '</div>';
    }
    function partsBlock() {
        var parts = merged.parts || [];
        if (!parts.length) {
            return fieldRow('parts', '交換部品', 'textarea', flat.parts, null, null);
        }
        var rows = parts.map(function (p, idx) {
            var qty = p.quantity ? (' ×' + escapeHtml(p.quantity)) : '';
            var cls = ringOcrConfIsLow_(p.confidence) ? ' ring-ocr-review__part--low-conf' : '';
            return '<div class="ring-ocr-review__part' + cls + '">' +
                '<input class="ring-ocr-review__part-input" data-part-idx="' + idx + '" value="' + escapeHtml(p.value || '') + '">' +
                qty +
                (ringOcrConfIsLow_(p.confidence) ? ' <span class="ring-ocr-review__conf">要確認</span>' : '') +
                '</div>';
        }).join('');
        return '<div class="ring-ocr-review__row"><label class="ring-ocr-review__lbl">交換部品 ' +
            (parts[0].source ? ('<span class="ring-ocr-review__src">' + escapeHtml(ringShortFileName(parts[0].source)) + ' より</span>') : '') +
            '</label><div class="ring-ocr-review__parts">' + rows + '</div>' +
            '<textarea class="ring-ocr-review__input" data-key="parts" rows="3" style="display:none">' + escapeHtml(flat.parts || '') + '</textarea></div>';
    }
    var body = '';
    var vinConf = merged.vin && merged.vin.confidence;
    body += '<div class="ring-ocr-review__row"><label class="ring-ocr-review__lbl">車台番号 (VIN)' +
        (ringOcrConfIsLow_(vinConf) ? ' <span class="ring-ocr-review__conf">要確認</span>' : '') + '</label>' + vinRadio +
        '<input class="ring-ocr-review__input' + confClass(vinConf) + '" data-key="vin" type="text"' + ringVinInputExtraAttrs_('vin') + ' value="' + escapeHtml(flat.vin || '') + '"></div>' +
        '<p class="ring-vin-input-notice" style="font-size:11px;color:var(--muted,#64748b);font-weight:700;margin:0 0 10px;line-height:1.55;">※車台番号（VIN）は車検証・記録事項の「車台番号」を入力してください。<br>左下の「車両ID」ではありません。</p>';
    if (mode === 'factory') {
        body += fieldRow('shaken', '車検満了日', 'date', flat.shaken, merged.shaken && merged.shaken.source, merged.shaken && merged.shaken.confidence);
        body += fieldRow('mileage', '走行距離 (km)', 'number', flat.mileage, merged.mileage && merged.mileage.source, merged.mileage && merged.mileage.confidence);
        body += partsBlock();
        body += '<div class="ring-ocr-review__section">車両詳細（任意）</div>';
        body += fieldRow('model', '型式', 'text', flat.model, merged.model && merged.model.source, merged.model && merged.model.confidence);
        body += fieldRow('engine', '原動機型式', 'text', flat.engine, merged.engine && merged.engine.source, merged.engine && merged.engine.confidence);
        body += fieldRow('class', '類別区分番号', 'text', flat.class, merged.class && merged.class.source, merged.class && merged.class.confidence);
        body += fieldRow('typeDesignation', '型式指定番号', 'text', flat.typeDesignation, merged.typeDesignation && merged.typeDesignation.source, merged.typeDesignation && merged.typeDesignation.confidence);
        body += fieldRow('memo', '整備メモ', 'textarea', '', null, null);
    } else {
        body += fieldRow('shaken', '車検満了日', 'date', flat.shaken, merged.shaken && merged.shaken.source, merged.shaken && merged.shaken.confidence);
        body += fieldRow('mileage', '走行距離 (km)', 'number', flat.mileage, merged.mileage && merged.mileage.source, merged.mileage && merged.mileage.confidence);
        body += fieldRow('memo', '作業メモ（部品候補）', 'textarea', flat.parts || '', merged.parts[0] && merged.parts[0].source, merged.parts.some(function (p) { return ringOcrConfIsLow_(p.confidence); }) ? 'low' : null);
    }
    var stats = merged.stats || {};
    var lead = '';
    if (stats.failCount > 0 && stats.successCount > 0) {
        lead = stats.total + '枚中' + stats.failCount + '枚を読み取れませんでした。読み取れた内容を確認のうえ、足りない項目は手入力してください。';
    } else if (stats.successCount === 0) {
        lead = '読み取りできなかったため手動入力へ切り替えました。';
    } else {
        lead = '読み取り結果を確認・修正してから反映してください。整備区分は保存前に手動で選択してください。保存はこの画面では行いません。';
    }
    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card ring-ocr-review__card">' +
        '<div class="ring-save-confirm__title">OCR確認</div>' +
        '<p class="ring-save-confirm__lead">' + escapeHtml(lead) + '</p>' +
        '<div class="ring-save-confirm__body ring-ocr-review__body">' + body + '</div>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-act="cancel">キャンセル</button>' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-act="apply">内容を確認して反映</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var el = document.getElementById(id);
    var card = el.querySelector('.ring-save-confirm__card');
    function syncCardMaxHeight() {
        if (!card) return;
        var vv = window.visualViewport;
        var h = vv ? vv.height : window.innerHeight;
        card.style.maxHeight = Math.max(160, Math.min(h * 0.85, h - 48)) + 'px';
    }
    var detachVv = ringAttachVisualViewportCard(card, syncCardMaxHeight);
    function close() { detachVv(); if (el && el.parentNode) el.remove(); }
    function collectPayload() {
        var out = {};
        var partInputs = el.querySelectorAll('.ring-ocr-review__part-input');
        if (partInputs.length) {
            var partLines = [];
            partInputs.forEach(function (inp) {
                var v = inp.value.trim();
                if (v) partLines.push(v);
            });
            out.parts = partLines.join('\n');
        }
        el.querySelectorAll('.ring-ocr-review__input').forEach(function (inp) {
            var k = inp.getAttribute('data-key');
            if (k === 'parts' && partInputs.length) return;
            if (k) out[k] = inp.value.trim();
        });
        var vinPick = el.querySelector('input[name="ringVinPick"]:checked');
        if (vinPick) out.vin = vinPick.value.trim();
        else if (out.vin) out.vin = out.vin.toUpperCase();
        return out;
    }
    el.querySelector('[data-act="cancel"]').onclick = close;
    el.querySelector('.ring-save-confirm__backdrop').onclick = close;
    el.querySelector('[data-act="apply"]').onclick = function () {
        var payload = collectPayload();
        close();
        if (typeof window !== 'undefined') window.__ringOcrAppliedThisSession = true;
        resetOcrFailureCount();
        if (typeof opts.onApply === 'function') opts.onApply(payload);
    };
    if (stats.successCount === 0 && typeof opts.onApply === 'function') {
        /* 全失敗でも手入力へ — モーダルは閉じず lead のみ。ユーザーがキャンセル可 */
    }
}

function ringApplyOcrPayloadNonEmpty_(payload, applyFn) {
    var picked = {};
    Object.keys(payload || {}).forEach(function (k) {
        var v = payload[k];
        if (v != null && String(v).trim() !== '') picked[k] = v;
    });
    if (typeof applyFn === 'function') applyFn(picked);
}

/**
 * 整備明細 OCR 実行（スロット UI から base64 配列を受け取る）
 * @param {{ imagesBase64: string[], imageCount?: number }} opts
 * @returns {Promise<object|null>}
 */
async function ringHandleInvoiceOcrScan(opts) {
    opts = opts || {};
    var images = opts.imagesBase64 || [];
    if (!images.length) return null;

    if (ringIsOcrDemoMode_()) {
        await delay(900);
        if (typeof ringInvoiceNormalizeResult_ === 'function') {
            return ringInvoiceNormalizeResult_({
                vin: 'ZVW50-5012847',
                documentType: 'invoice',
                mileage: '124000',
                contentText: 'エンジンオイル交換\nエンジンオイル（5W-30） 4.5L\nオイルフィルター交換\nオイルフィルター 1個',
                works: ['エンジンオイル交換', 'オイルフィルター交換'],
                parts: [
                    { n: 'エンジンオイル', s: '5W-30', q: '4.5L' },
                    { n: 'オイルフィルター', s: '', q: '1個' }
                ]
            });
        }
        return {
            vin: 'ZVW50-5012847',
            documentType: 'invoice',
            mileage: '124000',
            contentText: 'エンジンオイル交換\nエンジンオイル（5W-30） 4.5L\nオイルフィルター交換\nオイルフィルター 1個',
            works: ['エンジンオイル交換', 'オイルフィルター交換'],
            parts: [
                { n: 'エンジンオイル', s: '5W-30', q: '4.5L' },
                { n: 'オイルフィルター', s: '', q: '1個' }
            ]
        };
    }

    var sessionId = showOcrAnalyzingOverlay({
        title: '明細を読み取り中',
        sessionId: opts.sessionId,
        messages: ['明細を読み取り中…', '内容を確認中…']
    });
    try {
        if (typeof ringInvoiceOcrViaGas_ !== 'function') throw new Error('INVOICE_OCR_UNAVAILABLE');
        var ocrOut = await ringInvoiceOcrViaGas_(images, sessionId);
        if (typeof ringOcrShouldConsumeResult_ === 'function' && !ringOcrShouldConsumeResult_(sessionId)) {
            return null;
        }
        if (typeof window !== 'undefined') window.__ringOcrLastInvoiceScanSession = sessionId;
        return ocrOut;
    } finally {
        hideOcrAnalyzingOverlay(sessionId);
    }
}

function ringInvoiceDocTypeLabel_(t) {
    var map = { estimate: '見積書', invoice: '請求書', delivery: '納品書', unknown: '不明' };
    return map[String(t || '').toLowerCase()] || String(t || '不明');
}

/** 整備明細 OCR: ブロック時に案内する読み込み推奨書類（判定には使わない） */
var RING_INVOICE_OCR_RECOMMENDED_DOCUMENT_HINT_ =
    '登録する場合は次の書類を読み込んでください。\n\n' +
    '・納品書\n' +
    '・請求書\n' +
    '・分解整備記録簿\n' +
    '・点検整備記録簿';

/**
 * 整備明細 OCR: 登録不可書類（ブラックリスト — ここに載る documentType のみブロック）
 * 種別追加時はここに1行足すだけでブロックとメッセージが有効になる
 * @type {Object<string, { label: string, message?: string }>}
 */
var RING_INVOICE_OCR_NON_REGISTRABLE_DOCUMENTS_ = {
    estimate: {
        label: '見積書',
        message: '📄 この書類は【見積書】と判定されました。\n\n' +
            '見積書からは整備履歴を登録できません。\n' +
            RING_INVOICE_OCR_RECOMMENDED_DOCUMENT_HINT_
    }
};

function ringInvoiceOcrNormalizeDocumentType_(ocrResult) {
    var r = typeof ringInvoiceNormalizeResult_ === 'function'
        ? ringInvoiceNormalizeResult_(ocrResult)
        : (ocrResult || {});
    return String(r.documentType || 'unknown').trim().toLowerCase() || 'unknown';
}

function ringInvoiceOcrBuildRejectedDocumentMessage_(config) {
    if (!config) return '';
    if (config.message) return String(config.message);
    var label = String(config.label || 'この書類').trim() || 'この書類';
    return '📄 この書類は【' + label + '】と判定されました。\n\n' +
        label + 'からは整備履歴を登録できません。\n' +
        RING_INVOICE_OCR_RECOMMENDED_DOCUMENT_HINT_;
}

/**
 * 整備明細 OCR: 登録不可書類か判定（ブラックリスト方式 — NON_REGISTRABLE のみブロック）
 * @param {object} ocrResult
 * @returns {{ registrable: boolean, documentType: string, config: object|null }}
 */
function ringInvoiceOcrCheckRegistrable_(ocrResult) {
    var docType = ringInvoiceOcrNormalizeDocumentType_(ocrResult);
    var blocked = RING_INVOICE_OCR_NON_REGISTRABLE_DOCUMENTS_[docType] || null;
    return {
        registrable: !blocked,
        documentType: docType,
        config: blocked
    };
}

/** 登録不可書類: 確認モーダルを開かず理由を表示（ring-save-confirm 系 UI） */
function ringShowInvoiceOcrRejectedDocumentModal_(checkResult) {
    checkResult = checkResult || {};
    var message = ringInvoiceOcrBuildRejectedDocumentMessage_(checkResult.config);
    var id = 'ring-invoice-ocr-rejected';
    var old = document.getElementById(id);
    if (old) old.remove();
    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card">' +
        '<div class="ring-save-confirm__title">読み取りできない書類</div>' +
        '<p class="ring-save-confirm__lead" style="margin-top:0;white-space:pre-line">' + escapeHtml(message) + '</p>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-ring-action="close">閉じる</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);
    var el = document.getElementById(id);
    var card = el.querySelector('.ring-save-confirm__card');
    function syncCardMaxHeight() {
        if (!card) return;
        var vv = window.visualViewport;
        var h = vv ? vv.height : window.innerHeight;
        card.style.maxHeight = Math.max(160, Math.min(h * 0.8, h - 48)) + 'px';
    }
    var detachVv = typeof ringAttachVisualViewportCard === 'function'
        ? ringAttachVisualViewportCard(card, syncCardMaxHeight)
        : function () {};
    function close() {
        detachVv();
        if (el && el.parentNode) el.remove();
    }
    el.querySelector('[data-ring-action="close"]').onclick = close;
    el.querySelector('.ring-save-confirm__backdrop').onclick = close;
}

/** 整備明細 OCR: contentText / lines 優先。なければ works/parts をブロック分けせず連結 */
function ringFormatInvoiceOcrUnifiedText_(raw) {
    if (!raw || typeof raw !== 'object') return '';
    var ct = String(raw.contentText != null ? raw.contentText : '').trim();
    if (ct) return ct.replace(/\n{3,}/g, '\n\n');
    var lineArr = Array.isArray(raw.lines) ? raw.lines : [];
    if (lineArr.length) {
        return lineArr.map(function (x) { return String(x || '').trim(); }).filter(Boolean).join('\n');
    }
    var lines = [];
    var works = Array.isArray(raw.works) ? raw.works : [];
    var parts = Array.isArray(raw.parts) ? raw.parts : [];
    works.forEach(function (w) {
        var s = String(w || '').trim();
        if (s) lines.push(s);
    });
    parts.forEach(function (p) {
        if (!p || typeof p !== 'object') return;
        var n = String(p.n != null ? p.n : '').trim();
        if (!n) return;
        var spec = String(p.s != null ? p.s : '').trim();
        var qty = String(p.q != null ? p.q : '').trim();
        var line = n + (spec ? '（' + spec + '）' : '') + (qty ? ' ' + qty : '');
        lines.push(line);
    });
    return lines.join('\n');
}

/**
 * 整備明細 OCR 結果を factory_input へ反映（parts のみ。memo は干渉しない）
 */
function ringApplyInvoiceOcrToFormForFactory_(ocrResult) {
    var r = typeof ringInvoiceNormalizeResult_ === 'function'
        ? ringInvoiceNormalizeResult_(ocrResult)
        : (ocrResult || {});
    if (ocrResult && ocrResult.contentText != null && String(ocrResult.contentText).trim()) {
        r.contentText = String(ocrResult.contentText).trim();
    }
    var partsEl = document.getElementById('inParts');
    var contentText = ringFormatInvoiceOcrUnifiedText_(r);
    if (r.vin) {
        var vinEl = document.getElementById('inVin');
        if (vinEl && !vinEl.readOnly) vinEl.value = r.vin;
    }
    if (r.mileage) {
        var mi = document.getElementById('inMileage');
        if (mi) mi.value = r.mileage;
    }
    if (contentText && partsEl) {
        partsEl.value = contentText;
        ringAutoGrowTextareaSoon_(partsEl);
    }
    if (typeof window !== 'undefined') {
        window.__ringInvoiceOcrMeta = {
            documentType: r.documentType,
            works: Array.isArray(r.works) ? r.works.slice() : [],
            partsItems: Array.isArray(r.parts) ? r.parts.map(function (p) {
                return { n: p.n, s: p.s, q: p.q };
            }) : []
        };
        window.__ringOcrAppliedThisSession = true;
    }
    if (typeof ringSyncMaintenancePreview_ === 'function') {
        var prevEl = document.getElementById('inPartsPreview');
        if (prevEl) ringSyncMaintenancePreview_(partsEl, prevEl, window.__ringInvoiceOcrMeta || {});
    }
    if (typeof lookupVehicle === 'function' && r.vin) lookupVehicle(r.vin);
    if (typeof ringInitAutoGrowTextareas === 'function') ringInitAutoGrowTextareas();
}

/**
 * 整備明細 OCR 結果の確認モーダル
 * @param {object} ocrResult
 * @param {{ onApply?: function, onCancel?: function }} opts
 */
function showInvoiceOcrReviewModal(ocrResult, opts) {
    opts = opts || {};
    if (typeof ringInvoiceOcrCheckRegistrable_ === 'function') {
        var docCheck = ringInvoiceOcrCheckRegistrable_(ocrResult);
        if (!docCheck.registrable) {
            ringShowInvoiceOcrRejectedDocumentModal_(docCheck);
            if (typeof opts.onCancel === 'function') opts.onCancel();
            return;
        }
    }
    var r = typeof ringInvoiceNormalizeResult_ === 'function'
        ? ringInvoiceNormalizeResult_(ocrResult)
        : (ocrResult || {});
    var id = 'ring-invoice-ocr-review';
    var old = document.getElementById(id);
    if (old) old.remove();

    var worksText = typeof ringFormatInvoiceOcrWorksText_ === 'function'
        ? ringFormatInvoiceOcrWorksText_(r.works)
        : (r.works || []).join('\n');
    var partsText = typeof ringFormatInvoiceOcrPartsText_ === 'function'
        ? ringFormatInvoiceOcrPartsText_(r.parts)
        : '';
    var unifiedText = typeof ringFormatInvoiceOcrUnifiedText_ === 'function'
        ? ringFormatInvoiceOcrUnifiedText_(Object.assign({}, r, { contentText: ocrResult && ocrResult.contentText }))
        : (worksText + (partsText ? '\n' + partsText : ''));

    function fieldRow(key, label, type, val) {
        var inpType = type === 'number' ? 'number' : 'text';
        var tag = type === 'textarea'
            ? ('<textarea class="ring-ocr-review__input ring-auto-grow" data-key="' + key + '" rows="4">' + escapeHtml(val || '') + '</textarea>')
            : ('<input class="ring-ocr-review__input" data-key="' + key + '" type="' + inpType + '"' + ringVinInputExtraAttrs_(key) + ' value="' + escapeHtml(val || '') + '">');
        return '<div class="ring-ocr-review__row"><label class="ring-ocr-review__lbl">' + escapeHtml(label) + '</label>' + tag + '</div>';
    }

    function fieldRowWithMaintPreview(key, label, type, val) {
        var row = fieldRow(key, label, type, val);
        if (key !== 'partsContent') return row;
        var preview = renderMaintenanceItems({
            parts: val,
            works: r.works,
            partsItems: (r.parts || []).map(function (p) { return { n: p.n, s: p.s, q: p.q }; })
        });
        return row + '<div class="ring-ocr-review__maint-preview ring-maint-preview" id="ringOcrPartsPreview">' + preview + '</div>';
    }

    var body = '';
    body += fieldRow('vin', '車台番号 (VIN)', 'text', r.vin || '');
    body += '<p class="ring-vin-input-notice" style="font-size:11px;color:var(--muted,#64748b);font-weight:700;margin:0 0 10px;line-height:1.55;">※車台番号（VIN）は車検証・記録事項の「車台番号」を入力してください。<br>左下の「車両ID」ではありません。</p>';
    body += fieldRow('mileage', '走行距離 (km)', 'number', r.mileage || '');
    body += '<div class="ring-ocr-review__row"><label class="ring-ocr-review__lbl">書類種別</label>' +
        '<div class="ring-ocr-review__input" style="background:#f8fafc;border:none;padding:8px 0;">' +
        escapeHtml(ringInvoiceDocTypeLabel_(r.documentType)) + ' (' + escapeHtml(r.documentType || 'unknown') + ')' +
        '</div></div>';
    body += fieldRowWithMaintPreview('partsContent', '作業内容・交換部品', 'textarea', unifiedText);

    var html = '<div class="ring-save-confirm" id="' + id + '">' +
        '<div class="ring-save-confirm__backdrop"></div>' +
        '<div class="ring-save-confirm__card ring-ocr-review__card">' +
        '<div class="ring-save-confirm__title">OCR確認</div>' +
        '<p class="ring-save-confirm__lead">読み取り結果を確認・修正してから反映してください。整備区分は保存前に手動で選択してください。</p>' +
        '<div class="ring-save-confirm__body ring-ocr-review__body">' + body + '</div>' +
        '<div class="ring-save-confirm__actions">' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--secondary" data-act="cancel">キャンセル</button>' +
        '<button type="button" class="ring-save-confirm__btn ring-save-confirm__btn--primary" data-act="apply">内容を確認して反映</button>' +
        '</div></div></div>';
    document.body.insertAdjacentHTML('beforeend', html);

    var el = document.getElementById(id);
    var card = el.querySelector('.ring-save-confirm__card');
    function syncCardMaxHeight() {
        if (!card) return;
        card.style.maxHeight = 'min(85dvh, calc(100dvh - 48px))';
    }
    var detachVv = ringAttachVisualViewportCard(card, syncCardMaxHeight);

    function close() {
        detachVv();
        if (el && el.parentNode) el.remove();
    }

    function collectPayload() {
        var out = {
            documentType: r.documentType,
            contentText: '',
            works: r.works.slice(),
            parts: r.parts.map(function (p) { return { n: p.n, s: p.s, q: p.q }; })
        };
        el.querySelectorAll('.ring-ocr-review__input').forEach(function (inp) {
            var k = inp.getAttribute('data-key');
            if (!k) return;
            if (k === 'vin') out.vin = inp.value.trim().toUpperCase();
            else if (k === 'mileage') out.mileage = inp.value.trim().replace(/[^\d]/g, '');
            else if (k === 'partsContent') {
                out.contentText = inp.value.trim();
            }
        });
        return out;
    }

    el.querySelector('[data-act="cancel"]').onclick = function () {
        close();
        if (typeof opts.onCancel === 'function') opts.onCancel();
    };
    el.querySelector('.ring-save-confirm__backdrop').onclick = function () {
        close();
        if (typeof opts.onCancel === 'function') opts.onCancel();
    };
    el.querySelector('[data-act="apply"]').onclick = function () {
        var payload = collectPayload();
        close();
        if (typeof resetOcrFailureCount === 'function') resetOcrFailureCount();
        if (typeof ringApplyInvoiceOcrToFormForFactory_ === 'function') {
            ringApplyInvoiceOcrToFormForFactory_(payload);
        }
        if (typeof opts.onApply === 'function') opts.onApply(payload);
    };

    if (typeof ringInitAutoGrowTextareas === 'function') ringInitAutoGrowTextareas(el);
    if (typeof ringInitIosTextareaKeyboardFix_ === 'function') ringInitIosTextareaKeyboardFix_(el);

    var partsTa = el.querySelector('[data-key="partsContent"]');
    var partsPreview = document.getElementById('ringOcrPartsPreview');
    if (partsTa && partsPreview) {
        partsTa.addEventListener('input', function () {
            partsPreview.innerHTML = renderMaintenanceItems({
                parts: partsTa.value,
                works: r.works,
                partsItems: (r.parts || []).map(function (p) { return { n: p.n, s: p.s, q: p.q }; })
            });
        });
    }
}

function ringGetPreSaveLeadText() {
    if (typeof window !== 'undefined' && window.__ringOcrAppliedThisSession) {
        return 'OCRで読み取った内容を含みます。氏名・住所・電話番号・金額など個人情報や請求書情報が混ざっていないか、登録前にもう一度ご確認ください。';
    }
    return '個人情報・金額など誤りがないかご確認ください。問題なければ登録してください。';
}

function ringScanFormFieldsForPii_(fieldIds) {
    var hits = [];
    (fieldIds || []).forEach(function (fid) {
        var el = document.getElementById(fid);
        if (!el) return;
        String(el.value || '').split(/[\n\r]+/).forEach(function (line) {
            if (isPiiOrBillingMetaLine_(line)) hits.push({ field: fid, line: line.slice(0, 60) });
        });
    });
    return hits;
}

function ringBuildPiiWarningHtml_(fieldIds) {
    var hits = ringScanFormFieldsForPii_(fieldIds);
    if (!hits.length) return '';
    return '⚠ 個人情報の可能性がある文字列が含まれています。削除または修正してください。';
}

async function ringHandleBatchDocumentScan(opts) {
    opts = opts || {};
    var files = Array.from(opts.files || []).slice(0, RING_OCR_BATCH_MAX);
    if (!files.length) return;
    if (files.length < (opts.files || []).length && typeof showToast === 'function') {
        showToast('info', '一度に読み取れるのは最大' + RING_OCR_BATCH_MAX + '枚です。');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (typeof showToast === 'function') showToast('warning', 'オフラインのため読み取れません。手入力で続行してください。');
        return;
    }
    if (!ringIsOcrDemoMode_()) {
        try {
            await ringEnsureAuthForOcr();
        } catch (e) {
            ringReportOcrAbort_('batch_auth_preflight', e, { payload: { mode: opts.mode || 'factory' } });
            return;
        }
    }
    var saveBtn = opts.saveBtnId ? document.getElementById(opts.saveBtnId) : null;
    if (saveBtn) saveBtn.disabled = true;
    var previewUrl = '';
    try {
        previewUrl = await new Promise(function (resolve, reject) {
            var r = new FileReader();
            r.onload = function () { resolve(String(r.result || '')); };
            r.onerror = reject;
            r.readAsDataURL(files[0]);
        });
    } catch (e) { /* ignore */ }
    if (opts.previewImg && previewUrl) {
        opts.previewImg.src = previewUrl;
        if (opts.previewArea) opts.previewArea.style.display = 'block';
    }
    if (opts.discardNotice) opts.discardNotice.style.display = 'block';
    if (opts.moreBadge) {
        opts.moreBadge.textContent = files.length > 1 ? ('他 ' + (files.length - 1) + ' 枚') : '';
        opts.moreBadge.style.display = files.length > 1 ? 'inline-block' : 'none';
    }
    var queueItems = files.map(function (f, i) {
        return { name: f.name, status: i === 0 ? 'processing' : 'waiting' };
    });
    var batchSessionId = showOcrBatchProgressOverlay({
        total: files.length,
        state: { current: 0, total: files.length, failCount: 0, items: queueItems }
    });
    var batchResult;
    try {
        batchResult = await runBatchOcrPipeline(files, function (st) {
            updateOcrBatchProgressOverlay(st);
        });
    } catch (e) {
        if (typeof ringOcrShouldConsumeResult_ === 'function' && !ringOcrShouldConsumeResult_(batchSessionId)) {
            hideOcrBatchProgressOverlay();
            if (saveBtn) saveBtn.disabled = false;
            return;
        }
        ringReportOcrAbort_('batch_pipeline', e, { payload: { fileCount: files.length } });
        hideOcrBatchProgressOverlay();
        if (saveBtn) saveBtn.disabled = false;
        return;
    } finally {
        hideOcrBatchProgressOverlay();
        if (saveBtn) saveBtn.disabled = false;
    }
    if (!batchResult || !batchResult.pageResults) return;
    if (typeof ringOcrShouldConsumeResult_ === 'function' && !ringOcrShouldConsumeResult_(batchSessionId)) return;
    if (wasOcrAnalyzingCancelled()) return;
    var merged = mergeOCRResults(batchResult.pageResults);
    if (!merged.stats.successCount) return;
    showOcrBatchReviewModal(merged, {
        mode: opts.mode || 'factory',
        onApply: function (payload) {
            ringApplyOcrPayloadNonEmpty_(payload, opts.onApply);
            ringClearOcrImageMemory(opts.clearMemoryOpts || {});
            if (typeof showToast === 'function' && merged.stats.successCount > 0) {
                showToast('success', '読み取り内容を入力欄に反映しました。整備区分を選択してから登録してください。');
            }
            ringInitAutoGrowTextareas();
        }
    });
}

/**
 * 書類・車検証画像の OCR（C-05）。本番は GAS ocr_vin + Vision API。
 * デモ stub は ringIsOcrDemoMode_() のときのみ。
 * @param {File[]} files
 * @returns {Promise<null|{vin?: string, shaken?: string, mileage?: string, workTitle?: string, parts?: string, model?: string, engine?: string, class?: string, typeDesignation?: string}>}
 */
async function analyzeDocument(files, opts) {
    opts = opts || {};
    if (!files || !files[0]) return null;
    if (ringIsOcrDemoMode_()) {
        await delay(900);
        return {
            vin: 'ZVW50-5012847',
            vehicleName: 'トヨタ プリウス',
            shaken: '2026-12-15',
            firstRegistration: '2020-03',
            mileage: '',
            parts: '',
            model: 'DBA-ZVW50',
            engine: '2ZR-FXE',
            class: '12001',
            typeDesignation: '17456'
        };
    }
    try {
        var json = await ringOcrVinRequest_(files[0], files[0].name || 'image', opts);
        if (ringIsOcrDisabledResponse_(json)) {
            ringNotifyOcrDisabled_();
            return null;
        }
        ringLogSystemEvent('OCR_FAIL', {
            error_message: (json && json.error) || 'NO_FIELDS',
            payload: { stage: 'ocr_vin_response' }
        });
        return null;
    } catch (e) {
        ringReportOcrAbort_('ocr_vin_request', e, {
            payload: { fileName: files[0].name || 'image' },
            toast: true
        });
        return null;
    }
}

/** 広告UI（設定メニュー・ホーム枠）。運用再開時に true */
var RING_ADS_UI_ENABLED_ = false;
/** 設定メニュー広告リンク（RING_ADS_UI_ENABLED_ と連動） */
var RING_SETTINGS_SHOW_AD_MENU_ = RING_ADS_UI_ENABLED_;

function ringAdsUiEnabled_() {
    return !!RING_ADS_UI_ENABLED_;
}

/**
 * ホーム画面の広告枠。無効時は枠を確実に非表示（ads/ads.js 未読込でも安全）。
 * 運用再開時は ads.js が window.__ringAdsInitImpl を定義して委譲可能。
 */
function ringAdsInit(surfaceId) {
    if (!ringAdsUiEnabled_()) {
        if (typeof document !== 'undefined') {
            document.querySelectorAll('.ring-ad-section').forEach(function (el) {
                el.style.display = 'none';
                el.setAttribute('aria-hidden', 'true');
            });
        }
        return;
    }
    if (typeof window !== 'undefined' && typeof window.__ringAdsInitImpl === 'function') {
        window.__ringAdsInitImpl(surfaceId);
    }
}
if (typeof window !== 'undefined') {
    window.ringAdsInit = ringAdsInit;
}

/**
 * グローバルUI生成（設定・QR・かかりつけボタン）
 */
function ringPreparePageControls_() {
    document.querySelectorAll('a.back-link, button.back-link').forEach(function (back) {
        const original = back.textContent.trim();
        if (original && original !== '戻る' && !back.hasAttribute('aria-label'))
            back.setAttribute('aria-label', original.replace(/^[≪◁＜‹←\s]+/, ''));
        back.textContent = '戻る';
        back.classList.add('ring-back-control');
        if (back.parentElement.querySelector(':scope > h1, :scope > .title')) back.parentElement.classList.add('ring-back-header');
        if (back.tagName === 'A' && !back.getAttribute('href')) {
            back.tabIndex = 0;
            back.setAttribute('role','button');
            back.addEventListener('keydown', function (event) {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                back.click();
            });
        }
    });
    document.querySelectorAll('.ring-back-header br').forEach(br => br.remove());
    if (document.querySelector('.ring-sticky-save-wrap')) {
        document.body.classList.add('ring-page-save-dock');
        document.querySelectorAll('.ring-sticky-save-wrap .save-btn').forEach(el => el.classList.add('ring-on-accent'));
        function updateDockFocus() {
            const field = document.activeElement;
            const editing = field && !field.readOnly && (field.matches('textarea,[contenteditable=true]') ||
                field.matches('input') && ['text','search','number','email','tel','url','password','date','month',''].includes(field.type));
            document.body.classList.toggle('ring-save-field-active', !!editing);
        }
        document.addEventListener('focusin', updateDockFocus);
        document.addEventListener('focusout', () => queueMicrotask(updateDockFocus));
    }
}

function createGlobalUI() {
    const path = window.location.pathname;
    const filename = path.split('/').pop();
    const profile = getCurrentProfile();
    
    const isUserMode = path.includes('user_') || !profile; 

    if (path.includes('login.html') || path.includes('user_login.html') || path.includes('user_line_callback.html') || path.includes('register.html') || path.includes('biz_register.html') || path.includes('forgot_password.html') || path.includes('reset_password.html') || path.endsWith('/') || path.endsWith('index.html')) {
        return;
    }

    // 右上タブは home 画面のみ表示（従来仕様）
    const homeFiles = ['user_home.html', 'factory_home.html', 'dealer_home.html'];
    if (!homeFiles.includes(filename)) {
        return;
    }

    let appBaseUrl = window.location.href.split('?')[0]; 
    if (appBaseUrl.endsWith('.html')) appBaseUrl = appBaseUrl.substring(0, appBaseUrl.lastIndexOf('/')) + '/index.html';

    var profileShopType = profile ? String(profile.shopType || '') : '';
    if (profileShopType !== 'user' && profile && profile.shopId) {
        appBaseUrl += '?shop=' + encodeURIComponent(String(profile.shopId).trim());
    }
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(appBaseUrl)}`;

    var qrPanelTitle = profileShopType === 'user' ? 'アプリ紹介QR' : 'かかりつけ登録QR';
    var qrPanelDesc = profileShopType === 'user'
        ? 'お店のスタッフに読み取ってもらう紹介用です。'
        : 'ユーザーに読み取ってもらい、かかりつけ店舗に登録してもらいます。';
    const qrPanelBlock = `
          <div id="nappy-qr-panel"><div class="qr-panel-title">${qrPanelTitle}</div><div class="qr-panel-desc">${qrPanelDesc}</div><div class="qr-img-wrap"><img class="qr-img" src="${qrImageUrl}" alt="QR"></div><button type="button" class="qr-read-btn" id="nappy-qr-read-app">カメラで読み取る</button><button class="qr-close-btn" id="nappy-qr-close">閉じる</button></div>`;

    var userSlotForAdmin = ringReadAuthSlot('user');
    var adminSwitchItem = ringIsAdminProfile(userSlotForAdmin && userSlotForAdmin.profile)
        ? '<li><a href="#" onclick="ringSwitchToAdminDashboard(); return false;">🛡 管理者ダッシュボード</a></li>'
        : '';

    const accountSwitchHtml = `
        <div class="settings-group">
          <div class="settings-group-title">アカウント切替</div>
          <ul class="settings-list">
            <li><a href="#" onclick="ringSwitchAccountAndNavigate('user'); return false;">👤 一般ユーザー</a></li>
            <li><a href="#" onclick="ringSwitchAccountAndNavigate('shop'); return false;">🏭 工場 / 販売店</a></li>
            <li><a href="#" onclick="ringSwitchAccountAndNavigate('business'); return false;">🏢 その他事業者</a></li>
            ${adminSwitchItem}
          </ul>
        </div>`;

    let menuBodyHtml = "";
    let tabsHtml = "";
    let panelsHtml = "";
    const settingsAdMenuUserHtml = ringAdsUiEnabled_()
        ? '<li><a href="ads/ad_recruit.html">📢 広告掲載について（事業者向け）</a></li>'
        : '';
    const settingsAdMenuBizHtml = ringAdsUiEnabled_()
        ? '<li><a href="ads/ad_recruit.html">📢 広告掲載のお申し込み</a></li>'
        : '';

    if (isUserMode) {
        menuBodyHtml = `<div class="ring-line-promo-slot ring-line-promo-slot--top" data-ring-line-promo></div>` + accountSwitchHtml + `
        <div class="settings-group">
          <div class="settings-group-title">ユーザーメニュー</div>
          <ul class="settings-list">
            <li><a href="user_mypage.html">👤 プロフィール / マイページ</a></li>
            <li><a href="history_visibility_settings.html">🔒 整備履歴の公開設定</a></li>
            <li><a href="change_password.html">🔑 パスワード変更</a></li>
            ${ringWithdrawalEligibleProfile_(profile) ? '<li><a href="account_withdraw.html" class="danger-link">アカウントを退会</a></li>' : ''}
          </ul>
        </div>
        <div class="settings-group">
          <div class="settings-group-title">サポート</div>
          <ul class="settings-list">
            <li><a href="manual.html">📖 使い方ガイド</a></li>
            <li><a href="faq.html">❓ よくある質問</a></li>
            <li><a href="contact.html">📧 お問い合わせ</a></li>
            ${settingsAdMenuUserHtml}
          </ul>
        </div>
        <div class="settings-group">
          <div class="settings-group-title">法的情報</div>
          <ul class="settings-list">
            <li><a href="terms.html">📋 利用規約</a></li>
            <li><a href="privacy.html">🔒 プライバシーポリシー</a></li>
            <li><a href="tokushoho.html">📜 特定商取引法に基づく表示</a></li>
          </ul>
        </div>
        <div class="settings-group">
          <ul class="settings-list">
            <li><a href="#" onclick="logoutApp(); return false;" style="color: #ef4444;">🚪 ログアウト</a></li>
          </ul>
        </div>
        `;
        tabsHtml = `
          <div class="nappy-tab-shadow"><div class="nappy-tab" id="nappy-qr-tab" title="紹介QR">QR</div></div>
          <div class="nappy-tab-shadow"><div class="nappy-tab" id="nappy-settings-tab" title="設定">⚙️</div></div>
        `;
        panelsHtml = `
          ${qrPanelBlock}
          <div id="nappy-settings-panel"><div class="settings-header"><h2>設定</h2><button class="settings-close" id="nappy-settings-close">✖</button></div><div class="settings-body" data-owner-settings>${menuBodyHtml}</div></div>
        `;
        setTimeout(function () {
            var body = document.querySelector('#nappy-settings-panel [data-owner-settings]');
            if (body && typeof window.ringOwnerPlatformUi !== 'undefined' && window.ringOwnerPlatformUi.appendOwnerSettings) {
                window.ringOwnerPlatformUi.appendOwnerSettings(body);
            }
        }, 0);
    } else {
        const canManageStaff = profile && profile.role === 'master';
        const isBizUser = profile && (profile.shopType === 'factory' || profile.shopType === 'dealer');
        const staffAdminUrl = typeof ringGetStaffAdminUrl_ === 'function'
            ? ringGetStaffAdminUrl_(profile)
            : '';
        const staffMenuItem = !isBizUser
            ? ''
            : (canManageStaff && staffAdminUrl
                ? '<li><a href="' + staffAdminUrl + '">👑 スタッフ管理</a></li>'
                : '<li><a href="#" onclick="event.preventDefault(); showToast(\'info\',\'スタッフ管理はオーナー権限のみ利用できます\'); return false;">👑 スタッフ管理（オーナー専用）</a></li>');
        const pwMenuItem = canManageStaff
            ? '<li><a href="change_password.html">🔑 パスワード変更</a></li>' : '';
        const bizMenuLabel = profile && profile.shopType === 'dealer' ? '事業者専用メニュー' : '店舗・工場専用メニュー';
        // 店舗・工場／事業者専用メニュー順: ①会社情報 ②スタッフ管理 ③整備履歴の公開設定
        menuBodyHtml = `<div class="ring-line-promo-slot ring-line-promo-slot--top" data-ring-line-promo></div>` + accountSwitchHtml + `
        <div class="settings-group">
          <div class="settings-group-title">${bizMenuLabel}</div>
          <ul class="settings-list">
            <li><a href="factory_info.html">🏢 会社情報</a></li>
            ${staffMenuItem}
            <li><a href="history_visibility_settings.html">🔒 整備履歴の公開設定</a></li>
            ${settingsAdMenuBizHtml}
            ${pwMenuItem}
          </ul>
        </div>
        <div class="settings-group">
          <div class="settings-group-title">サポート</div>
          <ul class="settings-list">
            <li><a href="manual.html">📖 使い方ガイド</a></li>
            <li><a href="faq.html">❓ よくある質問</a></li>
            <li><a href="contact.html">📧 お問い合わせ</a></li>
          </ul>
        </div>
        <div class="settings-group">
          <div class="settings-group-title">法的情報</div>
          <ul class="settings-list">
            <li><a href="terms.html">📋 利用規約</a></li>
            <li><a href="privacy.html">🔒 プライバシーポリシー</a></li>
            <li><a href="tokushoho.html">📜 特定商取引法に基づく表示</a></li>
          </ul>
        </div>
        <div class="settings-group">
          <ul class="settings-list">
            <li><a href="#" onclick="logoutApp(); return false;" class="danger-link" style="color: #ef4444;">🚪 ログアウト</a></li>
          </ul>
        </div>
        `;
        tabsHtml = `
          <div class="nappy-tab-shadow"><div class="nappy-tab" id="nappy-qr-tab" title="紹介QR">QR</div></div>
          <div class="nappy-tab-shadow"><div class="nappy-tab" id="nappy-settings-tab" title="設定">⚙️</div></div>
        `;
        panelsHtml = `
          ${qrPanelBlock}
          <div id="nappy-settings-panel"><div class="settings-header"><h2>設定・管理</h2><button class="settings-close" id="nappy-settings-close">✖</button></div><div class="settings-body">${menuBodyHtml}</div></div>
        `;
    }

    const html = `
    <style>
      #nappy-qr-panel { position: fixed; top: -100vh; left: 0; width: 100%; height: 100vh; background: rgba(247, 245, 239, 0.92); backdrop-filter: blur(8px); z-index: 9998; transition: top 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); display: flex; flex-direction: column; align-items: center; justify-content: center; }
      #nappy-qr-panel.open { top: 0; }
      .qr-panel-title { font-size: 22px; font-weight: 900; color: #2f2a24; margin: 0 0 12px; }
      .qr-panel-desc { font-size: 14px; color: #7a7167; margin: 0 0 32px; font-weight: 700; line-height: 1.6; text-align: center; }
      .qr-img-wrap { background: #fff; padding: 16px; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); }
      .qr-img { width: 180px; height: 180px; display: block; }
      .qr-read-btn { margin-top: 24px; padding: 14px 32px; background: #3b82f6; border: none; border-radius: 999px; font-weight: 800; color: #fff; cursor: pointer; font-size: 15px; font-family: inherit; }
      .qr-read-btn:active { transform: scale(0.98); }
      .qr-close-btn { margin-top: 16px; padding: 14px 32px; background: #fff; border: 2px solid #e0d8c8; border-radius: 999px; font-weight: 800; color: #7a7167; cursor: pointer; }
      
      #nappy-settings-panel { position: fixed; top: -100vh; left: 0; width: 100%; height: 100vh; background: rgba(253, 250, 244, 0.97); backdrop-filter: blur(8px); z-index: 9998; transition: top 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); display: flex; flex-direction: column; box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
      #nappy-settings-panel.open { top: 0; }
      .settings-header { padding: 20px 24px; border-bottom: 1px solid #e0d8c8; background: #fdfaf4; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; }
      .settings-header h2 { margin: 0; font-size: 18px; color: #2f2a24; font-weight: 900; }
      .settings-close { background: none; border: none; font-size: 24px; cursor: pointer; color: #7a7167; padding: 4px 8px; }
      .settings-body { flex: 1; overflow-y: auto; padding: 0 24px 60px; max-width: 600px; width: 100%; margin: 0 auto; box-sizing: border-box; }
      .settings-group { margin-top: 24px; }
      .settings-group-title { font-size: 12px; font-weight: 800; color: #b0a696; margin-bottom: 12px; letter-spacing: 0.05em; }
      .settings-list { list-style: none; padding: 0; margin: 0; }
      .settings-list li { border-bottom: 1px dashed #e0d8c8; }
      .settings-list a { display: block; padding: 16px 0; color: #2f2a24; text-decoration: none; font-size: 15px; font-weight: 700; }
      
      #nappy-top-nav { position: fixed; top: 0; right: 20px; z-index: 9999; display: flex; gap: 6px; }
      .nappy-tab-shadow { filter: drop-shadow(0px 4px 6px rgba(0,0,0,0.18)); transform: translateY(-1px); }
      .nappy-tab { width: 38px; height: 50px; padding: 0 0 6px; line-height: 1; border-radius: 0; display: flex; align-items: center; justify-content: center; font-size: 20px; cursor: pointer; transition: height 0.2s, background 0.3s; color: white; clip-path: polygon(0 0, 100% 0, 100% 85%, 50% 100%, 0 85%); }
      .nappy-tab:hover { height: 58px; }
      #nappy-qr-tab { background-color: #C7DCC5; color: #4F6650; font-weight: bold; font-size: 11px; }
      #nappy-settings-tab { background: #7a7167; color: #fff; }
    </style>
    
    ${panelsHtml}
    <div id="nappy-top-nav">${tabsHtml}</div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', html);

    const setTab = document.getElementById('nappy-settings-tab');
    const setPanel = document.getElementById('nappy-settings-panel');
    const setClose = document.getElementById('nappy-settings-close');
    if (setTab) setTab.addEventListener('click', () => {
        setPanel.classList.toggle('open');
        if (setPanel.classList.contains('open') && window.ringOwnerPlatformUi) {
            window.ringOwnerPlatformUi.appendOwnerSettings(setPanel.querySelector('[data-owner-settings]'));
        }
        if (qrPanel) qrPanel.classList.remove('open');
    });
    if (setClose) setClose.addEventListener('click', () => { setPanel.classList.remove('open'); });

    const qrTab = document.getElementById('nappy-qr-tab');
    const qrPanel = document.getElementById('nappy-qr-panel');
    const qrClose = document.getElementById('nappy-qr-close');
    if (qrTab) {
        qrTab.addEventListener('click', () => { 
            qrPanel.classList.toggle('open'); 
            if(setPanel) setPanel.classList.remove('open'); 
        });
    }
    if (qrClose) qrClose.addEventListener('click', () => { qrPanel.classList.remove('open'); });
    var qrReadApp = document.getElementById('nappy-qr-read-app');
    if (qrReadApp) {
        qrReadApp.addEventListener('click', function () {
            location.href = 'qr_scan.html';
        });
    }

    ringInitLinePromoSlots();
}
window.addEventListener('DOMContentLoaded', ringPreparePageControls_);
window.addEventListener('DOMContentLoaded', createGlobalUI);
window.addEventListener('DOMContentLoaded', function () {
    ringDeferAfterPaint_(ringInitLinePromoSlots);
});
window.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('inFirstReg') && document.getElementById('firstRegEraYear')) {
        ringInitFirstRegWareki_('inFirstReg');
    }
});

/**
 * VIN入力欄の表示用フォーマット（半角化・大文字化。ハイフンは保持）
 * IME入力中は呼ばず、blur / 送信時のみ使用すること。
 */
function ringFormatVinDisplayValue_(raw) {
    if (raw == null) return '';
    return String(raw)
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
        .toUpperCase();
}

/** VIN入力欄の value を安全にフォーマット（readOnly/disabled は触らない） */
function ringApplyVinInputFormat_(input) {
    if (!input || input.readOnly || input.disabled) return;
    const formatted = ringFormatVinDisplayValue_(input.value);
    if (input.value !== formatted) input.value = formatted;
}

function ringIsVinInputEl_(el) {
    if (!el || el.tagName !== 'INPUT' || el.type === 'hidden') return false;
    if (el.readOnly || el.disabled) return false;
    const id = String(el.id || '');
    if (id === 'inVin' || id === 'vinInput') return true;
    if (el.getAttribute('data-vin-input') === 'true') return true;
    if (el.getAttribute('data-key') === 'vin') return true;
    return false;
}

/** スマホ向け属性・見た目のみの大文字CSSを付与 */
function ringInitVinInputAttrs_(input) {
    if (!input || input.tagName !== 'INPUT') return;
    input.type = 'text';
    input.setAttribute('inputmode', 'text');
    input.setAttribute('autocapitalize', 'characters');
    if (!input.getAttribute('autocomplete')) input.setAttribute('autocomplete', 'off');
    input.style.fontFamily = '"Helvetica Neue", "SF Mono", monospace';
    input.style.letterSpacing = '0.06em';
    input.style.textTransform = 'uppercase';
}

function ringVinInputExtraAttrs_(key) {
    return key === 'vin'
        ? ' inputmode="text" autocapitalize="characters" style="text-transform:uppercase;"'
        : '';
}

window.ringFormatVinDisplayValue_ = ringFormatVinDisplayValue_;
window.ringApplyVinInputFormat_ = ringApplyVinInputFormat_;
window.ringInitVinInputAttrs_ = ringInitVinInputAttrs_;
window.ringVehicleDisplayName_ = ringVehicleDisplayName_;
window.ringResolveLocalVehicleNickname_ = ringResolveLocalVehicleNickname_;
window.ringGetInspectionCycleMonths_ = ringGetInspectionCycleMonths_;
window.ringGetInspectionCycleLabel_ = ringGetInspectionCycleLabel_;
window.ringGetInspectionCycle_ = ringGetInspectionCycle_;
window.ringCalcNextLegalInspectionDate_ = ringCalcNextLegalInspectionDate_;
window.ringNormalizeVehicleCategory_ = ringNormalizeVehicleCategory_;
window.ringIsFleetVehicleCategory_ = ringIsFleetVehicleCategory_;
window.ringIsManagedVehicleCategory_ = ringIsManagedVehicleCategory_;
window.ringVehicleCategoryLabelJa_ = ringVehicleCategoryLabelJa_;
window.ringNormalizeVehicleSearchText_ = ringNormalizeVehicleSearchText_;
window.ringVehicleListDisplayName_ = ringVehicleListDisplayName_;
window.ringVehicleMatchesListSearch_ = ringVehicleMatchesListSearch_;
window.ringEnrichVehicleListRow_ = ringEnrichVehicleListRow_;
window.ringSortVehicleList_ = ringSortVehicleList_;
window.ringLoadMyVehicles_ = ringLoadMyVehicles_;
window.ringFilterVehiclesByCategoryTab_ = ringFilterVehiclesByCategoryTab_;
window.normalizePlateSuffixInput_ = normalizePlateSuffixInput_;
window.formatPlateSuffixDisplay_ = formatPlateSuffixDisplay_;
window.ringParsePlateSuffixToForm_ = ringParsePlateSuffixToForm_;
window.ringBuildPlateSuffixFromForm_ = ringBuildPlateSuffixFromForm_;
window.ringFleetPlateSuffixChanged_ = ringFleetPlateSuffixChanged_;
window.ringApplyFleetPlateSuffixFromGas_ = ringApplyFleetPlateSuffixFromGas_;
window.ringMarkVehiclePlateSuffixPending_ = ringMarkVehiclePlateSuffixPending_;
window.enqueueRetryVehiclePlateSuffix_ = enqueueRetryVehiclePlateSuffix_;
window.ringEnqueuePlateAfterVehicleSave_ = ringEnqueuePlateAfterVehicleSave_;
window.ringVehicleSaveAllowsPlateFollowUp_ = ringVehicleSaveAllowsPlateFollowUp_;
window.ringPlateOnlyFallbackStillCurrent_ = ringPlateOnlyFallbackStillCurrent_;
window.ringGasResponseConfirmsPlateSuffix_ = ringGasResponseConfirmsPlateSuffix_;
window.ringGasSupportsPlateSuffixDedicated_ = ringGasSupportsPlateSuffixDedicated_;
window.ringRememberGasServerFeatures_ = ringRememberGasServerFeatures_;
window.ringResolveVehiclePlateSuffix_ = ringResolveVehiclePlateSuffix_;
window.ringFormatPlateSuffixDisplay_ = ringFormatPlateSuffixDisplay_;
window.normalizeFleetPlateKanaInput_ = normalizeFleetPlateKanaInput_;
window.ringFormatFleetPlateDisplay_ = ringFormatFleetPlateDisplay_;
window.ringNormalizeVehicleSearchDigits_ = ringNormalizeVehicleSearchDigits_;
window.ringParseYmdParts_ = ringParseYmdParts_;
window.ringYmdFromParts_ = ringYmdFromParts_;
window.ringAddMonthsToYmd_ = ringAddMonthsToYmd_;
window.ringShakenTwoMonthsBeforeYmd_ = ringShakenTwoMonthsBeforeYmd_;
window.ringYmdCompare_ = ringYmdCompare_;
window.ringFleetDateRangesOverlap_ = ringFleetDateRangesOverlap_;
window.ringFleetBookingBlocksCalendar_ = ringFleetBookingBlocksCalendar_;
window.ringFleetBookingBlocksAvailability_ = ringFleetBookingBlocksAvailability_;
window.ringFleetBookingBlocksVinForRange_ = ringFleetBookingBlocksVinForRange_;
window.ringFleetVinAvailableForRange_ = ringFleetVinAvailableForRange_;
window.ringFleetVinHasUncheckedOut_ = ringFleetVinHasUncheckedOut_;
window.ringFleetListActiveOutBookings_ = ringFleetListActiveOutBookings_;
window.ringFleetOutReturnIsOverdue_ = ringFleetOutReturnIsOverdue_;
window.ringFleetCheckoutStartAllowed_ = ringFleetCheckoutStartAllowed_;
window.ringReconcileVehicleRetryQueueAfterGetVehicles_ = ringReconcileVehicleRetryQueueAfterGetVehicles_;
window.ringFleetSearchAvailableVehicles_ = ringFleetSearchAvailableVehicles_;
window.ringFleetBookingsSyncIsFresh_ = ringFleetBookingsSyncIsFresh_;
window.ringFleetEnsureBookingsSyncedForRange_ = ringFleetEnsureBookingsSyncedForRange_;
window.ringFleetBookingCreateDefiniteError_ = ringFleetBookingCreateDefiniteError_;
window.ringFleetBookingCreateRejectMessage_ = ringFleetBookingCreateRejectMessage_;
window.ringFleetBookingUserMessage_ = ringFleetBookingUserMessage_;
window.ringFleetApplyDefiniteCreateReject_ = ringFleetApplyDefiniteCreateReject_;
window.ringFleetGasFailureFromCatch_ = ringFleetGasFailureFromCatch_;
window.mergeFleetBookingsForShop_ = mergeFleetBookingsForShop_;
window.ringFleetBookingOverlapsMonth_ = ringFleetBookingOverlapsMonth_;
window.ringFleetCalendarWeeksJst_ = ringFleetCalendarWeeksJst_;
window.ringFleetBookingBarInWeek_ = ringFleetBookingBarInWeek_;
window.ringFleetInspectYmdForVehicle_ = ringFleetInspectYmdForVehicle_;
window.syncFleetBookingsFromServer = syncFleetBookingsFromServer;
window.syncFleetBookingsForVinHistory_ = syncFleetBookingsForVinHistory_;
window.createFleetBookingOnServer_ = createFleetBookingOnServer_;
window.updateFleetBookingOnServer_ = updateFleetBookingOnServer_;
window.updateFleetPlateSuffixOnServer_ = updateFleetPlateSuffixOnServer_;
window.loadFleetBookingsLocal_ = loadFleetBookingsLocal_;
window.saveFleetBookingsForShop_ = saveFleetBookingsForShop_;
window.ringFleetBookingsShopKey_ = ringFleetBookingsShopKey_;
window.ringFleetHandleCreateBookingSubmit_ = ringFleetHandleCreateBookingSubmit_;
window.lookupFleetBookingByClientRequest_ = lookupFleetBookingByClientRequest_;
window.invalidateFleetBookingRequest_ = invalidateFleetBookingRequest_;
window.ringListFleetUnresolved_ = ringListFleetUnresolved_;
window.ringFleetSnapshotEquals_ = ringFleetSnapshotEquals_;
window.ringClearFleetCreateUnresolved_ = ringClearFleetCreateUnresolved_;
window.ringSaveFleetCreateUnresolved_ = ringSaveFleetCreateUnresolved_;
window.migrateLegacyFleetBookingsForShop_ = migrateLegacyFleetBookingsForShop_;
window.ringDaysUntilDate_ = ringDaysUntilDate_;
window.ringApplyVehicleInspectionDerivedFields_ = ringApplyVehicleInspectionDerivedFields_;
window.ringCalcInspectionScheduleDates_ = ringCalcInspectionScheduleDates_;
window.ringFormatInspectionScheduleDateJa_ = ringFormatInspectionScheduleDateJa_;
window.ringBuildInspectionScheduleDatesHtml_ = ringBuildInspectionScheduleDatesHtml_;
window.ringUpdateInspectionSchedulePanel_ = ringUpdateInspectionSchedulePanel_;
window.ringVehicleRecordSignature_ = ringVehicleRecordSignature_;
window.ringIsBizProfile_ = ringIsBizProfile_;
window.ringCanEditManagedVehicles_ = ringCanEditManagedVehicles_;
window.ringFindLocalVehicleIndexByOwner_ = ringFindLocalVehicleIndexByOwner_;
window.ringFindLocalVehicleByOwner_ = ringFindLocalVehicleByOwner_;
window.ringFindLocalVehicleIndexForProfile_ = ringFindLocalVehicleIndexForProfile_;
window.ringVehicleCloudUnsyncPending_ = ringVehicleCloudUnsyncPending_;
window.ringRemoveLocalVehicleFromList_ = ringRemoveLocalVehicleFromList_;
window.ringDeleteVehicleViaGas_ = ringDeleteVehicleViaGas_;
window.ringListTrashedVehiclesFromGas_ = ringListTrashedVehiclesFromGas_;
window.ringRestoreVehicleViaGas_ = ringRestoreVehicleViaGas_;
window.ringSyncAfterVehicleRestore_ = ringSyncAfterVehicleRestore_;
window.ringVehicleOwnerHasPendingVehicleQueue_ = ringVehicleOwnerHasPendingVehicleQueue_;
window.ringAbandonRetryQueueForVehicleOwner_ = ringAbandonRetryQueueForVehicleOwner_;
window.ringTryRemoveLocalVehicleAfterDeleteNotFound_ = ringTryRemoveLocalVehicleAfterDeleteNotFound_;
window.syncMaintenanceHistoryForVin = syncMaintenanceHistoryForVin;
window.ringPreviewDenied_ = ringPreviewDenied_;
window.ringPreviewAccessDenied_ = ringPreviewAccessDenied_;
window.ringHistoryKeywordHaystack_ = ringHistoryKeywordHaystack_;
window.ringHistoryListSlimRows_ = ringHistoryListSlimRows_;
window.ringClearAuthorizedHistoryViewForVin_ = ringClearAuthorizedHistoryViewForVin_;
window.ringWarmDisplayCaches_ = ringWarmDisplayCaches_;
window.ringScheduleWarmDisplayCaches_ = ringScheduleWarmDisplayCaches_;
window.ringMaybeResumeWarmDisplayCaches_ = ringMaybeResumeWarmDisplayCaches_;
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
        ringMaybeResumeWarmDisplayCaches_();
    });
}
window.ringReadWarmSettings_ = ringReadWarmSettings_;
window.ringWriteWarmSettings_ = ringWriteWarmSettings_;
window.ringReadWarmProgress_ = ringReadWarmProgress_;
window.ringDetailFindAuthorizedLog_ = ringDetailFindAuthorizedLog_;
window.ringDetailBeginAuthorizedView_ = ringDetailBeginAuthorizedView_;
window.ringDetailClearView_ = ringDetailClearView_;
window.ringDetailUserMessageRevoked_ = ringDetailUserMessageRevoked_;
window.ringDetailUserMessageSyncFailed_ = ringDetailUserMessageSyncFailed_;
window.ringDetailTargetMatches_ = ringDetailTargetMatches_;
window.ringReloadAuthorizedDetail_ = ringReloadAuthorizedDetail_;
window.ringLocalInspectionOwnerKey_ = ringLocalInspectionOwnerKey_;
window.ringLocalInspectionRowVisible_ = ringLocalInspectionRowVisible_;
window.ringHistoryPageEmergencyClear_ = ringHistoryPageEmergencyClear_;
window.ringRunPageSync_ = ringRunPageSync_;
window.ringSetPageSyncMeta_ = ringSetPageSyncMeta_;
window.ringGetPageSyncMeta_ = ringGetPageSyncMeta_;
window.ringMaintenanceLogsSignature_ = ringMaintenanceLogsSignature_;
window.ringShowSyncStatus_ = ringShowSyncStatus_;
window.ringFactoryVinSearchCacheKey_ = ringFactoryVinSearchCacheKey_;
window.ringFactoryVinHasLocalMaintenanceCache_ = ringFactoryVinHasLocalMaintenanceCache_;
window.ringFactoryVinSearchClassifyFetch_ = ringFactoryVinSearchClassifyFetch_;
window.ringFactoryVinSearchSetSyncMeta_ = ringFactoryVinSearchSetSyncMeta_;
window.ringFactoryVinSearchGetSyncMeta_ = ringFactoryVinSearchGetSyncMeta_;
window.ringFactoryVinSearchFormatSyncedAt_ = ringFactoryVinSearchFormatSyncedAt_;
window.ringFactoryVinSearchSetFlash_ = ringFactoryVinSearchSetFlash_;
window.ringFactoryVinSearchConsumeFlash_ = ringFactoryVinSearchConsumeFlash_;
window.ringSubmitShopRegister_ = ringSubmitShopRegister_;
window.ringParseShopRegisterErrorMessage_ = ringParseShopRegisterErrorMessage_;
window.ringInvoiceOcrCheckRegistrable_ = ringInvoiceOcrCheckRegistrable_;
window.ringShowInvoiceOcrRejectedDocumentModal_ = ringShowInvoiceOcrRejectedDocumentModal_;
window.ringFormatFactoryHistoryCardBodyHtml_ = ringFormatFactoryHistoryCardBodyHtml_;
window.renderMaintenanceItems = renderMaintenanceItems;
window.ringBuildMaintenanceDisplayGroups_ = ringBuildMaintenanceDisplayGroups_;
window.ringConfirmMaintenanceRow = ringConfirmMaintenanceRow;
window.ringMountMaintenanceItemsPreview_ = ringMountMaintenanceItemsPreview_;
window.ringSyncMaintenancePreview_ = ringSyncMaintenancePreview_;
window.ringGetShopDivisionLabel_ = ringGetShopDivisionLabel_;
window.ringUpdateShopType_ = ringUpdateShopType_;
window.ringGetStaffAdminUrl_ = ringGetStaffAdminUrl_;
window.ringApplyShopTypeChangeSession_ = ringApplyShopTypeChangeSession_;

document.addEventListener('blur', function (e) {
    if (ringIsVinInputEl_(e.target)) ringApplyVinInputFormat_(e.target);
}, true);

window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#inVin, #vinInput, input[data-vin-input="true"], input[data-key="vin"]').forEach(ringInitVinInputAttrs_);
});

/**
 * かかりつけ店舗の自動登録処理（?shop= / pending）
 */
var RING_PENDING_FAV_SHOP_KEY = 'ring_pending_fav_shop';

async function ringPromptAndSaveFavShop_(shopId) {
    shopId = String(shopId || '').trim();
    if (!shopId || ringIsDemoGasOffline_()) return { ok: false };
    var context = ringCaptureRequestContext_();
    if (!ringFavoriteLocalKey_()) return {ok:false};
    var info = {};
    try {
        var res = await fetch(GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ action: 'get_shop_info', shopId: shopId })
        });
        var data = await res.json();
        if (!data || data.success !== true || !data.info) {
            return { ok: false, shopInfoFailed: true };
        }
        info = data.info;
        if (!String(info.shopName || '').trim()) {
            return { ok: false, shopInfoFailed: true };
        }
    } catch (e) {
        return { ok: false, commError: true };
    }
    if (!ringRequestContextIsCurrent_(context)) return {ok:false};
    var ok = false;
    if (typeof showRingConfirm === 'function') {
        var confirmMsg = String(info.shopName).trim() + 'を登録しますか？ 管理中の車両の非公開整備履歴もこの店舗に共有されます。車両別に変更できます。';
        ok = await showRingConfirm({
            title: 'かかりつけ工場の登録',
            message: confirmMsg,
            okLabel: '登録する',
            cancelLabel: 'キャンセル'
        });
    }
    if (!ok || !ringRequestContextIsCurrent_(context)) return { ok: false, cancelled: true };
    try { var confirmed = await sendToGAS_Safe('owner_register_favorite_shop', {shopId: shopId});
        if (!confirmed || confirmed.success !== true || confirmed.shopId !== shopId) throw new Error('FAVORITE_UNCONFIRMED'); }
    catch (err) { return {ok:false, commError:true}; }
    if (!ringRequestContextIsCurrent_(context)) return {ok:false, cancelled:true};
    ringFavoriteReadGeneration_++;
    var row = {
        favoriteSource: 'gas',
        shopId: shopId,
        shopName: (info.shopName && String(info.shopName).trim()) ? String(info.shopName).trim() : '登録されたお店',
        factoryNumber: (info.factoryNumber && String(info.factoryNumber).trim()) ? String(info.factoryNumber).trim() : '---',
        address: info.address || '',
        tel: info.tel || '',
        email: info.email || '',
        lineUrl: info.lineUrl || '#'
    };
    if (row.lineUrl === '') row.lineUrl = '#';
    if (!ringRequestContextIsCurrent_(context)) return {ok:false};
    var fav = loadFavShops().filter(function (s) { return s.shopId !== shopId || s.favoriteSource !== 'gas'; })
        .map(function (s) {
            return s.shopId === shopId ? Object.assign({}, s, {shopId:'FAV-LOCAL-' + ringGenerateMaintenanceLogId_(), favoriteSource:'manual'}) : s;
        });
    fav.push(row);
    ringSaveFavShops_(fav);
    if (typeof showToast === 'function') showToast('success', 'かかりつけに追加しました');
    return { ok: true };
}

async function ringProcessPendingFavShop_() {
    var shopId = localStorage.getItem(RING_PENDING_FAV_SHOP_KEY);
    if (!shopId) return;
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (!profile || String(profile.shopType || '') !== 'user') return;
    try {
        var result = await ringPromptAndSaveFavShop_(String(shopId).trim());
        if (result && result.ok && !result.duplicate && typeof showWelcomePopup === 'function') {
            showWelcomePopup(false);
        }
    } finally {
        localStorage.removeItem(RING_PENDING_FAV_SHOP_KEY);
    }
}

window.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const shopId = urlParams.get('shop');
    const profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;

    if (shopId) {
        window.history.replaceState(null, null, window.location.pathname);
        if (!profile) {
            localStorage.setItem(RING_PENDING_FAV_SHOP_KEY, String(shopId).trim());
            return;
        }
        if (String(profile.shopType || '') !== 'user') return;
        const res = await ringPromptAndSaveFavShop_(shopId);
        if (res && res.ok && !res.duplicate && typeof showWelcomePopup === 'function') {
            showWelcomePopup(false);
        }
        return;
    }

    await ringProcessPendingFavShop_();
});

function showWelcomePopup(isAlreadyRegistered) {
    const title = isAlreadyRegistered ? "いつもご利用ありがとうございます" : "登録しました";
    const msg = isAlreadyRegistered 
        ? "かかりつけの店舗として登録済みです。" 
        : "右上のアイコンから、いつでもお店の情報確認や予約ができます。";

    const popupHtml = `
    <style>
      #nappy-welcome-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100vh; background: rgba(0,0,0,0.6); z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); animation: fadeIn 0.3s; padding: 20px; box-sizing: border-box;}
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      .welcome-card { background: #fff; border-radius: 24px; padding: 32px 24px; max-width: 400px; width: 100%; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.2); position: relative;}
      .welcome-icon { font-size: 48px; margin-bottom: 16px; }
      .welcome-title { font-size: 20px; font-weight: 900; color: #166534; margin: 0 0 12px; }
      .welcome-desc { font-size: 14px; font-weight: 700; color: #4b5563; line-height: 1.6; margin: 0 0 24px; }
      
      .install-guide { background: #f0fdf4; border: 2px dashed #bbf7d0; border-radius: 12px; padding: 16px; margin-bottom: 24px; text-align: left;}
      .install-guide p { margin: 0 0 8px; font-size: 13px; font-weight: 800; color: #15803d; }
      .install-guide ul { margin: 0; padding-left: 20px; font-size: 12px; color: #166534; font-weight: 700; line-height: 1.5; }
      
      .btn-next { display: block; width: 100%; padding: 16px; background: #22c55e; color: white; border: none; border-radius: 999px; font-size: 16px; font-weight: 900; text-decoration: none; cursor: pointer; box-shadow: 0 4px 12px rgba(34,197,94,0.3); transition: transform 0.1s;}
      .btn-next:active { transform: scale(0.98); }
      .btn-close { background: none; border: none; color: #9ca3af; font-size: 13px; font-weight: 800; margin-top: 16px; text-decoration: underline; cursor: pointer; }
    </style>
    <div id="nappy-welcome-overlay">
      <div class="welcome-card">
        <div class="welcome-icon">🎉</div>
        <h2 class="welcome-title">${title}</h2>
        <p class="welcome-desc">${msg}</p>
        <div class="install-guide">
          <p>💡 アプリとして使うには</p>
          <ul>
            <li>iPhone: 下の「共有[↑]」から「ホーム画面に追加」</li>
            <li>Android: 右上の「︙」から「ホーム画面に追加」</li>
          </ul>
        </div>
        <a href="car_add.html" class="btn-next">🚗 さっそくマイカーを登録する</a>
        <button class="btn-close" onclick="document.getElementById('nappy-welcome-overlay').remove()">あとで</button>
      </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', popupHtml);
}

/**
 * 設定メニュー配下のサポート・法務ページから戻る（履歴優先・セッション維持）
 */
function ringBackFromSupportPage() {
    if (typeof history !== 'undefined' && history.length > 1) {
        history.back();
        return;
    }
    var profile = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    if (profile && typeof ringGetHomeForProfile === 'function') {
        location.href = ringGetHomeForProfile(profile);
        return;
    }
    if (typeof ringGoToTopMenu === 'function') ringGoToTopMenu();
}

/**
 * レンタカー・代車管理から開いた車両ページの戻り先。
 * URL の from=rental_fleet を起点に、同じ店舗・同じ車両の間だけ sessionStorage で引き継ぐ
 * （整備履歴 → 車両情報 → 整備履歴 → 戻る でもレンタカー管理へ戻れるように）。
 */
var RING_FLEET_BACK_ORIGIN_KEY = 'ring_fleet_back_origin_v1';
var RING_FLEET_BACK_ORIGIN_TTL_MS = 2 * 60 * 60 * 1000;

function ringFleetBackScope_() {
    var p = typeof getCurrentProfile === 'function' ? getCurrentProfile() : null;
    return p ? ringFleetBookingsCacheKey_(p) : '';
}

function ringClearFleetBackOrigin_() {
    try { sessionStorage.removeItem(RING_FLEET_BACK_ORIGIN_KEY); } catch (e) { /* ignore */ }
}

/** レンタカー管理からの遷移元を VIN 単位で即時記録（遷移先の読込完了を待たない） */
function ringNoteFleetBackOriginForVin_(vin) {
    try {
        var v = _normalize(String(vin || ''));
        if (!v || !/(?:^|\/)rental_fleet\.html$/.test(location.pathname || '') || !ringFleetBackScope_()) return;
        sessionStorage.setItem(RING_FLEET_BACK_ORIGIN_KEY, JSON.stringify({
            vin: v, scope: ringFleetBackScope_(), at: Date.now()
        }));
    } catch (e) { /* ignore */ }
}

function ringNoteFleetBackOrigin_() {
    // Destination query parameters are hints only; the origin must have recorded the navigation.
}

function ringCameFromFleet_(vin) {
    try {
        var params = new URLSearchParams(location.search || '');
        var raw = safeJsonParse(sessionStorage.getItem(RING_FLEET_BACK_ORIGIN_KEY), null);
        var age = raw ? Date.now() - raw.at : -1;
        if (!raw || !raw.at || age < 0 || age > RING_FLEET_BACK_ORIGIN_TTL_MS) return false;
        var v = _normalize(String(vin || params.get('vin') || ''));
        var scope = ringFleetBackScope_();
        return !!v && !!scope && raw.vin === v && raw.scope === scope;
    } catch (e) { return false; }
}

/** 車両一覧への戻り先（レンタカー管理から来た場合は rental_fleet.html） */
function ringManagedVehicleListUrl_(vin) {
    return ringCameFromFleet_(vin) ? 'rental_fleet.html' : 'vehicles.html';
}

(function ringInitFleetBackOrigin_() {
    function run() {
        try {
            if (typeof location === 'undefined' || typeof sessionStorage === 'undefined') return;
            var path = String(location.pathname || '');
            if (/(?:^|\/)(?:vehicles|rental_fleet|factory_home|dealer_home|user_home)\.html$/.test(path)) {
                ringClearFleetBackOrigin_();
            } else {
                ringNoteFleetBackOrigin_();
            }
        } catch (e) { /* ignore */ }
    }
    // from=rental_fleet は head の app.js 読込時点で即記録（次画面へ早遷移しても失わない）
    try { run(); } catch (eInitFleetBack) { /* ignore */ }
    if (typeof document !== 'undefined' && document.readyState === 'loading' && document.addEventListener) {
        document.addEventListener('DOMContentLoaded', run);
    } else if (typeof setTimeout === 'function') {
        setTimeout(run, 0);
    }
})();

/**
 * 戻る処理。第1引数に URL を渡した場合は replace で遷移（履歴への push を避ける）。
 * 未指定のときだけ history.back() を試す。
 */
function goBackSmart(fallbackUrl) {
    if (fallbackUrl) {
        if (typeof ringIsIndexTopUrl_ === 'function' && ringIsIndexTopUrl_(fallbackUrl)) {
            ringGoToTopMenu();
            return;
        }
        window.location.replace(fallbackUrl);
        return;
    }
    if (history.length > 1) {
        history.back();
    } else {
        ringGoToTopMenu();
    }
}

/**
 * 共通ローディング表示の生成
 */
function injectLoadingOverlay() {
    if (document.getElementById('ring-loading-overlay')) return;
    const loadingHtml = `
    <div class="loading-overlay" id="ring-loading-overlay">
      <div class="loading-arrows">
        <div class="loading-arrow arrow-blue"></div>
        <div class="loading-arrow arrow-red"></div>
        <div class="loading-arrow arrow-yellow"></div>
      </div>
      <div class="loading-title" id="ring-loading-title">処理中</div>
      <div class="loading-elapsed" id="ring-loading-elapsed" aria-live="polite"></div>
      <div class="loading-text" id="ring-loading-text">少々お待ちください</div>
      <button type="button" class="loading-cancel-btn" id="ring-loading-cancel" style="display:none">キャンセル</button>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', loadingHtml);
}
window.addEventListener('DOMContentLoaded', injectLoadingOverlay);
window.addEventListener('DOMContentLoaded', function () {
    if (typeof ringInitSystemMonitoring === 'function') ringInitSystemMonitoring();
});

var __ringLoadingTick = null;
var __ringLoadingBaseText = '';

/**
 * 共通ローディング表示
 * @param {string} [title]
 * @param {string} [text]
 * @param {{ cancelable?: boolean, onCancel?: () => void }} [opts]
 */
function showLoading(title = "お待ちください", text = "少々お待ちください…", opts) {
    opts = opts || {};
    injectLoadingOverlay();
    hideLoading(true);
    const overlay = document.getElementById('ring-loading-overlay');
    const titleEl = document.getElementById('ring-loading-title');
    const textEl = document.getElementById('ring-loading-text');
    const elapsedEl = document.getElementById('ring-loading-elapsed');
    const cancelBtn = document.getElementById('ring-loading-cancel');
    if (titleEl) titleEl.textContent = title;
    __ringLoadingBaseText = text || '';
    if (textEl) textEl.textContent = __ringLoadingBaseText;
    if (elapsedEl) elapsedEl.textContent = '';
    if (overlay) overlay.classList.add('show');
    var start = Date.now();
    if (__ringLoadingTick) clearInterval(__ringLoadingTick);
    __ringLoadingTick = setInterval(function () {
        var sec = Math.floor((Date.now() - start) / 1000);
        if (elapsedEl) elapsedEl.textContent = sec > 0 ? '経過 ' + sec + ' 秒' : '';
        if (textEl) {
            if (sec >= 15) {
                textEl.textContent = '時間がかかっています。通信環境をご確認ください…';
            } else if (sec >= 6) {
                textEl.textContent = 'まだできない場合は、処理が重い可能性があります…';
            } else {
                textEl.textContent = __ringLoadingBaseText;
            }
        }
    }, 400);
    if (cancelBtn) {
        cancelBtn.style.display = opts.cancelable ? 'inline-block' : 'none';
        cancelBtn.onclick = opts.cancelable ? function () {
            hideLoading();
            if (typeof opts.onCancel === 'function') opts.onCancel();
        } : null;
    }
}

/**
 * @param {boolean} [silent] タイマーのみ解除（連続の showLoading 用。オーバーレイは閉じない）
 */
function hideLoading(silent) {
    if (__ringLoadingTick) {
        clearInterval(__ringLoadingTick);
        __ringLoadingTick = null;
    }
    if (silent) return;
    const el = document.getElementById('ring-loading-overlay');
    if (el) el.classList.remove('show');
}

/**
 * トースト通知
 * @param {'success'|'error'|'info'} type
 * @param {string} message
 * @param {number} duration ミリ秒（省略時: success=1500, error=3500）
 */
function showToast(type, message, duration) {
    const ms = duration !== undefined ? duration : (type === 'error' ? 3500 : (type === 'warning' ? 2800 : 1500));
    let el = document.getElementById('ring-toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'ring-toast';
        document.body.appendChild(el);
    }
    el.className = 'ring-toast ring-toast--' + type;
    el.textContent = message;
    el.classList.add('ring-toast--show');
    clearTimeout(el._toastTimer);
    el._toastTimer = setTimeout(() => {
        el.classList.remove('ring-toast--show');
    }, ms);
}

/**
 * 作業日（#inDate type="date"）の選択可能範囲: 過去14日〜本日（JST ローカル日付）
 * @returns {{ min: string, max: string, today: string }}
 */
function ringGetWorkDateBounds_() {
    var today = new Date();
    var offset = today.getTimezoneOffset() * 60000;
    var localToday = new Date(today.getTime() - offset);
    var todayStr = localToday.toISOString().split('T')[0];
    var limitDate = new Date(localToday.getTime());
    limitDate.setDate(limitDate.getDate() - 14);
    var minStr = limitDate.toISOString().split('T')[0];
    return { min: minStr, max: todayStr, today: todayStr };
}

/** 作業日入力のみ対象（#inShaken / #inExpiry / hidden #inDate は除外） */
function ringIsWorkDateInput_(el) {
    return !!(
        el &&
        el instanceof HTMLInputElement &&
        el.id === 'inDate' &&
        el.type === 'date'
    );
}

/** 第1防衛: ピッカー表示直前に min/max を動的付与 */
function ringApplyWorkDateBounds_(el) {
    if (!ringIsWorkDateInput_(el)) return;
    var bounds = ringGetWorkDateBounds_();
    el.setAttribute('min', bounds.min);
    el.setAttribute('max', bounds.max);
}

/** 第2防衛: 範囲外の選択を本日にクランプ */
function ringClampWorkDateInput_(el) {
    if (!ringIsWorkDateInput_(el)) return;
    var val = el.value;
    if (!val) return;
    var bounds = ringGetWorkDateBounds_();
    if (val >= bounds.min && val <= bounds.max) return;
    alert('作業日は本日か、過去14日以内のみ選択可能です。');
    el.value = bounds.today;
}

/** document 委譲による作業日カレンダーロック（iOS ネイティブ date 対策） */
function ringInitWorkDateCalendarLock_() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (window.__ringWorkDateLockInit) return;
    window.__ringWorkDateLockInit = true;

    document.addEventListener('focusin', function (e) {
        try {
            if (ringIsWorkDateInput_(e.target)) ringApplyWorkDateBounds_(e.target);
        } catch (_) {}
    });

    document.addEventListener('click', function (e) {
        try {
            if (ringIsWorkDateInput_(e.target)) ringApplyWorkDateBounds_(e.target);
        } catch (_) {}
    });

    document.addEventListener('change', function (e) {
        try {
            if (ringIsWorkDateInput_(e.target)) ringClampWorkDateInput_(e.target);
        } catch (_) {}
    });
}

ringInitWorkDateCalendarLock_();

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
        ringInitAutoGrowTextareas();
        var titleSel = document.getElementById('inTitle');
        if (titleSel && titleSel.tagName === 'SELECT' && !titleSel.options.length) {
            ringInitWorkTitleSelect(titleSel);
        }
        if (titleSel && titleSel.tagName === 'SELECT') {
            titleSel.addEventListener('change', function () {
                ringValidateWorkTitleSelect(titleSel);
                ringSyncShakenExpiryBlock_();
            });
        }
        if (document.getElementById('shakenExpiryBlock')) {
            ringSyncShakenExpiryBlock_();
        }
    });
}
