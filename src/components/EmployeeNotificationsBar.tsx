"use client";

import { useEffect, useState } from "react";

interface LeaveNotice {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
}

const DISMISSED_KEY = "hrms_dismissed_leave_notices";

export default function EmployeeNotificationsBar() {
  const [notices, setNotices] = useState<LeaveNotice[]>([]);

  useEffect(() => {
    const dismissed: string[] = JSON.parse(
      localStorage.getItem(DISMISSED_KEY) || "[]"
    );
    fetch("/api/portal/leave", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.items) {
          setNotices(
            data.items
              .filter(
                (l: LeaveNotice) =>
                  (l.status === "APPROVED" || l.status === "REJECTED") &&
                  !dismissed.includes(l.id)
              )
              .slice(0, 3)
          );
        }
      })
      .catch(() => {});
  }, []);

  const dismissOne = (id: string) => {
    const dismissed: string[] = JSON.parse(
      localStorage.getItem(DISMISSED_KEY) || "[]"
    );
    if (!dismissed.includes(id)) {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...dismissed, id]));
    }
    setNotices((prev) => prev.filter((n) => n.id !== id));
  };

  const dismissAll = () => {
    const dismissed: string[] = JSON.parse(
      localStorage.getItem(DISMISSED_KEY) || "[]"
    );
    const next = Array.from(
      new Set([...dismissed, ...notices.map((n) => n.id)])
    );
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    setNotices([]);
  };

  if (notices.length === 0) return null;

  return (
    <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
          Your Leave &amp; Holiday Notifications
        </h2>
        <button
          type="button"
          onClick={dismissAll}
          className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>
      <ul className="space-y-1.5 text-xs">
        {notices.map((n) => (
          <li
            key={n.id}
            className="flex flex-wrap items-center justify-between gap-2 text-slate-700 dark:text-slate-200"
          >
            <span>
              <strong>{n.leaveType}</strong> ({n.startDate} to {n.endDate}) —{" "}
              {n.reason}
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  n.status === "APPROVED"
                    ? "bg-emerald-200/70 text-emerald-900"
                    : "bg-red-200/70 text-red-900"
                }`}
              >
                {n.status}
              </span>
              <button
                type="button"
                onClick={() => dismissOne(n.id)}
                title="Dismiss"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-bold px-1 cursor-pointer"
              >
                ×
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
