import { NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/jwt";
import {
  AccountStatus,
  canTransitionStatus,
  getAccountStatusMeta,
  isAdminReviewer,
  isValidAccountStatus,
  recordStatusHistory,
  registeredUsersStore,
  sendAccountStatusNotification,
  statusHistoryStore,
} from "@/lib/account-status";

export async function GET() {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminReviewer(user.position)) {
    return NextResponse.json(
      { error: "Forbidden: HR Admin or System Admin access required." },
      { status: 403 }
    );
  }

  let accounts: Array<{
    id: string;
    employeeCode: string;
    email: string;
    name: string;
    position: string;
    department: string | null;
    isActive: boolean;
    accountStatus: AccountStatus;
    statusReason: string | null;
    emailVerifiedAt: string | null;
    approvedAt: string | null;
    approvedBy: string | null;
    createdAt: string;
  }> = [];

  let history: Array<{
    id: string;
    employeeId: string;
    employeeEmail: string;
    employeeCode: string;
    previousStatus: string | null;
    newStatus: string;
    changedBy: string;
    changedByRole: string;
    reason: string | null;
    createdAt: string;
  }> = [];

  try {
    const { prisma } = await import("@/lib/prisma");
    const dbEmployees = await prisma.employee.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        employeeCode: true,
        email: true,
        name: true,
        position: true,
        department: true,
        isActive: true,
        accountStatus: true,
        statusReason: true,
        emailVerifiedAt: true,
        approvedAt: true,
        approvedBy: true,
        createdAt: true,
      },
    });

    accounts = dbEmployees.map((emp) => ({
      ...emp,
      accountStatus: (emp.accountStatus ||
        (emp.isActive ? "ACTIVE" : "DEACTIVATED")) as AccountStatus,
      emailVerifiedAt: emp.emailVerifiedAt ? emp.emailVerifiedAt.toISOString() : null,
      approvedAt: emp.approvedAt ? emp.approvedAt.toISOString() : null,
      createdAt: emp.createdAt.toISOString(),
    }));

    const dbHistory = await prisma.accountStatusHistory.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    history = dbHistory.map((h) => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
    }));
  } catch {
    accounts = Array.from(registeredUsersStore.values()).map((u) => ({
      id: u.id,
      employeeCode: u.employeeCode,
      email: u.email,
      name: u.name,
      position: u.position,
      department: u.department ?? "General",
      isActive: u.isActive,
      accountStatus: u.accountStatus,
      statusReason: u.statusReason ?? null,
      emailVerifiedAt: u.emailVerifiedAt ?? null,
      approvedAt: u.approvedAt ?? null,
      approvedBy: u.approvedBy ?? null,
      createdAt: u.createdAt,
    }));
    history = statusHistoryStore.slice(0, 50).map((h) => ({
      ...h,
      reason: h.reason ?? null,
    }));
  }

  return NextResponse.json({ accounts, history });
}

export async function PATCH(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminReviewer(user.position)) {
    return NextResponse.json(
      { error: "Forbidden: HR Admin or System Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const newStatusRaw = String(body.newStatus ?? "").trim();
    const reason = String(body.reason ?? "").trim();

    if (!email || !isValidAccountStatus(newStatusRaw)) {
      return NextResponse.json(
        { error: "Valid employee email and target accountStatus are required." },
        { status: 400 }
      );
    }

    const nextStatus: AccountStatus = newStatusRaw;

    if (
      (nextStatus === "REJECTED" ||
        nextStatus === "SUSPENDED" ||
        nextStatus === "DEACTIVATED") &&
      reason.length < 3
    ) {
      return NextResponse.json(
        { error: `A reason (at least 3 characters) is required to set status to ${getAccountStatusMeta(nextStatus).label}.` },
        { status: 400 }
      );
    }

    if (
      email === user.email.toLowerCase() &&
      (nextStatus === "SUSPENDED" || nextStatus === "DEACTIVATED" || nextStatus === "REJECTED")
    ) {
      return NextResponse.json(
        { error: "You cannot suspend, deactivate, or reject your own active admin account." },
        { status: 400 }
      );
    }

    let target: {
      id: string;
      name: string;
      email: string;
      employeeCode: string;
      accountStatus: AccountStatus;
    } | null = null;
    let source: "prisma" | "memory" | "none" = "none";

    try {
      const { prisma } = await import("@/lib/prisma");
      const found = await prisma.employee.findUnique({ where: { email } });
      if (found) {
        source = "prisma";
        target = {
          id: found.id,
          name: found.name,
          email: found.email,
          employeeCode: found.employeeCode,
          accountStatus: (found.accountStatus ||
            (found.isActive ? "ACTIVE" : "DEACTIVATED")) as AccountStatus,
        };
      }
    } catch {
      // Fallback to memory
    }

    if (!target) {
      const mem = registeredUsersStore.get(email);
      if (mem) {
        source = "memory";
        target = {
          id: mem.id,
          name: mem.name,
          email: mem.email,
          employeeCode: mem.employeeCode,
          accountStatus: mem.accountStatus,
        };
      }
    }

    if (!target) {
      return NextResponse.json({ error: "Employee account not found." }, { status: 404 });
    }

    if (!canTransitionStatus(target.accountStatus, nextStatus)) {
      return NextResponse.json(
        {
          error: `Invalid status transition from ${getAccountStatusMeta(target.accountStatus).label} to ${getAccountStatusMeta(nextStatus).label}.`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const isNowActive = nextStatus === "ACTIVE";

    if (source === "prisma") {
      const { prisma } = await import("@/lib/prisma");
      await prisma.employee.update({
        where: { id: target.id },
        data: {
          accountStatus: nextStatus,
          isActive: isNowActive,
          statusReason: reason || null,
          ...(isNowActive ? { approvedAt: now, approvedBy: user.email } : {}),
        },
      });
    } else if (source === "memory") {
      const mem = registeredUsersStore.get(email);
      if (mem) {
        mem.accountStatus = nextStatus;
        mem.isActive = isNowActive;
        mem.statusReason = reason || null;
        if (isNowActive) {
          mem.approvedAt = now.toISOString();
          mem.approvedBy = user.email;
        }
      }
    }

    await recordStatusHistory({
      employeeId: target.id,
      employeeEmail: target.email,
      employeeCode: target.employeeCode,
      previousStatus: target.accountStatus,
      newStatus: nextStatus,
      changedBy: user.email,
      changedByRole: user.position,
      reason: reason || `Status updated to ${getAccountStatusMeta(nextStatus).label}`,
    });

    let notificationResult: { sent: boolean; channel: "email" | "in-app" } = {
      sent: false,
      channel: "in-app",
    };
    if (nextStatus === "ACTIVE" || nextStatus === "REJECTED") {
      notificationResult = await sendAccountStatusNotification({
        email: target.email,
        name: target.name,
        newStatus: nextStatus,
        reason: reason || null,
      });
    }

    return NextResponse.json({
      success: true,
      accountStatus: nextStatus,
      statusLabel: getAccountStatusMeta(nextStatus).label,
      notification: notificationResult,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update account status." },
      { status: 500 }
    );
  }
}
