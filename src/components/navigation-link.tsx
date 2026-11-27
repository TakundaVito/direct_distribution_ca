'use client';
import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';

function Pending() {
 const { pending } = useLinkStatus();
 return pending ? <span role="status" className="navigation-pending">Opening…</span> : null;
}

export function NavigationLink({href,children,className}:{href:string;children:React.ReactNode;className?:string}) {
 const pathname=usePathname();
 return <Link href={href} className={className} aria-current={pathname===href||pathname.startsWith(href+'/')?'page':undefined}>{children}<Pending/></Link>;
}
