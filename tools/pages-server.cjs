// Same local-only server for interactive previews and Pages smoke tests.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const staged = path.resolve(__dirname, '../_site');
const types = {
  '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2',
  '.woff':'font/woff', '.ttf':'font/ttf', '.wasm':'application/wasm', '.webmanifest':'application/manifest+json'
};

const server = http.createServer((req, res) => {
  let relative;
  try {
    relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (relative.startsWith('/Runalis/')) relative = relative.slice('/Runalis'.length);
  if (relative.endsWith('/')) relative += 'index.html';
  const file = path.resolve(staged, '.' + relative);
  if (!file.startsWith(staged + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});

module.exports = server;
if (require.main === module) {
  if (!fs.existsSync(path.join(staged,'index.html'))) throw Error('Run npm run build before previewing.');
  server.listen(Number(process.argv[2] || 8766),'127.0.0.1',()=>{
    console.log('Runalis preview at http://127.0.0.1:'+server.address().port+'/Runalis/');
  });
}
