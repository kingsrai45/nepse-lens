export const sectorNames=['Banking','Hydropower','Microfinance','Life Insurance','Manufacturing'];
export function nptWindow(date=new Date()){
 const local=new Date(date.getTime()+345*60000),day=local.getUTCDay(),minutes=local.getUTCHours()*60+local.getUTCMinutes();
 return day>=1&&day<=5&&minutes>=630&&minutes<905;
}
export function leaders(stocks){
 const list=(key,match,order)=>stocks.filter(s=>Number.isFinite(s[key])&&match(s[key])).sort((a,b)=>order*(a[key]-b[key])).slice(0,5);
 return {gainers:list('pct',x=>x>0,-1),losers:list('pct',x=>x<0,1),turnover:list('turnover',x=>x>0,-1)};
}
export function nearest(sectors,patterns,date){
 const vector=sectorNames.map(name=>sectors.find(s=>s.name===name)?.pct);
 if(!vector.every(Number.isFinite))return null;
 let best=null,dist=Infinity;
 for(const [day,...features] of patterns){
  if(day>=date)continue;
  const d=features.reduce((sum,x,i)=>sum+(x-vector[i])**2,0);
  if(d<dist){dist=d;best=day;}
 }
 return best;
}
