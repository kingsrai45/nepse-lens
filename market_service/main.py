import asyncio
import json
import os
import sys
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from fastapi import FastAPI

ROOT=Path(__file__).parent
SAVED=json.loads((ROOT/"snapshot.json").read_text())
NPT=ZoneInfo("Asia/Kathmandu")
TTL=45
app=FastAPI(title="NEPSE Lens market data")
lock=asyncio.Lock()
expires=0.
cached=None
last_good=None
last_window=None

def trading_window(now):
    return now.weekday()<5 and 630<=now.hour*60+now.minute<905

def movers(stocks):
    def top(key, predicate, reverse):
        return sorted((q for q in stocks if q[key] is not None and predicate(q[key])),key=lambda q:q[key],reverse=reverse)[:5]
    return dict(gainers=top("pct",lambda v:v>0,True),losers=top("pct",lambda v:v<0,False),turnover=top("turnover",lambda v:v>0,True))

async def from_provider(name,window):
    p=await asyncio.create_subprocess_exec(sys.executable,str(ROOT/"provider.py"),name,"open" if window else "closed",stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL)
    try:
        out,_=await asyncio.wait_for(p.communicate(),10)
    except (asyncio.TimeoutError,asyncio.CancelledError):
        if p.returncode is None: p.kill()
        await p.wait()
        raise
    if p.returncode: raise ValueError("Provider unavailable")
    return json.loads(out)

async def snapshot():
    global expires,cached,last_good,last_window
    async with lock:
        now=datetime.now(NPT)
        window=trading_window(now)
        if cached and time.monotonic()<expires and last_window==window: return cached
        last_window=window
        d=None
        for name in ("nepse-data-api","nepse-scraper"):
            try:
                d=await from_provider(name,window)
                last_good=d
                break
            except (TimeoutError,ValueError,OSError): pass
        if d is None:
            d=dict(last_good or SAVED,state="unknown" if window else "closed",fallback=True)
        d=dict(d,window=window,history=SAVED["history"],fallback=d.get("fallback",False))
        d["movers"]=movers(d["stocks"])
        cached=d
        expires=time.monotonic()+TTL
        return cached

def meta(d):
    return {k:d.get(k) for k in ("state","window","date","source","fallback","observed")}

@app.get("/api/market-status")
async def status():
    return meta(await snapshot())

@app.get("/api/live-index")
async def indices():
    d=await snapshot()
    return dict(meta(d),**{k:d[k] for k in ("index","turnover","sectors","history")})

@app.get("/api/live-stocks")
async def stocks():
    d=await snapshot()
    return dict(meta(d),stocks=d["stocks"])

@app.get("/api/top-movers")
async def top():
    d=await snapshot()
    return dict(meta(d),**d["movers"])

@app.get("/health")
async def health():
    return {"ok":True}
