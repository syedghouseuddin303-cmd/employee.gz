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

  const canViewAll = ["MANAGER", "FINANCE", "HR_ADMIN", "SYS_ADMIN"].includes(user.position);

  try {
    const { prisma } = await import("@/lib/prisma");
    const items = await prisma.expenseClaim.findMany({
      where: canViewAll ? {} : { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch {
    const items = canViewAll
      ? memoryStore.expenses
      : memoryStore.expenses.filter((e) => e.employeeEmail === user.email);
    return NextResponse.json({ items });
  }
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const category = String(body.category ?? "Travel");
  const amount = Number(body.amount ?? 0);
  const description = String(body.description ?? "").trim();

  if (!amount || amount <= 0 || !description) {
    return NextResponse.json(
      { error: "Valid amount and description are required." },
      { status: 400 }
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.expenseClaim.create({
      data: {
        employeeEmail: user.email,
        employeeName: user.name,
        category,
        amount,
        description,
        status: "SUBMITTED",
      },
    });
    return NextResponse.json({ item });
  } catch {
    const item = {
      id: `exp-${Date.now()}`,
      employeeEmail: user.email,
      employeeName: user.name,
      category,
      amount,
      description,
      status: "SUBMITTED",
      createdAt: new Date().toISOString(),
    };
    memoryStore.expenses.unshift(item);
    return NextResponse.json({ item });
  }
}

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["MANAGER", "FINANCE", "HR_ADMIN", "SYS_ADMIN"].includes(user.position)) {
    return NextResponse.json(
      { error: "Forbidden: Manager, Finance, or Admin authority required." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const id = String(body.id ?? "");
  const status = String(body.status ?? "APPROVED");

  if (!id || !["APPROVED", "SETTLED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid expense ID or status." }, { status: 400 });
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.expenseClaim.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ item });
  } catch {
    const idx = memoryStore.expenses.findIndex((e) => e.id === id);
    if (idx >= 0) {
      memoryStore.expenses[idx].status = status;
      return NextResponse.json({ item: memoryStore.expenses[idx] });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
