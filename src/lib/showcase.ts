export const showcaseAccounts=[
 {email:'demo-customer-01@example.com',name:'Demo Customer 01',role:'customer'},
 {email:'demo-customer-02@example.com',name:'Demo Customer 02',role:'customer'},
 {email:'demo-customer-03@example.com',name:'Demo Customer 03',role:'customer'},
 {email:'demo-customer-04@example.com',name:'Demo Customer 04',role:'customer'},
 {email:'demo-customer-05@example.com',name:'Demo Customer 05',role:'customer'},
 {email:'demo-customer-06@example.com',name:'Demo Customer 06',role:'customer'},
 {email:'demo-store-staff@example.com',name:'Demo Store Staff',role:'staff'},
 {email:'demo-booking-staff@example.com',name:'Demo Booking Staff',role:'staff'}
] as const;
export const showcaseOrderStates=['pending','pending','paid','paid','paid','fulfilling','fulfilling','shipped','shipped','delivered','delivered','cancelled','refunded'] as const;
export const showcaseRentalStates=['requested','requested','requested','confirmed','confirmed','declined','cancelled','held'] as const;
export const showcasePhotoStates=['requested','requested','approved','declined','cancelled'] as const;
export function showcaseId(index:number){if(!Number.isSafeInteger(index)||index<0||index>999999999999)throw new Error('Invalid demo index.');return 'dddddddd-dddd-4ddd-8ddd-'+String(index).padStart(12,'0');}
export function isShowcaseId(id:string){return /^dddddddd-dddd-4ddd-8ddd-\d{12}$/.test(id);}
export function simulatedPaymentStatus(status:string){return status==='pending'||status==='cancelled'?null:status==='refunded'?'demo_refunded':'demo_completed';}
