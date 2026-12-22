import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/jwt";
import { memoryStore } from "@/lib/portal-store";

export async function GET() {
  const user = await getSessionUser();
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
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const leaveType = String(body.leaveType ?? "CASUAL");
  const startDate = String(body.startDate ?? "");
  const endDate = String(body.endDate ?? "");
  const reason = String(body.reason ?? "").trim();

  const isAdminGrant =
    Boolean(body.grantByAdmin) &&
    ["HR_ADMIN", "SYS_ADMIN"].includes(user.position);
  const targetEmail = isAdminGrant
    ? String(body.targetEmail ?? "").trim().toLowerCase()
    : user.email;
  const targetName = isAdminGrant
    ? String(body.targetName ?? targetEmail).trim()
    : user.name;
  const initialStatus = isAdminGrant ? "APPROVED" : "PENDING";

  if (!targetEmail || !startDate || !endDate || !reason) {
    return NextResponse.json(
      { error: "Employee email, start date, end date, and reason are required." },
      { status: 400 }
    );
  }

  const todayIst = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
  if (startDate < todayIst) {
    return NextResponse.json(
      { error: "Start date cannot be in the past." },
      { status: 400 }
    );
  }

  if (endDate < startDate) {
    return NextResponse.json(
      { error: "End date cannot be earlier than start date." },
      { status: 400 }
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.leaveRequest.create({
      data: {
        employeeEmail: targetEmail,
        employeeName: targetName,
        leaveType,
        startDate,
        endDate,
        reason,
        status: initialStatus,
      },
    });
    return NextResponse.json({ item });
  } catch {
    const item = {
      id: `leave-${Date.now()}`,
      employeeEmail: targetEmail,
      employeeName: targetName,
      leaveType,
      startDate,
      endDate,
      reason,
      status: initialStatus,
      createdAt: new Date().toISOString(),
    };
    memoryStore.leaves.unshift(item);
    return NextResponse.json({ item });
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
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
