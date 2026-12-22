import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

const origin='https://senhoritaminuto.com.br';
const token=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const only=(v,list)=>Object.keys(v).length===list.length&&list.every(k=>Object.hasOwn(v,k));
const key=id=>'sm-party-v1:'+id;
const ttl=7200;

export function validState(v){
  return v&&only(v,['round','calls','closed'])&&Number.isSafeInteger(v.round)&&v.round>0
    &&typeof v.closed==='boolean'&&Array.isArray(v.calls)&&v.calls.length<=200
    &&(!v.closed||!v.calls.length)&&v.calls.every(n=>Number.isInteger(n)&&n>=0&&n<=200)
    &&!(v.calls.includes(0)&&v.calls.includes(200))
    &&new Set(v.calls).size===v.calls.length;
}

export function roomService(cache,{interval=1500,session=225000}={}){
  // All viewers of the same draw in one function instance share a cache read.
  const reads=new Map();
  let minute=0,posts=0,joins=0,watching=0;
  async function read(id){
    const now=Date.now(),r=reads.get(id);
    if(r&&now-r.time<interval*.8)return r.task;
    if(reads.size>=300)reads.delete(reads.keys().next().value);
    const task=cache().get(key(id));
    reads.set(id,{time:now,task});
    return task;
  }
  return async function handle(req,res){
    const fail=status=>{res.statusCode=status;res.end()};
    res.setHeader('Cache-Control','private, no-store, no-transform');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Vary','Origin');
    if(req.headers.origin!==origin)return fail(403);
    res.setHeader('Access-Control-Allow-Origin',origin);
    if(req.method!=='POST')return fail(405);
    if(!/^text\/plain(?:;|$)/i.test(req.headers['content-type']||''))return fail(415);
    if(+req.headers['content-length']>1536)return fail(413);
    let body;
    try{
      let raw=req.body;
      if(raw===undefined){
        raw='';
        for await(const part of req){
          raw+=part;
          if(raw.length>1536)return fail(413);
        }
      }
      if(Buffer.isBuffer(raw))raw=raw.toString('utf8');
      if(typeof raw!=='string'||raw.length>1536)return fail(400);
      body=JSON.parse(raw);
      if(!body||typeof body!=='object')return fail(400);
    }catch{return fail(400)}
    const m=Math.floor(Date.now()/60000);
    if(minute!==m){posts=0;joins=0;minute=m}
    try{
      if(only(body,['owner','state'])&&token(body.owner)&&validState(body.state)){
        if(++posts>240)return fail(429);
        // Only the caller possesses the independent random write capability.
        // The QR carries the public read identifier, never this capability.
        const id=createHash('sha256').update('sm-bingo-v1:'+body.owner).digest('hex').slice(0,32);
        const state=body.state,old=await cache().get(key(id));
        if(validState(old)&&(old.closed||old.round>state.round||
            (old.round===state.round&&!state.closed&&old.calls.some((n,i)=>state.calls[i]!==n))))return fail(409);
        await cache().set(key(id),state,{ttl:state.closed?300:ttl});
        reads.delete(id);
        const saved=await cache().get(key(id));
        if(!validState(saved)||saved.round!==state.round||saved.closed!==state.closed||
           saved.calls.join()!==state.calls.join())return fail(503);
        res.setHeader('Content-Type','application/json');
        res.end(JSON.stringify({id}));
        return;
      }
      if(!only(body,['view'])||!token(body.view))return fail(400);
      if(++joins>360||watching>=180)return fail(429);
      const id=body.view;
      let state=await read(id);
      if(!validState(state))return fail(404);
      const start=Date.now(),ac=new AbortController();
      res.setHeader('Content-Type','application/x-ndjson; charset=utf-8');
      res.once('close',()=>ac.abort());
      watching++;
      try{
        let last='',sent=0;
        while(!ac.signal.aborted&&!res.destroyed&&Date.now()-start<session){
          if(!validState(state))break;
          const snapshot=JSON.stringify({round:state.round,calls:state.calls,closed:state.closed});
          if(snapshot!==last||Date.now()-sent>12000){
            if(!res.write(snapshot+'\n'))break;
            last=snapshot;sent=Date.now();
          }
          if(state.closed)break;
          await sleep(interval,undefined,{signal:ac.signal});
          state=await read(id);
        }
      }finally{watching--}
      res.end();
    }catch{
      if(!res.headersSent&&!res.destroyed)return fail(503);
      if(!res.writableEnded)res.end();
    }
  };
}
