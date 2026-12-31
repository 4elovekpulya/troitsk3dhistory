// The counter of visits in a real browser, against a server of its own on port 8791:
//   VITE_COMMENTS_API_URL=http://127.0.0.1:8791/api/comments npm run build
//   node scripts/validation/visits.mjs http://127.0.0.1:4173/
import {createRequire} from 'node:module';
import {createCommentsServer} from '../../server/comments.mjs';
const {chromium}=createRequire(import.meta.url)('@playwright/test');
const site=(process.argv[2]??'http://127.0.0.1:4173/').replace(/\/?$/,'/'),api='http://127.0.0.1:8791/api/visits';
const server=createCommentsServer({database:':memory:',origins:[new URL(site).origin],mapSuggestionsKey:'check'});await new Promise(r=>server.listen(8791,'127.0.0.1',r));
let failed=0;const check=(name,ok,seen)=>{if(!ok)failed++;console.log(ok?'✓':'✗',name,seen===undefined?'':JSON.stringify(seen));};
const sums=async()=>Object.fromEntries((await (await fetch(api,{headers:{'X-Owner-Key':'check'}})).json()).visits.map(v=>[v.page,[v.opened,v.seconds]]));
const browser=await chromium.launch({channel:'chrome',headless:true}),wait=ms=>new Promise(r=>setTimeout(r,ms));
// A browser steered by a program is not counted, so this one has to deny it.
const visitor=async(options={},honest=false)=>{const c=await browser.newContext(options);if(!honest)await c.addInitScript(()=>Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}));return c;};
const ready=page=>page.waitForFunction(()=>window.__SOLNECHNAYA__&&!document.querySelector('#loading'),undefined,{timeout:60000});
try{
  const robot=await visitor({},true),r=await robot.newPage();await r.goto(site+'photos.html');await wait(800);await robot.close();await wait(300);
  check('a browser steered by a program is not counted',!Object.keys(await sums()).length);
  const someone=await visitor(),page=await someone.newPage(),trouble=[];page.on('pageerror',e=>trouble.push(e.message));
  let from=Date.now();await page.goto(site);await ready(page);let s=await sums();check('opening the site is one visit on a computer',s.computer?.[0]===1&&s.computer[1]===0,s);
  await page.mouse.move(300,300);await wait(1500);await page.reload();await wait(1500);let spent=(Date.now()-from)/1000;s=await sums();
  check('the time until a reload arrives, and the reload is no new visit',s.computer[0]===1&&s.computer[1]>spent-6&&s.computer[1]<=spent,{...s,spent});
  await page.goto(site+'photos.html');await page.click('text=Вернуться в город');await ready(page);await wait(500);s=await sums();check('going from page to page adds a visit only for the address typed by hand',s.computer[0]===2,s);
  const before=s.computer[1];await wait(3000);from=await someone.cookies();
  const kept=await page.evaluate(()=>Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(k=>/visit|analytic|_ga/i.test(k)));
  await page.close();await wait(700);s=await sums();check('closing the page reports the rest',s.computer[1]>before+2,s);
  check('no cookies and no marks in the browser',!from.length&&!kept.length&&!(await someone.cookies()).length);await someone.close();
  const hand=await visitor({viewport:{width:390,height:760},isMobile:true,hasTouch:true}),p=await hand.newPage();await p.goto(site);await wait(2500);await p.close();await wait(500);
  const goggles=await visitor(),v=await goggles.newPage();await v.goto(site+'vr/');await wait(2500);await v.close();await wait(500);s=await sums();
  check('a phone and the VR page are counted apart',s.phone?.[0]===1&&s.vr?.[0]===1&&s.phone[1]>0&&s.vr[1]>0,s);await hand.close();await goggles.close();
  check('no errors in the browser',!trouble.length,trouble.length?trouble:undefined);
}finally{await Promise.race([browser.close(),wait(3000)]);server.close();}
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0);
