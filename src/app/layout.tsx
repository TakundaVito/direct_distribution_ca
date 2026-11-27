import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { copy } from '@/lib/copy';
import { CartProvider,AccountCartLinks } from '@/components/cart-provider';
import { NavigationLink } from '@/components/navigation-link';
import { env } from '@/lib/env';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:{default:'Direct Distribution · SupplyNest',template:'%s | SupplyNest'},description:'Explore money-saving binders, event rentals and photography at Direct Distribution SupplyNest.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en-CA" data-scroll-behavior="smooth"><body><CartProvider><a href="#main" className="skip">Skip to content</a><div className="announcement">{env().CATALOG_MODE==='preview'?'Preview · Explore checkout and accounts. Real orders require the business connections.':'Direct Distribution SupplyNest · Dispatch from Canada'}</div><header className="header"><Link href="/" className="brand" aria-label={copy.brand+' home'}><span className="logo-frame"><Image src="/logo.jpg" width={970} height={970} alt="Direct Distribution Inc." priority/></span><span>{copy.brand}<small>{copy.subbrand}</small></span></Link><nav aria-label="Main navigation"><NavigationLink href="/rentals">{copy.nav.rentals}</NavigationLink><NavigationLink href="/products">{copy.nav.products}</NavigationLink><NavigationLink href="/photography">{copy.nav.photography}</NavigationLink></nav><AccountCartLinks/><NavigationLink href="/bookings" className="button small">{copy.nav.bookings}<ArrowUpRight size={16}/></NavigationLink></header>{children}<footer><div><p className="eyebrow">DIRECT DISTRIBUTION · SUPPLYNEST</p><h2>{copy.footer}</h2></div><div className="footer-links"><Link href="/rentals">Event rentals</Link><Link href="/products">The shop</Link><Link href="/bookings">Booking requests</Link><Link href="/contact">Contact</Link><Link href="/account">Your account</Link><Link href="/admin">Business admin</Link></div><div className="footer-bottom"><span>© {new Date().getUTCFullYear()} {copy.copyright}</span><div><Link href="/legal/privacy-policy">Privacy</Link><Link href="/legal/terms-of-service">Terms</Link></div></div></footer></CartProvider></body></html>;}
