import Link from 'next/link';
import Image from 'next/image';
import { CalendarDays,ShieldCheck,Package } from 'lucide-react';
import type { CatalogItem } from '@/lib/catalog-types';
import { money } from '@/lib/money';
import { JsonLd,siteUrl,breadcrumbs } from '@/lib/seo';
import { DateRequest } from './date-request';
import { AddToCart } from './add-to-cart';
export function ItemDetail({item}:{item:CatalogItem}){
 const rental=item.kind==='rental',collection=rental?'rentals':'products',url=`/${collection}/${item.slug}`;
 const offer={'@type':'Offer',price:(item.priceCents/100).toFixed(2),priceCurrency:'CAD',url:siteUrl(url)};
 return <main id="main" className="detail"><JsonLd value={breadcrumbs([{name:'Home',path:'/'},{name:rental?'Rentals':'Products',path:'/'+collection},{name:item.name,path:url}])}/>{!item.preview&&<JsonLd value={rental?{'@context':'https://schema.org','@type':'Service',serviceType:'Event rental',name:item.name,description:item.description,provider:{'@type':'Organization',name:'Direct Distribution SupplyNest'},url:siteUrl(url)}:{'@context':'https://schema.org','@type':'Product',name:item.name,description:item.description,image:siteUrl(item.image),offers:offer}}/>}<div className="breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={'/'+collection}>{rental?'Rentals':'Shop'}</Link><span>/</span><span>{item.name}</span></div><div className="detail-grid"><div className="detail-image"><Image src={item.image} alt={item.imageAlt} fill priority sizes="(max-width:700px) 90vw, 48vw"/></div><div className="detail-copy"><p className="eyebrow">{item.category}</p><h1>{item.name}</h1><p className="price">{money(item.priceCents)} <small>CAD {rental?'· rental rate':''}</small></p><p>{item.description}</p><div className="detail-specs"><div>{rental?<CalendarDays/>:<Package/>}{rental?'Choose dates and request availability':'Part of our money-saving collection'}</div><div><ShieldCheck/>{rental?'A request is confirmed only after approval':'Listed price subject to final store confirmation'}</div></div>{rental?<DateRequest item={item}/>:<AddToCart slug={item.slug}/>}</div></div></main>;
}
