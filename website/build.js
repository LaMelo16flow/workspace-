// Makes the files for the public Hugging Face Space in website/out. Needs: npm i esbuild@0.21.5
// The scripts come from this public repository through jsDelivr, fixed to one commit and checked by their hash.
// Run it once to write website/app.js, push that, then run it again with the commit: node website/build.js <commit>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { transformSync } = require('esbuild');
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'out'), LIB = 'v1.1.0', hash = b => 'sha384-' + crypto.createHash('sha384').update(b).digest('base64');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), [all, code] = html.match(/<script>\n([\s\S]*)<\/script>/), lib = fs.readFileSync(path.join(root, 'vendor/three-bundle.js'));
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('Not found once: ' + a); return s.replace(a, () => b) };
let js = swap(code, "script('vendor/three-bundle.js')", `script('https://cdn.jsdelivr.net/gh/LaMelo16flow/workspace-@${LIB}/vendor/three-bundle.js','${hash(lib)}')`);
js = swap(swap(js, 'script=u=>new', 'script=(u,sum)=>new'), 's.src=u;', "s.src=u;if(sum){s.integrity=sum;s.crossOrigin='anonymous'}");
js = swap(js, "script('src/viewer3d.js')", "script('viewer3d.js')");
const SEAL = '932a562a66580f0919bd1a31659e43dcaaeb9d1f'; // the commit that holds vendor/seal.js
js = swap(js, "script('vendor/seal.js')", `script('https://cdn.jsdelivr.net/gh/LaMelo16flow/workspace-@${SEAL}/vendor/seal.js','${hash(fs.readFileSync(path.join(root, 'vendor/seal.js')))}')`);
js = transformSync(js, { minify: true, charset: 'utf8', target: 'es2022' }).code;
const app = path.join(__dirname, 'app.js'), commit = process.argv[2];
if (!commit) { fs.writeFileSync(app, js); console.log('Wrote website/app.js. Commit and push it, then run this again with that commit.'); process.exit() }
if (fs.readFileSync(app, 'utf8') !== js) throw Error('website/app.js is out of date. Run this without a commit first.');
const load = `<script src="https://cdn.jsdelivr.net/gh/LaMelo16flow/workspace-@${commit}/website/app.js" integrity="${hash(js)}" crossorigin="anonymous" onerror="document.getElementById('state').textContent='My workplace could not load. Check your connection and reload the page.'"></script>`;
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), swap(html, all, load));
fs.copyFileSync(path.join(root, 'src/viewer3d.js'), path.join(out, 'viewer3d.js'));
for (const f of ['README.md', 'oauth-client.json']) fs.copyFileSync(path.join(__dirname, f), path.join(out, f));
