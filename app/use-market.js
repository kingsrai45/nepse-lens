'use client';
import {useState,useEffect} from 'react';
import {latestClose} from '../lib/nepse/daily-index.mjs';
import {nptWindow} from '../lib/nepse/pulse.mjs';
export function useMarket(initial){
 const [index,I]=useState(initial.pulse),[stocks,S]=useState(initial.stocks),[stockDate,D]=useState(initial.pulse.date),[stockSource,U]=useState(initial.pulse.source),[status,T]=useState(initial.pulse);
 useEffect(()=>{
 let disposed=false,timer,controller,holidayDay,closedDay,lastDaily=0;
 const localDay=()=>new Date(Date.now()+345*60000).toISOString().slice(0,10);
 const read=async path=>{const r=await fetch('/api/'+path,{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error();return r.json()};
 const later=(ms,fn)=>{if(!disposed)timer=setTimeout(fn,ms)};
 async function refresh(first=false){
 clearTimeout(timer);
 if(disposed||document.hidden)return;
 controller?.abort();controller=new AbortController();
 const openWindow=nptWindow();
 try{
 if(!first&&(!openWindow||holidayDay===localDay()||closedDay===localDay())){T(s=>({...s,state:'closed',window:false}));return}
 const st=await read('market-status');if(disposed||controller.signal.aborted)return;
 T(st);if(st.state==='holiday')holidayDay=localDay();
 if(st.state==='closed'&&openWindow&&new Date(Date.now()+345*60000).getUTCHours()>=15)closedDay=localDay();
 if(first||(nptWindow()&&(st.state==='open'||(st.state==='unknown'&&Date.now()-lastDaily>=300000)))){
 const [idx,quotes]=await Promise.all([read('live-index'),read('live-stocks')]);
 let display=idx;
 if(idx.fallback&&!idx.closeFileChecked){
   const daily=await latestClose();
   if(daily&&daily.date>=idx.date)display={...idx,...daily,sectorDate:idx.sectorDate||idx.date,source:'GitHub daily CSV'};
 }
 if(!disposed){lastDaily=Date.now();I(display);S(quotes.stocks);D(quotes.date);U(quotes.source);T({...st,state:nptWindow()?idx.state:'closed',fallback:idx.fallback||quotes.fallback})}
 }
 }catch{if(!disposed)T(s=>({...s,state:nptWindow()?'unknown':'closed',fallback:true}))}
 finally{later(45000,()=>refresh(false))}
 }
 // A local clock wakes on the next weekday even if the tab stayed open overnight.
 const wake=()=>{if(!document.hidden)refresh(true);else {clearTimeout(timer);controller?.abort()}};
 refresh(true);document.addEventListener('visibilitychange',wake);
 return()=>{disposed=true;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',wake)};
 },[]);
 return {index,stocks,stockDate,stockSource,status};
}
