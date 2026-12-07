import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function updateSession(request: NextRequest) {
  const env = getSupabaseEnv();
  if (!env.ok) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui;padding:2rem;max-width:40rem">
        <h1>Configuration error</h1>
        <p>${env.error}</p>
        <p>Also check that Vercel Deployment Protection is not blocking the public URL.</p>
      </body></html>`,
      {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      },
    );
  }

  let supabaseResponse = NextResponse.next({ request });

  try {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const path = request.nextUrl.pathname;
    const isLogin = path === "/login";

    if (!user && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }

    if (user && (isLogin || path === "/")) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }

    return supabaseResponse;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Auth proxy failed";
    return new NextResponse(
      `<!doctype html><html><body style="font-family:system-ui;padding:2rem;max-width:40rem">
        <h1>Internal Server Error</h1>
        <p>${message}</p>
        <p>Verify Supabase env vars on Vercel and that your Supabase project is online.</p>
      </body></html>`,
      {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      },
    );
  }
}
