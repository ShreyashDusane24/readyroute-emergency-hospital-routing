import { useCallback, useEffect, useMemo, useState } from 'react';
import { Siren, Radio, Share2, WifiOff, RefreshCw, Bell, CheckCircle2, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { CaseForm, CaseMatch, Hospital, HospitalAlert, MatchedHospital, RouteInfo, StoredCase } from '@/lib/types';
import { buildRoute, matchTop3, driftAvailability, scoreHospitals, CONDITION_LABELS } from '@/lib/matching';
import { EmergencyForm } from '@/components/EmergencyForm';
import { HospitalRanking, DeclineBanner } from '@/components/HospitalRanking';
import { AvailabilityDashboard } from '@/components/AvailabilityDashboard';
import { CityMap } from '@/components/CityMap';

type Tab = 'dispatch' | 'board';
type Phase = 'input' | 'results';

function App() {
  const [tab, setTab] = useState<Tab>('dispatch');
  const [phase, setPhase] = useState<Phase>('input');
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [form, setForm] = useState<CaseForm | null>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchedHospital[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<HospitalAlert[]>([]);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadHospitals = useCallback(async () => {
    const { data, error } = await supabase.from('hospitals').select('*');
    if (error || !data) {
      setNotice('Could not load hospital data. Offline mode with cached basics is not available yet.');
      return;
    }
    setHospitals(data as unknown as Hospital[]);
  }, []);

  useEffect(() => {
    loadHospitals();
    const t = setInterval(() => setHospitals((hs) => driftAvailability(hs)), 15000);
    return () => clearInterval(t);
  }, [loadHospitals]);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    setOffline(!navigator.onLine);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id === selectedId) ?? null,
    [hospitals, selectedId]
  );
  const route: RouteInfo | null =
    form && selectedHospital ? buildRoute(form, selectedHospital) : null;
  const currentAlert = alerts.find((a) => a.hospital_id === selectedId) ?? null;
  const shareUrl = shareToken ? `${window.location.origin}?share=${shareToken}` : null;

  const handleSubmit = async (f: CaseForm) => {
    setBusy(true);
    setNotice(null);
    setForm(f);
    const scored = scoreHospitals(f, hospitals);
    const top = matchTop3(scored);
    setMatches(top);
    setSelectedId(top[0]?.hospital.id ?? null);

    const { data: caseRow, error } = await supabase
      .from('emergency_cases')
      .insert({
        patient_age: f.patientAge,
        patient_sex: f.patientSex,
        condition_category: f.conditionCategory,
        chief_complaint: f.chiefComplaint,
        symptoms: f.symptoms,
        vitals: f.vitals,
        location_label: f.locationLabel,
        location_x: f.locationX,
        location_y: f.locationY,
        selected_hospital_id: top[0]?.hospital.id ?? null,
        status: 'matching',
      })
      .select('id, share_token')
      .maybeSingle();

    if (error || !caseRow) {
      setNotice('Could not save this case. Recommendations below are generated locally and still usable.');
    } else {
      const row = caseRow as unknown as { id: string; share_token: string };
      setCaseId(row.id);
      setShareToken(row.share_token);
      if (top.length > 0) {
        await supabase.from('case_matches').insert(
          top.map((m) => ({
            case_id: row.id,
            hospital_id: m.hospital.id,
            rank: m.match.rank,
            score: m.match.score,
            distance_km: m.match.distance_km,
            eta_minutes: m.match.eta_minutes,
            reasons: m.match.reasons,
            capability_gaps: m.match.capability_gaps,
          }))
        );
        await supabase
          .from('emergency_cases')
          .update({ selected_hospital_id: top[0].hospital.id })
          .eq('id', row.id);
        await sendAlert(row.id, top[0].hospital.id, 1);
      }
    }
    setPhase('results');
    setBusy(false);
  };

  const sendAlert = async (cId: string, hospitalId: string, attempt: number) => {
    const alert: HospitalAlert = {
      id: `local-${Date.now()}`,
      case_id: cId,
      hospital_id: hospitalId,
      attempt,
      status: 'pending',
      response_note: null,
      sent_at: new Date().toISOString(),
      responded_at: null,
    };
    setAlerts((prev) => [...prev.filter((a) => !(a.hospital_id === hospitalId && a.attempt === attempt)), alert]);
    await supabase
      .from('hospital_alerts')
      .insert({ case_id: cId, hospital_id: hospitalId, attempt, status: 'pending' });

    // Simulated hospital response after a short delay.
    setTimeout(async () => {
      const accepted = Math.random() < 0.78;
      const note = accepted
        ? 'Accepting patient. Resus bay reserved, team standing by.'
        : pickDeclineReason();
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alert.id
            ? { ...a, status: accepted ? 'accepted' : 'declined', response_note: note, responded_at: new Date().toISOString() }
            : a
        )
      );
      await supabase
        .from('hospital_alerts')
        .update({ status: accepted ? 'accepted' : 'declined', response_note: note, responded_at: new Date().toISOString() })
        .eq('case_id', cId)
        .eq('hospital_id', hospitalId)
        .eq('attempt', attempt);
    }, 2200);
  };

  const pickDeclineReason = () =>
    ['At capacity — no staffed beds available.',
      'Diverting new arrivals to nearest facility (simulated).',
      'Specialist called out — cannot take this case.'][Math.floor(Math.random() * 3)];

  const useBackup = async () => {
    const backup = matches.find((m) => m.hospital.id !== selectedId);
    if (!backup || !caseId) return;
    const prevId = selectedId;
    setSelectedId(backup.hospital.id);
    await supabase.from('emergency_cases').update({ selected_hospital_id: backup.hospital.id }).eq('id', caseId);
    if (prevId) await sendAlert(caseId, prevId, (alerts.filter((a) => a.hospital_id === prevId).length || 1) + 0);
    await sendAlert(caseId, backup.hospital.id, 2);
    setNotice(`Backup selected: ${backup.hospital.name}. Arrival alert sent (simulated).`);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-red-600 text-white">
              <Siren className="w-5 h-5" />
            </span>
            <div>
              <h1 className="font-bold leading-tight">ReadyRoute</h1>
              <p className="text-[11px] text-slate-500">Emergency hospital routing — prototype</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {offline && (
              <span className="hidden sm:flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                <WifiOff className="w-3.5 h-3.5" /> Offline — last known data shown
              </span>
            )}
            <nav className="flex rounded-lg border border-slate-200 overflow-hidden text-sm">
              <button
                className={`px-3 py-1.5 ${tab === 'dispatch' ? 'bg-sky-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setTab('dispatch')}
              >
                Dispatch
              </button>
              <button
                className={`px-3 py-1.5 ${tab === 'board' ? 'bg-sky-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setTab('board')}
              >
                Availability
              </button>
            </nav>
          </div>
        </div>
        <div className="bg-amber-50 border-t border-amber-200 px-4 py-1.5 text-center text-[11px] text-amber-800">
          Prototype with simulated availability, doctors and routes. Decision support only — never delays dispatch or overrides medical professionals.
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {notice && (
          <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 text-sky-900 text-sm px-3 py-2 flex items-start gap-2">
            <Info className="w-4 h-4 mt-0.5 shrink-0" /> {notice}
          </div>
        )}

        {tab === 'board' && <AvailabilityDashboard hospitals={hospitals} />}

        {tab === 'dispatch' && phase === 'input' && (
          <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <EmergencyForm onSubmit={handleSubmit} submitting={busy} />
          </div>
        )}

        {tab === 'dispatch' && phase === 'results' && form && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-semibold flex items-center gap-2">
                    <Radio className="w-4 h-4 text-sky-700" /> Recommended hospitals
                  </h2>
                  <button
                    className="text-xs inline-flex items-center gap-1 text-slate-500 hover:text-sky-700"
                    onClick={() => setHospitals((hs) => driftAvailability(hs))}
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh availability
                  </button>
                </div>
                <p className="text-xs text-slate-500 mb-3">
                  Patient: {form.patientAge}y {form.patientSex} · {CONDITION_LABELS[form.conditionCategory]} · {form.chiefComplaint}
                </p>
                <HospitalRanking matches={matches} selectedId={selectedId} onSelect={(id) => setSelectedId(id)} />

                {currentAlert && (
                  <div className="mt-4">
                    {currentAlert.status === 'pending' && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex items-center gap-2">
                        <Bell className="w-4 h-4 animate-pulse" /> Awaiting response from {selectedHospital?.name} (simulated)…
                      </div>
                    )}
                    {currentAlert.status === 'accepted' && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 mt-0.5" /> {selectedHospital?.name} accepted: {currentAlert.response_note}
                      </div>
                    )}
                    {currentAlert.status === 'declined' && (
                      <DeclineBanner note={currentAlert.response_note ?? 'Declined.'} onUseBackup={useBackup} />
                    )}
                  </div>
                )}
              </section>

              {shareUrl && (
                <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h2 className="font-semibold flex items-center gap-2 mb-2">
                    <Share2 className="w-4 h-4 text-sky-700" /> Share with family
                  </h2>
                  <p className="text-xs text-slate-500 mb-2">
                    Anyone with this link can follow the destination hospital and estimated arrival time.
                  </p>
                  <div className="flex gap-2">
                    <input readOnly value={shareUrl} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs bg-slate-50" />
                    <button
                      className="rounded-lg bg-sky-700 px-3 py-2 text-xs font-medium text-white hover:bg-sky-800"
                      onClick={() => navigator.clipboard?.writeText(shareUrl)}
                    >
                      Copy
                    </button>
                  </div>
                </section>
              )}

              <button
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setPhase('input');
                  setMatches([]);
                  setAlerts([]);
                  setCaseId(null);
                  setShareToken(null);
                  setSelectedId(null);
                  setForm(null);
                }}
              >
                Register a new emergency
              </button>
            </div>

            <div className="space-y-6">
              <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <CityMap
                  hospitals={hospitals}
                  selectedId={selectedId}
                  route={route}
                  incident={{ x: form.locationX, y: form.locationY, label: form.locationLabel }}
                  highlightIds={matches.map((m) => m.hospital.id)}
                />
                {route && selectedHospital && (
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                      <p className="text-[10px] uppercase text-slate-400">Route</p>
                      <p className="text-sm font-semibold">{route.distanceKm} km</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                      <p className="text-[10px] uppercase text-slate-400">Est. ETA</p>
                      <p className="text-sm font-semibold">{route.etaMinutes} min</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                      <p className="text-[10px] uppercase text-slate-400">Traffic</p>
                      <p className="text-sm font-semibold capitalize">{route.trafficLevel}</p>
                    </div>
                    <p className="col-span-3 text-xs text-slate-500 text-left">{route.notes}</p>
                  </div>
                )}
                <p className="mt-2 text-[10px] text-slate-400">
                  Map, route and traffic are simulated for the prototype.
                </p>
              </section>

              {selectedHospital && (
                <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h2 className="font-semibold mb-3">Selected destination</h2>
                  <p className="font-medium">{selectedHospital.name}</p>
                  <p className="text-xs text-slate-500">{selectedHospital.address} · {selectedHospital.phone}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {selectedHospital.equipment.map((e) => (
                      <span key={e} className="rounded bg-slate-100 border border-slate-200 text-[11px] px-2 py-0.5">
                        {e}
                      </span>
                    ))}
                  </div>
                  {selectedHospital.on_call_specialists.length > 0 && (
                    <ul className="mt-3 text-sm text-slate-700 space-y-1">
                      {selectedHospital.on_call_specialists.map((s) => (
                        <li key={s.name} className="flex items-center gap-2">
                          <span className="text-emerald-600">●</span> {s.name} — {s.specialty} (~{s.eta_minutes} min)
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-[11px] text-slate-400">
                    Specialist roster and equipment are simulated demonstration data.
                  </p>
                </section>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
