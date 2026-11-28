import type { BookingInput } from './booking-input';
import { BookingError } from './booking-input';
export type BookingDependencies={preview:boolean;enabled:boolean;limit:()=>Promise<boolean>;exists:(type:string,slug?:string)=>Promise<boolean>;save:(input:BookingInput)=>Promise<{reference:string;replayed:boolean}>};
export async function submitBooking(input:BookingInput,deps:BookingDependencies){
 if(!await deps.limit())throw new BookingError(429,'Too many requests. Please try again later.');
 if(input.website)throw new BookingError(400,'Your request could not be accepted.');
 if(!await deps.exists(input.type,input.item))throw new BookingError(404,'That selection is not available. Choose another piece.');
 if(deps.preview)return {preview:true,message:'Your details have not been sent. Online booking requests are currently unavailable. Please try again later.'};
 if(!deps.enabled)throw new BookingError(503,'Booking requests are not open yet. Please try again later.');
 const {reference,replayed}=await deps.save(input);
 return {preview:false,reference,replayed,message:'Your request has been saved for review. Your dates are not reserved until the business confirms your booking.'};
}
