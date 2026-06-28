// ----------------------------------------------------------------------------
// Next.js proxy — lightweight routing only (auth is client-side + API JWT).
// Protected routes use RouteGuard; API enforces authorization on every call.
// ----------------------------------------------------------------------------

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|_next/data|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpe?g|gif|svg|ico|webp|css|js|map)$).*)',
  ],
};
