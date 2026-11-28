import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { eq,sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { adminUsers,auditLog } from '@/db/schema';
import { serviceClient } from '@/lib/supabase/service';
import { readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
export async function POST(request:Request){try{
 const token=process.env.ADMIN_BOOTSTRAP_TOKEN,expires=Date.parse(process.env.ADMIN_BOOTSTRAP_EXPIRES??'');
 const supplied=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 if(!token||token.length<48||!Number.isFinite(expires)||expires<Date.now()||supplied.length!==token.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(token)))throw new CommerceError(404,'Not found.');
 if(!process.env.SUPABASE_SERVICE_ROLE_KEY)throw new CommerceError(503,'SUPABASE_SERVICE_ROLE_KEY is missing from Render.');
 const body=await readJson(request,z.object({password:z.string().min(24).max(128)}).strict());
 await db().transaction(async tx=>{
  await tx.execute(sql`select pg_advisory_xact_lock(71391234)`);
  if((await tx.select().from(adminUsers).where(eq(adminUsers.role,'owner'))).length)throw new CommerceError(409,'An owner already exists.');
  const {data,error}=await serviceClient().auth.admin.createUser({email:'prototype-admin@example.com',password:body.password,email_confirm:true,user_metadata:{display_name:'Prototype Administrator'}});
  if(error||!data.user)throw new CommerceError(503,'Prototype account creation could not be completed.');
  await tx.insert(adminUsers).values({id:data.user.id,role:'owner'});
  await tx.insert(auditLog).values({actorId:data.user.id,action:'admin.owner_bootstrapped',entityType:'admin_user',entityId:data.user.id,details:{source:'temporary-prototype-bootstrap',prototype:true}});
 });
 return Response.json({message:'Prototype owner created.'},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
