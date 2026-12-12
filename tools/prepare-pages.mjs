// Package the static game without changing Live Server development files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { content } from '../3d/content.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
const files = new Set();

function add(relative) {
  relative = relative.replaceAll('\\', '/');
  if (files.has(relative)) return;
  if (relative.startsWith('/') || relative.split('/').includes('..')) throw new Error(`Unsafe path: ${relative}`);
  let current = root;
  for (const part of relative.split('/')) {
    if (!fs.readdirSync(current).includes(part)) throw new Error(`Missing file or incorrect case: ${relative}`);
    current = path.join(current, part);
  }
  if (!fs.statSync(current).isFile()) throw new Error(`Not a regular file: ${relative}`);
  files.add(relative);
  if (relative.endsWith('.js')) {
    const source = fs.readFileSync(current, 'utf8');
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"]+)['"]/g)) {
      if (!match[1].startsWith('.')) throw new Error(`Non-relative module in ${relative}: ${match[1]}`);
      add(path.posix.normalize(path.posix.join(path.posix.dirname(relative), match[1].split(/[?#]/)[0])));
    }
  }
}

function addDirectory(relative) {
  for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
    const name = `${relative}/${entry.name}`;
    if (entry.isDirectory()) addDirectory(name);
    else if (/\.(png|webp|jpg|jpeg|svg|json|woff2?|ttf|otf|ogg|mp3|wav)$/i.test(name)) add(name);
  }
}

add('index.html');
add('3d/index.html');
add('3d/chapter.css');
add('3d/play.js');
add('3d/chapter.pck');
for (const name of ['godot.js','godot.wasm','godot.audio.worklet.js','godot.audio.position.worklet.js','LICENSE.txt','COPYRIGHT.txt']) add('3d/vendor/'+name);
add('src/boot.js');
add('src/startup.js');
add('manifest.webmanifest');
add('src/main.js');
add('src/vendor/peerjs-LICENSE.txt');
// Some shared menu styles are loaded on demand from JavaScript.
for (const name of fs.readdirSync(root)) if (name.endsWith('.css')) add(name);
add('assets/art/runalis-main-menu.png');
for (const directory of ['assets/art/sprites', 'assets/art/caravan-opening', 'assets/combat-icons', 'assets/environment', 'assets/skill-tree-icons', 'assets/ui']) addDirectory(directory);
for (const name of fs.readdirSync(path.join(root, 'assets/ui/fonts'))) if (name.endsWith('-OFL.txt')) add(`assets/ui/fonts/${name}`);
for (const icon of JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8')).icons) {
  if (!files.has(icon.src)) throw new Error(`App icon absent from deployment: ${icon.src}`);
}

// Validate literal resource references. Template-generated sprite/icon URLs are
// covered by including their complete runtime directories and browser testing.
for (const relative of files) {
  if (!/\.(html|css|js)$/.test(relative) || relative.startsWith('3d/vendor/')) continue;
  const source = fs.readFileSync(path.join(root, relative), 'utf8');
  const refs = [
    ...source.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g),
    ...source.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g),
    ...source.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g),
  ];
  for (const [, ref] of refs) {
    if (ref.includes('${') || /^(?:data:|https?:|#)/.test(ref)) continue;
    if (ref.startsWith('/')) throw new Error(`Domain-root resource in ${relative}: ${ref}`);
    // JavaScript-generated HTML uses document-relative src/href; new URL uses
    // module-relative ../ paths. CSS URLs are relative to the stylesheet.
    const base = relative.endsWith('.js') && !ref.startsWith('../') ? '' : path.posix.dirname(relative);
    const resolved = path.posix.normalize(path.posix.join(base, ref.split(/[?#]/)[0]));
    if (/\.(png|webp|jpg|svg|css|js|woff2?|ttf|otf|ogg|mp3|wav|json|webmanifest)$/.test(resolved) && !files.has(resolved)) {
      throw new Error(`Resource absent from deployment: ${relative} -> ${resolved}`);
    }
  }
}

// Only this fixed generated directory may be replaced.
// Version the complete module graph together. Updating only main.js leaves
// cached imports (including mobile menus) from the previous release in use.
const releaseHash = createHash('sha256');
releaseHash.update(fs.readFileSync(path.join(root, 'package-lock.json')));
for (const relative of [...files].sort()) {
  if (/\.(html|css|js|webmanifest|pck|wasm)$/.test(relative)) releaseHash.update(relative).update(fs.readFileSync(path.join(root, relative)));
}
const release = releaseHash.digest('hex').slice(0, 16);
const versioned = ref => `${ref.split(/[?#]/)[0]}?v=${release}`;
if (path.dirname(output) !== path.resolve(root)) throw new Error('Output must stay inside the project');
fs.rmSync(output, { recursive: true, force: true });
for (const relative of files) {
  const destination = path.join(output, relative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  if (relative === '3d/content.js') {
    fs.writeFileSync(destination, 'export const content = ' + JSON.stringify(content) + ';\n');
  } else if (relative.endsWith('.js') && !relative.startsWith('3d/vendor/')) {
    const source = fs.readFileSync(path.join(root, relative), 'utf8');
    fs.writeFileSync(destination, source.replace(/((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"])(\.[^'"]+)(['"])/g, (_, prefix, ref, suffix) => `${prefix}${versioned(ref)}${suffix}`));
  } else if (relative.endsWith('.html')) {
    const source = fs.readFileSync(path.join(root, relative), 'utf8');
    fs.writeFileSync(destination, source.replace('name="runalis-release" content="development"',`name="runalis-release" content="${release}"`).replace(/((?:src|href)\s*=\s*['"])([^'"]+\.(?:js|css)(?:\?[^'"]*)?)(['"])/g, (_, prefix, ref, suffix) => `${prefix}${versioned(ref)}${suffix}`));
  } else fs.copyFileSync(path.join(root, relative), destination);
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
// One download for the startup graph avoids hundreds of concurrent requests on
// mobile connections. Keep it in src/ so import.meta.url asset paths stay valid.
const bundle = await build({
  entryPoints: [path.join(root, 'src/boot.js')],
  outfile: path.join(output, 'src/boot.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['safari15.4', 'chrome100', 'firefox100'],
  minify: true,
  legalComments: 'inline',
  metafile: true
});
const bootOutput = Object.values(bundle.metafile.outputs).find(file => file.entryPoint);
console.log(`Bundled ${Object.keys(bundle.metafile.inputs).length} startup modules into one ${(bootOutput.bytes / 1024 / 1024).toFixed(1)} MiB download.`);
fs.writeFileSync(path.join(output, 'release.json'),JSON.stringify({release})+'\n');
const bytes = [...files].reduce((sum, name) => sum + fs.statSync(path.join(output, name)).size, 0);
console.log(`Prepared ${files.size} game files (${(bytes / 1024 / 1024).toFixed(1)} MiB) in _site; resource paths and module filename case validated.`);
