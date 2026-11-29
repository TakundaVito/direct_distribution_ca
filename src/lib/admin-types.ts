import type { CommerceSettings } from './shipping';
export type AdminProduct={id:string;name:string;slug:string;priceCents:number;stock:number;published:boolean};
export type AdminOrder={isDemo?:boolean;items?:{label:string;quantity:number;unitCents:number;kind:string}[];id:string;name:string;email:string;phone:string|null;shippingAddress:unknown;totalCents:number;status:string;createdAt:string;trackingNumber:string|null;trackingUrl:string|null};
export type AdminRental={id:string;name:string|null;email:string|null;phone:string|null;item:string;start:string;end:string;status:string;notes:string|null};
export type AdminPhoto={id:string;name:string;email:string;phone:string|null;date:string;time:string|null;location:string|null;notes:string|null;status:string};
export type AdminData={user:{email:string;role:string};orders:AdminOrder[];products:AdminProduct[];rentals:AdminRental[];photos:AdminPhoto[];customers:{id:string;name:string;updatedAt:string}[];audit:{id:string;action:string;entityType:string;entityId:string;createdAt:string}[];settings:CommerceSettings};
