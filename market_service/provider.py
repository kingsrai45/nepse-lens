"""Read-only adapters. Run in a bounded process because upstream clients are synchronous."""
import contextlib
import json
import math
import sys
from datetime import datetime
from zoneinfo import ZoneInfo

NPT=ZoneInfo("Asia/Kathmandu")
NAMES={"banking":"Banking","commercial bank":"Banking","hydro":"Hydropower","microfinance":"Microfinance","life insurance":"Life Insurance","manufactur":"Manufacturing"}

def rows(v):
    if isinstance(v,dict): v=v.get("content",[v])
    return [r for r in (v or []) if isinstance(r,dict)]

def number(r,*keys):
    for k in keys:
        try:
            v=float(str(r[k]).replace(",",""))
            if math.isfinite(v): return v
        except (TypeError,ValueError,KeyError): pass
    return None

def quote(r,name):
    price=number(r,"currentValue","lastTradedPrice","closePrice","ltp","close")
    if not price or price<=0: return None
    prev=number(r,"previousClose","previousClosePrice")
    change=number(r,"change","pointChange","point");
    if change is None and prev is not None: change=price-prev
    pct=number(r,"perChange","percentageChange","percentage","changePercentage")
    if pct is None and prev and change is not None: pct=change/prev*100
    return dict(name=name,price=price,change=change,pct=pct)

def day(r):
    for k in ("businessDate","lastUpdatedDateTime","lastUpdatedDate","lastTradedTime","asOf","date"):
        s=str(r.get(k,""))[:10]
        try: return datetime.strptime(s,"%Y-%m-%d").date().isoformat()
        except ValueError: pass

def fetch(name,window):
    from nepse_data_api import Nepse
    from nepse_scraper import NepseScraper
    primary=name=="nepse-data-api"
    c=Nepse(enable_cache=False) if primary else NepseScraper(verify_ssl=False)
    today=datetime.now(NPT).date().isoformat()
    state="closed"
    if window:
        if primary:
            raw=c.get_market_status()
            if not isinstance(raw,dict) or str(raw.get("isOpen","")).upper() not in ("OPEN","CLOSE","CLOSED"): raise ValueError("No exchange status")
            state="open" if raw["isOpen"].upper()=="OPEN" and day(raw) in (None,today) else "closed"
            holidays=rows(c.get_holiday_list(datetime.now(NPT).year))
            if any(str(r.get("holidayDate") or r.get("date") or "")[:10]==today for r in holidays): state="holiday"
        else: state="open" if c.is_market_open() else "closed"
    index_rows=rows(c.get_nepse_index())
    main=next(r for r in index_rows if str(r.get("index") or r.get("indexName") or r.get("name","")).strip().upper() in ("NEPSE","NEPSE INDEX"))
    stocks=rows((c.get_stocks() if primary else c.get_live_trades()) if state=="open" else c.get_today_price())
    dates=[day(r) for r in stocks if day(r)]
    asof=day(main) or (max(dates) if dates else None)
    if not asof or not quote(main,"NEPSE") or not stocks: raise ValueError("Missing dated exchange data")
    if state=="open" and asof!=today: raise ValueError("Stale exchange data")
    result={}
    for r in stocks:
        symbol=r.get("symbol") or (r.get("security") or {}).get("symbol")
        if not symbol or day(r) not in (None,asof): continue
        q=quote(r,symbol)
        if q: result[symbol]=dict(q,symbol=symbol,turnover=number(r,"totalTradeValue","turnover","totalTurnover","totalTradedValue"))
    if not result: raise ValueError("Missing stock quotes")
    sub={}
    for r in index_rows+rows(c.get_sub_indices() if primary else c.get_sector_indices()):
        label=str(r.get("index") or r.get("indexName") or r.get("name","")).lower()
        if "non" in label or "development" in label or day(r) not in (None,asof): continue
        sector=next((v for k,v in NAMES.items() if k in label),None)
        if sector and quote(r,sector): sub[sector]=quote(r,sector)
    turnover=next((number(r,"value","total") for r in rows(c.get_market_summary()) if "turnover" in str(r.get("detail") or r.get("name","")).lower()),None)
    return dict(state=state,source=name,date=asof,index=quote(main,"NEPSE"),stocks=list(result.values()),sectors=list(sub.values()),turnover=turnover,observed=datetime.now(NPT).isoformat())

if __name__=="__main__":
    with contextlib.redirect_stdout(sys.stderr):
        result=fetch(sys.argv[1],sys.argv[2]=="open")
    print(json.dumps(result,allow_nan=False))
