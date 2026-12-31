import {ownerCheck} from './map-edits.mjs';

/** How often the site was opened and how long people stayed. Only sums for a day are kept: no cookies, no
 * addresses, nothing that tells one visitor from another. Reading them needs the owner key. */
const PAGES=new Set(['computer','phone','vr']);
/** A page reports every few minutes, so a longer time in one message cannot be true. */
const LONGEST=600;
/** The day in Moscow, where the city is. */
const today=now=>new Date(now+3*3600_000).toISOString().slice(0,10);

export function visitStore(db,{ownerKey,limit=300}={}){
  db.exec('CREATE TABLE IF NOT EXISTS visits(day TEXT NOT NULL,page TEXT NOT NULL,opened INTEGER NOT NULL,seconds INTEGER NOT NULL,PRIMARY KEY(day,page));');
  const add=db.prepare('INSERT INTO visits VALUES(?,?,?,?) ON CONFLICT(day,page) DO UPDATE SET opened=opened+excluded.opened,seconds=seconds+excluded.seconds');
  const isOwner=ownerCheck(ownerKey);
  // Addresses stay in memory for ten minutes, against floods, and are never written down.
  const rates=new Map();
  return async(req,res,url,send,address)=>{
    if(url.pathname!=='/api/visits')return false;
    if(req.method==='GET'){
      if(!isOwner(req.headers['x-owner-key'])){send(res,401,{error:'Нужен ключ владельца.'});return true;}
      send(res,200,{visits:db.prepare('SELECT day,page,opened,seconds FROM visits ORDER BY day DESC,page').all()});return true;
    }
    if(req.method!=='POST'){send(res,405,{error:'Method not allowed'},{Allow:'GET, POST, OPTIONS'});return true;}
    if(!req.headers.origin){send(res,403,{error:'Origin required'});return true;}
    const now=Date.now();for(const [key,b] of rates)if(b.until<now)rates.delete(key);
    const bucket=rates.get(address)??{count:0,until:now+600_000};
    if(++bucket.count>limit||rates.size>=10000&&!rates.has(address)){send(res,429,{error:'Too many requests'});return true;}
    rates.set(address,bucket);
    let text='';for await(const chunk of req){text+=chunk;if(text.length>200){send(res,413,{error:'Too long'});req.resume();return true;}}
    let v;try{v=JSON.parse(text);}catch{v=undefined;}
    const seconds=v?.seconds??0;
    if(!PAGES.has(v?.page)||!Number.isInteger(seconds)||seconds<0||seconds>LONGEST||v.opened!==true&&!seconds){send(res,400,{error:'Bad request'});return true;}
    add.run(today(now),v.page,v.opened===true?1:0,seconds);
    res.writeHead(204,{'Cache-Control':'no-store'});res.end();return true;
  };
}
