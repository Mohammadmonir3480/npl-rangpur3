import { cookies } from "next/headers";
import { NextResponse, connection } from "next/server";
import {
  SESSION_COOKIE_NAME,
  isEnvAuthConfigured,
  verifySessionToken,
} from "@/lib/adminAuth";

export async function GET() {
  await connection();
  if (!isEnvAuthConfigured()) {
    return NextResponse.json({
      authenticated: false,
      role: null,
      mode: "demo",
      envAuthConfigured: false,
    });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      role: null,
      mode: "env_session",
      envAuthConfigured: true,
    });
  }

  return NextResponse.json({
    authenticated: true,
    role: session.role,
    mode: "env_session",
    envAuthConfigured: true,
  });
}
