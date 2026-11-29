import 'server-only';
import { eq } from 'drizzle-orm';
import { sessionClient } from './supabase/session';
import { env } from './env';
import { db } from './db';
import { adminUsers } from '@/db/schema';
import { serviceClient } from './supabase/service';
import { isSuspended } from './user-management';
import { CommerceError } from './commerce-input';
export function authConfigured(){const e=env();return !!(e.SUPABASE_URL&&e.SUPABASE_ANON_KEY);}
export async function currentUser(){if(!authConfigured())return null;const client=await sessionClient();const {data,error}=await client.auth.getUser();if(error||!data.user)return null;if(env().SUPABASE_SERVICE_ROLE_KEY){const checked=await serviceClient().auth.admin.getUserById(data.user.id);if(checked.error||!checked.data.user||isSuspended(checked.data.user.banned_until))return null;}return data.user;}
export async function requireUser(){const user=await currentUser();if(!user)throw new CommerceError(401,'Please sign in to continue.');return user;}
export async function adminIdentity(){
 const user=await requireUser();if(!env().DATABASE_URL)throw new CommerceError(503,'Connect the business database to use administration.');
 const [admin]=await db().select().from(adminUsers).where(eq(adminUsers.id,user.id));
 if(!admin||!['owner','staff'].includes(admin.role))throw new CommerceError(403,'This account does not have administrator access.');
 return {user,role:admin.role};
}
export async function requireAdmin(){const identity=await adminIdentity();if(process.env.PROTOTYPE_ADMIN_PASSWORD_ONLY==='true'){const settings=env();if(settings.CATALOG_MODE!=='preview'||settings.PAYPAL_ENV!=='sandbox')throw new CommerceError(503,'Password-only admin access is restricted to the preview catalogue and PayPal sandbox.');return identity;}const client=await sessionClient();const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data.currentLevel!=='aal2')throw new CommerceError(403,'Verify your authenticator code to access administration.');return identity;}
