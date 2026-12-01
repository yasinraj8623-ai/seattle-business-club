import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publishableKey, supabaseUrl } from "@/lib/supabase/env";

// Pages that need a signed-in user, and where to send someone who isn't. Order matters.
const PROTECTED = [
  { prefix: "/admin", login: "/admin/login" },
  { prefix: "/account", login: "/account/login" },
];
// Reachable signed out, or answering for themselves (the upload routes reply 401, not a redirect).
const OPEN = ["/admin/login", "/admin/upload", "/account/login", "/account/avatar"];

function loginFor({ method, nextUrl }: NextRequest) {
  // Only page visits: server actions are POSTs and check access themselves.
  if (method !== "GET" && method !== "HEAD") return null;
  const { pathname } = nextUrl;
  const within = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (OPEN.some(within)) return null;
  return PROTECTED.find((r) => within(r.prefix))?.login ?? null;
}

// Keeps the session cookie fresh and sends signed-out visitors to login. This is a first check for
// convenience: pages and server actions still call requireAdmin() / requireViewer(), which check roles.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const login = user ? null : loginFor(request);
  if (!login) return response;

  const url = new URL(login, request.url);
  url.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie)); // keep session cleanup
  return redirect;
}

export const config = { matcher: ["/admin/:path*", "/account/:path*", "/cart", "/auth/:path*"] };
