import { AlertTriangle, Check, X } from 'lucide-react';
import type { MatchedHospital } from '@/lib/types';

type Props = {
  matches: MatchedHospital[];
  selectedId: string | null;
  onSelect: (hospitalId: string) => void;
};

export function HospitalRanking({ matches, selectedId, onSelect }: Props) {
  if (matches.length === 0) {
    return <p className="text-sm text-slate-500">No suitable hospitals found for this profile.</p>;
  }
  const maxScore = matches[0].match.score || 1;

  return (
    <ol className="space-y-3">
      {matches.map(({ match, hospital }, idx) => {
        const selected = selectedId === hospital.id;
        return (
          <li
            key={hospital.id}
            className={`rounded-xl border p-4 transition-all cursor-pointer ${
              selected
                ? 'border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-400'
                : 'border-slate-200 hover:border-sky-300 hover:bg-sky-50/40'
            }`}
            onClick={() => onSelect(hospital.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold shrink-0 ${
                    idx === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {match.rank}
                </span>
                <div>
                  <p className="font-semibold text-slate-900 leading-tight">{hospital.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {hospital.address} · Level {hospital.trauma_level ?? '—'} trauma · {hospital.phone}
                  </p>
                </div>
              </div>
              {selected && <Check className="w-5 h-5 text-emerald-600 shrink-0" />}
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-white border border-slate-100 px-2 py-1.5">
                <p className="text-[10px] uppercase text-slate-400">Match score</p>
                <p className="text-sm font-semibold text-slate-800">{match.score}</p>
              </div>
              <div className="rounded-lg bg-white border border-slate-100 px-2 py-1.5">
                <p className="text-[10px] uppercase text-slate-400">Est. ETA</p>
                <p className="text-sm font-semibold text-slate-800">{match.eta_minutes} min</p>
              </div>
              <div className="rounded-lg bg-white border border-slate-100 px-2 py-1.5">
                <p className="text-[10px] uppercase text-slate-400">Distance</p>
                <p className="text-sm font-semibold text-slate-800">{match.distance_km} km</p>
              </div>
              <div className="rounded-lg bg-white border border-slate-100 px-2 py-1.5">
                <p className="text-[10px] uppercase text-slate-400">Beds / ICU</p>
                <p className="text-sm font-semibold text-slate-800">
                  {hospital.beds_available} / {hospital.icu_beds_available}
                </p>
              </div>
            </div>

            <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${idx === 0 ? 'bg-emerald-500' : 'bg-sky-500'}`}
                style={{ width: `${Math.max(8, (match.score / maxScore) * 100)}%` }}
              />
            </div>

            <div className="mt-3 space-y-1">
              {match.reasons.slice(0, 3).map((r) => (
                <p key={r} className="flex items-start gap-1.5 text-xs text-slate-600">
                  <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" /> {r}
                </p>
              ))}
              {match.capability_gaps.map((g) => (
                <p key={g} className="flex items-start gap-1.5 text-xs text-amber-700">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" /> {g}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DeclineBanner({ note, onUseBackup }: { note: string; onUseBackup: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">
      <X className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
      <div className="flex-1">
        <p className="font-semibold text-red-800">Hospital declined the transfer (simulated)</p>
        <p className="text-sm text-red-700">{note}</p>
        <button
          onClick={onUseBackup}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors"
        >
          Route to backup hospital
        </button>
      </div>
    </div>
  );
}
