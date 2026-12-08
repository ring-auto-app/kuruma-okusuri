/**
 * Write exact release bytes into the git index (--no-filters) for Actions checkout parity.
 * Does not change working tree files. Run from repo root after syncing public bytes on disk.
 */
const { execFileSync, execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const manifest = require('./manifest.json');
const allowed = require('./paths.json');
const root = path.resolve(__dirname, '..');
let staged = 0;
let bad = 0;
for (const name of allowed) {
  const disk = path.join(root, name.replace(/\//g, path.sep));
  const data = fs.readFileSync(disk);
  const sha256 = crypto.createHash('sha256').update(data).digest('hex');
  if (sha256 !== manifest[name]) {
    console.error('DISK_MANIFEST_MISMATCH', name);
    bad++;
    continue;
  }
  const blob = execFileSync('git', ['hash-object', '-w', '--no-filters', '--stdin'], {
    cwd: root,
    input: data,
    encoding: 'utf8'
  }).trim();
  execFileSync('git', ['update-index', '--no-assume-unchanged', '--no-skip-worktree', '--add', '--cacheinfo', `100644,${blob},${name}`], {
    cwd: root
  });
  staged++;
}
if (bad) process.exit(1);
console.log('Indexed', staged, 'release files with manifest-matched bytes');