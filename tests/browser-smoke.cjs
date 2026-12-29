const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const chrome=process.env.CHROME_PATH||[
 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
 '/usr/bin/google-chrome','/usr/bin/chromium'
].find(x=>fs.existsSync(x));
if(!chrome) throw new Error('Set CHROME_PATH to the installed Chrome or Chromium executable.');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'scm-browser-'));
const proc=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let ws;let seq=0;const pending=new Map();
async function command(method,params={}){const id=++seq;const p=new Promise((resolve,reject)=>pending.set(id,{resolve,reject}));ws.send(JSON.stringify({id,method,params}));return p;}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
async function until(predicate){for(let i=0;i<80;i++){try{if(await predicate())return;}catch{}await delay(100);}throw new Error('Timed out waiting for browser state');}
async function go(hash){await command('Page.navigate',{url:pathToFileURL(process.env.SCM_HTML || path.join(root,'index.html')).href+hash});await until(()=>evaluate('typeof SCM !== "undefined" && document.querySelector("main h1")!==null'));}
async function run(){
 const portfile=path.join(profile,'DevToolsActivePort');await until(()=>fs.existsSync(portfile));
 const port=Number(fs.readFileSync(portfile,'utf8').split(/\r?\n/)[0]);
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});ws.onmessage=e=>{const msg=JSON.parse(e.data);if(msg.id){const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.reject(msg.error):p.resolve(msg.result);}}};
 await command('Page.enable');await command('Runtime.enable');await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await go('#home');await until(()=>evaluate('document.querySelectorAll(".tool-card").length===21'));
 assert.equal(await evaluate('document.querySelectorAll(".tool-card").length'),21);
 if(process.env.SCM_SCREENSHOTS){const s=await command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.SCM_SCREENSHOTS,'scm-home.png'),Buffer.from(s.data,'base64'));}
 await evaluate('document.querySelector("#search").value="Kanban";document.querySelector("#search").dispatchEvent(new Event("input",{bubbles:true}))');assert.equal(await evaluate('document.querySelectorAll(".tool-card").length'),1);
 await evaluate('document.querySelector("#search").value="";document.querySelector("#search").dispatchEvent(new Event("input",{bubbles:true}));document.querySelector("[data-category=Purchasing]").click()');assert.equal(await evaluate('document.querySelectorAll(".tool-card").length'),3);
 for(const id of ['kanban','reorder','scorecard','rfq','batch','receiving','capacity','otd','eoq','turnover','abc','leadtime','cbm','dimensional','container','pallet','density','emissions','fuel','landed','truckcompare']){
  await evaluate('location.hash="tool/'+id+'"');await until(()=>evaluate(`document.querySelector('main').dataset.route==='${id}' && document.querySelector('#export')?.disabled===false`));
  assert.equal(await evaluate('document.querySelectorAll(".metric").length'),4,id);
  assert.equal(await evaluate('document.querySelector(".error")===null'),true,id);
  if(id==='kanban'){
   if(process.env.SCM_SCREENSHOTS){const s=await command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.SCM_SCREENSHOTS,'scm-calculator.png'),Buffer.from(s.data,'base64'));}
   await evaluate('document.querySelector("#field-daily").value="40";document.querySelector("#field-daily").dispatchEvent(new Event("input",{bubbles:true}))');
   assert.equal(await evaluate('document.querySelector("#export").disabled'),true);
   await evaluate('document.querySelector("#calc-form button[type=submit]").click()');assert.equal(await evaluate('document.querySelector(".metric-value").textContent'),'350 pcs');
   await evaluate('document.querySelector("#reset").click()');assert.equal(await evaluate('document.querySelector("#export").disabled'),true);
   await evaluate('document.querySelector("#calc-form button[type=submit]").click()');assert.equal(await evaluate('document.querySelector(".error")!==null'),true);
   await evaluate('document.querySelector("#example").click()');assert.equal(await evaluate('document.querySelector(".metric-value").textContent'),'180 pcs');
  }
  console.log('PASS calculator:',id);
 }
 await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await evaluate('location.hash="home"');await until(()=>evaluate('document.querySelector(".tool-grid")!==null'));
 assert.equal(await evaluate('document.documentElement.scrollWidth<=window.innerWidth'),true,'mobile home overflow');
 if(process.env.SCM_SCREENSHOTS){const s=await command('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.SCM_SCREENSHOTS,'scm-mobile.png'),Buffer.from(s.data,'base64'));}
 await evaluate('location.hash="tool/rfq"');await until(()=>evaluate('document.querySelector("#calc-form")!==null'));
 assert.equal(await evaluate('document.documentElement.scrollWidth<=window.innerWidth'),true,'mobile calculator overflow');
 await evaluate('location.hash="references"');await until(()=>evaluate('document.querySelector("main").dataset.route==="references"'));assert.equal(await evaluate('document.querySelectorAll(".tool-card").length'),9);
 console.log('PASS search, category filters, calculation, reset, example, stale result protection, mobile viewport checks');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ws?.close();proc.kill();});

