import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { legal } from "@/config/legal";
import type { Database } from "@/types/database";

const protectedPrefixes = ["/dashboard", "/applications", "/qr", "/hours", "/cabinet", "/profile", "/my-projects", "/coordinator", "/admin", "/organizations", "/checkin"];
const authPrefixes = ["/auth/login", "/auth/register"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if (!user && protectedPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  // Consent gate: every screen that requires sign-in, the organization picker
  // included, first asks a signed-in user whose stored consent is not for the
  // current policy version to agree on /consent. Staff and admins too.
  if (user && protectedPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    const { data: profile } = await supabase.from("profiles").select("consent_version").eq("id", user.id).maybeSingle();
    if (profile && profile.consent_version !== legal.policyVersion) {
      const url = request.nextUrl.clone();
      url.pathname = "/consent";
      url.search = "";
      url.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(url);
    }
  }

  if (user && authPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
