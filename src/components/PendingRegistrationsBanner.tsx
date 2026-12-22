"use client";

import { useEffect, useState } from "react";

interface PendingAccount {
  id: string;
  employeeCode: string;
  email: string;
  name: string;
  department: string | null;
  accountStatus: string;
  createdAt: string;
}

export default function PendingRegistrationsBanner() {
  const [pending, setPending] = useState<PendingAccount[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPending = () => {
    fetch("/api/admin/accounts")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.accounts) {
          setPending(
            data.accounts.filter(
              (a: PendingAccount) =>
                a.accountStatus === "PENDING_HR_APPROVAL" ||
                a.accountStatus === "PENDING_EMAIL_VERIFICATION"
            )
          );
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleAction = async (
    id: string,
    email: string,
    newStatus: "ACTIVE" | "REJECTED"
  ) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          newStatus,
          reason:
            newStatus === "ACTIVE"
              ? "Approved by HR/Admin from dashboard notification."
              : "Rejected by HR/Admin from dashboard notification.",
        }),
      });
      if (res.ok) {
        setPending((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  };

  if (pending.length === 0) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold">
            {pending.length}
          </span>
          <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
            New Employee Registration Approvals Required
          </h2>
        </div>
        <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
          HR / Admin Notification
        </span>
      </div>

      <ul className="mt-3 divide-y divide-amber-200/70 dark:divide-amber-800/60">
        {pending.map((acc) => (
          <li
            key={acc.id}
            className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {acc.name}{" "}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({acc.employeeCode} • {acc.department || "General"})
                </span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {acc.email} —{" "}
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  {acc.accountStatus.replace(/_/g, " ")}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === acc.id}
                onClick={() => handleAction(acc.id, acc.email, "ACTIVE")}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busyId === acc.id}
                onClick={() => handleAction(acc.id, acc.email, "REJECTED")}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
