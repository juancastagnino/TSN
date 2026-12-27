// Local headless browser smoke test; does not alter model settings or exports.
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');
const { setTimeout: delay } = require('timers/promises');
const root = path.resolve(__dirname, '../build');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tychos-audit-'));
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.glb':'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL('http://localhost' + req.url).pathname));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
let browser, socket;
async function main() {
  const localYear = process.argv.includes('--local-2026') ? '2026' : process.argv.includes('--local-2016') ? '2016' : null;
  const hourly = process.argv.includes('--hourly');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  browser = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new', '--disable-gpu-sandbox', '--no-sandbox', '--use-gl=angle',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, '--window-size=1280,900', url,
  ], { windowsHide: true, stdio: 'ignore' });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i=0; i<100 && !fs.existsSync(portFile); i++) await delay(100);
  if (!fs.existsSync(portFile)) throw Error('Browser did not start');
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  let pages;
  for (let i=0; i<100; i++) {
    pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    if (pages.some(p => p.type === 'page')) break;
    await delay(100);
  }
  socket = new WebSocket((pages.find(p => p.type === 'page' && p.url.startsWith(url)) || pages.find(p => p.type === 'page')).webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen=resolve; socket.onerror=reject; });
  let id=0; const pending=new Map();
  socket.onmessage=event => { const msg=JSON.parse(event.data); if (pending.has(msg.id)) { const {resolve,reject}=pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(Error(msg.error.message)) : resolve(msg.result); } else if (msg.method === 'Runtime.exceptionThrown') console.log('EXCEPTION',JSON.stringify(msg.params.exceptionDetails)); };
  const call = (method, params={}) => new Promise((resolve,reject) => { const n=++id; pending.set(n,{resolve,reject}); socket.send(JSON.stringify({id:n,method,params})); });
  const evaluate = async expression => { const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if (r.exceptionDetails) throw Error(r.exceptionDetails.text); return r.result.value; };
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Page.reload');
  await delay(20000);
  console.log('URL', url);
  console.log('LOCATION', await evaluate('location.href'));
  await evaluate(`document.getElementById('Controls.Planet camera').click(); document.getElementById('Controls.Ephemerides').click()`);
  await delay(2000);
  console.log('CAMERA_SECTIONS', await evaluate(`document.body.innerText.includes('Phone sky') && document.body.innerText.includes('Analemma')`));
  console.log('OLD_EXPORT_OPTIONS', await evaluate(`document.body.innerText.includes('Sun-Mars binary CSV') || document.body.innerText.includes('Sun-Moon frame vectors CSV')`));
  console.log('LABELS', JSON.stringify(await evaluate(`Array.from(document.querySelectorAll('label,button')).map(x=>x.textContent).filter(x=>/Analemma|Phone sky|Generate analemma/.test(x))`)));
  await evaluate(`window.__auditAlerts=[]; window.alert=(message)=>window.__auditAlerts.push(message); Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Generate analemma')).click()`);
  await delay(6000);
  console.log('ANALEMMA_ALERTS', JSON.stringify(await evaluate(`window.__auditAlerts`)));
  console.log('RUNTIME_OVERLAY', await evaluate(`!!document.querySelector('iframe#webpack-dev-server-client-overlay')`));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>{if(socket)socket.close();if(browser)browser.kill();server.close()});
