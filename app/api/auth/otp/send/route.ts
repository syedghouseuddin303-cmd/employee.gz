import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { createAndSendOtp } from "@/lib/otp";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const position = String(body.position ?? "EMPLOYEE") as PositionCode;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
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

    await createAndSendOtp(email, posConfig.code, posConfig.title);

    return NextResponse.json({
      success: true,
      message: `OTP sent to ${email} for ${posConfig.title} login.`,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send OTP.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
