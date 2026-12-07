'use client';
import {useState,useEffect} from 'react';
import {Bookmark,Wallet} from 'lucide-react';
import {fmt} from './chart';
const KEY='nepse-lens.practice.v1';
const empty={cash:10000000,watch:[],positions:{},trades:[]}; // monetary ledger in paisa
function read(){
 const value=localStorage.getItem(KEY);if(!value)return structuredClone(empty);
 const s=JSON.parse(value);
 if(!Number.isSafeInteger(s.cash)||s.cash<0||!Array.isArray(s.watch)||!s.positions||!Array.isArray(s.trades))throw Error('Saved portfolio could not be read.');
 return s;
}
export function usePractice(){
 const [book,B]=useState(empty),[msg,M]=useState('');
 useEffect(()=>{const load=()=>{try{B(read())}catch(e){M(e.message)}};load();window.addEventListener('storage',load);return()=>window.removeEventListener('storage',load)},[]);
 async function edit(fn){
  const write=()=>{const s=read();const note=fn(s);localStorage.setItem(KEY,JSON.stringify(s));B(s);M(note)};
  try{if(navigator.locks)await navigator.locks.request(KEY,write);else write()}catch(e){M(e.message||'Your browser could not save this change.')}
 }
 function watch(symbol){return edit(s=>{s.watch=s.watch.includes(symbol)?s.watch.filter(x=>x!==symbol):[...s.watch,symbol];return 'Watchlist updated.'})}
 function trade(symbol,n,side,quote,date){
 return edit(s=>{
 const cents=Math.round((quote?.price||0)*100),amount=cents*n;
 if(!Number.isSafeInteger(n)||n<1||cents<=0||!Number.isSafeInteger(amount))throw Error('Choose a quoted ticker and a positive whole number of shares.');
 const holding=s.positions[symbol]||{qty:0,cost:0};
 if(side==='buy'){
 if(amount>s.cash)throw Error('Insufficient practice cash for this purchase.');
 s.cash-=amount;holding.qty+=n;holding.cost+=amount;
 }else{
 if(n>holding.qty)throw Error('You cannot sell more shares than you hold.');
 s.cash+=amount;holding.cost-=Math.round(holding.cost*n/holding.qty);holding.qty-=n;
 }
 if(holding.qty)s.positions[symbol]=holding;else delete s.positions[symbol];
 s.trades.unshift({symbol,qty:n,side,cents,date,time:new Date().toISOString()});
 return 'Practice '+(side==='buy'?'purchase':'sale')+' saved.';
 })}
 return {book,msg,watch,trade};
}
export function Practice({p,market,list,pick}){
 const [symbol,Q]=useState('NABIL'),[qty,N]=useState('1'),[side,V]=useState('buy');
 const {book}=p,quotes=new Map(market.stocks.map(q=>[q.symbol,q])),q=quotes.get(symbol),entries=Object.entries(book.positions);
 const complete=entries.every(([s])=>quotes.has(s));
 const value=complete?entries.reduce((sum,[s,h])=>sum+h.qty*Math.round(quotes.get(s).price*100),book.cash)/100:null;
 return <div className="practice"><div className="practice-totals">{[['Available cash',book.cash/100],['Portfolio value',value],['Total practice P&L',value==null?null:value-100000]].map(([l,v])=><div className="panel" key={l}><small>{l}</small><h2>{v==null?'Unavailable':'Rs '+fmt(v)}</h2></div>)}</div><section className="panel"><div className="heading"><Wallet size={19}/><h2>Practice order</h2></div><p className="subtle">Starts with NPR 1,00,000. Simulated fills use the displayed quote from {market.stockDate}. Fees, dividends and corporate actions are excluded.</p><form className="orderform" onSubmit={e=>{e.preventDefault();p.trade(symbol,Number(qty),side,q,market.stockDate)}}><label>Ticker<input value={symbol} list="all-symbols" onChange={e=>Q(e.target.value.toUpperCase().trim())} required/></label><datalist id="all-symbols">{list.filter(c=>c.company).map(c=><option key={c.symbol} value={c.symbol}/>)}</datalist><label>Shares<input type="number" min="1" step="1" value={qty} onChange={e=>N(e.target.value)} required/></label><label>Action<select value={side} onChange={e=>V(e.target.value)}><option value="buy">Buy</option><option value="sell">Sell</option></select></label><button className="primary" disabled={!q}>Practice {side}</button></form><div className="orderfoot"><span>Quote {q?'Rs '+fmt(q.price):'unavailable'} · {market.stockSource}</span><button className="textbtn" disabled={!list.some(c=>c.symbol===symbol)} onClick={()=>p.watch(symbol)}><Bookmark size={14}/>{book.watch.includes(symbol)?'Remove bookmark':'Bookmark stock'}</button></div><p role="status">{p.msg}</p></section>
 <section className="panel"><h2>Your holdings</h2>{entries.length?<div className="tablewrap"><table><thead><tr>{['Ticker','Shares','Average cost','Last price','Open P&L'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{entries.map(([s,h])=><tr key={s}><td><button onClick={()=>pick(s)}>{s}</button></td><td>{h.qty}</td><td>{fmt(h.cost/h.qty/100)}</td><td>{fmt(quotes.get(s)?.price)}</td><td>{quotes.has(s)?fmt(h.qty*quotes.get(s).price-h.cost/100):'Unavailable'}</td></tr>)}</tbody></table></div>:<p className="subtle">Buy your first virtual share to track its value here.</p>}</section><section className="panel"><h2>Watchlist</h2>{book.watch.length?book.watch.map(s=><div className="watchrow" key={s}><button onClick={()=>pick(s)}>{s}</button><span>Rs {fmt(quotes.get(s)?.price)}</span><button onClick={()=>p.watch(s)}>Remove</button></div>):<p className="subtle">Bookmark a ticker from a company overview or the order form.</p>}</section>{book.trades.length>0&&<section className="panel"><h2>Practice history</h2>{book.trades.slice(0,15).map((t,i)=><div className="watchrow" key={i}><b>{t.symbol}</b><span>{t.side} · {t.qty} × Rs {fmt(t.cents/100)}</span><small>{t.date}</small></div>)}</section>}<p className="subtle">Saved in this browser on this device.</p></div>
}
