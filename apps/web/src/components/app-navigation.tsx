'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SignOutButton } from './sign-out-button';

const links = [
  { href: '/assignments', label: 'Assignments' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/profile/preferences', label: 'Preferences' },
];

export function AppNavigation() {
  const pathname = usePathname();

  function isActive(href: string) {
    return href === '/profile/preferences'
      ? pathname.startsWith(href)
      : pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <header className="sticky top-0 z-20 border-b border-grey-200 bg-grey-50">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-14 max-w-screen-2xl items-center gap-2 overflow-x-auto px-4"
      >
        <Link href="/calendar" className="mr-2 shrink-0 text-base font-bold text-grey-900">
          PocketWatch
        </Link>
        {links.map(({ href, label }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={
                active
                  ? 'shrink-0 rounded-md bg-grey-200 px-3 py-2 text-sm font-semibold text-grey-900'
                  : 'shrink-0 rounded-md px-3 py-2 text-sm font-medium text-grey-500 hover:bg-grey-200 hover:text-grey-900'
              }
            >
              {label}
            </Link>
          );
        })}
        <span className="min-w-2 flex-1" />
        <SignOutButton />
      </nav>
    </header>
  );
}

export function AuthenticatedPage({ children }: { children: ReactNode }) {
  return (
    <>
      <AppNavigation />
      {children}
    </>
  );
}