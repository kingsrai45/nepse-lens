import data from '../../market_service/snapshot.json';
import {nptWindow,leaders} from './pulse.mjs';
import {latestClose} from './daily-index.mjs';
const kinds=['market-status','live-index','live-stocks','top-movers'];
export {kinds};
export function fallback(kind){
 const window=nptWindow(),meta={source:data.source,date:data.date,fallback:true,state:window?'unknown':'closed',window,observed:null};
 switch(kind){
 case 'market-status':return meta;
 case 'live-index':return {...meta,index:data.index,history:data.history,sectors:data.sectors,turnover:data.turnover};
 case 'live-stocks':return {...meta,stocks:data.stocks};
 case 'top-movers':return {...meta,...leaders(data.stocks)};
 }
}
export async function liveResponse(kind){
 let result=fallback(kind);
 const origin=process.env.MARKET_API_ORIGIN;
 if(origin){try{
   const res=await fetch(new URL('/api/'+kind,origin),{signal:AbortSignal.timeout(26000),cache:'no-store'});
   if(res.ok){const d=await res.json();if(d.date&&d.source)result=d;}
 }catch{}}
 if(kind==='live-index'&&result.fallback){
   const daily=await latestClose();
   if(daily&&daily.date>=result.date){
     result={...result,...daily,sectorDate:result.date,source:'GitHub daily CSV',closeFileChecked:true};
   }
 }
 return Response.json(result,{headers:{'Cache-Control':'no-store'}});
}
