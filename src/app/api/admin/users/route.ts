import { eq,inArray } from 'drizzle-orm';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { serviceClient } from '@/lib/supabase/service';
import { db } from '@/lib/db';
import { adminUsers,customerProfiles,auditLog } from '@/db/schema';
import { checkOrigin,errorResponse,readJson } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { userAction,assertUserManagement,isSuspended } from '@/lib/user-management';
export async function GET(request:Request){try{
 const identity=await requireAdmin();if(identity.role!=='owner')throw new CommerceError(403,'Only the owner can view user management.');
 const parsed=z.coerce.number().int().min(1).max(10000).safeParse(new URL(request.url).searchParams.get('page')??1);if(!parsed.success)throw new CommerceError(400,'Invalid page.');
 const page=parsed.data,perPage=20;const {data,error}=await serviceClient().auth.admin.listUsers({page,perPage});if(error)throw new CommerceError(503,'User accounts could not be loaded.');
 const ids=data.users.map(u=>u.id);const [roles,profiles]=ids.length?await Promise.all([db().select().from(adminUsers).where(inArray(adminUsers.id,ids)),db().select({id:customerProfiles.id,name:customerProfiles.name}).from(customerProfiles).where(inArray(customerProfiles.id,ids))]):[[],[]];
 return Response.json({page,hasNext:!!data.nextPage,users:data.users.map(u=>({id:u.id,isDemo:u.app_metadata?.prototype===true,email:u.email??'',name:profiles.find(p=>p.id===u.id)?.name??'',role:roles.find(r=>r.id===u.id)?.role??'customer',createdAt:u.created_at,lastSignInAt:u.last_sign_in_at??null,confirmed:!!u.email_confirmed_at,suspended:isSuspended(u.banned_until)}))},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return errorResponse(error);}}
export async function POST(request:Request){try{
 checkOrigin(request);const identity=await requireAdmin();if(identity.role!=='owner')throw new CommerceError(403,'Only the owner can manage users.');const body=await readJson(request,userAction);
 const [targetRole]=await db().select().from(adminUsers).where(eq(adminUsers.id,body.id));assertUserManagement(identity.role,identity.user.id,body.id,targetRole?.role);
 const client=serviceClient();const {data:target,error:lookupError}=await client.auth.admin.getUserById(body.id);if(lookupError||!target.user)throw new CommerceError(404,'User not found.');
 // Persist the attempt before calling the external Auth API. A failed completion
 // audit leaves a visible attempt, rather than an unrecorded account mutation.
 const [attempt]=await db().insert(auditLog).values({actorId:identity.user.id,action:`user.${body.action}.requested`,entityType:'user',entityId:body.id,details:{reason:body.reason,outcome:'pending'}}).returning({id:auditLog.id});
 const {error}=await client.auth.admin.updateUserById(body.id,{ban_duration:body.action==='suspend'?'876000h':'none'});
 await db().update(auditLog).set({action:`user.${body.action}.${error?'failed':'completed'}`,details:{reason:body.reason,outcome:error?'failed':'completed'}}).where(eq(auditLog.id,attempt.id));
 if(error)throw new CommerceError(503,'The account could not be updated. Refresh and try again.');
 return Response.json({message:body.action==='suspend'?'Customer account suspended.':'Customer account restored.'},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return errorResponse(error);}}
