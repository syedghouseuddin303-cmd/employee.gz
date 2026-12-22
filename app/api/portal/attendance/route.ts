import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/jwt";
import { memoryStore } from "@/lib/portal-store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canMonitorAll = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.position);

  try {
    const { prisma } = await import("@/lib/prisma");
    const items = await prisma.attendanceLog.findMany({
      where: canMonitorAll ? {} : { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({ items });
  } catch {
    const items = canMonitorAll
      ? memoryStore.attendance
      : memoryStore.attendance.filter((a) => a.employeeEmail === user.email);
    return NextResponse.json({ items });
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const action = body.action === "OUT" ? "OUT" : "IN";
  const location = String(body.location ?? "Office HQ (Geo-Verified)");
  const note = String(body.note ?? "").trim();

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.attendanceLog.create({
      data: {
        employeeEmail: user.email,
        employeeName: user.name,
        action,
        location,
        note: note || null,
      },
    });
    return NextResponse.json({ item });
  } catch {
    const item = {
      id: `att-${Date.now()}`,
      employeeEmail: user.email,
      employeeName: user.name,
      action,
      location,
      note,
      createdAt: new Date().toISOString(),
    };
    memoryStore.attendance.unshift(item);
    return NextResponse.json({ item });
  }
}
