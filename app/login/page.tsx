"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { POSITIONS, PositionCode } from "@/lib/positions";

type AuthMode = "password" | "otp" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [selectedPosition, setSelectedPosition] = useState<PositionCode>("EMPLOYEE");
  const [authMode, setAuthMode] = useState<AuthMode>("password");

  // Login state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // OTP state
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDepartment, setRegDepartment] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeConfig = POSITIONS.find((p) => p.code === selectedPosition) ?? POSITIONS[0];

  function triggerToastAndRedirect(message: string, redirectTo: string) {
    setToast(message);
    setTimeout(() => {
      setToast(null);
      router.push(redirectTo);
      router.refresh();
    }, 3000);
  }

  function handleSelectPosition(code: PositionCode) {
    setSelectedPosition(code);
    setError("");
    setStatusMsg("");
  }

  function handleFillDemo() {
    setIdentifier(activeConfig.demoEmail);
    setPassword("demo123");
    setError("");
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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
          position: selectedPosition,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }

      triggerToastAndRedirect(
        `Registered as ${activeConfig.title}! Redirecting...`,
        data.redirectTo || "/dashboard"
      );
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      {/* 3.0s Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-md w-full mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="mb-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {authMode === "register"
                  ? `Register (${activeConfig.shortTitle})`
                  : `${activeConfig.title} Login`}
              </h2>
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-full border ${activeConfig.badgeColor}`}
              >
                {activeConfig.code}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Sign in or register with your organizational position.
            </p>
          </div>

          <div className="mb-4">
            <label
              htmlFor="position"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Position
            </label>
            <select
              id="position"
              value={selectedPosition}
              onChange={(e) => handleSelectPosition(e.target.value as PositionCode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {POSITIONS.map((pos) => (
                <option key={pos.code} value={pos.code}>
                  {pos.title}
                </option>
              ))}
            </select>
          </div>

          {/* Auth Mode Toggle */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("password");
                setError("");
                setStatusMsg("");
              }}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                authMode === "password"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("otp");
                setError("");
                setStatusMsg("");
              }}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                authMode === "otp"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Email OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setError("");
                setStatusMsg("");
              }}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                authMode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Register
            </button>
          </div>

          {authMode === "password" && (
            <>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="identifier"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Email or Employee Code
                  </label>
                  <input
                    id="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={`${activeConfig.demoEmail} or ${activeConfig.demoCode}`}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setStatusMsg(
                          "Forgot your email or password? Sign in using your Work Email with a 6-digit OTP below, or contact HR with your Employee Code."
                        );
                        if (identifier.includes("@")) {
                          setOtpEmail(identifier);
                        }
                        setAuthMode("otp");
                      }}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                    >
                      Forgot Email / Password?
                    </button>
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40 disabled:opacity-60 transition-colors"
                >
                  {loading ? "Signing in..." : `Sign in as ${activeConfig.shortTitle}`}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-700">Demo Account</p>
                    <p className="text-[11px] text-slate-500">
                      {activeConfig.demoEmail} / <code className="font-mono">demo123</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Fill Demo
                  </button>
                </div>
              </div>
            </>
          )}

          {authMode === "otp" && (
            <form
              onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="otpEmail"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Work Email Address
                </label>
                <input
                  id="otpEmail"
                  type="email"
                  required
                  disabled={otpSent}
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50"
                />
              </div>

              {otpSent && (
                <div>
                  <label
                    htmlFor="otpCode"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    6-Digit OTP Code
                  </label>
                  <input
                    id="otpCode"
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm tracking-widest font-mono text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}

              {statusMsg && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700">
                  {statusMsg}
                </div>
              )}

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40 disabled:opacity-60 transition-colors"
              >
                {loading
                  ? "Please wait..."
                  : otpSent
                  ? `Verify & Sign in as ${activeConfig.shortTitle}`
                  : "Send 6-Digit OTP"}
              </button>

              {otpSent && (
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                    setStatusMsg("");
                    setError("");
                  }}
                  className="w-full text-xs text-slate-500 hover:text-slate-700 py-1"
                >
                  Change email or resend OTP
                </button>
              )}
            </form>
          )}

          {authMode === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  placeholder="e.g. Engineering, HR, Finance"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a password (min 4 chars)"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/40 disabled:opacity-60 transition-colors"
              >
                {loading ? "Creating account..." : `Register as ${activeConfig.shortTitle}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
