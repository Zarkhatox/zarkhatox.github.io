// Serveur local de prévisualisation, sans dépendance supplémentaire.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const root = path.resolve(__dirname);
const port = Number(process.env.WIKISAAC_PORT || 8765);
const openBrowser = process.argv.includes('--open');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.tsv':'text/plain; charset=utf-8', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end('Bad request'); return; }
  // Le dépôt Git ne fait pas partie des fichiers servis par l’application.
  if (pathname.split(/[\\/]/).some(part => part.toLowerCase() === '.git')) { response.writeHead(403).end('Forbidden'); return; }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { response.writeHead(404).end('Not found'); return; }
    response.writeHead(200, { 'Content-Type':types[path.extname(file)] || 'application/octet-stream' });
    response.end(data);
  });
});
server.on('error', error => {
  if (error.code === 'EADDRINUSE' && openBrowser) {
    console.log('Le port habituel est occupe ; choix automatique d’un autre port.');
    server.listen(0, '127.0.0.1');
  } else {
    console.error('Impossible de demarrer Wikisaac :', error.message);
    process.exitCode = 1;
  }
});
server.on('listening', () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log(`Wikisaac : ${url}`);
  console.log('Laissez cette fenetre ouverte. Fermez-la pour quitter.');
  if (openBrowser) {
    if (process.platform !== 'win32') {
      console.log('Ouvrez cette adresse dans votre navigateur.');
      return;
    }
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], error => {
      if (error) console.error('Ouverture automatique impossible. Ouvrez cette adresse dans votre navigateur :', url);
    });
  }
});
server.listen(port, '127.0.0.1');
