import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const ALLOWED_ADMIN_ROLES = new Set(["ADMIN", "ELEVEUR"]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("error", "supabase_config");
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Vérification du rôle (app_metadata / table Utilisateur Supabase)
  let role =
    (user.app_metadata?.role as string | undefined) ||
    (user.user_metadata?.role as string | undefined);

  if (!role && user.email) {
    const { data: dbUser } = await supabase
      .from("Utilisateur")
      .select("role")
      .eq("email", user.email.toLowerCase())
      .maybeSingle();

    if (dbUser?.role) {
      role = dbUser.role;
    }
  }

  if (role && !ALLOWED_ADMIN_ROLES.has(role.toUpperCase())) {
    const deniedUrl = new URL("/login", request.url);
    deniedUrl.searchParams.set("error", "acces_refuse");
    return NextResponse.redirect(deniedUrl);
  }

  // Remarque : si `role` est indéfini à la couche Edge (ex. RLS actif sur Utilisateur
  // sans service_role), src/app/admin/layout.tsx vérifie le rôle via Prisma côté serveur.
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
