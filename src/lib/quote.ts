import 'server-only';
import { createHash } from 'node:crypto';
import { inArray,eq,and } from 'drizzle-orm';
import type { z } from 'zod';
import { db } from './db';
import { products,productImages } from '@/db/schema';
import { getCatalog } from './catalog';
import { getCommerceSettings } from './commerce-settings';
import { env } from './env';
import { quoteInput,CommerceError } from './commerce-input';
import { matchingServices,estimateDelivery,emptySettings } from './shipping';
import { calculateTax } from './money';
import type { Quote } from './commerce-types';
export async function quoteCart(input:z.infer<typeof quoteInput>,reader?:Pick<ReturnType<typeof db>,'select'>):Promise<Quote>{
 const preview=env().CATALOG_MODE==='preview';
 const connection=preview?undefined:reader??db();
 const rows=connection?await connection.select({product:products,image:productImages.url}).from(products).leftJoin(productImages,and(eq(productImages.productId,products.id),eq(productImages.position,0))).where(and(eq(products.published,true),inArray(products.slug,input.lines.map(l=>l.slug)))):[];
 const catalog=preview?await getCatalog('product'):rows.map(({product:p,image})=>({...p,image:image??'/logo.jpg'}));
 const stock=rows.map(({product:p})=>({slug:p.slug,stock:p.stock}));
 const lines=input.lines.map(line=>{
  const product=catalog.find(p=>p.slug===line.slug);if(!product)throw new CommerceError(409,'One of the selected products is no longer available.');
  if(!preview&&(stock.find(s=>s.slug===line.slug)?.stock??0)<line.quantity)throw new CommerceError(409,`${product.name} has insufficient stock. Reduce the quantity and try again.`);
  return {slug:product.slug,name:product.name,quantity:line.quantity,unitCents:product.priceCents,image:product.image};
 });
 const subtotalCents=lines.reduce((sum,l)=>sum+l.unitCents*l.quantity,0);if(!Number.isSafeInteger(subtotalCents)||subtotalCents>100_000_000)throw new CommerceError(400,'Order exceeds the supported amount.');
 const settings=preview?emptySettings:await getCommerceSettings(connection!),matches=matchingServices(input.address,settings);
 const services=matches.map(s=>({id:s.id,name:s.name,rateCents:s.freeAtCents!==null&&subtotalCents>=s.freeAtCents?0:s.rateCents}));
 const base={preview,ready:false,lines,subtotalCents,shippingCents:null,taxCents:null,totalCents:null,currency:'CAD' as const,services,service:null,estimate:null};
 if(!matches.length)return {...base,message:settings.zones.length?'Delivery is not available for this address yet.':'Delivery rates and estimates are currently unavailable. You have not been charged.'};
 const zone=input.service?matches.find(s=>s.id===input.service):matches[0];if(!zone)throw new CommerceError(400,'Select a shipping service available for this address.');
 const shippingCents=services.find(s=>s.id===zone.id)!.rateCents,taxRule=settings.taxRules[`${input.address.country}:${input.address.region}`];
 const estimate=estimateDelivery(settings,zone);
 if(!taxRule)return {...base,shippingCents,estimate,service:zone.id,message:'We cannot confirm the final total for this destination yet. Payment is unavailable.'};
 const taxCents=calculateTax(subtotalCents,shippingCents,taxRule),totalCents=subtotalCents+shippingCents+taxCents;
 const revision=createHash('sha256').update(JSON.stringify({lines,address:input.address,service:zone.id,shippingCents,taxCents,totalCents,estimate})).digest('hex');
 return {...base,revision,ready:!preview&&settings.checkoutEnabled,shippingCents,taxCents,totalCents,estimate,service:zone.id,message:!settings.checkoutEnabled?'Online checkout is currently unavailable. You have not been charged.':preview?'Online payment is currently unavailable. You have not been charged.':undefined};
}
