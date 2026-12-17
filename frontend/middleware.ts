import { type NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // Let rewrites happen normally; no special cookie handling needed here.
  // Next.js proxies Set-Cookie headers through rewrites automatically.
  return NextResponse.next();
}

export const config = {
  matcher: ['/api/backend/:path*'],
};
