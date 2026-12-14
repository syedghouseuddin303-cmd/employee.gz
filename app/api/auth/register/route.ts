import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { hashPassword } from "@/lib/password";
import {
  ACCOUNT_STATUSES,
  recordStatusHistory,
  registeredUsersStore,
} from "@/lib/account-status";

export { registeredUsersStore };

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const position = String(body.position ?? "EMPLOYEE") as PositionCode;
    const department = String(body.department ?? "").trim() || "General";

    if (!name || !email || !email.includes("@") || password.length < 4) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 4 chars) are required." },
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

    const employeeCode = `${posConfig.code.slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const initialStatus = "PENDING_EMAIL_VERIFICATION" as const;
    const passwordHash = hashPassword(password);

    let userPayload = {
      id: `usr-${Date.now()}`,
      name,
      email,
      employeeCode,
      position: posConfig.code,
      accountStatus: initialStatus,
    };

    try {
      const { prisma } = await import("@/lib/prisma");
      const existing = await prisma.employee.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }

      const created = await prisma.employee.create({
        data: {
          employeeCode,
          email,
          name,
          passwordHash,
          position: posConfig.code,
          department,
          isActive: false,
          accountStatus: initialStatus,
        },
      });
      userPayload.id = created.id;
    } catch {
      if (registeredUsersStore.has(email)) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }
      registeredUsersStore.set(email, {
        ...userPayload,
        department,
        passwordHash,
        isActive: false,
        accountStatus: initialStatus,
        createdAt: new Date().toISOString(),
      });
    }

    await recordStatusHistory({
      employeeId: userPayload.id,
      employeeEmail: email,
      employeeCode,
      previousStatus: null,
      newStatus: initialStatus,
      changedBy: email,
      changedByRole: posConfig.code,
      reason: "User self-registration submitted.",
    });

    return NextResponse.json({
      success: true,
      requiresEmailVerification: true,
      accountStatus: initialStatus,
      statusLabel: ACCOUNT_STATUSES[initialStatus].label,
      message:
        "Registration successful. Your account status is Pending Email Verification. Please verify your email via OTP.",
      user: userPayload,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to register user." },
      { status: 500 }
    );
  }
}
