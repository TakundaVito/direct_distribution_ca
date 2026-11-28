import { AuthForm } from '@/components/auth-form';
import { MfaPanel } from '@/components/mfa-panel';
import { authConfigured,currentUser,adminIdentity,requireAdmin } from '@/lib/auth';
import { env } from '@/lib/env';
import { CommerceError } from '@/lib/commerce-input';
import Link from 'next/link';
export const metadata={title:'Administration',robots:{index:false,follow:false}};
export default async function Admin(){
 if(env().CATALOG_MODE==='preview'||!authConfigured())return <main id="main" className="auth-page"><AuthForm admin configured={false} next="/admin"/></main>;
 const user=await currentUser();if(!user)return <main id="main" className="auth-page"><AuthForm admin configured next="/admin"/></main>;
 try{await adminIdentity();}catch{return <main id="main" className="error-page"><h1>Administrator access required.</h1><p>Your customer account has no business role. The owner must provision administrator access.</p><Link href="/account" className="button">Return to your account</Link></main>;}
 try{await requireAdmin();}catch(error){if(error instanceof CommerceError&&error.status===403)return <MfaPanel/>;throw error;}
 return <ConnectedAdmin/>;
}
async function ConnectedAdmin(){const { AdminLoader }=await import('@/components/admin-loader');return <AdminLoader/>;}
