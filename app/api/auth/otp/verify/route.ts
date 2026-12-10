import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { verifyOtpCode } from "@/lib/otp";
import { signSessionJwt } from "@/lib/jwt";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const code = String(body.code ?? "").trim();
    const position = String(body.position ?? "EMPLOYEE") as PositionCode;

    if (!email || !code) {
      return NextResponse.json(
        { error: "Email and OTP code are required." },
        { status: 400 }
      );
    }

    const posConfig = POSITIONS.find((p) => p.code === position);
    if (!posConfig) {
      return NextResponse.json(
        { error: "Invalid position selected." },
        { status: 400 }
      );
    }

    const isValid = await verifyOtpCode(email, posConfig.code, code);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid or expired OTP code." },
        { status: 401 }
      );
    }

    const userPayload = {
      id: `otp-${posConfig.code.toLowerCase()}`,
      name: `${posConfig.title} User`,
      email,
      employeeCode: posConfig.demoCode,
      position: posConfig.code,
    };

    const sessionToken = await signSessionJwt(userPayload);
    const response = NextResponse.json({
      success: true,
      user: userPayload,
      redirectTo: "/dashboard",
    });

    response.cookies.set("hrms_session", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify OTP." },
      { status: 500 }
    );
  }
}
