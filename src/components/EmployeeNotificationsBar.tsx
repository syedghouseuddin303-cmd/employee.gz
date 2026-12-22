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

export default function EmployeeNotificationsBar() {
  const [notices, setNotices] = useState<LeaveNotice[]>([]);

  useEffect(() => {
    fetch("/api/portal/leave")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.items) {
          setNotices(
            data.items
              .filter(
                (l: LeaveNotice) =>
                  l.status === "APPROVED" || l.status === "REJECTED"
              )
              .slice(0, 3)
          );
        }
      })
      .catch(() => {});
  }, []);

  if (notices.length === 0) return null;

  return (
    <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
          Your Leave &amp; Holiday Notifications
        </h2>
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
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${
                n.status === "APPROVED"
                  ? "bg-emerald-200/70 text-emerald-900"
                  : "bg-red-200/70 text-red-900"
              }`}
            >
              {n.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
