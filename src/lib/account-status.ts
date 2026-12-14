import { Resend } from "resend";

export type AccountStatus =
  | "PENDING_EMAIL_VERIFICATION"
  | "PENDING_HR_ADMIN_APPROVAL"
  | "ACTIVE"
  | "REJECTED"
  | "SUSPENDED"
  | "DEACTIVATED";

export interface AccountStatusMeta {
  code: AccountStatus;
  label: string;
  description: string;
  badgeColor: string;
}

export const ACCOUNT_STATUSES: Record<AccountStatus, AccountStatusMeta> = {
  PENDING_EMAIL_VERIFICATION: {
    code: "PENDING_EMAIL_VERIFICATION",
    label: "Pending Email Verification",
    description: "Registration received. Please verify your email address via OTP.",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800",
  },
  PENDING_HR_ADMIN_APPROVAL: {
    code: "PENDING_HR_ADMIN_APPROVAL",
    label: "Pending HR/Admin Approval",
    description: "Email verified. Your account is awaiting HR Admin or System Admin approval.",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-800",
  },
  ACTIVE: {
    code: "ACTIVE",
    label: "Active",
    description: "Your account is active and has full access to authorized HRMS modules.",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800",
  },
  REJECTED: {
    code: "REJECTED",
    label: "Rejected",
    description: "Your account registration was rejected by HR/System Admin.",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-800",
  },
  SUSPENDED: {
    code: "SUSPENDED",
    label: "Suspended",
    description: "Your account has been temporarily suspended. Contact HR or System Admin.",
    badgeColor: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:border-orange-800",
  },
  DEACTIVATED: {
    code: "DEACTIVATED",
    label: "Deactivated",
    description: "Your account has been deactivated. Contact HR or System Admin for assistance.",
    badgeColor: "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  },
};

export const ALLOWED_STATUS_TRANSITIONS: Record<AccountStatus, AccountStatus[]> = {
  PENDING_EMAIL_VERIFICATION: ["PENDING_HR_ADMIN_APPROVAL", "ACTIVE", "REJECTED"],
  PENDING_HR_ADMIN_APPROVAL: ["ACTIVE", "REJECTED"],
  ACTIVE: ["SUSPENDED", "DEACTIVATED"],
  REJECTED: ["PENDING_HR_ADMIN_APPROVAL", "ACTIVE"],
  SUSPENDED: ["ACTIVE", "DEACTIVATED"],
  DEACTIVATED: ["ACTIVE"],
};

export function isValidAccountStatus(value: string): value is AccountStatus {
  return value in ACCOUNT_STATUSES;
}

export function getAccountStatusMeta(status?: string | null): AccountStatusMeta {
  if (status && isValidAccountStatus(status)) {
    return ACCOUNT_STATUSES[status];
  }
  return ACCOUNT_STATUSES.ACTIVE;
}

export function canTransitionStatus(from: AccountStatus, to: AccountStatus): boolean {
  if (from === to) return false;
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isAdminReviewer(position: string): boolean {
  return position === "HR_ADMIN" || position === "SYS_ADMIN";
}

export function requiresAdminApproval(_position: string): boolean {
  return true;
}

export interface MemoryUserRecord {
  id: string;
  name: string;
  email: string;
  employeeCode: string;
  passwordHash: string;
  position: string;
  department?: string;
  isActive: boolean;
  accountStatus: AccountStatus;
  statusReason?: string | null;
  emailVerifiedAt?: string | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
  createdAt: string;
}

export interface StatusHistoryRecord {
  id: string;
  employeeId: string;
  employeeEmail: string;
  employeeCode: string;
  previousStatus: string | null;
  newStatus: string;
  changedBy: string;
  changedByRole: string;
  reason?: string | null;
  createdAt: string;
}

const g = globalThis as unknown as {
  registeredUsers?: Map<string, MemoryUserRecord>;
  statusHistoryStore?: StatusHistoryRecord[];
};

export const registeredUsersStore =
  g.registeredUsers ?? (g.registeredUsers = new Map<string, MemoryUserRecord>());

export const statusHistoryStore =
  g.statusHistoryStore ?? (g.statusHistoryStore = []);

export async function recordStatusHistory(entry: {
  employeeId: string;
  employeeEmail: string;
  employeeCode: string;
  previousStatus: string | null;
  newStatus: AccountStatus;
  changedBy: string;
  changedByRole: string;
  reason?: string | null;
}) {
  const record: StatusHistoryRecord = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };

  statusHistoryStore.unshift(record);

  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.accountStatusHistory.create({
      data: {
        employeeId: entry.employeeId,
        employeeEmail: entry.employeeEmail,
        employeeCode: entry.employeeCode,
        previousStatus: entry.previousStatus,
        newStatus: entry.newStatus,
        changedBy: entry.changedBy,
        changedByRole: entry.changedByRole,
        reason: entry.reason ?? null,
      },
    });
  } catch {
    // Fallback already recorded in statusHistoryStore
  }

  return record;
}

export async function sendAccountStatusNotification(params: {
  email: string;
  name: string;
  newStatus: AccountStatus;
  reason?: string | null;
}): Promise<{ sent: boolean; channel: "email" | "in-app" }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  const meta = getAccountStatusMeta(params.newStatus);

  if (!apiKey) {
    return { sent: false, channel: "in-app" };
  }

  try {
    const resend = new Resend(apiKey);
    const reasonHtml = params.reason
      ? `<p style="margin: 12px 0 0; color: #475569; font-size: 14px;"><strong>Reason / Note:</strong> ${params.reason}</p>`
      : "";

    await resend.emails.send({
      from: fromEmail,
      to: [params.email],
      subject: `HRMS Account Status Update: ${meta.label}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="margin: 0 0 12px; color: #0f172a;">HRMS Account Status Update</h2>
          <p style="margin: 0 0 12px; color: #334155; font-size: 14px;">
            Hello ${params.name},
          </p>
          <p style="margin: 0 0 12px; color: #334155; font-size: 14px;">
            Your HRMS account status has been updated to <strong>${meta.label}</strong>.
          </p>
          <p style="margin: 0; color: #475569; font-size: 13px;">
            ${meta.description}
          </p>
          ${reasonHtml}
        </div>
      `,
    });
    return { sent: true, channel: "email" };
  } catch {
    return { sent: false, channel: "in-app" };
  }
}
