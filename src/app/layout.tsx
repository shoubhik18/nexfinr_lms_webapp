import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import Providers from '@/components/layout/Providers';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const poppins = Poppins({
  variable: '--font-poppins',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LMS - NexProCode',
  description: 'Learning Management Platform - NexProCode',
};

// Every route in the app is auth-gated and depends on client/runtime state,
// so we disable static prerendering globally.
export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/*
        `suppressHydrationWarning` is intentional: browser extensions
        (ColorZilla, Grammarly, etc.) inject attributes such as
        `cz-shortcut-listen` on <html>/<body> before React hydrates,
        which is harmless but otherwise floods the dev overlay.
      */}
      <body
        className="min-h-full bg-[var(--background)] text-gray-900"
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
