export type Hospital = {
  id: string;
  name: string;
  address: string;
  phone: string;
  map_x: number;
  map_y: number;
  trauma_level: number | null;
  specialties: string[];
  equipment: string[];
  beds_total: number;
  beds_available: number;
  icu_beds_available: number;
  ed_wait_minutes: number;
  on_call_specialists: OnCallSpecialist[];
  on_diversion: boolean;
  updated_at: string;
};

export type OnCallSpecialist = {
  specialty: string;
  name: string;
  eta_minutes: number;
};

export type ConditionCategory =
  | 'cardiac'
  | 'stroke'
  | 'trauma'
  | 'respiratory'
  | 'pediatric'
  | 'obstetric'
  | 'burn'
  | 'general';

export type CaseForm = {
  patientAge: number;
  patientSex: 'male' | 'female' | 'other';
  conditionCategory: ConditionCategory;
  chiefComplaint: string;
  symptoms: string[];
  vitals: {
    heartRate: string;
    bloodPressure: string;
    oxygenSaturation: string;
    respiratoryRate: string;
    temperature: string;
    consciousness: 'alert' | 'voice' | 'pain' | 'unresponsive';
  };
  locationLabel: string;
  locationX: number;
  locationY: number;
};

export type StoredCase = {
  id: string;
  patient_age: number;
  patient_sex: string;
  condition_category: string;
  chief_complaint: string;
  symptoms: string[];
  vitals: CaseForm['vitals'];
  location_label: string;
  location_x: number;
  location_y: number;
  status: string;
  selected_hospital_id: string | null;
  share_token: string;
  created_at: string;
};

export type CaseMatch = {
  id: string;
  case_id: string;
  hospital_id: string;
  rank: number;
  score: number;
  distance_km: number;
  eta_minutes: number;
  reasons: string[];
  capability_gaps: string[];
  created_at: string;
};

export type HospitalAlert = {
  id: string;
  case_id: string;
  hospital_id: string;
  attempt: number;
  status: 'pending' | 'accepted' | 'declined';
  response_note: string | null;
  sent_at: string;
  responded_at: string | null;
};

export type RouteInfo = {
  distanceKm: number;
  etaMinutes: number;
  trafficLevel: 'light' | 'moderate' | 'heavy';
  waypoints: { x: number; y: number }[];
  notes: string;
};

export type MatchedHospital = {
  match: CaseMatch;
  hospital: Hospital;
};
