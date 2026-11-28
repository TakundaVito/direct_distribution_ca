import { beforeEach,describe,it,expect,vi } from 'vitest';
vi.mock('server-only',()=>({}));
const mocks=vi.hoisted(()=>({user:null as {id:string}|null,role:[] as {role:string}[],level:'aal1',service:false,banned:null as string|null}));
vi.mock('../src/lib/env',()=>({env:()=>({NEXT_PUBLIC_SITE_URL:'http://localhost:3000',SUPABASE_URL:'https://test.supabase.co',SUPABASE_ANON_KEY:'anon',CATALOG_MODE:'preview',DATABASE_URL:'postgres://fixture',SUPABASE_SERVICE_ROLE_KEY:mocks.service?'fixture':undefined})}));
vi.mock('../src/lib/supabase/service',()=>({serviceClient:()=>({auth:{admin:{getUserById:async()=>({data:{user:{id:mocks.user?.id,banned_until:mocks.banned}},error:null})}}})}));
vi.mock('../src/lib/supabase/session',()=>({sessionClient:async()=>({auth:{getUser:async()=>({data:{user:mocks.user},error:null}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:mocks.level},error:null})}}})}));
vi.mock('../src/lib/db',()=>({db:()=>({select:()=>({from:()=>({where:async()=>mocks.role})})})}));
import { requireAdmin } from '../src/lib/auth';
import { GET } from '../src/app/api/admin/route';
import { GET as usersGET,POST as usersPOST } from '../src/app/api/admin/users/route';
describe('administrator authorization',()=>{
 beforeEach(()=>{mocks.user=null;mocks.role=[];mocks.level='aal1';mocks.service=false;mocks.banned=null;});
 it('rejects an unauthenticated user and returns no admin data',async()=>{await expect(requireAdmin()).rejects.toMatchObject({status:401});const response=await GET();expect(response.status).toBe(401);expect(await response.json()).not.toHaveProperty('orders');});
 it('rejects a customer who has no admin role',async()=>{mocks.user={id:crypto.randomUUID()};await expect(requireAdmin()).rejects.toMatchObject({status:403});});
 it('rejects an administrator without TOTP assurance',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'owner'}];await expect(requireAdmin()).rejects.toMatchObject({status:403});});
 it('accepts a verified session with a database admin role',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'owner'}];mocks.level='aal2';expect((await requireAdmin()).role).toBe('owner');});
 it('rejects suspended users even when a session token still exists',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'owner'}];mocks.level='aal2';mocks.service=true;mocks.banned='2099-01-01';await expect(requireAdmin()).rejects.toMatchObject({status:401});});
 it('does not allow staff to list or mutate users',async()=>{mocks.user={id:crypto.randomUUID()};mocks.role=[{role:'staff'}];mocks.level='aal2';expect((await usersGET(new Request('http://localhost:3000/api/admin/users'))).status).toBe(403);const r=await usersPOST(new Request('http://localhost:3000/api/admin/users',{method:'POST',headers:{origin:'http://localhost:3000','Content-Type':'application/json'},body:'{}'}));expect(r.status).toBe(403);});
});
