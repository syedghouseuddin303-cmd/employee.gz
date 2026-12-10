import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { signSessionJwt } from "@/lib/jwt";
import { registeredUsersStore } from "../register/route";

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

    // 1. Check built-in demo accounts for each position (password: demo123)
    const isDemoMatch =
      (identifier === posConfig.demoEmail.toLowerCase() ||
        identifier === posConfig.demoCode.toLowerCase()) &&
      password === "demo123";

    let userPayload: {
      id: string;
      name: string;
      email: string;
      employeeCode: string;
      position: PositionCode;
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
      if (regUser && regUser.position === posConfig.code && regUser.passwordHash === password) {
        userPayload = {
          id: regUser.id,
          name: regUser.name,
          email: regUser.email,
          employeeCode: regUser.employeeCode,
          position: regUser.position,
        };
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
            position: posConfig.code,
            isActive: true,
          },
        });

        if (employee && employee.passwordHash === password) {
          userPayload = {
            id: employee.id,
            name: employee.name,
            email: employee.email,
            employeeCode: employee.employeeCode,
            position: employee.position as PositionCode,
          };
        }
      } catch {
        // MongoDB not connected yet; demo accounts still work
      }
      }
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
