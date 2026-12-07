import {base,csv,prices,catalog,analysis} from '../lib/nepse/model.mjs';
async function raw(path){
 const r=await fetch(base+path,{signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Source unavailable');
 return r.text();
}
let models;
function publicModel(){
 if(!models)models=Promise.all([raw('sector.json'),raw('quarterly_reports.csv')]).then(([s,r])=>catalog(JSON.parse(s),csv(r))).catch(e=>{models=null;throw e});
 return models;
}
export async function refreshModel(update){
 const m=await publicModel();update(m.companies);
 return m;
}
export async function recover(data,symbol,update){
 const [m,h]=await Promise.all([
   data.backup?refreshModel(update).catch(()=>null):null,
   data.priceBackup?(async()=>{
    try{const rows=prices(csv(await raw('stock/adjusted/'+encodeURIComponent(symbol)+'_adjusted.csv')),symbol);if(rows.length)return {history:rows,priceBackup:false};}catch{}
    if(!data.history.length){
     try{const bucket=[...symbol].reduce((n,c)=>n+c.charCodeAt(0),0)%32;
      const json=await (await fetch('/history/'+bucket+'.json')).json();if(json[symbol])return {history:json[symbol],priceBackup:true};
     }catch{}
    }
   })():null
 ]);
 return {...data,...(h||{}),...(m&&analysis(m,symbol)?{detail:analysis(m,symbol),backup:false}:{})};
}
