#!/usr/bin/env node
/** How often the site was opened and how long people stayed, by days.
 *   npm run visits           the last 30 days
 *   npm run visits -- 7      the last 7 days
 * Key: MAP_SUGGESTIONS_KEY or .local/map-suggestions-key.txt. Server: VISITS_URL or the Railway API. */
import {existsSync,readFileSync} from 'node:fs';

const file=new URL('../../.local/map-suggestions-key.txt',import.meta.url);
const key=process.env.MAP_SUGGESTIONS_KEY??(existsSync(file)?readFileSync(file,'utf8').trim():'');
if(!key){console.error('Нет ключа владельца: нужен файл .local/map-suggestions-key.txt или переменная MAP_SUGGESTIONS_KEY.');process.exit(1);}
const answer=await fetch(process.env.VISITS_URL??'https://comments-api-production-15ba8807.up.railway.app/api/visits',{headers:{'X-Owner-Key':key},signal:AbortSignal.timeout(20000)});
if(!answer.ok){console.error('Сервер ответил',answer.status,(await answer.json().catch(()=>({}))).error??'');process.exit(1);}
const {visits}=await answer.json(),days=Math.max(1,Number(process.argv[2])||30),since=new Date(Date.now()+3*3600e3-(days-1)*864e5).toISOString().slice(0,10);
const rows=new Map();
for(const v of visits){
  if(v.day<since)continue;
  for(const name of [v.day,'всего']){const r=rows.get(name)??{computer:0,phone:0,vr:0,opened:0,seconds:0};r[v.page]+=v.opened;r.opened+=v.opened;r.seconds+=v.seconds;rows.set(name,r);}
}
const time=s=>s<3600?Math.floor(s/60)+' мин '+Math.round(s%60)+' с':Math.floor(s/3600)+' ч '+Math.round(s%3600/60)+' мин';
if(!rows.size)console.log('За эти дни заходов не было.');
else{
  const total=rows.get('всего');rows.delete('всего');rows.set('всего',total);
  console.table(Object.fromEntries([...rows].map(([day,r])=>[day,{'заходов':r.opened,'компьютер':r.computer,'телефон':r.phone,'VR':r.vr,'в среднем':r.opened?time(r.seconds/r.opened):'—','всего времени':time(r.seconds)}])));
}
