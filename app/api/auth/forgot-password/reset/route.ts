import { NextResponse } from "next/server";
import { verifyOtpCode } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { registeredUsersStore } from "@/lib/account-status";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const code = String(body.code ?? "").trim();
    const newPassword = String(body.newPassword ?? "");

    if (!email || !email.includes("@") || !code) {
      return NextResponse.json(
        { error: "Email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const isValidOtp = await verifyOtpCode(email, "PASSWORD_RESET", code);
    if (!isValidOtp) {
      return NextResponse.json(
        { error: "Invalid or expired OTP. Please request a new one." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(newPassword);

    const memUser = registeredUsersStore.get(email);
    if (memUser) {
      memUser.passwordHash = passwordHash;
      registeredUsersStore.set(email, memUser);
    }

    try {
      const { prisma } = await import("@/lib/prisma");
      await prisma.employee.updateMany({
        where: { email },
        data: { passwordHash },
      });
    } catch {
      // In-memory store updated if DB is unavailable
    }

    return NextResponse.json({
      success: true,
      message: "Password reset successful. You can now sign in with your new password.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password. Please try again." },
      { status: 500 }
    );
  }
}
