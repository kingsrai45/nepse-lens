import sectors from '../../data/sector.json';
import reports from '../../data/reports.json';
import nabil from '../../data/nabil.json';
import {base,csv,catalog,analysis,prices} from './model.mjs';
let cached, inflight;
const priceCache=new Map();
async function get(path){
 const res=await fetch(base+path,{signal:AbortSignal.timeout(6500)});
 if(!res.ok)throw Error(String(res.status));
 return res.text();
}
const saved=catalog(sectors,reports);
export const initial={list:saved.companies,detail:analysis(saved,'NABIL'),history:nabil};
export async function market(){
 if(cached && cached.until>Date.now())return cached;
 if(inflight)return inflight;
 inflight=(async()=>{
  try{
   const [s,r]=await Promise.all([get('sector.json'),get('quarterly_reports.csv')]);
   const records=csv(r);
   if(!records.length||!records[0].fiscal_year)throw Error('Invalid reports');
   const model=catalog(JSON.parse(s),records);
   if(!model.companies.length)throw Error('Invalid catalog');
   cached={model,backup:false,until:Date.now()+900000};
  }catch{cached={model:cached?.model||saved,backup:true,until:Date.now()+60000};}
  return cached;
 })().finally(()=>{inflight=null});
 return inflight;
}
export async function company(symbol){
 const m=await market(),detail=analysis(m.model,symbol);
 if(!detail)return null;
 let p=priceCache.get(symbol);
 if(!p||p.until<Date.now()){
  try{
   const history=prices(csv(await get('stock/adjusted/'+encodeURIComponent(symbol)+'_adjusted.csv')),symbol);
   if(!history.length)throw Error('No prices');
   p={history,backup:false,until:Date.now()+900000};
  }catch{p={history:p?.history||(symbol==='NABIL'?nabil:[]),backup:true,until:Date.now()+60000};}
  if(priceCache.size>=30)priceCache.delete(priceCache.keys().next().value);
  priceCache.set(symbol,p);
 }
 return {detail,history:p.history,priceBackup:p.backup,backup:m.backup};
}
