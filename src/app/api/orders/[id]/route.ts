import { isShowcaseId } from '@/lib/showcase';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { currentUser } from '@/lib/auth';
import { accessibleOrder } from '@/lib/checkout-store';
import { errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { db } from '@/lib/db';
import { orderItems } from '@/db/schema';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){try{
 const id=z.uuid().safeParse((await params).id);if(!id.success)throw new CommerceError(404,'Order not found.');
 const user=await currentUser();const {order,access}=await accessibleOrder(id.data,request.headers.get('x-order-token')??undefined,user?.id);
 const items=await db().select({label:orderItems.label,quantity:orderItems.quantity,unitCents:orderItems.unitCents}).from(orderItems).where(eq(orderItems.orderId,order.id));
 return Response.json({id:order.id,isDemo:isShowcaseId(order.id),status:order.status,paymentStage:access.paymentStage,subtotalCents:order.subtotalCents,shippingCents:order.shippingCents,taxCents:order.taxCents,totalCents:order.totalCents,items,estimate:access.shippingEstimate,trackingNumber:access.trackingNumber,trackingUrl:access.trackingUrl},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return errorResponse(error);}}
