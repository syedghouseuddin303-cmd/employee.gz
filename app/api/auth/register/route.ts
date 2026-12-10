import { NextResponse } from "next/server";
import { POSITIONS, PositionCode } from "@/lib/positions";
import { signSessionJwt } from "@/lib/jwt";

// In-memory registered users fallback when MongoDB is not connected
const g = globalThis as unknown as {
  registeredUsers?: Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      employeeCode: string;
      passwordHash: string;
      position: PositionCode;
    }
  >;
};
export const registeredUsersStore =
  g.registeredUsers ?? (g.registeredUsers = new Map());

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

    let userPayload = {
      id: `usr-${Date.now()}`,
      name,
      email,
      employeeCode,
      position: posConfig.code,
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
          passwordHash: password,
          position: posConfig.code,
          department,
          isActive: true,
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
        passwordHash: password,
      });
    }

    const token = await signSessionJwt(userPayload);
    const response = NextResponse.json({
      success: true,
      user: userPayload,
      redirectTo: "/dashboard",
    });

    response.cookies.set("hrms_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to register user." },
      { status: 500 }
    );
  }
}
