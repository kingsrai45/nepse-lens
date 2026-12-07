export const dynamic='force-dynamic';
export async function GET(){
 try{
  const response=await fetch(new URL('/health',process.env.MARKET_API_ORIGIN),{cache:'no-store',signal:AbortSignal.timeout(3000)});
  if(response.ok)return Response.json({ok:true});
 }catch{}
 return Response.json({ok:false},{status:503});
}
