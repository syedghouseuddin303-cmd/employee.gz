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

  const canViewAll = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.position);

  try {
    const { prisma } = await import("@/lib/prisma");
    const items = await prisma.leaveRequest.findMany({
      where: canViewAll ? {} : { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch {
    const items = canViewAll
      ? memoryStore.leaves
      : memoryStore.leaves.filter((l) => l.employeeEmail === user.email);
    return NextResponse.json({ items });
  }
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const leaveType = String(body.leaveType ?? "CASUAL");
  const startDate = String(body.startDate ?? "");
  const endDate = String(body.endDate ?? "");
  const reason = String(body.reason ?? "").trim();

  if (!startDate || !endDate || !reason) {
    return NextResponse.json(
      { error: "Start date, end date, and reason are required." },
      { status: 400 }
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.leaveRequest.create({
      data: {
        employeeEmail: user.email,
        employeeName: user.name,
        leaveType,
        startDate,
        endDate,
        reason,
        status: "PENDING",
      },
    });
    return NextResponse.json({ item });
  } catch {
    const item = {
      id: `leave-${Date.now()}`,
      employeeEmail: user.email,
      employeeName: user.name,
      leaveType,
      startDate,
      endDate,
      reason,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };
    memoryStore.leaves.unshift(item);
    return NextResponse.json({ item });
  }
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(user.position)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const id = String(body.id ?? "");
  const status = String(body.status ?? "APPROVED");

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.leaveRequest.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ item });
  } catch {
    const idx = memoryStore.leaves.findIndex((l) => l.id === id);
    if (idx >= 0) {
      memoryStore.leaves[idx].status = status;
      return NextResponse.json({ item: memoryStore.leaves[idx] });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
