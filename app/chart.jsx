'use client';
import {useState} from 'react';
import {ChartNoAxesCombined, Info} from 'lucide-react';
export const fmt=n=>n==null?'—':Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const date=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'2-digit',timeZone:'UTC'});
export function PriceChart({history}){
 const [period,setPeriod]=useState('1Y'),[project,setProject]=useState(true),[hover,setHover]=useState(null);
 const rows=history||[],end=rows.at(-1),cutoff=end?new Date(end[0]+'T00:00:00Z'):new Date();
 cutoff.setUTCMonth(cutoff.getUTCMonth()-({'3M':3,'6M':6,'1Y':12,ALL:1200}[period]));
 const data=rows.filter(x=>new Date(x[0])>=cutoff),recent=rows.slice(-61);
 const returns=recent.slice(1).map((v,i)=>Math.log(v[1]/recent[i][1]));
 const mean=returns.reduce((a,b)=>a+b,0)/(returns.length||1),vol=Math.sqrt(returns.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,returns.length-1));
 const band=project&&returns.length>=20?Array.from({length:21},(_,i)=>[0,-1,1].map(k=>end[1]*Math.exp(i*mean+k*vol*Math.sqrt(i)))):[];
 const values=[...data.map(v=>v[1]),...band.flat()].filter(Number.isFinite),lo=Math.min(...values),hi=Math.max(...values),pad=(hi-lo)*.12||1;
 const y=v=>18+(hi+pad-v)/(hi-lo+2*pad)*163;
 const width=band.length?465:585,x=i=>56+i*width/Math.max(1,data.length-1),px=i=>56+width+i*6;
 const path=(arr)=>arr.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
 const points=data.map((v,i)=>[x(i),y(v[1])]);const line=path(points);
 const at=hover==null?null:data[hover];
 return <section className="panel chart"><div className="paneltop"><div className="heading"><ChartNoAxesCombined size={21}/><h2>Price history</h2></div><div className="ranges">{['3M','6M','1Y','ALL'].map(p=><button key={p} className={p===period?'sel':''} onClick={()=>{setPeriod(p);setHover(null)}}>{p==='ALL'?'All':p}</button>)}</div></div>
 <div className="chartlegend"><span><i/>Adjusted close</span><button aria-pressed={project} onClick={()=>setProject(!project)} className={!project?'muted':''}><i/>Projection band</button></div>
 {data.length?<><div className="plot"><svg viewBox="0 0 658 211" aria-label={'Adjusted closing prices in Nepalese rupees over '+period} role="img" onMouseLeave={()=>setHover(null)} onMouseMove={e=>{const b=e.currentTarget.getBoundingClientRect();const pos=(e.clientX-b.left)/b.width*658;setHover(Math.max(0,Math.min(data.length-1,Math.round((pos-56)/width*(data.length-1)))));}}>
 <defs><linearGradient id="fill" x2="0" y2="1"><stop stopColor="#72c4b3" stopOpacity=".35"/><stop offset="1" stopColor="#c0e2d8" stopOpacity=".1"/></linearGradient></defs>
 {Array.from({length:5},(_,i)=>{const v=hi+pad-i*(hi-lo+2*pad)/4;return <g key={i}><line x1="56" x2="641" y1={y(v)} y2={y(v)} stroke="#e2e8e6" strokeDasharray="3 4"/><text x="46" y={y(v)+4} textAnchor="end">{fmt(Math.round(v))}</text></g>})}
 <path d={line+' L'+x(data.length-1)+' 182 L56 182 Z'} fill="url(#fill)"/><path d={line} fill="none" stroke="#178775" strokeWidth="2.4" strokeLinejoin="round"/>
 {band.length>0&&<g><line x1={px(0)} x2={px(0)} y1="13" y2="183" stroke="#a6b3ae" strokeDasharray="4 4"/><path d={path([...band.map((v,i)=>[px(i),y(v[2])]),...band.map((v,i)=>[px(i),y(v[1])]).reverse()])+' Z'} fill="#f7d8a3" opacity=".72"/><path d={path(band.map((v,i)=>[px(i),y(v[0])]))} fill="none" stroke="#b37e31" strokeWidth="2" strokeDasharray="5 4"/><text x="588" y="205" textAnchor="middle">+20 sessions</text></g>}
 {[0,.25,.5,.75,1].map(k=>{const i=Math.round(k*(data.length-1));return <text key={k} textAnchor="middle" x={x(i)} y="205">{date(data[i][0])}</text>})}
 {at&&<g><line x1={x(hover)} x2={x(hover)} y1="14" y2="183" stroke="#7fa69d"/><circle cx={x(hover)} cy={y(at[1])} r="4" fill="#147866"/></g>}</svg>{at&&<div className="tooltip">{at[0]} · Rs {fmt(at[1])}</div>}</div>
 <div className="chartnote"><Info size={15}/><span>{band.length?'20-session estimated range: Rs '+fmt(band.at(-1)[1])+' – '+fmt(band.at(-1)[2]):'Adjusted closing prices in Nepalese rupees.'}</span></div></>:<p className="empty">Adjusted price history is unavailable for this symbol.</p>}</section>
}
