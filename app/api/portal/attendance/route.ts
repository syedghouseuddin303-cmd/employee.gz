import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { memoryStore } from "@/lib/portal-store";

async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("hrms_session")?.value;
  if (!token) return null;
  try {
    return JSON.parse(Buffer.from(token, "base64url").toString("utf-8")) as {
      name: string;
      email: string;
      position: string;
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { prisma } = await import("@/lib/prisma");
    const items = await prisma.attendanceLog.findMany({
      where: { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return NextResponse.json({ items });
  } catch {
    const items = memoryStore.attendance.filter((a) => a.employeeEmail === user.email);
    return NextResponse.json({ items });
  }
}

export async function POST(request: Request) {
  const user = await getSession();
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
