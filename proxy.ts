import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "ndulinka_session";
const SESSION_SECRET = process.env.SESSION_SECRET || "ndulinka-telehealth-session-jwt-secret-2026";

async function verifyEdgeToken(token: string, secret: string) {
  try {
    if (!token || !token.includes(".")) return null;
    const [dataB64, signatureB64] = token.split(".");
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    // Decode base64url to binary Uint8Array
    const binStr = atob(signatureB64.replace(/-/g, "+").replace(/_/g, "/"));
    const sigBuf = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      sigBuf[i] = binStr.charCodeAt(i);
    }

    const isValid = await crypto.subtle.verify("HMAC", key, sigBuf, encoder.encode(dataB64));
    if (!isValid) return null;

    const jsonStr = atob(dataB64.replace(/-/g, "+").replace(/_/g, "/"));
    const decoded = JSON.parse(jsonStr);

    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

const protectedPaths = ["/patient", "/doctor", "/admin", "/video-call", "/onboarding"];
const authPaths = ["/sign-in", "/sign-up", "/forgot-password", "/reset-password"];

function matchesPath(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? await verifyEdgeToken(token, SESSION_SECRET) : null;

  // 1. If user is logged in and visits auth pages, redirect to respective dashboard
  if (user && authPaths.some((path) => matchesPath(pathname, path))) {
    const target = user.role === "ADMIN" ? "/admin" : user.role === "DOCTOR" ? "/doctor" : "/patient";
    return NextResponse.redirect(new URL(target, req.url));
  }

  // 2. If user is not logged in and visits protected route, redirect to sign-in
  if (!user && protectedPaths.some((path) => matchesPath(pathname, path))) {
    const signInUrl = new URL("/sign-in", req.url);
    signInUrl.searchParams.set("returnUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // 3. Admin protection
  if (matchesPath(pathname, "/admin") && user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/patient", req.url));
  }

  // 4. Doctor protection
  if (matchesPath(pathname, "/doctor") && user?.role !== "DOCTOR" && user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/patient", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|favicon.svg|logo.*\\.svg|sitemap.xml|robots.txt|site.webmanifest|assets|.*\\.(?:png|jpg|jpeg|svg|webp|ico)|api/paystack/webhook).*)",
  ],
};
