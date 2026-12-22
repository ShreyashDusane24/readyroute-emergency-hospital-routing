import type {
  CaseForm,
  ConditionCategory,
  Hospital,
  MatchedHospital,
  RouteInfo,
} from './types';

export const CONDITION_LABELS: Record<ConditionCategory, string> = {
  cardiac: 'Cardiac / Chest Pain',
  stroke: 'Stroke / Neurological',
  trauma: 'Major Trauma',
  respiratory: 'Respiratory / Breathing',
  pediatric: 'Pediatric Emergency',
  obstetric: 'Obstetric / Labor',
  burn: 'Burns',
  general: 'General Medical',
};

// Capability requirements per emergency type: specialty needed, equipment needed,
// and whether pediatric or obstetric capability is required.
const REQUIREMENTS: Record<
  ConditionCategory,
  { specialties: string[]; equipment: string[]; traumaLevel?: number }
> = {
  cardiac: { specialties: ['Cardiology'], equipment: ['Cath Lab'] },
  stroke: { specialties: ['Neurology'], equipment: ['Stroke Unit'] },
  trauma: { specialties: ['Trauma Surgery'], equipment: ['Blood Bank'], traumaLevel: 1 },
  respiratory: { specialties: ['Pulmonology'], equipment: ['Ventilators'] },
  pediatric: { specialties: ['Pediatrics'], equipment: ['PICU'] },
  obstetric: { specialties: ['Obstetrics'], equipment: ['Labor & Delivery'] },
  burn: { specialties: ['Burn Care'], equipment: ['Burn Unit'] },
  general: { specialties: [], equipment: [] },
};

const CHILD_CATEGORIES = new Set<ConditionCategory>(['pediatric']);
const PREGNANT_CATEGORIES = new Set<ConditionCategory>(['obstetric']);

export function distanceKm(a: { x: number; y: number }, b: { x: number; y: number }): number {
  // 1 map unit ~ 0.55 km for this fictional city grid.
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy) * 0.55;
}

export function trafficFor(routeKm: number): RouteInfo['trafficLevel'] {
  const seed = Math.abs(Math.sin(routeKm * 12.9898) * 43758.5453) % 1;
  if (seed < 0.45) return 'light';
  if (seed < 0.8) return 'moderate';
  return 'heavy';
}

export function estimateRoute(from: { x: number; y: number }, hospital: Hospital): RouteInfo {
  const straight = distanceKm(from, { x: hospital.map_x, y: hospital.map_y });
  const roadKm = Math.round(straight * 1.3 * 10) / 10;
  const traffic = trafficFor(roadKm + hospital.map_x);
  const baseSpeed = traffic === 'light' ? 52 : traffic === 'moderate' ? 38 : 24;
  const eta = Math.max(4, Math.round((roadKm / baseSpeed) * 60));
  const notes =
    traffic === 'light'
      ? 'Clear roads — crew can hold normal speed.'
      : traffic === 'moderate'
        ? 'Moderate congestion near destination — slight delay expected.'
        : 'Heavy traffic on main route — secondary roads recommended.';
  return {
    distanceKm: roadKm,
    etaMinutes: eta,
    trafficLevel: traffic,
    notes,
    // Simple two-bend corridor between pick-up and hospital for the map overlay.
    waypoints: [
      { x: from.x, y: from.y },
      { x: (from.x + hospital.map_x) / 2 + (hospital.map_y - from.y) * 0.15, y: (from.y + hospital.map_y) / 2 + (from.x - hospital.map_x) * 0.15 },
      { x: hospital.map_x, y: hospital.map_y },
    ],
  };
}

export type ScoredHospital = {
  hospital: Hospital;
  score: number;
  distanceKm: number;
  etaMinutes: number;
  reasons: string[];
  gaps: string[];
};

