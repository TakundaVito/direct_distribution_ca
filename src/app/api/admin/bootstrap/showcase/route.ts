import { randomBytes,createHash,timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { eq,sql } from 'drizzle-orm';
import { env } from '@/lib/env';
import { db } from '@/lib/db';
import { serviceClient } from '@/lib/supabase/service';
import { adminUsers,customerProfiles,products,rentalItems,photoPackages,orders,orderItems,orderAccess,payments,rentalBookings,photoBookings,auditLog } from '@/db/schema';
import { checkOrigin,errorResponse,readJson } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { showcaseAccounts,showcaseOrderStates,showcaseRentalStates,showcasePhotoStates,showcaseId,simulatedPaymentStatus } from '@/lib/showcase';
export async function POST(request:Request){try{
 const token=process.env.ADMIN_BOOTSTRAP_TOKEN,expires=Date.parse(process.env.ADMIN_BOOTSTRAP_EXPIRES??''),supplied=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
 if(!token||token.length<48||!Number.isFinite(expires)||expires<Date.now()||supplied.length!==token.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(token)))throw new CommerceError(404,'Not found.');
 checkOrigin(request);if(env().CATALOG_MODE!=='preview'||env().PAYPAL_ENV!=='sandbox')throw new CommerceError(403,'Showcase data is allowed only in the sandbox prototype.');
 const body=await readJson(request,z.object({passwords:z.array(z.string().min(16).max(128)).length(showcaseAccounts.length)}).strict());
 const [owner]=await db().select().from(adminUsers).where(eq(adminUsers.role,'owner'));if(!owner)throw new CommerceError(409,'Create the owner first.');
 const service=serviceClient(),ownerLookup=await service.auth.admin.getUserById(owner.id);if(ownerLookup.error||ownerLookup.data.user?.email!=='admin@directdistribution.com')throw new CommerceError(403,'This showcase is restricted to the requested owner.');
 const existing=new Map<string,{id:string;prototype:boolean}>();for(let page=1;page<=10;page++){const {data,error}=await service.auth.admin.listUsers({page,perPage:100});if(error)throw new CommerceError(503,'Could not check demo accounts.');for(const user of data.users)if(user.email)existing.set(user.email,{id:user.id,prototype:user.app_metadata?.prototype===true});if(data.users.length<100)break;}
 const accounts:((typeof showcaseAccounts)[number]&{id:string})[]=[];for(const [index,spec] of showcaseAccounts.entries()){const prior=existing.get(spec.email);if(prior&&!prior.prototype)throw new CommerceError(409,'A non-demo account already uses a reserved demo address.');let id=prior?.id;if(!id){const {data,error}=await service.auth.admin.createUser({email:spec.email,password:body.passwords[index],email_confirm:true,app_metadata:{prototype:true},user_metadata:{display_name:spec.name}});if(error||!data.user)throw new CommerceError(503,'Could not create a demo account.');id=data.user.id;}accounts.push({...spec,id});}
 if(!existing.has(showcaseAccounts[5].email)){const suspended=await service.auth.admin.updateUserById(accounts[5].id,{ban_duration:'876000h'});if(suspended.error)throw new CommerceError(503,'Could not prepare the suspended demo account.');}
 const today=new Date();const day=(offset:number)=>new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()+offset)).toISOString().slice(0,10);
 await db().transaction(async tx=>{
  await tx.execute(sql`select pg_advisory_xact_lock(71391235)`);
  for(const account of accounts){await tx.insert(customerProfiles).values({id:account.id,name:account.name}).onConflictDoNothing({target:customerProfiles.id});if(account.role==='staff')await tx.insert(adminUsers).values({id:account.id,role:'staff'}).onConflictDoNothing({target:adminUsers.id});}
  const stock=await tx.select().from(products).orderBy(products.slug);const pieces=await tx.select().from(rentalItems).orderBy(rentalItems.slug);if(!stock.length||!pieces.length)throw new CommerceError(409,'Seed the catalogue first.');
  // Demo stock is updated only on the first showcase seed. Reruns preserve edits.
  const [already]=await tx.select({id:orders.id}).from(orders).where(eq(orders.id,showcaseId(1000)));
  if(!already)for(const [index,item] of stock.entries())await tx.update(products).set({stock:[24,12,0,36,8,18,42,15][index%8]}).where(eq(products.id,item.id));
  for(const [index,status] of showcaseOrderStates.entries()){
   const account=accounts[index%6],item=stock[index%stock.length],quantity=index%3+1,subtotalCents=item.priceCents*quantity,id=showcaseId(1000+index),createdAt=new Date(Date.now()-(index+1)*86400000);
   const [inserted]=await tx.insert(orders).values({id,name:'[Demo] '+account.name,email:account.email,province:'ON',shippingAddress:{recipient:account.name,line1:'100 Demo Street — not for delivery',city:'Demo City',region:'ON',postalCode:'A1A 1A1',country:'CA',demo:true},subtotalCents,shippingCents:0,taxCents:0,totalCents:subtotalCents,status,paypalOrderId:'DEMO-ORDER-'+(index+1),idempotencyKey:showcaseId(9000+index),createdAt}).onConflictDoNothing({target:orders.id}).returning({id:orders.id});if(!inserted)continue;
   await tx.insert(orderItems).values({id:showcaseId(4000+index),orderId:id,productId:item.id,label:'[Demo] '+item.name,quantity,unitCents:item.priceCents,kind:'product'});
   await tx.insert(orderAccess).values({orderId:id,customerId:account.id,tokenHash:createHash('sha256').update(randomBytes(32)).digest('hex'),requestHash:createHash('sha256').update('showcase:'+id).digest('hex'),shippingService:'DEMO — no delivery',shippingEstimate:{minDays:2,maxDays:5,earliest:day(2),latest:day(5),note:'Simulated delivery timeline. No parcel will be sent.'},paymentStage:status==='cancelled'?'expired':status==='pending'?'created':'completed',trackingNumber:['shipped','delivered'].includes(status)?'DEMO-TRACK-'+(index+1):null});
   const paymentStatus=simulatedPaymentStatus(status);if(paymentStatus)await tx.insert(payments).values({id:showcaseId(5000+index),orderId:id,providerId:'DEMO-PAYMENT-'+(index+1),amountCents:subtotalCents,currency:'CAD',status:paymentStatus,createdAt});
  }
  for(const [index,status] of showcaseRentalStates.entries()){const account=accounts[index%6],piece=pieces[(index===1?3:index)%pieces.length];await tx.insert(rentalBookings).values({id:showcaseId(2000+index),itemId:piece.id,startDate:day(index===1?22:10+index*4),endDate:day(index===1?23:11+index*4),status,holdExpiresAt:status==='held'?new Date(Date.now()+3600000):null,name:'[Demo] '+account.name,email:account.email,notes:index===1?'DEMO conflict example: overlaps a confirmed demo reservation. Confirmation should be blocked.':'DEMO booking for client presentation. No real reservation or delivery.',idempotencyKey:showcaseId(10000+index)}).onConflictDoNothing({target:rentalBookings.id});}
  const specs=[{name:'[Demo] Portrait session',slug:'demo-portrait-session',priceCents:12000},{name:'[Demo] Event photography',slug:'demo-event-photography',priceCents:30000}];
  for(const [index,spec] of specs.entries())await tx.insert(photoPackages).values({id:showcaseId(7000+index),...spec,description:'Fictional photography package for demonstration only. Not an advertised business offer.',published:false}).onConflictDoNothing({target:photoPackages.slug});
  for(const [index,status] of showcasePhotoStates.entries()){const account=accounts[index%6];await tx.insert(photoBookings).values({id:showcaseId(3000+index),packageId:showcaseId(7000+index%2),date:day(14+index*3),time:'14:00',location:'Demo venue — no real event',name:'[Demo] '+account.name,email:account.email,notes:'DEMO enquiry. No service will be provided.',status,idempotencyKey:showcaseId(11000+index)}).onConflictDoNothing({target:photoBookings.id});}
  await tx.insert(auditLog).values({actorId:owner.id,action:'prototype.showcase_seeded',entityType:'prototype',entityId:owner.id,details:{artificialCustomers:6,staff:2,orders:13,rentalRequests:8,photoRequests:5,simulatedPayments:10}});
 });return Response.json({message:'Client showcase data is ready.',customers:6,staff:2,orders:13,rentalRequests:8,photoRequests:5,simulatedPayments:10},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
