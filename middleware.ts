import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refresca la sesión de Supabase y saca a quien no tiene sesión de las zonas privadas.
 * El control de ROL (paciente vs médico) se hace en los layouts de /m y /md, contra la
 * base de datos; y la última palabra la tiene RLS.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const privada = path.startsWith("/m") || path.startsWith("/md") || path === "/e" || path.startsWith("/e/") || path.startsWith("/sala-prueba");
  if (privada && !data.user) {
    const login = request.nextUrl.clone();
    login.pathname = "/entrar";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  matcher: ["/m/:path*", "/md/:path*", "/e/:path*", "/sala-prueba/:path*", "/entrar"],
};
