import { type NextRequest } from "next/server";
import { handleAuthAndSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await handleAuthAndSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
