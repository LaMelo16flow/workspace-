// Puts the same files as the website into the Windows app.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = path.join(__dirname, 'app');
fs.rmSync(out, { recursive: true, force: true });
for (const f of ['index.html', 'src/viewer3d.js', 'src/paint3d.js', 'vendor/three-bundle.js', 'vendor/seal.js', 'vendor/three-LICENSE.txt']) {
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.copyFileSync(path.join(root, f), path.join(out, f));
}
fs.copyFileSync(path.join(root, 'helper/index.mjs'), path.join(out, 'helper.mjs'));
