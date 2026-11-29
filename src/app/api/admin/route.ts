import { eq,desc,and,sql,inArray } from 'drizzle-orm';
import { isShowcaseId } from '@/lib/showcase';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { orders,orderItems,orderAccess,products,rentalBookings,photoBookings,rentalItems,customerProfiles,auditLog,commerceSettings,outbox } from '@/db/schema';
import { getCommerceSettings } from '@/lib/commerce-settings';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { adminAction,validOrderTransition,validBookingTransition } from '@/lib/admin-input';
export async function GET(){try{
 const {user,role}=await requireAdmin();
 const [orderRows,productRows,rentals,photos,customers,audit,settings]=await Promise.all([
  db().select({id:orders.id,name:orders.name,email:orders.email,phone:orders.phone,shippingAddress:orders.shippingAddress,totalCents:orders.totalCents,status:orders.status,createdAt:orders.createdAt,trackingNumber:orderAccess.trackingNumber,trackingUrl:orderAccess.trackingUrl}).from(orders).leftJoin(orderAccess,eq(orderAccess.orderId,orders.id)).orderBy(desc(orders.createdAt)).limit(100),
  db().select().from(products).orderBy(products.name).limit(200),
  db().select({id:rentalBookings.id,name:rentalBookings.name,email:rentalBookings.email,phone:rentalBookings.phone,item:rentalItems.name,start:rentalBookings.startDate,end:rentalBookings.endDate,status:rentalBookings.status,notes:rentalBookings.notes}).from(rentalBookings).innerJoin(rentalItems,eq(rentalItems.id,rentalBookings.itemId)).orderBy(desc(rentalBookings.createdAt)).limit(100),
  db().select().from(photoBookings).orderBy(desc(photoBookings.createdAt)).limit(100),
  db().select({id:customerProfiles.id,name:customerProfiles.name,updatedAt:customerProfiles.updatedAt}).from(customerProfiles).limit(100),
  db().select({id:auditLog.id,action:auditLog.action,entityType:auditLog.entityType,entityId:auditLog.entityId,createdAt:auditLog.createdAt}).from(auditLog).orderBy(desc(auditLog.createdAt)).limit(50),getCommerceSettings()
 ]);
 const lines=orderRows.length?await db().select({orderId:orderItems.orderId,label:orderItems.label,quantity:orderItems.quantity,unitCents:orderItems.unitCents,kind:orderItems.kind}).from(orderItems).where(inArray(orderItems.orderId,orderRows.map(o=>o.id))):[];
 return Response.json({user:{email:user.email,role},orders:orderRows.map(o=>({...o,isDemo:isShowcaseId(o.id),items:lines.filter(l=>l.orderId===o.id)})),products:productRows,rentals,photos,customers,audit,settings},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return errorResponse(error);}}
export async function POST(request:Request){try{
 checkOrigin(request);const identity=await requireAdmin(),body=await readJson(request,adminAction);
 await db().transaction(async tx=>{
  let entityId:string,entityType:string;
  if(body.action==='settings'){
   if(identity.role!=='owner')throw new CommerceError(403,'Only the owner can update shipping and tax settings.');
   await tx.insert(commerceSettings).values({key:'checkout',value:body.settings}).onConflictDoUpdate({target:commerceSettings.key,set:{value:body.settings,updatedAt:new Date()}});entityId=identity.user.id;entityType='commerce_settings';
  }else if(body.action==='product'){
   const [updated]=await tx.update(products).set({priceCents:body.priceCents,stock:body.stock,published:body.published}).where(eq(products.id,body.id)).returning({id:products.id});if(!updated)throw new CommerceError(404,'Product not found.');entityId=body.id;entityType='product';
  }else if(body.action==='order'){
   const [order]=await tx.select().from(orders).where(eq(orders.id,body.id)).for('update');if(!order)throw new CommerceError(404,'Order not found.');if(!validOrderTransition(order.status,body.status))throw new CommerceError(409,'This order cannot move to that status. Only verified paid orders can be fulfilled.');
   await tx.update(orders).set({status:body.status}).where(eq(orders.id,body.id));await tx.update(orderAccess).set({trackingNumber:body.trackingNumber||null,trackingUrl:body.trackingUrl||null}).where(eq(orderAccess.orderId,body.id));entityId=body.id;entityType='order';
  }else if(body.action==='rental'){
   const [candidate]=await tx.select().from(rentalBookings).where(eq(rentalBookings.id,body.id));if(!candidate)throw new CommerceError(404,'Booking not found.');await tx.select({id:rentalItems.id}).from(rentalItems).where(eq(rentalItems.id,candidate.itemId)).for('update');const [booking]=await tx.select().from(rentalBookings).where(eq(rentalBookings.id,body.id)).for('update');if(!booking)throw new CommerceError(404,'Booking not found.');if(!validBookingTransition(booking.status,body.status))throw new CommerceError(409,'This booking cannot move to that status.');
   const expired=await tx.update(rentalBookings).set({status:'expired'}).where(and(eq(rentalBookings.itemId,booking.itemId),eq(rentalBookings.status,'held'),sql`${rentalBookings.holdExpiresAt}<=now()`)).returning({id:rentalBookings.id});
   for(const hold of expired)await tx.insert(auditLog).values({actorId:identity.user.id,action:'rental.hold_expired',entityType:'rental_booking',entityId:hold.id});
   await tx.update(rentalBookings).set({status:body.status}).where(eq(rentalBookings.id,body.id));entityId=body.id;entityType='rental_booking';
  }else{
   const [booking]=await tx.select().from(photoBookings).where(eq(photoBookings.id,body.id)).for('update');if(!booking)throw new CommerceError(404,'Request not found.');if(!validBookingTransition(booking.status,body.status))throw new CommerceError(409,'This request cannot move to that status.');await tx.update(photoBookings).set({status:body.status}).where(eq(photoBookings.id,body.id));entityId=body.id;entityType='photo_booking';
  }
  await tx.insert(auditLog).values({actorId:identity.user.id,action:`${body.action}.updated`,entityId,entityType,details:{...(body.action==='settings'?{settingsChanged:true}:body.action==='product'?{stock:body.stock,priceCents:body.priceCents,published:body.published}:{status:body.status})}});
  if((body.action==='order'||body.action==='rental'||body.action==='photography')&&!isShowcaseId(entityId))await tx.insert(outbox).values({kind:'status_changed',dedupeKey:`status:${entityType}:${entityId}:${body.status}`,payload:{entityId,entityType,status:body.status}}).onConflictDoNothing();
 });
 return Response.json({message:'Changes saved.'});
 }catch(error){const code=(error as {cause?:{code?:string};code?:string})?.cause?.code??(error as {code?:string})?.code;if(code==='23P01')return errorResponse(new CommerceError(409,'These rental dates conflict with an existing reservation. Choose different dates before confirming.'));return errorResponse(error);}}
