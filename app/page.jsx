import Dashboard from './dashboard';
import {initial} from '../lib/nepse/server';
import {fallback} from '../lib/nepse/live';
import daily from '../market_service/snapshot.json';
export default function Page(){return <Dashboard initial={{...initial,pulse:fallback('live-index'),stocks:daily.stocks,patterns:daily.patterns}}/>;}
