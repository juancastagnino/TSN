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
  await evaluate(`document.getElementById('Controls.Actual planet sizes').click(); document.getElementById('Controls.Ephemerides').click()`);
  await delay(2000);
  if (process.argv.includes('--inspect-select')) {
    console.log('SELECTS', JSON.stringify(await evaluate(`Array.from(document.querySelectorAll('select')).map(e=>({id:e.id,value:e.value,outer:e.outerHTML}))`)));
    return;
  }
  await call('Browser.setDownloadBehavior', {behavior:'allow', downloadPath:profile});
  await evaluate(`(() => {
    const set = (id, value) => {
      const input = document.getElementById(id);
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', {bubbles:true}));
      input.dispatchEvent(new Event('change', {bubbles:true}));
      input.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter',code:'Enter',bubbles:true}));
      input.blur();
    };
    set('Start Date',${JSON.stringify(localYear ? `${localYear}-12-14` : '1600-06-21')});
    set('End Date',${JSON.stringify(localYear ? `${localYear}-12-18` : '1600-07-09')});
    set('Step size',${JSON.stringify(localYear ? (hourly ? '60' : '1') : '10')});
    ${localYear ? `const selects=Array.from(document.querySelectorAll('select')).filter(e=>e.id==='\\r'); const unit=selects[selects.length-1]; unit.value='1'; unit.dispatchEvent(new Event('change',{bubbles:true}));` : ''}
    document.getElementById('Sun-Moon frame vectors CSV').click();
    document.getElementById('Moon').click(); document.getElementById('Sun').click();
  })()`);
  await delay(500);
  console.log('CONFIG', JSON.stringify(await evaluate(`['Start Date','End Date','Step size','Sun-Moon frame vectors CSV','Moon','Sun'].map(id=>{const e=document.getElementById(id);return {id,value:e.value,checked:e.checked}})`)));
  await evaluate(`Array.from(document.querySelectorAll('button')).find(e=>e.textContent==='Generate').click()`);
  for (let i=0;i<600;i++) {
    if (await evaluate(`Array.from(document.querySelectorAll('button')).some(e=>e.textContent.includes('Save frame vectors CSV') || e.textContent==='OK')`)) break;
    await delay(200);
  }
  console.log('RESULT', await evaluate(`document.body.textContent.slice(-1200)`));
  console.log('RESULT BUTTONS', JSON.stringify(await evaluate(`Array.from(document.querySelectorAll('button')).map(e=>e.textContent).filter(t=>t.includes('Save') || t==='OK')`)));
  await evaluate(`(() => {for (const t of ['Save ephemerides','Save frame vectors CSV']) {const b=Array.from(document.querySelectorAll('button')).find(e=>e.textContent.includes(t)); if(b)b.click();}})()`);
  await delay(1500);
  const files=fs.readdirSync(profile).filter(f=>f.startsWith('Ephemerides_') || f.startsWith('SunMoonFrameVectors_'));
  console.log('DOWNLOADS', JSON.stringify(files));
  const frame=files.find(f=>f.startsWith('SunMoonFrameVectors_'));
  const eph=files.find(f=>f.startsWith('Ephemerides_'));
  if (!frame || !eph) throw Error('Both output downloads are required');
  const rows=fs.readFileSync(path.join(profile,frame),'utf8').trim().split(/\r?\n/);
  const body=fs.readFileSync(path.join(profile,eph),'utf8');
  if (localYear) {
    const expected = hourly ? 97 : 5761;
    if (rows.length!==expected+1 || !rows[1].startsWith(`${localYear}-12-14,00:00:00,`) || !rows[expected].startsWith(`${localYear}-12-18,00:00:00,`)) throw Error(`Unexpected grid: ${rows.length} lines`);
    const out=path.join(__dirname, `local_${localYear}`);
    fs.mkdirSync(out,{recursive:true});
    const suffix = process.env.TYCHOS_AUDIT_SUFFIX || '';
    if (suffix && !/^_[a-z0-9]+$/.test(suffix)) throw Error('Invalid audit suffix');
    const cadence = hourly ? '1hour' : '1min';
    fs.copyFileSync(path.join(profile,frame),path.join(out,`tychos_vectors_${cadence}${suffix}.csv`));
    fs.copyFileSync(path.join(profile,eph),path.join(out,`tychos_ephemerides_${cadence}${suffix}.txt`));
    console.log(`PASS: ${expected} samples saved to`,out);
  } else {
    if (rows.length!==3 || !rows[1].startsWith('1600-06-21,') || !rows[2].startsWith('1600-07-01,') || body.includes('1600-07-11')) throw Error('Unexpected output timestamps');
    console.log('PASS: both downloads have matching two samples and no end-date overshoot');
  }
}
main().catch(e=>{ console.error(e.stack); process.exitCode=1; }).finally(async()=>{ if(socket) socket.close(); if(browser) browser.kill(); server.close(); });
