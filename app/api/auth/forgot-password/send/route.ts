import { NextResponse } from "next/server";
import { createAndSendOtp } from "@/lib/otp";
import { registeredUsersStore } from "@/lib/account-status";

const GENERIC_SUCCESS =
  "If an account exists for that email, a 6-digit OTP has been sent.";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid work email address." },
        { status: 400 }
      );
    }

    let exists = registeredUsersStore.has(email);
    if (!exists) {
      try {
        const { prisma } = await import("@/lib/prisma");
        const employee = await prisma.employee.findUnique({
          where: { email },
          select: { id: true },
        });
        exists = Boolean(employee);
      } catch {
        // Ignore DB lookup errors to avoid leaking account existence
      }
    }

    if (exists) {
      try {
        await createAndSendOtp(email, "PASSWORD_RESET", "Password Reset");
      } catch {
        // Do not expose internal email/account state
      }
    }

    return NextResponse.json({
      success: true,
      message: GENERIC_SUCCESS,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process request. Please try again." },
      { status: 500 }
    );
  }
}
