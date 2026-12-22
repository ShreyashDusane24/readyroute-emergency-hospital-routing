import { useEffect, useState } from 'react';
import { MapPin, Clock, Navigation, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { CityMap } from '@/components/CityMap';
import type { Hospital, RouteInfo, StoredCase } from '@/lib/types';
import { buildRoute } from '@/lib/matching';

export function TrackingPage({ token }: { token: string }) {
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'found'; c: StoredCase; h: Hospital | null }
  >({ kind: 'loading' });

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('emergency_cases')
        .select('*, selected_hospital_id')
        .eq('share_token', token)
        .maybeSingle();
      if (error || !data) {
        setState({ kind: 'error', message: 'This tracking link is not valid or has expired.' });
        return;
      }
      let hospital: Hospital | null = null;
      const caseRow = data as unknown as StoredCase;
      if (caseRow.selected_hospital_id) {
        const res = await supabase
          .from('hospitals')
          .select('*')
          .eq('id', caseRow.selected_hospital_id)
          .maybeSingle();
        hospital = (res.data as unknown as Hospital) ?? null;
      }
      setState({ kind: 'found', c: caseRow, h: hospital });
    })();
  }, [token]);

  if (state.kind === 'loading') {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  }
  if (state.kind === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 p-6 text-center">
        <ShieldAlert className="w-10 h-10 text-red-500" />
        <p className="font-semibold text-slate-800">{state.message}</p>
      </div>
    );
  }

  const { c, h } = state;
  const route: RouteInfo | null = h
    ? buildRoute(
        {
          patientAge: c.patient_age,
          patientSex: 'other',
          conditionCategory: 'general',
          chiefComplaint: c.chief_complaint,
          symptoms: c.symptoms,
          vitals: {
            heartRate: '',
            bloodPressure: '',
            oxygenSaturation: '',
            respiratoryRate: '',
            temperature: '',
            consciousness: 'alert',
          },
          locationLabel: c.location_label,
          locationX: c.location_x,
          locationY: c.location_y,
        },
        h
      )
    : null;

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">ReadyRoute family tracking (simulated)</p>
          <h1 className="text-xl font-bold text-slate-900">Patient transport status</h1>
          <div className="mt-4 space-y-2 text-sm">
            <p className="flex items-center gap-2 text-slate-700">
              <MapPin className="w-4 h-4 text-sky-600" /> Scene: {c.location_label}
            </p>
            {h ? (
              <>
                <p className="flex items-center gap-2 text-slate-700">
                  <Navigation className="w-4 h-4 text-emerald-600" /> Destination: {h.name} — {h.address}
                </p>
                {route && (
                  <p className="flex items-center gap-2 text-slate-700">
                    <Clock className="w-4 h-4 text-amber-600" /> Estimated arrival: ~{route.etaMinutes} minutes ({route.distanceKm} km, {route.trafficLevel} traffic)
                  </p>
                )}
              </>
            ) : (
              <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Destination hospital is being confirmed. Refresh this page shortly.
              </p>
            )}
          </div>
        </div>

        {h && (
          <CityMap
            hospitals={[h]}
            selectedId={h.id}
            route={route}
            incident={{ x: c.location_x, y: c.location_y, label: c.location_label }}
          />
        )}

        <p className="text-xs text-slate-400 text-center">
          ETA and hospital capacity are estimates from simulated data, not verified live information.
          For urgent updates, contact the ambulance crew directly.
        </p>
      </div>
    </div>
  );
}
