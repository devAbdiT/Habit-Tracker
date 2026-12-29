import NextAuth from "next-auth"
import { NextResponse } from "next/server"
import { authConfig } from "./auth"

// Use the edge-safe config (no Prisma, no bcrypt) for middleware
const { auth } = NextAuth(authConfig)

const PROTECTED_PREFIXES = ["/dashboard", "/tracker", "/habits", "/goals", "/analytics", "/settings"]

export default auth((req) => {
  const { pathname } = req.nextUrl
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtected && !req.auth) {
    const signInUrl = new URL("/signin", req.nextUrl.origin)
    signInUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(signInUrl)
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api/auth|api/register|_next/static|_next/image|favicon.ico).*)"],
}
