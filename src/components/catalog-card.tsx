import Link from 'next/link';
import Image from 'next/image';
import type { CatalogItem } from '@/lib/catalog-types';
import { money } from '@/lib/money';
export function CatalogCard({item}:{item:CatalogItem}){return <Link href={`/${item.kind==='rental'?'rentals':'products'}/${item.slug}`} className="card"><div className="card-image"><Image src={item.image} alt={item.imageAlt} fill sizes="(max-width:700px) 45vw, (max-width:1000px) 30vw, 28vw"/><span className="card-tag">{item.kind==='rental'?'FOR YOUR NEXT EVENT':'SAVE WITH INTENTION'}</span></div><div className="card-content"><div><h3>{item.name}</h3><p>{item.category}</p></div><div className="card-price">{money(item.priceCents)}<small>CAD · {item.kind==='rental'?'rental rate':'listed price'}</small></div></div></Link>;}
