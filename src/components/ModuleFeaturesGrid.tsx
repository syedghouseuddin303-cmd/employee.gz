"use client";

import { useEffect, useState } from "react";

interface ActivityRecord {
  id: string;
  feature: string;
  details: string;
  status: string;
  createdAt: string;
}

interface ModuleFeaturesGridProps {
  moduleSlug: string;
  moduleName: string;
  features: string[];
  positionTitle: string;
  employeeCode: string;
}

export default function ModuleFeaturesGrid({
  moduleSlug,
  moduleName,
  features,
  positionTitle,
  employeeCode,
}: ModuleFeaturesGridProps) {
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);

  useEffect(() => {
    fetch(`/api/portal/activity?moduleSlug=${encodeURIComponent(moduleSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.activities) {
          setActivities(data.activities);
        }
      })
      .catch(() => {});
  }, [moduleSlug]);

  const handleOpen = (feature: string) => {
    setSelectedFeature(feature);
    setNote("");
    setError(null);
    setSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFeature || !note.trim()) return;

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/portal/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleSlug,
          moduleName,
          feature: selectedFeature,
          details: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save to database");
        return;
      }
      if (data.activity) {
        setActivities((prev) => [data.activity, ...prev]);
      }
      setSubmitted(true);
      setNote("");
    } catch {
      setError("Network error while saving to database");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {features.map((feature) => {
          const isActive = selectedFeature === feature;
          return (
            <button
              key={feature}
              type="button"
              onClick={() => handleOpen(feature)}
              className={`group text-left bg-white dark:bg-slate-900 rounded-xl border p-5 shadow-sm hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-300 flex items-center justify-between gap-4 cursor-pointer ${
                isActive
                  ? "border-blue-500 ring-2 ring-blue-500/20"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {feature}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Enabled for {positionTitle} ({employeeCode})
                </p>
              </div>
              <span className="shrink-0 w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white transition-all duration-300">
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-0.5">
                  →
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {selectedFeature && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-blue-200 dark:border-blue-800 p-6 shadow-md transition-all duration-300">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {moduleName}
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {selectedFeature}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Active for {positionTitle} ({employeeCode})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFeature(null)}
              className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {submitted && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
              Saved <span className="font-semibold">{selectedFeature}</span> to MongoDB for {employeeCode}.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Details / Notes
              </label>
              <input
                type="text"
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Enter details for ${selectedFeature.toLowerCase()}...`}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                {saving ? "Saving..." : "Submit Request"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activities.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Saved {moduleName} Activity
          </h3>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {activities.map((item) => (
              <li key={item.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{item.feature}</p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">{item.details}</p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
