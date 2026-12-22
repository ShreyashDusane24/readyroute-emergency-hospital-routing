import { useState } from 'react';
import { Siren, MapPin, User, HeartPulse } from 'lucide-react';
import type { CaseForm, ConditionCategory } from '@/lib/types';
import { CONDITION_LABELS } from '@/lib/matching';

const SYMPTOM_OPTIONS = [
  'Chest pain',
  'Shortness of breath',
  'Slurred speech',
  'Facial droop',
  'Unconsciousness',
  'Heavy bleeding',
  'Fracture / deformity',
  'Seizure',
  'Severe abdominal pain',
  'Active labor',
  'Burn injury',
  'Fever',
];

type Props = {
  onSubmit: (form: CaseForm) => void;
  submitting: boolean;
};

export function EmergencyForm({ onSubmit, submitting }: Props) {
  const [age, setAge] = useState('54');
  const [sex, setSex] = useState<CaseForm['patientSex']>('male');
  const [category, setCategory] = useState<ConditionCategory>('cardiac');
  const [complaint, setComplaint] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>(['Chest pain']);
  const [heartRate, setHeartRate] = useState('112');
  const [bp, setBp] = useState('148/95');
  const [o2, setO2] = useState('96');
  const [rr, setRr] = useState('20');
  const [temp, setTemp] = useState('36.8');
  const [consciousness, setConsciousness] = useState<CaseForm['vitals']['consciousness']>('alert');
  const [locationLabel, setLocationLabel] = useState('Riverside Bridge, Southbound Lane');
  const [mapX, setMapX] = useState('55');
  const [mapY, setMapY] = useState('60');

  const toggleSymptom = (s: string) =>
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const valid = () =>
    complaint.trim().length > 2 &&
    Number(age) > 0 &&
    Number(age) < 120 &&
    locationLabel.trim().length > 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid()) return;
    onSubmit({
      patientAge: Number(age),
      patientSex: sex,
      conditionCategory: category,
      chiefComplaint: complaint.trim(),
      symptoms,
      vitals: {
        heartRate,
        bloodPressure: bp,
        oxygenSaturation: o2,
        respiratoryRate: rr,
        temperature: temp,
        consciousness,
      },
      locationLabel: locationLabel.trim(),
      locationX: Number(mapX) || 50,
      locationY: Number(mapY) || 50,
    });
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500';
  const labelCls = 'block text-xs font-medium uppercase tracking-wide text-slate-500 mb-1';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-2 text-red-700">
        <Siren className="w-5 h-5" />
        <h2 className="text-lg font-semibold">Emergency registration</h2>
      </div>

      <section>
        <div className="flex items-center gap-1.5 mb-3 text-slate-700">
          <User className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Patient</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls} htmlFor="age">Age</label>
            <input id="age" type="number" min={0} max={119} className={inputCls} value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="sex">Sex</label>
            <select id="sex" className={inputCls} value={sex} onChange={(e) => setSex(e.target.value as CaseForm['patientSex'])}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={labelCls} htmlFor="category">Emergency type</label>
            <select id="category" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ConditionCategory)}>
              {(Object.keys(CONDITION_LABELS) as ConditionCategory[]).map((k) => (
                <option key={k} value={k}>{CONDITION_LABELS[k]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label className={labelCls} htmlFor="complaint">Chief complaint</label>
          <input
            id="complaint"
            className={inputCls}
            placeholder="e.g. Crushing chest pain radiating to left arm, started 30 min ago"
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
          />
        </div>
        <div className="mt-3">
          <span className={labelCls}>Observed symptoms</span>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_OPTIONS.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => toggleSymptom(s)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  symptoms.includes(s)
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'border-slate-300 text-slate-600 hover:border-sky-400 hover:text-sky-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center gap-1.5 mb-3 text-slate-700">
          <HeartPulse className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Vital signs</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className={labelCls} htmlFor="hr">Heart rate</label>
            <input id="hr" className={inputCls} value={heartRate} onChange={(e) => setHeartRate(e.target.value)} placeholder="bpm" />
          </div>
          <div>
            <label className={labelCls} htmlFor="bp">Blood pressure</label>
            <input id="bp" className={inputCls} value={bp} onChange={(e) => setBp(e.target.value)} placeholder="120/80" />
          </div>
          <div>
            <label className={labelCls} htmlFor="o2">SpO2 %</label>
            <input id="o2" className={inputCls} value={o2} onChange={(e) => setO2(e.target.value)} placeholder="98" />
          </div>
          <div>
            <label className={labelCls} htmlFor="rr">Resp. rate</label>
            <input id="rr" className={inputCls} value={rr} onChange={(e) => setRr(e.target.value)} placeholder="/min" />
          </div>
          <div>
            <label className={labelCls} htmlFor="temp">Temp °C</label>
            <input id="temp" className={inputCls} value={temp} onChange={(e) => setTemp(e.target.value)} placeholder="37.0" />
          </div>
        </div>
        <div className="mt-3">
          <label className={labelCls} htmlFor="avpu">Consciousness</label>
          <select id="avpu" className={inputCls} value={consciousness} onChange={(e) => setConsciousness(e.target.value as CaseForm['vitals']['consciousness'])}>
            <option value="alert">Alert</option>
            <option value="voice">Responds to voice</option>
            <option value="pain">Responds to pain</option>
            <option value="unresponsive">Unresponsive</option>
          </select>
        </div>
      </section>

      <section>
        <div className="flex items-center gap-1.5 mb-3 text-slate-700">
          <MapPin className="w-4 h-4" />
          <h3 className="text-sm font-semibold">Scene location</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <label className={labelCls} htmlFor="loc">Location description</label>
            <input id="loc" className={inputCls} value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="mx">Map X (0-100)</label>
            <input id="mx" type="number" min={0} max={100} className={inputCls} value={mapX} onChange={(e) => setMapX(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="my">Map Y (0-100)</label>
            <input id="my" type="number" min={0} max={100} className={inputCls} value={mapY} onChange={(e) => setMapY(e.target.value)} />
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Prototype uses an abstract city map instead of live GPS coordinates.
        </p>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          type="submit"
          disabled={submitting || !valid()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Siren className="w-4 h-4" />
          {submitting ? 'Finding hospitals…' : 'Find best hospitals'}
        </button>
        <p className="text-xs text-slate-500">
          Decision support only — the crew always makes the final call.
        </p>
      </div>
    </form>
  );
}
