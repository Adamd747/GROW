'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Mark, type IconName } from './Icon';

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Home', icon: 'home' },
  { href: '/crm', label: 'CRM', icon: 'crm' },
  { href: '/ads', label: 'Ads', icon: 'ads' },
  { href: '/assistant', label: 'Assistant', icon: 'chat' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
];

export function Nav({ businessName }: { businessName: string }) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + '/');
  return (
    <>
      <aside className="side" aria-label="Main">
        <Link href="/dashboard" className="brand"><Mark />GROW</Link>
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} className="nav" aria-current={active(i.href) ? 'page' : undefined}>
            <Icon name={i.icon} />
            {i.label}
          </Link>
        ))}
        <div className="foot stack tight">
          <Link href="/crm/new" className="btn primary block"><Icon name="plus" size={18} /> Add lead</Link>
          <p className="tiny muted" style={{ padding: '0 6px' }}>{businessName}</p>
        </div>
      </aside>

      <nav className="tabbar" aria-label="Main">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}>
            <Icon name={i.icon} size={22} />
            {i.label}
          </Link>
        ))}
      </nav>

      {!path.startsWith('/crm/new') && !path.startsWith('/assistant') && (
        <Link href="/crm/new" className="fab"><Icon name="plus" size={18} /> Lead</Link>
      )}
    </>
  );
}
