import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { currentUser,requireUser } from '@/lib/auth';
import { customerProfiles,orders,orderAccess } from '@/db/schema';
import { db } from '@/lib/db';
import { addressSchema,CommerceError } from '@/lib/commerce-input';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { isShowcaseId } from '@/lib/showcase';
import { env } from '@/lib/env';
export async function GET(){try{
 const user=await currentUser();if(!user)return Response.json({user:null});
 if(!env().DATABASE_URL)return Response.json({user:{id:user.id,email:user.email},profile:null,orders:[]});
 const [profile]=await db().select().from(customerProfiles).where(eq(customerProfiles.id,user.id));
 const history=await db().select({id:orders.id,totalCents:orders.totalCents,status:orders.status,createdAt:orders.createdAt}).from(orders).innerJoin(orderAccess,eq(orderAccess.orderId,orders.id)).where(eq(orderAccess.customerId,user.id)).limit(50);
 return Response.json({user:{id:user.id,email:user.email},profile:profile??null,orders:history.map(o=>({...o,isDemo:isShowcaseId(o.id)}))},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
export async function POST(request:Request){try{
 checkOrigin(request);const user=await requireUser();if(!env().DATABASE_URL)throw new CommerceError(503,'Saving delivery details is temporarily unavailable.');
 const value=await readJson(request,z.object({name:z.string().trim().min(2).max(100),phone:z.string().trim().max(30).optional(),address:addressSchema}).strict());
 await db().insert(customerProfiles).values({id:user.id,...value}).onConflictDoUpdate({target:customerProfiles.id,set:{...value,updatedAt:new Date()}});
 return Response.json({message:'Delivery details saved.'});
 }catch(error){return errorResponse(error);}}
