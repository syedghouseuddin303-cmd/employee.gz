import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { verifyOtpCode } from "@/lib/otp";
import { signSessionJwt } from "@/lib/jwt";
import {
  AccountStatus,
  getAccountStatusMeta,
  recordStatusHistory,
  registeredUsersStore,
  requiresAdminApproval,
} from "@/lib/account-status";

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

    // Look up employee in Prisma or in-memory store
    let employeeRecord: {
      id: string;
      name: string;
      email: string;
      employeeCode: string;
      position: string;
      isActive: boolean;
      accountStatus: AccountStatus;
      statusReason?: string | null;
    } | null = null;
    let source: "prisma" | "memory" | "none" = "none";

    try {
      const { prisma } = await import("@/lib/prisma");
      const found = await prisma.employee.findUnique({ where: { email } });
      if (found) {
        source = "prisma";
        employeeRecord = {
          id: found.id,
          name: found.name,
          email: found.email,
          employeeCode: found.employeeCode,
          position: found.position,
          isActive: found.isActive,
          accountStatus: (found.accountStatus || (found.isActive ? "ACTIVE" : "DEACTIVATED")) as AccountStatus,
          statusReason: found.statusReason,
        };
      }
    } catch {
      // Fallback to memory store
    }

    if (!employeeRecord) {
      const mem = registeredUsersStore.get(email);
      if (mem) {
        source = "memory";
        employeeRecord = {
          id: mem.id,
          name: mem.name,
          email: mem.email,
          employeeCode: mem.employeeCode,
          position: mem.position,
          isActive: mem.isActive,
          accountStatus: mem.accountStatus,
          statusReason: mem.statusReason,
        };
      }
    }

    if (employeeRecord) {
      if (employeeRecord.accountStatus === "PENDING_EMAIL_VERIFICATION") {
        const nextStatus: AccountStatus = requiresAdminApproval(employeeRecord.position)
          ? "PENDING_HR_ADMIN_APPROVAL"
          : "ACTIVE";
        const nextActive = nextStatus === "ACTIVE";
        const now = new Date();

        if (source === "prisma") {
          const { prisma } = await import("@/lib/prisma");
          await prisma.employee.update({
            where: { id: employeeRecord.id },
            data: {
              accountStatus: nextStatus,
              isActive: nextActive,
              emailVerifiedAt: now,
              ...(nextActive ? { approvedAt: now, approvedBy: "SYSTEM_AUTO" } : {}),
            },
          });
        } else if (source === "memory") {
          const mem = registeredUsersStore.get(email);
          if (mem) {
            mem.accountStatus = nextStatus;
            mem.isActive = nextActive;
            mem.emailVerifiedAt = now.toISOString();
            if (nextActive) {
              mem.approvedAt = now.toISOString();
              mem.approvedBy = "SYSTEM_AUTO";
            }
          }
        }

        await recordStatusHistory({
          employeeId: employeeRecord.id,
          employeeEmail: employeeRecord.email,
          employeeCode: employeeRecord.employeeCode,
          previousStatus: "PENDING_EMAIL_VERIFICATION",
          newStatus: nextStatus,
          changedBy: employeeRecord.email,
          changedByRole: employeeRecord.position,
          reason:
            nextStatus === "PENDING_HR_ADMIN_APPROVAL"
              ? "Email verified via OTP. Awaiting HR/Admin approval."
              : "Email verified via OTP. Account automatically activated.",
        });

        employeeRecord.accountStatus = nextStatus;
        employeeRecord.isActive = nextActive;
      }

      if (employeeRecord.accountStatus !== "ACTIVE" || !employeeRecord.isActive) {
        const meta = getAccountStatusMeta(employeeRecord.accountStatus);
        return NextResponse.json({
          success: true,
          requiresApproval: employeeRecord.accountStatus === "PENDING_HR_ADMIN_APPROVAL",
          accountStatus: employeeRecord.accountStatus,
          statusLabel: meta.label,
          statusReason: employeeRecord.statusReason ?? null,
          message: meta.description,
        });
      }
    }

    const userPayload = employeeRecord
      ? {
          id: employeeRecord.id,
          name: employeeRecord.name,
          email: employeeRecord.email,
          employeeCode: employeeRecord.employeeCode,
          position: employeeRecord.position as PositionCode,
        }
      : {
          id: `otp-${posConfig.code.toLowerCase()}`,
          name: `${posConfig.title} User`,
          email,
          employeeCode: posConfig.demoCode,
          position: posConfig.code,
        };

    const sessionToken = await signSessionJwt(userPayload);
    const response = NextResponse.json({
      success: true,
      accountStatus: "ACTIVE",
      statusLabel: "Active",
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