export function scoreHospitals(form: CaseForm, hospitals: Hospital[]): ScoredHospital[] {
  const req = REQUIREMENTS[form.conditionCategory];
  const isChild = CHILD_CATEGORIES.has(form.conditionCategory) || form.patientAge <= 12;
  const isPregnant = PREGNANT_CATEGORIES.has(form.conditionCategory);
  const consciousness = form.vitals.consciousness;
  const systolic = Number(form.vitals.bloodPressure.split('/')[0]) || 0;
  const unstable =
    consciousness !== 'alert' ||
    Number(form.vitals.oxygenSaturation) < 92 ||
    Number(form.vitals.heartRate) > 130 ||
    (systolic > 0 && systolic < 90);

  const scored = hospitals
    .filter((h) => !h.on_diversion)
    .map((h) => {
      const reasons: string[] = [];
      const gaps: string[] = [];
      let score = 100;

      const route = estimateRoute({ x: form.locationX, y: form.locationY }, h);
      const eta = route.etaMinutes;

      // --- Capability matching (weighted) ---
      const missingSpec = req.specialties.filter(
        (s) => !h.specialties.includes(s)
      );
      const missingEquipment = req.equipment.filter((e) => !h.equipment.includes(e));

      if (missingSpec.length === 0 && req.specialties.length > 0) {
        score += 25;
        reasons.push(`Has required ${req.specialties.join(' & ')} on staff`);
      } else if (missingSpec.length > 0) {
        score -= 35;
        gaps.push(`No ${missingSpec.join(', ')} specialty`);
      }

      if (missingEquipment.length === 0 && req.equipment.length > 0) {
        score += 20;
        reasons.push(`Equipped with ${req.equipment.join(', ')}`);
      } else if (missingEquipment.length > 0) {
        score -= 30;
        gaps.push(`Missing: ${missingEquipment.join(', ')}`);
      }

      if (req.traumaLevel) {
        if (h.trauma_level !== null && h.trauma_level <= req.traumaLevel) {
          score += 15;
          reasons.push(`Level ${h.trauma_level} trauma center`);
        } else {
          score -= 25;
          gaps.push(`Not a Level ${req.traumaLevel} trauma center`);
        }
      }

      if (isChild) {
        if (h.specialties.includes('Pediatrics')) {
          score += 18;
          reasons.push('Dedicated pediatric department');
        } else {
          score -= 22;
          gaps.push('No pediatric unit for a child patient');
        }
      }

      if (isPregnant) {
        if (h.specialties.includes('Obstetrics')) {
          score += 18;
          reasons.push('Active labor & delivery unit');
        } else {
          score -= 22;
          gaps.push('No obstetric unit');
        }
      }

      if (h.on_call_specialists.length > 0) {
        const fastest = h.on_call_specialists.reduce((a, b) =>
          a.eta_minutes <= b.eta_minutes ? a : b
        );
        score += 8;
        reasons.push(
          `${fastest.specialty} specialist on-call (~${fastest.eta_minutes} min)`
        );
      }

      // --- Readiness (simulated) ---
      if (h.beds_available > 40) {
        score += 10;
        reasons.push(`${h.beds_available} beds available`);
      } else if (h.beds_available > 10) {
        score += 5;
      } else {
        score -= 12;
        gaps.push(`Very low bed capacity (${h.beds_available})`);
      }

      if (h.icu_beds_available > 5) {
        score += 8;
        reasons.push(`${h.icu_beds_available} ICU beds open`);
      } else if (h.icu_beds_available === 0) {
        score -= 10;
        gaps.push('No ICU beds currently open');
      }

      if (h.ed_wait_minutes <= 15) {
        score += 8;
        reasons.push(`Short ED wait (~${h.ed_wait_minutes} min)`);
      } else if (h.ed_wait_minutes > 35) {
        score -= 8;
        gaps.push(`Long ED wait (~${h.ed_wait_minutes} min)`);
      }

      // --- Travel time ---
      if (eta <= 10) {
        score += 14;
        reasons.push(`Fastest access (~${eta} min ETA)`);
      } else if (eta <= 18) {
        score += 8;
      } else if (eta > 28) {
        score -= 10;
        gaps.push(`Long transport time (~${eta} min)`);
      }

      if (unstable) {
        if (h.trauma_level !== null && h.trauma_level === 1) {
          score += 6;
          reasons.push('Highest-acuity center for an unstable patient');
        }
        if (h.icu_beds_available === 0) {
          score -= 8;
        }
      }

      return {
        hospital: h,
        score: Math.round(score * 10) / 10,
        distanceKm: route.distanceKm,
        etaMinutes: eta,
        reasons,
        gaps,
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored;
}

export function buildRoute(from: CaseForm, hospital: Hospital): RouteInfo {
  return estimateRoute({ x: from.locationX, y: from.locationY }, hospital);
}

// Simulates gradual drift of availability so the dashboard feels live.
export function driftAvailability(hospitals: Hospital[]): Hospital[] {
  return hospitals.map((h) => {
    if (Math.random() > 0.35) return h;
    const delta = Math.random() < 0.5 ? -1 : 1;
    const beds = Math.max(0, Math.min(h.beds_total, h.beds_available + delta * Math.ceil(Math.random() * 3)));
    const icu = Math.max(0, Math.min(20, h.icu_beds_available + (Math.random() < 0.5 ? -1 : 1)));
    const wait = Math.max(0, Math.min(90, h.ed_wait_minutes + (Math.random() < 0.5 ? -5 : 5)));
    return { ...h, beds_available: beds, icu_beds_available: icu, ed_wait_minutes: wait };
  });
}

export function matchTop3(scored: ScoredHospital[]): MatchedHospital[] {
  return scored.slice(0, 3).map((s, i) => ({
    match: {
      id: `local-${i}`,
      case_id: '',
      hospital_id: s.hospital.id,
      rank: i + 1,
      score: s.score,
      distance_km: s.distanceKm,
      eta_minutes: s.etaMinutes,
      reasons: s.reasons,
      capability_gaps: s.gaps,
      created_at: new Date().toISOString(),
    },
    hospital: s.hospital,
  }));
}
