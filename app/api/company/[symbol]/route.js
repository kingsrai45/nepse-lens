import {company} from '../../../../lib/nepse/server';
export async function GET(req,{params}){const {symbol}=await params;const d=await company(symbol.toUpperCase());return d?Response.json(d):Response.json({error:'Unknown ticker'},{status:404});}
