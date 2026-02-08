import { NextResponse } from "next/server";

const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

export function requireAdminAuth(request: Request): NextResponse | null {
  if (!ADMIN_API_KEY) {
    console.error("ADMIN_API_KEY environment variable is not set");
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 },
    );
  }

  const providedKey = request.headers.get("x-api-key");

  if (!providedKey || providedKey !== ADMIN_API_KEY) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
  }

  return null; // Auth passed
}
