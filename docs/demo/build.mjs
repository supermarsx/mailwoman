/** Package the unmodified Vite production bundle for the GitHub Pages sandbox. */
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const demo = dirname(fileURLToPath(import.meta.url));
const root = resolve(demo, '../..');
const source = resolve(root, 'apps/web/dist');
const site = resolve(process.argv[2] ?? resolve(demo, '../.vitepress/dist'));
const docsBase = (process.argv[3] ?? process.env.DOCS_BASE ?? '/mailwoman/').replace(/\/+$/, '');
if (!/^\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]*$/.test(docsBase) && docsBase !== '') {
  throw new Error('Invalid docs base path');
}
const prefix = docsBase + '/demo/live';
const target = resolve(site, 'demo/live');
const sourceHtml = await readFile(resolve(source, 'index.html'), 'utf8');
if (!sourceHtml.includes('mw-boot-manifest') || !sourceHtml.includes('./assets/index-')) {
  throw new Error('Build apps/web before packaging the demo');
}
const version = JSON.parse(await readFile(resolve(root, 'apps/web/package.json'), 'utf8')).version;
if (!/^[\w.-]+$/.test(version)) throw new Error('Unexpected package version');
await mkdir(target, {recursive:true});
// No Mailwoman service worker or background send/replay is shipped in this demo.
await cp(source, target, {recursive:true,filter:path=>!/(?:^|\/)(?:index\.html|sw\.js|\.gitkeep)$|\.(?:br|gz|map)$/.test(path)});
await cp(resolve(demo,'sandbox.js'),resolve(target,'sandbox.js'));
await cp(resolve(demo,'sandbox.css'),resolve(target,'sandbox.css'));

function page(admin) {
  const name = admin ? 'Admin console' : 'Mail client';
  const csp = "default-src 'self'; connect-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
  return sourceHtml
    .replaceAll('./assets/',prefix+'/assets/')
    .replace(/(href|src)="\.\/([^"]+)"/g,(_match,attribute,file)=>attribute+'="'+prefix+'/'+file+'"')
    .replace(/(<meta charset="UTF-8"\s*\/?>)/i,`$1
    <meta http-equiv="Content-Security-Policy" content="${csp}">
    ${admin?'<meta name="mw-console" content="admin">':''}
    <meta name="mw-demo-version" content="${version}">
    <script src="${prefix}/sandbox.js"></script>
    <link rel="stylesheet" href="${prefix}/sandbox.css">`)
    .replace('<title>Mailwoman</title>',`<title>Mailwoman · ${name} demo</title>`)
    .replace('<body>',`<body>
      <aside class="mw-public-demo" aria-label="Public demo controls">
        <strong>Demo</strong><span>Sample data · No delivery · Admin read-only</span>
        <a href="${prefix}/">Mail client</a><a href="${prefix}/admin/">Admin console</a>
        <a href="${admin?prefix+'/admin/':prefix+'/'}" aria-label="Reset demo view">Reset</a>
      </aside>`);
}
await writeFile(resolve(target,'index.html'),page(false));
await mkdir(resolve(target,'admin'),{recursive:true});
await writeFile(resolve(target,'admin/index.html'),page(true));

// GitHub Pages cannot serve Mailwoman's Rust reader-frame handler. Package the
// very same bridge and address handler as the server, under the same URL.
// Keep scripts hash-pinned and make the sandbox stricter: no third-party images.
const {createHash} = await import('node:crypto');
const server = resolve(root, 'crates/mw-server/src');
const sourceText = async (name) => (await readFile(resolve(server,name),'utf8')).replace(/\r\n?/g,'\n');
const digest = (text) => createHash('sha256').update(text).digest('base64');
const handler = await sourceText('reader-address-handler.js');
const handlerHash = digest(handler);
const bridge = (await sourceText('remote-frame.js'))
  .replace('__MW_PARENT_ORIGIN__','null')
  .replace('__MW_ADDRESS_HANDLER_SOURCE__',()=>JSON.stringify(handler))
  .replace('__MW_ADDRESS_HANDLER_HASH__',()=>JSON.stringify(handlerHash));
const frameCsp = `default-src 'none'; script-src 'sha256-${digest(bridge)}' 'sha256-${handlerHash}'; style-src 'unsafe-inline'; frame-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'`;
const frame = resolve(target, 'api/rc/frame');
await mkdir(frame,{recursive:true});
await writeFile(resolve(frame,'index.html'),`<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${frameCsp}"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style><body><script>${bridge}</script></body>`);
