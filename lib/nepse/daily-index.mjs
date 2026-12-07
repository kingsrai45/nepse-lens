import {base,csv} from './model.mjs';

const url=base+'index/unadjusted/NEPSE_unadjusted.csv';
const interval=5*60*1000;
let latest,expires=0,pending;

export function parseDailyIndex(source){
 const unique=new Map();
 for(const r of csv(source)){
  if(r.symbol==='NEPSE'&&/^\d{4}-\d{2}-\d{2}$/.test(r.time)&&Number.isFinite(+r.close)&&+r.close>0)unique.set(r.time,r);
 }
 const rows=[...unique.values()].sort((a,b)=>a.time.localeCompare(b.time)).slice(-90);
 if(rows.length<2)throw Error('No comparable closes');
 const last=rows.at(-1),price=+last.close,previous=+rows.at(-2).close;
 const turnover=last.volume?.trim()?Number(last.volume):null;
 return {date:last.time,index:{name:'NEPSE',price,change:Math.round((price-previous)*100)/100,pct:(price/previous-1)*100},turnover:Number.isFinite(turnover)&&turnover>=0?turnover:null,history:rows.map(r=>[r.time,+r.close])};
}
export async function latestClose(){
 if(Date.now()<expires)return latest;
 if(!pending)pending=(async()=>{
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(10000),cache:'no-store'});
   if(!res.ok)throw Error('Index file unavailable');
   const fresh=parseDailyIndex(await res.text());
   if(!latest||fresh.date>=latest.date)latest=fresh;
   expires=Date.now()+interval;
  }catch{expires=Date.now()+60000;}
  finally{pending=null;}
  return latest;
 })();
 return pending;
}
