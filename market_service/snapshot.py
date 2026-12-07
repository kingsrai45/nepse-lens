"""Build a dated, coherent fallback from the NEPSE historical CSV checkout."""
import csv
import json
import sys
from pathlib import Path

SECTORS = dict(BANKING="Banking", HYDROPOWER="Hydropower", MICROFINANCE="Microfinance", LIFEINSU="Life Insurance", MANUFACTURE="Manufacturing")


def read(path):
    with path.open() as f:
        return sorted(csv.DictReader(f), key=lambda r: r["time"])


def quote(rows, name):
    last, prior = rows[-1], rows[-2]
    price, prev = float(last["close"]), float(prior["close"])
    return dict(name=name, price=price, change=round(price-prev, 4), pct=round(100*(price/prev-1), 4) if prev else None)


def build(root):
    indices = read(root / "index/unadjusted/NEPSE_unadjusted.csv")
    day = indices[-1]["time"]
    sector_rows, series = [], {}
    for code, name in SECTORS.items():
        rows = read(root / f"subindices/unadjusted/{code}_unadjusted.csv")
        rows = [r for r in rows if r["time"] <= day]
        if len(rows)>1 and rows[-1]["time"] == day:
            sector_rows.append(quote(rows,name))
        series[name] = {r["time"]: float(r["close"]) / float(prev["close"])*100-100
                        for prev,r in zip(rows,rows[1:]) if float(prev["close"])>0}
    companies = {x["symbol"] for s in json.loads((root/"sector.json").read_text())
                 if s["symbol"] not in ("DEBENTURE","PROMOTER","MUTUAL") for x in s["stocks"]}
    stocks=[]
    for path in sorted((root/"stock/unadjusted").glob("*.csv")):
        symbol=path.name.removesuffix("_unadjusted.csv")
        if symbol not in companies: continue
        rows=read(path)
        if len(rows)<2 or rows[-1]["time"]!=day or float(rows[-1]["volume"])<=0: continue
        stocks.append(dict(quote(rows,symbol),symbol=symbol,turnover=None))
    history=[[r["time"],float(r["close"])] for r in indices[-90:]]
    # Historical features for a nearest-neighbour, evidence-grounded daily brief.
    days=sorted(set.intersection(*(set(s) for s in series.values())))[-501:]
    patterns=[[d,*[round(series[k][d],4) for k in SECTORS.values()]] for d in days]
    return dict(date=day,source="GitHub daily CSV",index=quote(indices,"NEPSE"),turnover=float(indices[-1]["volume"]),
                sectors=sector_rows,stocks=stocks,history=history,patterns=patterns)


if __name__=="__main__":
    Path(__file__).with_name("snapshot.json").write_text(json.dumps(build(Path(sys.argv[1])),separators=(",",":")))
