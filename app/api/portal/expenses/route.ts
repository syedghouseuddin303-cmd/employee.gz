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
    const items = await prisma.expenseClaim.findMany({
      where: { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch {
    const items = memoryStore.expenses.filter((e) => e.employeeEmail === user.email);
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
