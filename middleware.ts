import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { supabase } from "@/lib/server/supabase";

export async function middleware(request: NextRequest) {
  const accountNumber = request.cookies.get("accountNumber")?.value;
  const { pathname } = request.nextUrl;

  const publicPaths = ["/", "/login", "/register"];

  if (!accountNumber && !publicPaths.includes(pathname)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (accountNumber && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname.startsWith("/dashboard")) {
    const { data: user } = await supabase
      .from("users")
      .select("encryption_password")
      .eq("account_number", accountNumber)
      .single();

    if (!user?.encryption_password) {
      return NextResponse.redirect(new URL("/setup", request.url));
    }
  }

  if (pathname === "/setup") {
    const { data: user } = await supabase
      .from("users")
      .select("encryption_password")
      .eq("account_number", accountNumber)
      .single();

    if (user?.encryption_password) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/setup", "/dashboard/:path*"],
};
