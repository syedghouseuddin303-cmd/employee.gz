"use client";

import { useEffect, useState, useCallback } from "react";
import { ACCOUNT_STATUSES, AccountStatus, getAccountStatusMeta } from "@/lib/account-status";

interface AccountItem {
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
}

interface HistoryItem {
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
}

export default function AccountActivationManager() {
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/accounts");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load accounts.");
        setLoading(false);
        return;
      }
      setAccounts(data.accounts || []);
      setHistory(data.history || []);
    } catch {
      setError("Network error while loading account activation data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleStatusChange(
    email: string,
    newStatus: AccountStatus,
    requireReason: boolean
  ) {
    let reason = "";
    if (requireReason) {
      const promptText = `Enter reason for setting ${email} to ${getAccountStatusMeta(newStatus).label}:`;
      const input = window.prompt(promptText);
      if (input === null) return;
      reason = input.trim();
      if (reason.length < 3) {
        setError("Please provide a reason of at least 3 characters.");
        return;
      }
    }

    setActionLoading(email);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newStatus, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update account status.");
        setActionLoading(null);
        return;
      }

      const notifNote =
        data.notification?.sent
          ? " Notification email sent."
          : newStatus === "ACTIVE" || newStatus === "REJECTED"
          ? " Status notification recorded."
          : "";

      setMessage(
        `Updated ${email} to ${data.statusLabel || newStatus}.${notifNote}`
      );
      await loadData();
    } catch {
      setError("Network error while updating account status.");
    } finally {
      setActionLoading(null);
    }
  }

  const filteredAccounts =
    filterStatus === "ALL"
      ? accounts
      : accounts.filter((a) => a.accountStatus === filterStatus);

  const pendingApprovalCount = accounts.filter(
    (a) => a.accountStatus === "PENDING_HR_ADMIN_APPROVAL"
  ).length;

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5 transition-colors duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Account Activation & Status Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review pending registrations, activate or reject accounts, and manage suspensions or deactivations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pendingApprovalCount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
              {pendingApprovalCount} Pending Approval
            </span>
          )}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Statuses ({accounts.length})</option>
            {Object.values(ACCOUNT_STATUSES).map((s) => (
              <option key={s.code} value={s.code}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">Loading employee accounts...</p>
      ) : filteredAccounts.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No employee accounts match the selected filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Employee</th>
                <th className="py-2 pr-3 font-semibold">Role</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Reason / Note</th>
                <th className="py-2 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAccounts.map((acc) => {
                const meta = getAccountStatusMeta(acc.accountStatus);
                const busy = actionLoading === acc.email;
                return (
                  <tr key={acc.id || acc.email}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {acc.name}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {acc.employeeCode} • {acc.email}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                      {acc.position}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border font-medium ${meta.badgeColor}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {acc.statusReason || "—"}
                    </td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      {(acc.accountStatus === "PENDING_HR_ADMIN_APPROVAL" ||
                        acc.accountStatus === "PENDING_EMAIL_VERIFICATION" ||
                        acc.accountStatus === "REJECTED" ||
                        acc.accountStatus === "SUSPENDED" ||
                        acc.accountStatus === "DEACTIVATED") && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(acc.email, "ACTIVE", false)}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Activate
                        </button>
                      )}
                      {(acc.accountStatus === "PENDING_HR_ADMIN_APPROVAL" ||
                        acc.accountStatus === "PENDING_EMAIL_VERIFICATION") && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(acc.email, "REJECTED", true)}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                      {acc.accountStatus === "ACTIVE" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(acc.email, "SUSPENDED", true)}
                            className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50"
                          >
                            Suspend
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(acc.email, "DEACTIVATED", true)}
                            className="px-2.5 py-1 rounded bg-slate-700 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
                          >
                            Deactivate
                          </button>
                        </>
                      )}
                      {acc.accountStatus === "SUSPENDED" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(acc.email, "DEACTIVATED", true)}
                          className="px-2.5 py-1 rounded bg-slate-700 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Audit Log */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Account Status History & Audit Logs
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No status transitions recorded yet.
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto space-y-1.5">
            {history.slice(0, 20).map((h) => (
              <div
                key={h.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {h.employeeEmail}
                  </span>{" "}
                  <span className="text-slate-500 dark:text-slate-400">
                    ({h.previousStatus ? getAccountStatusMeta(h.previousStatus).label : "New"} →{" "}
                    <strong>{getAccountStatusMeta(h.newStatus).label}</strong>)
                  </span>
                  {h.reason && (
                    <span className="text-slate-600 dark:text-slate-300"> — {h.reason}</span>
                  )}
                </div>
                <div className="text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  by {h.changedBy} ({h.changedByRole}) •{" "}
                  {new Date(h.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
