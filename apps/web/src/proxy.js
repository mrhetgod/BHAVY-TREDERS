import { NextResponse } from "next/server";

export function proxy(request) {
  const token = request.cookies.get("bhavy_access_token")?.value;

  if (request.nextUrl.pathname.startsWith("/admin") && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"]
};
