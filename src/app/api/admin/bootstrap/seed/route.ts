import { timingSafeEqual } from 'node:crypto';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { serviceClient } from '@/lib/supabase/service';
import { db } from '@/lib/db';
import { adminUsers,customerProfiles,products,productImages,rentalItems,commerceSettings,auditLog } from '@/db/schema';
import { readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import snapshot from '@/data/catalog.json';
export async function POST(request:Request){try{
 const token=process.env.ADMIN_BOOTSTRAP_TOKEN,expires=Date.parse(process.env.ADMIN_BOOTSTRAP_EXPIRES??'');const supplied=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 if(!token||token.length<48||!Number.isFinite(expires)||expires<Date.now()||supplied.length!==token.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(token)))throw new CommerceError(404,'Not found.');
 const body=await readJson(request,z.object({passwords:z.array(z.string().min(16).max(128)).length(3)}).strict());
 const [owner]=await db().select().from(adminUsers).where(eq(adminUsers.role,'owner'));if(!owner)throw new CommerceError(409,'Create the business owner first.');
 const service=serviceClient();const ownerLookup=await service.auth.admin.getUserById(owner.id);if(ownerLookup.error||ownerLookup.data.user?.email!=='admin@directdistribution.com')throw new CommerceError(403,'This prototype seed is restricted to the requested owner.');
 const users:{id:string;name:string}[]=[];
 for(let index=0;index<3;index++){
  const email=['customer-one@example.com','customer-two@example.com','customer-three@example.com'][index];const name='Test Customer '+(index+1);
  let existing:string|undefined;for(let page=1;page<=10;page++){const {data,error}=await service.auth.admin.listUsers({page,perPage:100});if(error)throw new CommerceError(503,'Unable to check test users.');existing=data.users.find(u=>u.email===email)?.id;if(existing||data.users.length<100)break;}
  if(existing){users.push({id:existing,name});continue;}
  const {data,error}=await service.auth.admin.createUser({email,password:body.passwords[index],email_confirm:true,user_metadata:{display_name:name,prototype:true}});if(error||!data.user)throw new CommerceError(503,'Unable to create a test customer.');users.push({id:data.user.id,name});
 }
 await db().transaction(async tx=>{
  for(const user of users)await tx.insert(customerProfiles).values(user).onConflictDoNothing({target:customerProfiles.id});
  for(const item of snapshot){if(item.kind==='rental')await tx.insert(rentalItems).values({name:item.name,slug:item.slug,description:item.description,priceCents:item.priceCents,category:item.category,imageUrl:item.image,imageAlt:item.imageAlt,published:false,rateUnit:null,depositCents:null}).onConflictDoNothing({target:rentalItems.slug});
   else{const [product]=await tx.insert(products).values({name:item.name,slug:item.slug,description:item.description,priceCents:item.priceCents,category:item.category,stock:0,published:false}).onConflictDoNothing({target:products.slug}).returning();if(product)await tx.insert(productImages).values({productId:product.id,url:item.image,alt:item.imageAlt,width:1000,height:1000,position:0});}}
  await tx.insert(commerceSettings).values({key:'knowledge',value:{entries:[{id:randomUUID(),title:'About Direct Distribution',content:'Direct Distribution is based in Canada. The collection includes money-saving binders, event rentals and photography enquiries.',published:false},{id:randomUUID(),title:'Booking requests',content:'A booking request is not a confirmed reservation. Availability, prices, deposits and pickup or delivery details must be agreed before confirmation.',published:false}]}}).onConflictDoNothing({target:commerceSettings.key});
  await tx.insert(commerceSettings).values({key:'seo',value:{siteName:'Direct Distribution SupplyNest',pages:[]}}).onConflictDoNothing({target:commerceSettings.key});
  await tx.insert(auditLog).values({actorId:owner.id,action:'prototype.seeded',entityType:'prototype',entityId:owner.id,details:{customers:3,catalogDrafts:snapshot.length,prototype:true}});
 });return Response.json({message:'Three test customers and draft catalogue are ready.',customers:3,catalogDrafts:snapshot.length},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
