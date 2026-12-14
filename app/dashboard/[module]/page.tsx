import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getModuleBySlug } from "@/lib/modules";
import { getPositionConfig } from "@/lib/positions";
import { getActiveSessionUser } from "@/lib/jwt";
import LogoutButton from "@/components/LogoutButton";
import ThemeToggle from "@/components/ThemeToggle";
import ModuleWorkspace from "@/components/ModuleWorkspace";
import ModuleFeaturesGrid from "@/components/ModuleFeaturesGrid";

export const instant = false;

export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const user = await getActiveSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { module: slug } = await params;
  const mod = getModuleBySlug(slug);
  if (!mod) {
    notFound();
  }

  const posConfig = getPositionConfig(user.position);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              ← Dashboard
            </Link>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <span className="font-bold text-slate-900 dark:text-white text-base">{mod.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${posConfig.badgeColor}`}
            >
              {posConfig.shortTitle}
            </span>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm transition-colors duration-300">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {mod.category}
          </span>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{mod.name}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{mod.summary}</p>
        </div>

        <ModuleWorkspace
          slug={mod.slug}
          userPosition={user.position}
          userEmail={user.email}
        />

        <ModuleFeaturesGrid
          moduleSlug={mod.slug}
          moduleName={mod.name}
          features={mod.features}
          positionTitle={posConfig.title}
          employeeCode={user.employeeCode}
        />
      </main>
    </div>
  );
}
