import { NextResponse } from "next/server";
import {
  AccountStatus,
  getAccountStatusMeta,
  registeredUsersStore,
} from "@/lib/account-status";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = String(searchParams.get("email") ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Valid email query parameter is required." },
      { status: 400 }
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const employee = await prisma.employee.findUnique({
      where: { email },
      select: {
        email: true,
        name: true,
        employeeCode: true,
        position: true,
        isActive: true,
        accountStatus: true,
        statusReason: true,
        updatedAt: true,
      },
    });

    if (employee) {
      const status = (employee.accountStatus ||
        (employee.isActive ? "ACTIVE" : "DEACTIVATED")) as AccountStatus;
      const meta = getAccountStatusMeta(status);
      return NextResponse.json({
        found: true,
        email: employee.email,
        name: employee.name,
        employeeCode: employee.employeeCode,
        position: employee.position,
        accountStatus: status,
        statusLabel: meta.label,
        description: meta.description,
        badgeColor: meta.badgeColor,
        statusReason: employee.statusReason ?? null,
        updatedAt: employee.updatedAt,
      });
    }
  } catch {
    // Fallback to in-memory store
  }

  const mem = registeredUsersStore.get(email);
  if (mem) {
    const meta = getAccountStatusMeta(mem.accountStatus);
    return NextResponse.json({
      found: true,
      email: mem.email,
      name: mem.name,
      employeeCode: mem.employeeCode,
      position: mem.position,
      accountStatus: mem.accountStatus,
      statusLabel: meta.label,
      description: meta.description,
      badgeColor: meta.badgeColor,
      statusReason: mem.statusReason ?? null,
    });
  }

  return NextResponse.json({ found: false }, { status: 404 });
}
