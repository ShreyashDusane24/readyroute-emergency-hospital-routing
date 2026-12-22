import { Hospital, Activity, BedDouble, Clock } from 'lucide-react';
import type { Hospital as HospitalType } from '@/lib/types';

export function AvailabilityDashboard({ hospitals }: { hospitals: HospitalType[] }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Hospital className="w-5 h-5 text-sky-700" />
        <h2 className="text-lg font-semibold text-slate-900">Hospital availability board</h2>
      </div>
      <p className="mb-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2">
        All availability figures below are <strong>simulated demonstration data</strong> — never treat them as verified live capacity.
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {hospitals.map((h) => {
          const bedPct = h.beds_total ? Math.round((h.beds_available / h.beds_total) * 100) : 0;
          const diversion = h.on_diversion;
          return (
            <div
              key={h.id}
              className={`rounded-xl border p-4 transition-shadow hover:shadow-md ${
                diversion ? 'border-red-200 bg-red-50/40' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 leading-tight">{h.name}</p>
                  <p className="text-xs text-slate-500">{h.address}</p>
                </div>
                {diversion && (
                  <span className="shrink-0 rounded bg-red-600 text-white text-[10px] font-semibold px-1.5 py-0.5">
                    ON DIVERSION
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-1.5">
                  <BedDouble className="w-4 h-4 mx-auto text-sky-700" />
                  <p className="text-sm font-semibold text-slate-800">{h.beds_available}</p>
                  <p className="text-[10px] text-slate-400">beds open</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-1.5">
                  <Activity className="w-4 h-4 mx-auto text-rose-600" />
                  <p className="text-sm font-semibold text-slate-800">{h.icu_beds_available}</p>
                  <p className="text-[10px] text-slate-400">ICU beds</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-1.5">
                  <Clock className="w-4 h-4 mx-auto text-amber-600" />
                  <p className="text-sm font-semibold text-slate-800">{h.ed_wait_minutes}m</p>
                  <p className="text-[10px] text-slate-400">ED wait</p>
                </div>
              </div>

              <div className="mt-3">
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bedPct > 25 ? 'bg-emerald-500' : bedPct > 10 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(100, bedPct)}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">{bedPct}% of {h.beds_total} beds available</p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {h.specialties.slice(0, 4).map((s) => (
                  <span key={s} className="rounded bg-sky-50 text-sky-800 border border-sky-100 text-[10px] px-1.5 py-0.5">
                    {s}
                  </span>
                ))}
                {h.specialties.length > 4 && (
                  <span className="text-[10px] text-slate-400 self-center">+{h.specialties.length - 4} more</span>
                )}
              </div>

              {h.on_call_specialists.length > 0 && (
                <p className="mt-2 text-xs text-slate-600">
                  On-call: {h.on_call_specialists.map((s) => s.name).join(', ')}
                </p>
              )}
              <p className="mt-2 text-[10px] text-slate-400">
                Last updated {new Date(h.updated_at).toLocaleTimeString()} (simulated)
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
