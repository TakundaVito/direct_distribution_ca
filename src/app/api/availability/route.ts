import { z } from 'zod';
import { sql } from 'drizzle-orm';
import { getItem } from '@/lib/catalog';
import { rangeSchema } from '@/lib/availability';
import { env } from '@/lib/env';
import { db } from '@/lib/db';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const q=new URL(request.url).searchParams;const range=rangeSchema.safeParse({start:q.get('start'),end:q.get('end')});const slug=z.string().regex(/^[a-z0-9-]+$/).max(150).safeParse(q.get('item'));
 if(!range.success||!slug.success)return Response.json({message:'Choose valid dates and a rental piece.'},{status:400});
 if(range.data.start<new Date().toISOString().slice(0,10)||Date.parse(range.data.end)-Date.parse(range.data.start)>90*86400000)return Response.json({message:'Choose a future rental range of up to 90 days.'},{status:400});
 try{
  const item=await getItem('rental',slug.data);if(!item)return Response.json({message:'Rental not found.'},{status:404});
  if(env().CATALOG_MODE==='preview')return Response.json({preview:true,available:null,message:'These dates are not reserved. Availability must be confirmed before booking.'},{headers:{'Cache-Control':'no-store'}});
  const result=await db().execute(sql`select 1 from rental_bookings where item_id=${item.id} and (status='confirmed' or (status='held' and hold_expires_at>now())) and during && daterange(${range.data.start}::date,${range.data.end}::date+1+${item.bufferDays}::integer,'[)') limit 1`);
  const available=result.length===0;return Response.json({available,preview:false,message:available?'No confirmed reservation conflicts with these dates. You can request them for review.':'These dates are reserved. Please choose another date range.'},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({message:'Availability is temporarily unavailable. Please try again.'},{status:503});}
}
