import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true, data: { loggedOut: true } });
  response.cookies.set("posely_token", "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
