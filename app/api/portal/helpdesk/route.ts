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
  const user = await getSession();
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
