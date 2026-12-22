"use client";

import { useEffect, useState } from "react";

interface LeaveItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
}

interface AttendanceItem {
  id: string;
  employeeName: string;
  employeeEmail: string;
  action: string;
  location: string;
  note?: string | null;
  createdAt: string;
}

export default function AdminLeaveAndInteractBar({
  userPosition,
}: {
  userPosition: string;
}) {
  const isHrOrSys = userPosition === "HR_ADMIN" || userPosition === "SYS_ADMIN";
  const [pendingLeaves, setPendingLeaves] = useState<LeaveItem[]>([]);
  const [approvedLeaves, setApprovedLeaves] = useState<LeaveItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Grant Leave / Holiday state
  const [showGrant, setShowGrant] = useState(false);
  const [targetEmail, setTargetEmail] = useState("");
  const [leaveType, setLeaveType] = useState("EARNED");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [grantMsg, setGrantMsg] = useState("");

  // Interact / Message Employees state
  const [showInteract, setShowInteract] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [interactMsg, setInteractMsg] = useState("");

  // Monitor Attendance state
  const [showAttendance, setShowAttendance] = useState(false);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceItem[]>([]);
  const [showWhosOut, setShowWhosOut] = useState(false);

  useEffect(() => {
    const loadLeaves = () => {
      fetch("/api/portal/leave", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.items) {
            setPendingLeaves(
              data.items.filter((l: LeaveItem) => l.status === "PENDING")
            );
            setApprovedLeaves(
              data.items.filter((l: LeaveItem) => l.status === "APPROVED")
            );
          }
        })
        .catch(() => {});
    };
    loadLeaves();
    const timer = setInterval(loadLeaves, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleLeaveDecision = async (
    id: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/portal/leave", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setPendingLeaves((prev) => prev.filter((l) => l.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleGrantLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantMsg("");
    const res = await fetch("/api/portal/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grantByAdmin: true,
        targetEmail,
        leaveType,
        startDate,
        endDate,
        reason,
      }),
    });
    if (res.ok) {
      setGrantMsg(`Granted ${leaveType} leave/holiday to ${targetEmail}.`);
      setTargetEmail("");
      setStartDate("");
      setEndDate("");
      setReason("");
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setInteractMsg("");
    const res = await fetch("/api/portal/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moduleSlug: "engagement",
        moduleName: "Engagement & Vibe",
        feature: "HR / Admin Announcement",
        details: messageText,
      }),
    });
    if (res.ok) {
      setInteractMsg("Message sent to employees!");
      setMessageText("");
    }
  };

  return (
    <div className="space-y-4">
      {pendingLeaves.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold">
                {pendingLeaves.length}
              </span>
              <h2 className="text-sm font-bold text-blue-900 dark:text-blue-200">
                Pending Leave Requests
              </h2>
            </div>
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
              Manager / HR Notification
            </span>
          </div>

          <ul className="mt-3 divide-y divide-blue-200/70 dark:divide-blue-800/60">
            {pendingLeaves.map((item) => (
              <li
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.employeeName}{" "}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({item.employeeEmail})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {item.leaveType} • {item.startDate} to {item.endDate} —{" "}
                    {item.reason}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleLeaveDecision(item.id, "APPROVED")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleLeaveDecision(item.id, "REJECTED")}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isHrOrSys && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                HR / Admin Employee Controls
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Grant leave or holidays to employees and send portal announcements.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowGrant((v) => !v);
                  setShowInteract(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition-colors cursor-pointer"
              >
                {showGrant ? "Close Grant Form" : "Grant Leave / Holiday"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInteract((v) => !v);
                  setShowGrant(false);
                  setShowAttendance(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                {showInteract ? "Close Message Box" : "Message Employees"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const next = !showAttendance;
                  setShowAttendance(next);
                  setShowGrant(false);
                  setShowInteract(false);
                  if (next) {
                    const res = await fetch("/api/portal/attendance");
                    if (res.ok) {
                      const data = await res.json();
                      setAttendanceLogs(data.items || []);
                    }
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 transition-colors cursor-pointer"
              >
                {showAttendance ? "Hide Punch Logs" : "Monitor Punch In/Out"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWhosOut((v) => !v);
                  setShowGrant(false);
                  setShowInteract(false);
                  setShowAttendance(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors cursor-pointer"
              >
                {showWhosOut ? "Hide Who's Out" : `Who's Out (${approvedLeaves.length})`}
              </button>
            </div>
          </div>

          {showGrant && (
            <form onSubmit={handleGrantLeave} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <input
                type="email"
                required
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="Employee Email (e.g. employee@company.com)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="EARNED">Earned / Holiday Leave</option>
                <option value="CASUAL">Casual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="COMP_OFF">Comp-Off</option>
                <option value="WFH">Work From Home</option>
              </select>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason / Holiday Name (e.g. Diwali Bonus Leave)"
                className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              {grantMsg && (
                <p className="sm:col-span-2 text-xs text-emerald-600 font-medium">
                  {grantMsg}
                </p>
              )}
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  Grant Approved Leave / Holiday
                </button>
              </div>
            </form>
          )}

          {showInteract && (
            <form onSubmit={handleSendMessage} className="mt-4 space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <textarea
                required
                rows={2}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write an announcement or message for employees..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              {interactMsg && (
                <p className="text-xs text-emerald-600 font-medium">
                  {interactMsg}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  Send to Employees
                </button>
              </div>
            </form>
          )}

          {showAttendance && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Employee Punch In / Punch Out Logs
              </h3>
              {attendanceLogs.length === 0 ? (
                <p className="text-xs text-slate-500">No attendance logs recorded yet.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {attendanceLogs.map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {log.employeeName}
                        </span>{" "}
                        <span className="text-slate-500">({log.employeeEmail})</span>
                        <p className="text-slate-600 dark:text-slate-400">
                          {log.location}
                          {log.note ? ` — ${log.note}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            log.action === "IN"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          PUNCH {log.action}
                        </span>
                        <span className="text-slate-500">
                          {new Date(log.createdAt).toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {showWhosOut && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Who&apos;s Out / On Leave / Working From Home
              </h3>
              {approvedLeaves.length === 0 ? (
                <p className="text-xs text-slate-500">No employees currently on leave or WFH.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {approvedLeaves.slice(0, 9).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {item.employeeName}
                        </span>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.leaveType === "WFH"
                              ? "bg-indigo-100 text-indigo-800"
                              : item.leaveType === "EARNED"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {item.leaveType === "WFH" ? "WFH" : `ON LEAVE (${item.leaveType})`}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {item.startDate} → {item.endDate}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
