import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/jwt";
import { memoryStore } from "@/lib/portal-store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { prisma } = await import("@/lib/prisma");
    const items = await prisma.helpdeskTicket.findMany({
      where: { employeeEmail: user.email },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch {
    const items = memoryStore.tickets.filter((t) => t.employeeEmail === user.email);
    return NextResponse.json({ items });
  }
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const department = String(body.department ?? "IT");
  const subject = String(body.subject ?? "").trim();
  const description = String(body.description ?? "").trim();

  if (!subject || !description) {
    return NextResponse.json(
      { error: "Subject and description are required." },
      { status: 400 }
    );
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.helpdeskTicket.create({
      data: {
        employeeEmail: user.email,
        employeeName: user.name,
        department,
        subject,
        description,
        status: "OPEN",
      },
    });
    return NextResponse.json({ item });
  } catch {
    const item = {
      id: `tkt-${Date.now()}`,
      employeeEmail: user.email,
      employeeName: user.name,
      department,
      subject,
      description,
      status: "OPEN",
      createdAt: new Date().toISOString(),
    };
    memoryStore.tickets.unshift(item);
    return NextResponse.json({ item });
  }
}
