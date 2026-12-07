export const base = "https://raw.githubusercontent.com/menaceXnadin/nepse-historical-market-data-csv/master/data/";
const names = {BANKING:"Commercial Banks",DEVBANK:"Development Banks",TRDIND:"Trading",NONLIFEINSU:"Non-Life Insurance"};
const lenders = ["BANKING","DEVBANK","MICROFINANCE","FINANCE"];
export function csv(source) {
  const rows = []; let row = [], value = "", quoted = false;
  for (let i=0;i<source.length;i++) {
    const c=source[i];
    if(c==='"'){if(quoted && source[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
    else if(c==="," && !quoted){row.push(value);value="";}
    else if(c==="\n" && !quoted){row.push(value.replace(/\r$/,""));rows.push(row);row=[];value="";}
    else value+=c;
  }
  if(value||row.length){row.push(value.trimEnd());rows.push(row);}
  const keys=rows.shift()||[];
  return rows.filter(r=>r.length===keys.length).map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]])));
}
export function catalog(sectors,reports){
  const bySymbol=new Map(), periods=new Map();
  for(const r of reports){
    const key=r.fiscal_year+" "+r.quarter;
    if(!bySymbol.has(r.symbol)||bySymbol.get(r.symbol).key<=key)bySymbol.set(r.symbol,{key,r});
    if(!periods.has(key))periods.set(key,new Map());
    periods.get(key).set(r.symbol,r);
  }
  const companies=sectors.flatMap(s=>s.stocks.map(x=>({symbol:x.symbol,name:bySymbol.get(x.symbol)?.r.stock_name||x.symbol,sector:names[s.symbol]||s.name,code:s.symbol,company:!["MUTUAL","DEBENTURE","PROMOTER"].includes(s.symbol),tradable:x.can_trade}))).sort((a,b)=>a.symbol.localeCompare(b.symbol));
  return {companies,bySymbol,periods};
}
const num=v=>v!==undefined&&v!==null&&String(v).trim()!==""&&Number.isFinite(+v)?+v:null;
const ratio=(a,b,m=1)=>num(a)!==null && num(b)>0 ? +a/+b*m:null;
const rules={
 roa:["Return on assets","%","Profit earned for each Rs 100 of assets. A lower return can mean the company is earning less from what it owns.",r=>num(r.roa)],
 roe:["Return on equity","%","Profit earned for each Rs 100 belonging to shareholders. Heavy borrowing can make this figure look stronger.",r=>num(r.total_equity)>0?num(r.roe):null],
 capital:["Equity share of assets","%","The share of assets funded by owners. A smaller cushion leaves less room to absorb losses.",r=>ratio(r.total_equity,r.total_assets,100)],
 liquidity:["Current ratio","×","Short-term assets for each rupee due soon. Below one, near-term bills exceed those assets.",r=>ratio(r.total_currentassets,r.total_currentliabilities)],
 pe:["Price to earnings","×","Rupees paid for one rupee of reported earnings. A lower price can reflect weaker growth expectations. Losses make this comparison unusable.",r=>num(r.eps)>0&&num(r.pe_ratio)>0?+r.pe_ratio:null],
 pb:["Price to book","×","Rupees paid for one rupee of reported net assets per share. A low multiple can reflect concerns about those assets.",r=>num(r.close)>0?ratio(r.close,r.net_worth):null]
};
export function analysis(model,symbol){
 const c=model.companies.find(c=>c.symbol===symbol);if(!c)return null;
 const item=model.bySymbol.get(symbol);
 if(!item||!c.company)return {company:c,period:null,cards:[],overall:null};
 const {key,r}=item, same=model.periods.get(key);
 const peers=model.companies.filter(p=>p.code===c.code&&p.symbol!==symbol&&same.has(p.symbol)).map(p=>same.get(p.symbol));
 const bank=lenders.includes(c.code), insurer=c.code.includes("INSU");
 const groups=[["Profitability",bank||insurer?["roa","roe"]:["roa"]],["Financial safety",bank||insurer?["capital"]:["liquidity","capital"]],["Valuation",bank||insurer?["pb","pe"]:["pe"]]];
 const cards=groups.map(([title,keys])=>{
   const metrics=keys.map(id=>{
     const [name,unit,explanation,read]=rules[id];const v=read(r),historical=peers.map(read).filter(x=>x!==null);
     const low=id==="pe"||id==="pb";
     const score=v!==null&&historical.length>=2?100*historical.reduce((sum,x)=>sum+(x===v?0.5:(low?x>v:x<v)?1:0),0)/historical.length:null;
     historical.sort((a,b)=>a-b);const n=historical.length;
     return {name,unit,explanation,value:v,score,peers:n,median:n?(historical[Math.floor((n-1)/2)]+historical[Math.floor(n/2)])/2:null};
   });
   const valid=metrics.filter(m=>m.score!==null);
   return {title,metrics,score:valid.length?Math.round(valid.reduce((s,m)=>s+m.score,0)/valid.length):null};
 });
 return {company:c,period:r.fiscal_year+" · "+r.quarter.toUpperCase(),peerCount:peers.length,cards,overall:cards.every(c=>c.score!==null)?Math.round(cards.reduce((s,c)=>s+c.score,0)/3):null};
}
export function prices(rows,symbol){
 const m=new Map();
 for(const r of rows)if(r.symbol===symbol&&/^\d{4}-\d{2}-\d{2}$/.test(r.time)&&num(r.close)>0)m.set(r.time,+r.close);
 return [...m].sort((a,b)=>a[0].localeCompare(b[0]));
}
