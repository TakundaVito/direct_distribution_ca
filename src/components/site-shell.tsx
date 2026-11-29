'use client';
import { useState } from 'react';
import { usePathname,useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck,LogOut,ArrowUpRight } from 'lucide-react';
import { SiteHeader } from './site-header';
import { ShoppingAssistant } from './shopping-assistant';
export function SiteShell({children,footer,demo=false}:{children?:React.ReactNode;footer:React.ReactNode;demo?:boolean}){
 const pathname=usePathname(),router=useRouter();const [busy,setBusy]=useState(false),[error,setError]=useState('');
 if(pathname==='/admin'||pathname.startsWith('/admin/'))return <div className="admin-portal"><header className="admin-portal-header"><Link href="/admin" className="admin-portal-brand"><Image src="/brand-mark.svg" alt="Direct Distribution" width={48} height={34}/><span>Direct Distribution<small><ShieldCheck size={11}/> Administration</small></span></Link><div><Link href="/" className="admin-store-link">View store<ArrowUpRight size={14}/></Link><button className="admin-signout" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const response=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"signOut"}'});if(!response.ok)throw new Error('Sign-out failed. Please try again.');router.replace('/admin');router.refresh();setBusy(false);}catch(e){setError(e instanceof Error?e.message:'Please retry.');setBusy(false);}}}><LogOut size={15}/>{busy?'Signing out…':'Sign out'}</button></div></header>{error&&<p role="alert" className="availability error">{error}</p>}{demo&&<div className="showcase-notice">Client demo · Artificial accounts, requests and orders. Payments labelled DEMO are simulated; no money was collected.</div>}{children}<div className="admin-portal-footer">Direct Distribution · Business administration</div></div>;
 return <><div className="announcement">Direct Distribution · Everyday essentials & memorable occasions</div><SiteHeader/>{children}{footer}<ShoppingAssistant/></>;
}
