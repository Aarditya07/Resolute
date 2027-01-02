import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, headers) {
          // Forward refreshed credentials to both the current render and the browser.
          for (const { name, value } of cookies) request.cookies.set(name, value);
          const next = NextResponse.next({ request });
          for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
          for (const { name, value, options } of cookies) next.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) next.headers.set(key, value);
          response = next;
        },
      },
    }
  );

  const login = request.nextUrl.pathname === "/login";
  let destination: string | undefined;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (data.user && !error) {
      const access = await supabase.rpc("account_access");
      if (access.error || !access.data || typeof access.data.active !== "boolean") {
        if (!login) destination = "/login?error=session";
      } else if (!access.data.active) {
        destination = "/suspended";
      } else if (request.nextUrl.pathname.startsWith("/admin") && !access.data.admin) {
        destination = "/dashboard";
      } else if (login) {
        destination = "/dashboard";
      }
    } else if (!login) {
      destination = error && error.name !== "AuthSessionMissingError" ? "/login?error=session" : "/login";
    }
  } catch {
    if (!login) destination = "/login?error=session";
  }

  if (destination) {
    const redirect = NextResponse.redirect(new URL(destination, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/goals/:path*", "/circles/:path*", "/settings/:path*", "/admin/:path*"],
};
