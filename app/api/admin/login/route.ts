import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  isEnvAuthConfigured,
  verifyEnvPassword,
} from "@/lib/adminAuth";

export async function POST(req: Request) {
  if (!isEnvAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server passwords are not configured. Set ADMIN_SUPER_PASSWORD or ADMIN_SCORER_PASSWORD, or sign in via Firebase Auth.",
      },
      { status: 400 }
    );
  }

  try {
    const body = (await req.json()) as { password?: string };
    const password = typeof body.password === "string" ? body.password : "";
    const role = verifyEnvPassword(password);

    if (!role) {
      return NextResponse.json({ error: "Invalid password." }, { status: 401 });
    }

    const token = createSessionToken(role);
    const res = NextResponse.json({ authenticated: true, role, mode: "env_session" });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
