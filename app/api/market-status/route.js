import {liveResponse} from '../../../lib/nepse/live';
export const dynamic='force-dynamic';
export function GET(){return liveResponse('market-status')}
