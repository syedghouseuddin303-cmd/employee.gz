"use client";

import { useEffect, useState } from "react";

interface Props {
  slug: string;
  userPosition: string;
  userEmail: string;
}

export default function ModuleWorkspace({ slug, userPosition, userEmail }: Props) {
  if (slug === "leave") {
    return <LeaveWorkspace userPosition={userPosition} />;
  }
  if (slug === "whos-out") {
    return <WhosOutWorkspace />;
  }
  if (slug === "attendance") return <AttendanceWorkspace />;
  if (slug === "profile") return <ProfileWorkspace userEmail={userEmail} userPosition={userPosition} />;
  if (slug === "expenses") return <ExpensesWorkspace />;
  if (slug === "helpdesk") return <HelpdeskWorkspace />;
  if (slug === "ai-assistant") return <AiAssistantWorkspace />;
  return <StaticModuleWorkspace slug={slug} />;
}

interface LeaveItem {
  id: string;
  employeeName: string;
  employeeEmail: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
}

function WhosOutWorkspace() {
  const [items, setItems] = useState<LeaveItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/portal/leave", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.items) {
          setItems(data.items.filter((i: LeaveItem) => i.status === "APPROVED"));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Who&apos;s Out / On Leave / Working From Home
      </h2>
      {loading ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-slate-500">
          No employees currently on holiday, approved leave, or WFH.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 truncate">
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
              <p className="text-slate-500 mt-1 truncate">
                {new Date(`${item.startDate}T00:00:00`).toLocaleDateString("en-IN")} →{" "}
                {new Date(`${item.endDate}T00:00:00`).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LeaveWorkspace({ userPosition }: { userPosition: string }) {
  const [items, setItems] = useState<Array<{
    id: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
    status: string;
  }>>([]);
  const [leaveType, setLeaveType] = useState("CASUAL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const canApprove = ["MANAGER", "HR_ADMIN", "SYS_ADMIN"].includes(userPosition);

  async function load() {
    const res = await fetch("/api/portal/leave");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/portal/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leaveType, startDate, endDate, reason }),
    });
    if (res.ok) {
      setStartDate("");
      setEndDate("");
      setReason("");
      setMsg("Leave request submitted!");
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(`ERROR:${data.error || "Invalid date selected. Please choose a valid date."}`);
    }
  }

  async function handleAction(id: string, status: "APPROVED" | "REJECTED") {
    await fetch("/api/portal/leave", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-4">Apply for Leave / Holiday / WFH</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Leave Type</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="CASUAL">Casual Leave (Balance: 8)</option>
              <option value="SICK">Sick Leave (Balance: 6)</option>
              <option value="EARNED">Earned / Holiday Leave (Balance: 12)</option>
              <option value="COMP_OFF">Comp-Off</option>
              <option value="WFH">Work From Home (WFH)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for leave..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {msg && (
            <p
              className={`text-xs p-2 rounded ${
                msg.startsWith("ERROR:")
                  ? "text-red-700 bg-red-50 border border-red-200"
                  : "text-emerald-700 bg-emerald-50"
              }`}
            >
              {msg.replace(/^ERROR:/, "")}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Submit Leave Request
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-4">
          {canApprove ? "Team & My Leave Requests" : "My Leave Requests"}
        </h2>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No leave requests submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">{item.leaveType}</span>
                    <span className="text-xs text-slate-500">
                      ({new Date(`${item.startDate}T00:00:00`).toLocaleDateString("en-IN")} → {new Date(`${item.endDate}T00:00:00`).toLocaleDateString("en-IN")})
                    </span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      item.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" :
                      item.status === "REJECTED" ? "bg-red-100 text-red-800" :
                      "bg-amber-100 text-amber-800"
                    }`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{item.employeeName}: {item.reason}</p>
                </div>
                {canApprove && item.status === "PENDING" && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleAction(item.id, "APPROVED")}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleAction(item.id, "REJECTED")}
                      className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AttendanceWorkspace() {
  const [logs, setLogs] = useState<Array<{
    id: string;
    action: string;
    location: string;
    note?: string;
    createdAt: string;
  }>>([]);
  const [location, setLocation] = useState("Office HQ (Geo-Verified)");
  const [note, setNote] = useState("");

  async function load() {
    const res = await fetch("/api/portal/attendance");
    if (res.ok) {
      const data = await res.json();
      setLogs(data.items || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function punch(action: "IN" | "OUT") {
    await fetch("/api/portal/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, location, note }),
    });
    setNote("");
    load();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <h2 className="font-semibold text-slate-900">Geo-Tagged Punch In / Out</h2>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Work Location</label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option>Office HQ (Geo-Verified)</option>
            <option>Remote / Work From Home</option>
            <option>Client Site</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Note (Optional)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Shift note or regularization comment"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => punch("IN")}
            className="rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Punch In
          </button>
          <button
            onClick={() => punch("OUT")}
            className="rounded-lg bg-slate-800 py-2.5 text-sm font-semibold text-white hover:bg-slate-900"
          >
            Punch Out
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-4">Recent Attendance Logs</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">No punches recorded yet today.</p>
        ) : (
          <div className="space-y-2.5">
            {logs.map((log) => (
              <div key={log.id} className="border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                    log.action === "IN" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-800"
                  }`}>
                    PUNCH {log.action}
                  </span>
                  <span className="ml-2 text-sm text-slate-800">{log.location}</span>
                  {log.note && <p className="text-xs text-slate-500 mt-1">{log.note}</p>}
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileWorkspace({ userEmail, userPosition }: { userEmail: string; userPosition: string }) {
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/portal/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile) {
          setPhone(d.profile.phone || "");
          setAddress(d.profile.address || "");
          setEmergencyName(d.profile.emergencyName || "");
          setEmergencyPhone(d.profile.emergencyPhone || "");
          setBankAccount(d.profile.bankAccount || "");
          setIfscCode(d.profile.ifscCode || "");
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError("");

    const res = await fetch("/api/portal/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, address, emergencyName, emergencyPhone, bankAccount, ifscCode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Validation failed.");
      return;
    }
    setSaved(true);
  }

  return (
    <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-900">Personal, Emergency & Bank Details</h2>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          Private to {userEmail} ({userPosition})
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number *</label>
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="+91 9876543210" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Address *</label>
          <input required minLength={5} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="City, State" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact Name *</label>
          <input required minLength={2} value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Full Name" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact Phone *</label>
          <input required value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="+91 9876500000" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Bank Account Number *</label>
          <input required pattern="[0-9]{9,18}" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="9–18 digits" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">IFSC Code *</label>
          <input required value={ifscCode} onChange={(e) => setIfscCode(e.target.value.toUpperCase())} maxLength={11} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase font-mono" placeholder="HDFC0001234" />
        </div>
      </div>
      {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5 rounded-lg">{error}</p>}
      {saved && <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg">Profile saved securely for your account!</p>}
      <button type="submit" className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700">
        Save Profile
      </button>
    </form>
  );
}

function ExpensesWorkspace() {
  const [items, setItems] = useState<Array<{ id: string; category: string; amount: number; description: string; status: string }>>([]);
  const [category, setCategory] = useState("Travel");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  async function load() {
    const res = await fetch("/api/portal/expenses");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }
  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/portal/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, amount: Number(amount), description }),
    });
    if (res.ok) {
      setAmount("");
      setDescription("");
      load();
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-900">Submit Expense / Travel Claim</h2>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option>Travel</option>
          <option>Meals & Lodging</option>
          <option>Internet / WFH</option>
          <option>Client Entertainment</option>
        </select>
        <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (INR)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Trip / expense details..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">Submit Claim</button>
      </form>
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-3">My Expense Claims</h2>
        {items.length === 0 ? <p className="text-sm text-slate-500">No claims submitted yet.</p> : (
          <div className="space-y-2.5">
            {items.map((i) => (
              <div key={i.id} className="border border-slate-200 rounded-lg p-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{i.category} — ₹{i.amount}</p>
                  <p className="text-xs text-slate-600">{i.description}</p>
                </div>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{i.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HelpdeskWorkspace() {
  const [items, setItems] = useState<Array<{ id: string; department: string; subject: string; description: string; status: string }>>([]);
  const [department, setDepartment] = useState("IT");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  async function load() {
    const res = await fetch("/api/portal/helpdesk");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }
  useEffect(() => { load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/portal/helpdesk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ department, subject, description }),
    });
    if (res.ok) {
      setSubject("");
      setDescription("");
      load();
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="font-semibold text-slate-900">Raise Helpdesk Ticket</h2>
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="IT">IT Service Desk</option>
          <option value="HR">HR Operations</option>
          <option value="FINANCE">Payroll & Finance</option>
        </select>
        <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ticket subject" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your issue..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">Create Ticket</button>
      </form>
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-3">My Tickets</h2>
        {items.length === 0 ? <p className="text-sm text-slate-500">No tickets raised yet.</p> : (
          <div className="space-y-2.5">
            {items.map((t) => (
              <div key={t.id} className="border border-slate-200 rounded-lg p-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">[{t.department}] {t.subject}</p>
                  <p className="text-xs text-slate-600">{t.description}</p>
                </div>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">{t.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AiAssistantWorkspace() {
  const [messages, setMessages] = useState([
    { role: "bot", text: "Hi! I am your HRMS AI Assistant. Ask me about leave policy, payslips, tax declarations, or IT helpdesk." },
  ]);
  const [input, setInput] = useState("");

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const q = input.trim();
    const lower = q.toLowerCase();
    let reply = "You can manage this in the corresponding module on your Dashboard, or raise a Helpdesk ticket for personalized support.";
    if (lower.includes("leave") || lower.includes("holiday")) {
      reply = "You have 8 Casual, 6 Sick, and 12 Earned/Holiday leaves. Go to Leave Management to apply for leave or WFH.";
    } else if (lower.includes("tax") || lower.includes("payslip") || lower.includes("form 16")) {
      reply = "Payslips, Form 16, and Tax Declarations are available in Payroll & Tax. Tax proof deadline is Dec 20.";
    } else if (lower.includes("it") || lower.includes("laptop") || lower.includes("password")) {
      reply = "For laptop, software, or access issues, please raise a ticket under IT Service Desk in the Helpdesk module.";
    }
    setMessages((prev) => [...prev, { role: "user", text: q }, { role: "bot", text: reply }]);
    setInput("");
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm max-w-2xl">
      <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
        {messages.map((m, i) => (
          <div key={i} className={`p-3 rounded-lg text-sm ${m.role === "user" ? "bg-blue-600 text-white ml-10" : "bg-slate-100 text-slate-800 mr-10"}`}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask HR, IT, or Finance question..." className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Send</button>
      </form>
    </div>
  );
}

function StaticModuleWorkspace({ slug }: { slug: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <p className="text-sm text-slate-600">
        The <span className="font-semibold text-slate-900">{slug}</span> module is active for your account.
      </p>
    </div>
  );
}
