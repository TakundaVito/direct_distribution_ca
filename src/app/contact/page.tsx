import Link from 'next/link';
import { metadata } from '@/lib/seo';
export const generateMetadata=()=>metadata('Contact','Start a rental or photography booking request with Direct Distribution SupplyNest.','/contact');
export default function Contact(){return <main id="main"><div className="page-heading"><p className="eyebrow">GET IN TOUCH</p><h1>Something in mind?</h1><p>Use a booking request for rental and photography enquiries.</p></div><section className="section"><Link className="button" href="/bookings">Start a request ↗</Link><p className="notice">Contact and collection details will be available here soon. Online enquiries are not open yet.</p></section></main>;}
