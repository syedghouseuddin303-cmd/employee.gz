import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { signSessionJwt } from "@/lib/jwt";
import { verifyPassword } from "@/lib/password";
import {
  AccountStatus,
  getAccountStatusMeta,
  registeredUsersStore,
} from "@/lib/account-status";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const position = String(body.position ?? "EMPLOYEE") as PositionCode;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email / Employee Code and password are required." },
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

    // 1. Check built-in demo accounts for each position (password: demo123 or Password123!)
    const isDemoPassword = password === "demo123" || password === "Password123!";
    const isDemoMatch =
      (identifier === posConfig.demoEmail.toLowerCase() ||
        identifier === posConfig.demoCode.toLowerCase()) &&
      isDemoPassword;

    let userPayload: {
      id: string;
      name: string;
      email: string;
      employeeCode: string;
      position: PositionCode;
    } | null = null;

    let blockedStatus: {
      accountStatus: AccountStatus;
      statusReason?: string | null;
    } | null = null;

    if (isDemoMatch) {
      userPayload = {
        id: `demo-${posConfig.code.toLowerCase()}`,
        name: `${posConfig.title} User`,
        email: posConfig.demoEmail,
        employeeCode: posConfig.demoCode,
        position: posConfig.code,
      };
    } else {
      // 2. Check in-memory registered users
      const regUser = registeredUsersStore.get(identifier);
      if (regUser && verifyPassword(password, regUser.passwordHash)) {
        if (regUser.accountStatus !== "ACTIVE" || !regUser.isActive) {
          blockedStatus = {
            accountStatus: regUser.accountStatus,
            statusReason: regUser.statusReason,
          };
        } else {
          userPayload = {
            id: regUser.id,
            name: regUser.name,
            email: regUser.email,
            employeeCode: regUser.employeeCode,
            position: regUser.position as PositionCode,
          };
        }
      } else {
        // 3. Fallback to MongoDB via Prisma if configured
        try {
          const { prisma } = await import("@/lib/prisma");
          const employee = await prisma.employee.findFirst({
            where: {
              OR: [
                { email: identifier },
                { employeeCode: identifier.toUpperCase() },
              ],
            },
          });

          if (employee && verifyPassword(password, employee.passwordHash)) {
            const status = (employee.accountStatus ||
              (employee.isActive ? "ACTIVE" : "DEACTIVATED")) as AccountStatus;

            if (status !== "ACTIVE" || !employee.isActive) {
              blockedStatus = {
                accountStatus: status,
                statusReason: employee.statusReason,
              };
            } else {
              userPayload = {
                id: employee.id,
                name: employee.name,
                email: employee.email,
                employeeCode: employee.employeeCode,
                position: employee.position as PositionCode,
              };
            }
          }
        } catch {
          // MongoDB not connected yet; demo accounts still work
        }
      }
    }

    if (blockedStatus) {
      const meta = getAccountStatusMeta(blockedStatus.accountStatus);
      return NextResponse.json(
        {
          error: `Account is ${meta.label}. ${meta.description}`,
          accountStatus: blockedStatus.accountStatus,
          statusLabel: meta.label,
          statusReason: blockedStatus.statusReason ?? null,
        },
        { status: 403 }
      );
    }

    if (!userPayload) {
      return NextResponse.json(
        {
          error: `Invalid credentials for ${posConfig.title}. Try ${posConfig.demoEmail} / demo123.`,
        },
        { status: 401 }
      );
    }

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
      maxAge: 60 * 60 * 8, // 8 hours
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process login request." },
      { status: 500 }
    );
  }
}
