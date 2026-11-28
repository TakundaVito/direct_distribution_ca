import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/catalog';
import { siteUrl } from '@/lib/seo';
import { journal } from '@/lib/journal';
import { env } from '@/lib/env';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{if(env().CATALOG_MODE==='preview')return [];const items=await getCatalog();return [...['/','/products','/rentals','/photography','/bookings','/contact','/news'].map(path=>({url:siteUrl(path)})),...journal.map(a=>({url:siteUrl(`/news/${a.slug}`)})),...items.map(i=>({url:siteUrl(`/${i.kind==='rental'?'rentals':'products'}/${i.slug}`)}))];}
