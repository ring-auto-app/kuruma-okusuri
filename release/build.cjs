const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const [source, output] = process.argv.slice(2);
const manifest = require('./manifest.json');
if (!source || !output || fs.existsSync(output)) throw Error('Specify a new output directory');
const allowed = require('./paths.json');
if (allowed.length !== 91 || new Set(allowed).size !== allowed.length) throw Error('Invalid release inventory');
for (const name of allowed) {
  const components = name.split('/');
  if (components.some(s => !s || s === '.' || s === '..' || /[^a-z0-9._-]/i.test(s))) throw Error('Unsafe release path');
  let file = path.resolve(source);
  for (const part of components) { file = path.join(file,part); if (fs.lstatSync(file).isSymbolicLink()) throw Error('Link in release source'); }
  const data = fs.readFileSync(file);
  if (crypto.createHash('sha256').update(data).digest('hex') !== manifest[name]) throw Error('Release bytes differ: '+name);
  const dest = path.join(output,name);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data,{flag:'wx'});
}
console.log('Verified and staged',allowed.length,'release files');