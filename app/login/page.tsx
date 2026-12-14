"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { POSITIONS, PositionCode } from "@/lib/positions";

type AuthTab = "signin" | "register" | "otp";

const QUICK_DEMO_ROLES: Array<{
  label: string;
  code: PositionCode;
  email: string;
}> = [
  { label: "Employee", code: "EMPLOYEE", email: "employee@company.com" },
  { label: "Manager", code: "MANAGER", email: "manager@company.com" },
  { label: "HR Admin", code: "HR_ADMIN", email: "hr@company.com" },
  { label: "Finance", code: "FINANCE", email: "finance@company.com" },
  { label: "Sys Admin", code: "SYS_ADMIN", email: "sysadmin@company.com" },
];

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AuthTab>("signin");
  const [selectedPosition, setSelectedPosition] = useState<PositionCode>("EMPLOYEE");

  // Sign In state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register state (role fixed to EMPLOYEE)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDepartment, setRegDepartment] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // OTP verification state
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [accountStatusInfo, setAccountStatusInfo] = useState<{
    status: string;
    label: string;
    description?: string;
    reason?: string | null;
  } | null>(null);

  const activeConfig = POSITIONS.find((p) => p.code === selectedPosition) ?? POSITIONS[0];

  function triggerToastAndRedirect(message: string, redirectTo: string) {
    setToast(message);
    setTimeout(() => {
      setToast(null);
      router.push(redirectTo);
      router.refresh();
    }, 1500);
  }

  function handleQuickFill(role: (typeof QUICK_DEMO_ROLES)[number]) {
    setActiveTab("signin");
    setSelectedPosition(role.code);
    setIdentifier(role.email);
    setPassword("demo123");
    setError("");
    setStatusMsg("");
    setForgotNotice(false);
    setAccountStatusInfo(null);
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setForgotNotice(false);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          position: selectedPosition,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.accountStatus) {
          setAccountStatusInfo({
            status: data.accountStatus,
            label: data.statusLabel || data.accountStatus,
            description: data.error,
            reason: data.statusReason,
          });
        }
        setError(data.error || "Login failed.");
        setLoading(false);
        return;
      }

      triggerToastAndRedirect(
        `Signed in as ${activeConfig.title}. Redirecting...`,
        data.redirectTo || "/dashboard"
      );
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          department: regDepartment,
          password: regPassword,
          position: "EMPLOYEE",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }

      setAccountStatusInfo({
        status: data.accountStatus || "PENDING_EMAIL_VERIFICATION",
        label: data.statusLabel || "Pending Email Verification",
        description:
          data.message ||
          "Registration successful. Please verify your email via OTP.",
      });
      setOtpEmail(regEmail);
      setLoading(false);
      setToast("Account created! Status: Pending Email Verification.");
      setTimeout(() => setToast(null), 3000);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatusMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          position: selectedPosition,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send OTP.");
        setLoading(false);
        return;
      }

      setOtpSent(true);
      setStatusMsg(data.message || "OTP sent to your email.");
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail,
          code: otpCode,
          position: selectedPosition,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid or expired OTP.");
        setLoading(false);
        return;
      }

      if (data.accountStatus && data.accountStatus !== "ACTIVE") {
        setAccountStatusInfo({
          status: data.accountStatus,
          label: data.statusLabel || data.accountStatus,
          description: data.message,
          reason: data.statusReason,
        });
        setLoading(false);
        setToast(`Email verified! Status: ${data.statusLabel || data.accountStatus}`);
        setTimeout(() => setToast(null), 3000);
        return;
      }

      triggerToastAndRedirect(
        `OTP verified! Signed in as ${activeConfig.title}.`,
        data.redirectTo || "/dashboard"
      );
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex flex-col items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="w-full max-w-md bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-slate-200/80 p-6 sm:p-8">
        {/* Header Section */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-md mb-3">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 21h18M5 21V7l8-4v18m6 0V11l-6-3M9 9v.01M9 12v.01M9 15v.01M9 18v.01"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Enterprise HRMS
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Employee Management &amp; Self-Service Portal
          </p>
        </div>

        {/* Login and Registration Tabs */}
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab("signin");
              setError("");
              setStatusMsg("");
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              activeTab === "signin"
                ? "bg-white text-purple-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("register");
              setError("");
              setStatusMsg("");
              setForgotNotice(false);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition-all ${
              activeTab === "register"
                ? "bg-white text-purple-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Register
          </button>
        </div>

        {/* Account Status Banner */}
        {accountStatusInfo && (
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Account Status
              </span>
              <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                {accountStatusInfo.label}
              </span>
            </div>
            {accountStatusInfo.description && (
              <p className="mt-1.5 text-xs text-slate-700">
                {accountStatusInfo.description}
              </p>
            )}
            {accountStatusInfo.reason && (
              <p className="mt-1 text-xs text-slate-600">
                <strong>Reason:</strong> {accountStatusInfo.reason}
              </p>
            )}
            {accountStatusInfo.status === "PENDING_EMAIL_VERIFICATION" && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("otp");
                  setError("");
                }}
                className="mt-2 text-xs font-semibold text-purple-700 hover:text-purple-800 underline"
              >
                Verify Email via OTP →
              </button>
            )}
          </div>
        )}

        {/* Sign In Form */}
        {activeTab === "signin" && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="work-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Work Email
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </span>
                <input
                  id="work-email"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </span>
                <input
                  id="signin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500/40 disabled:opacity-60 transition-all"
            >
              <span>{loading ? "Signing In..." : "Sign In to Portal"}</span>
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotNotice((prev) => !prev)}
                className="text-xs font-medium text-purple-700 hover:text-purple-800 hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            {forgotNotice && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Please contact your HR Administrator or System Administrator to reset your password.
              </div>
            )}
          </form>
        )}

        {/* Register Form (Employee role only, no role selector) */}
        {activeTab === "register" && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="John Doe"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Work Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-dept"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Department
              </label>
              <input
                id="reg-dept"
                type="text"
                value={regDepartment}
                onChange={(e) => setRegDepartment(e.target.value)}
                placeholder="Engineering, Operations, etc."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showRegPassword ? "text" : "password"}
                  required
                  minLength={4}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword((prev) => !prev)}
                  aria-label={showRegPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                >
                  {showRegPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-purple-500/40 disabled:opacity-60 transition-all"
            >
              <span>{loading ? "Creating Account..." : "Create Employee Account"}</span>
            </button>
          </form>
        )}

        {/* OTP Verification View (triggered after registration) */}
        {activeTab === "otp" && (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-4">
            <div>
              <label
                htmlFor="otp-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Work Email
              </label>
              <input
                id="otp-email"
                type="email"
                required
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
              />
            </div>

            {otpSent && (
              <div>
                <label
                  htmlFor="otp-code"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  6-Digit OTP Code
                </label>
                <input
                  id="otp-code"
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                />
              </div>
            )}

            {statusMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
                {statusMsg}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 transition-all"
            >
              {loading
                ? "Please wait..."
                : otpSent
                ? "Verify OTP"
                : "Send Verification OTP"}
            </button>
          </form>
        )}

        {/* Quick-Fill Demo Roles */}
        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-600 text-center mb-3">
            Quick-Fill Demo Role (Password: Password123!)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {QUICK_DEMO_ROLES.map((role) => {
              const isSelected =
                selectedPosition === role.code && identifier === role.email;
              return (
                <button
                  key={role.code}
                  type="button"
                  onClick={() => handleQuickFill(role)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-all ${
                    isSelected
                      ? "border-purple-600 bg-purple-50 text-purple-700 shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300 hover:bg-purple-50/50"
                  }`}
                >
                  {role.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
