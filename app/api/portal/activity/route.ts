import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const moduleSlug = req.nextUrl.searchParams.get("moduleSlug");

  const activities = await prisma.moduleActivity.findMany({
    where: {
      employeeEmail: user.email,
      ...(moduleSlug ? { moduleSlug } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ activities });
}

export async function POST(req: NextRequest) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { moduleSlug, moduleName, feature, details } = body;

  if (!moduleSlug || !moduleName || !feature || !details?.trim()) {
    return NextResponse.json(
      { error: "moduleSlug, moduleName, feature, and details are required" },
      { status: 400 }
    );
  }

  const activity = await prisma.moduleActivity.create({
    data: {
      employeeEmail: user.email,
      employeeCode: user.employeeCode,
      moduleSlug,
      moduleName,
      feature,
      details: details.trim(),
    },
  });

  return NextResponse.json({ activity }, { status: 201 });
}
