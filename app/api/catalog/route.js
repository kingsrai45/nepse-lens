import {market} from '../../../lib/nepse/server';
export async function GET(){const data=await market();return Response.json({companies:data.model.companies,backup:data.backup});}
