import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import { copy } from '@/lib/copy';
import { CartProvider } from '@/components/cart-provider';
import { ShoppingAssistant } from '@/components/shopping-assistant';
import { SiteHeader } from '@/components/site-header';
import { env } from '@/lib/env';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:{default:'Direct Distribution · SupplyNest',template:'%s | SupplyNest'},description:'Explore money-saving binders, event rentals and photography at Direct Distribution SupplyNest.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en-CA" data-scroll-behavior="smooth"><body><CartProvider><a href="#main" className="skip">Skip to content</a><div className="announcement">{env().CATALOG_MODE==='preview'?'Preview · Explore checkout and accounts. Real orders require the business connections.':'Direct Distribution SupplyNest · Dispatch from Canada'}</div><SiteHeader/>{children}<footer><div><p className="eyebrow">DIRECT DISTRIBUTION · SUPPLYNEST</p><h2>{copy.footer}</h2></div><div className="footer-links"><Link href="/rentals">Event rentals</Link><Link href="/products">The shop</Link><Link href="/bookings">Booking requests</Link><Link href="/news">News & Blog</Link><Link href="/contact">Contact</Link><Link href="/account">Your account</Link><Link href="/admin">Business admin</Link></div><div className="footer-bottom"><span>© {new Date().getUTCFullYear()} {copy.copyright}</span><div><Link href="/legal/privacy-policy">Privacy</Link><Link href="/legal/terms-of-service">Terms</Link></div></div></footer><ShoppingAssistant/></CartProvider></body></html>;}
