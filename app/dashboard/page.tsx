import Link from "next/link";
import { redirect } from "next/navigation";
import { getPositionConfig } from "@/lib/positions";
import { HRMS_MODULES } from "@/lib/modules";
import { getActiveSessionUser } from "@/lib/jwt";
import LogoutButton from "@/components/LogoutButton";
import ThemeToggle from "@/components/ThemeToggle";
import PendingRegistrationsBanner from "@/components/PendingRegistrationsBanner";
import AdminLeaveAndInteractBar from "@/components/AdminLeaveAndInteractBar";
import EmployeeNotificationsBar from "@/components/EmployeeNotificationsBar";
import AccountActivationManager from "@/components/AccountActivationManager";
import { isAdminReviewer } from "@/lib/account-status";

export const instant = false;

export default async function DashboardPage() {
  const user = await getActiveSessionUser();
  if (!user) {
    redirect("/login");
  }

  const posConfig = getPositionConfig(user.position);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-900 dark:text-white text-lg">
              HRMS Employee Portal
            </span>
            <span
              className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${posConfig.badgeColor}`}
            >
              {posConfig.title}
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.employeeCode} • {user.email}
              </p>
            </div>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {(user.position === "HR_ADMIN" || user.position === "SYS_ADMIN") && (
          <PendingRegistrationsBanner />
        )}
        {(user.position === "MANAGER" ||
          user.position === "HR_ADMIN" ||
          user.position === "SYS_ADMIN") && (
          <AdminLeaveAndInteractBar userPosition={user.position} />
        )}
        <EmployeeNotificationsBar />

        {/* Welcome Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors duration-300">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{posConfig.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/leave"
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 shadow-xs hover:shadow-md"
            >
              Apply Leave
            </Link>
            <Link
              href="/dashboard/attendance"
              className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Punch In / Out
            </Link>
            <Link
              href="/dashboard/ai-assistant"
              className="px-3.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Ask AI Assistant
            </Link>
          </div>
        </div>

        {/* Unified Dashboard Widgets: Announcements, Holidays, Celebrations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-colors duration-300">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Announcements & Social Feed (Vibe)
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="border-l-2 border-blue-500 pl-3">
                <p className="font-medium text-slate-900 dark:text-slate-100">Q4 Appraisal Cycle Open</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Submit self-reviews by Dec 20</p>
              </li>
              <li className="border-l-2 border-emerald-500 pl-3">
                <p className="font-medium text-slate-900 dark:text-slate-100">Tax Proof Submission</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Upload declarations in Payroll</p>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-colors duration-300">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Upcoming Holidays
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-center justify-between">
                <span className="font-medium text-slate-900 dark:text-slate-100">Christmas Day</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Dec 25</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="font-medium text-slate-900 dark:text-slate-100">New Year&apos;s Day</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Jan 01</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm transition-colors duration-300">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Birthdays & Anniversaries
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-center justify-between">
                <span className="font-medium text-slate-900 dark:text-slate-100">Aarav Sharma</span>
                <span className="text-xs bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full">
                  Birthday Today
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="font-medium text-slate-900 dark:text-slate-100">Priya Nair</span>
                <span className="text-xs bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full">
                  3rd Work Anniversary
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* All 11 Functional Modules */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
            HRMS Portal Modules
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HRMS_MODULES.map((mod) => (
              <Link
                key={mod.slug}
                href={`/dashboard/${mod.slug}`}
                className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white text-base group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {mod.name}
                    </h3>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {mod.category}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{mod.summary}</p>
                  <ul className="mt-3 space-y-1">
                    {mod.features.slice(0, 3).map((f) => (
                      <li key={f} className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-blue-500 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-5">
                  <span className="relative overflow-hidden inline-flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 dark:group-hover:bg-blue-600 dark:group-hover:text-white dark:group-hover:border-blue-500 group-hover:shadow-md group-hover:shadow-blue-500/20 transition-all duration-300">
                    <span>{mod.ctaLabel}</span>
                    <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {isAdminReviewer(user.position) && <AccountActivationManager />}
      </main>
    </div>
  );
}
