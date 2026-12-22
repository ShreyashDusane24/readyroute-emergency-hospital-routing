/*
# ReadyRoute prototype schema

1. New Tables
- `hospitals` — hospital directory with SIMULATED live availability (beds, ICU, ED wait,
  on-call specialists, diversion status). All seeded rows are fictional and labeled simulated.
  Coordinates are in an abstract 0-100 map space used by the SVG map, not real GPS.
- `emergency_cases` — one row per emergency registration: patient age/sex, condition
  category, chief complaint, symptoms, vital signs, pick-up location, case status,
  currently selected hospital, and a share token for the family tracking page.
- `case_matches` — ranked hospital recommendations per case: rank, score, distance,
  ETA, human-readable reasons and any capability gaps.
- `hospital_alerts` — advance arrival notifications sent to hospitals, with the
  hospital's simulated accept/decline response and attempt number (backup rerouting).

2. Security
- RLS enabled on all four tables.
- Single-tenant prototype with NO sign-in: all policies target `anon, authenticated`
  and allow full CRUD (data is intentionally shared/demo data).
- Explicit GRANTs for anon + authenticated on all tables; service_role granted too
  (bypasses RLS but still needs grants).

3. Notes
- Every availability figure is simulated; the UI must label it as such.
- Seed data uses fixed UUIDs so the demo stays deterministic across rebuilds.
*/

CREATE TABLE IF NOT EXISTS hospitals (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  address text NOT NULL,
  phone text NOT NULL,
  map_x real NOT NULL,
  map_y real NOT NULL,
  trauma_level int,
  specialties jsonb NOT NULL DEFAULT '[]'::jsonb,
  equipment jsonb NOT NULL DEFAULT '[]'::jsonb,
  beds_total int NOT NULL DEFAULT 0,
  beds_available int NOT NULL DEFAULT 0,
  icu_beds_available int NOT NULL DEFAULT 0,
  ed_wait_minutes int NOT NULL DEFAULT 0,
  on_call_specialists jsonb NOT NULL DEFAULT '[]'::jsonb,
  on_diversion boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emergency_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_age int NOT NULL,
  patient_sex text NOT NULL,
  condition_category text NOT NULL,
  chief_complaint text NOT NULL,
  symptoms jsonb NOT NULL DEFAULT '[]'::jsonb,
  vitals jsonb NOT NULL DEFAULT '{}'::jsonb,
  location_label text NOT NULL,
  location_x real NOT NULL,
  location_y real NOT NULL,
  status text NOT NULL DEFAULT 'active',
  selected_hospital_id uuid REFERENCES hospitals(id),
  share_token uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS case_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES emergency_cases(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  rank int NOT NULL,
  score real NOT NULL,
  distance_km real NOT NULL,
  eta_minutes int NOT NULL,
  reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  capability_gaps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hospital_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES emergency_cases(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES hospitals(id),
  attempt int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending',
  response_note text,
  sent_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_cases_share_token ON emergency_cases(share_token);
CREATE INDEX IF NOT EXISTS idx_matches_case ON case_matches(case_id);
CREATE INDEX IF NOT EXISTS idx_alerts_case ON hospital_alerts(case_id);

ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospital_alerts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON hospitals TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON emergency_cases TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON case_matches TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON hospital_alerts TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "hospitals_select" ON hospitals;
CREATE POLICY "hospitals_select" ON hospitals FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "hospitals_insert" ON hospitals;
CREATE POLICY "hospitals_insert" ON hospitals FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "hospitals_update" ON hospitals;
CREATE POLICY "hospitals_update" ON hospitals FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "hospitals_delete" ON hospitals;
CREATE POLICY "hospitals_delete" ON hospitals FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "cases_select" ON emergency_cases;
CREATE POLICY "cases_select" ON emergency_cases FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "cases_insert" ON emergency_cases;
CREATE POLICY "cases_insert" ON emergency_cases FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "cases_update" ON emergency_cases;
CREATE POLICY "cases_update" ON emergency_cases FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "cases_delete" ON emergency_cases;
CREATE POLICY "cases_delete" ON emergency_cases FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "matches_select" ON case_matches;
CREATE POLICY "matches_select" ON case_matches FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "matches_insert" ON case_matches;
CREATE POLICY "matches_insert" ON case_matches FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "matches_update" ON case_matches;
CREATE POLICY "matches_update" ON case_matches FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "matches_delete" ON case_matches;
CREATE POLICY "matches_delete" ON case_matches FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "alerts_select" ON hospital_alerts;
CREATE POLICY "alerts_select" ON hospital_alerts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "alerts_insert" ON hospital_alerts;
CREATE POLICY "alerts_insert" ON hospital_alerts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "alerts_update" ON hospital_alerts;
CREATE POLICY "alerts_update" ON hospital_alerts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "alerts_delete" ON hospital_alerts;
CREATE POLICY "alerts_delete" ON hospital_alerts FOR DELETE TO anon, authenticated USING (true);

INSERT INTO hospitals (id, name, address, phone, map_x, map_y, trauma_level, specialties, equipment, beds_total, beds_available, icu_beds_available, ed_wait_minutes, on_call_specialists, on_diversion) VALUES
('11111111-1111-1111-1111-111111111101', 'Northfield General Hospital', '400 Central Ave, Northfield', '555-0101', 50, 46, 1,
 '["Emergency Medicine","Cardiology","Neurology","Trauma Surgery","General Surgery"]',
 '["Cath Lab","CT Scanner","MRI","Ventilators","Blood Bank","Stroke Unit"]',
 420, 58, 9, 25,
 '[{"specialty":"Cardiology","name":"Dr. A. Reyes","eta_minutes":15},{"specialty":"Neurology","name":"Dr. M. Osei","eta_minutes":25},{"specialty":"Trauma Surgery","name":"Dr. K. Lindqvist","eta_minutes":10}]',
 false),
('11111111-1111-1111-1111-111111111102', 'St. Amara Medical Center', '1200 Ridgeline Blvd, East Ridge', '555-0102', 74, 62, 1,
 '["Emergency Medicine","Trauma Surgery","Cardiology","Burn Care","Orthopedics"]',
 '["Burn Unit","Cath Lab","CT Scanner","Helipad","Blood Bank","Ventilators"]',
 510, 112, 14, 18,
 '[{"specialty":"Trauma Surgery","name":"Dr. P. Nadeau","eta_minutes":8},{"specialty":"Burn Care","name":"Dr. S. Iqbal","eta_minutes":12}]',
 false),
('11111111-1111-1111-1111-111111111103', 'Lakeview Children''s Hospital', '88 Harbor St, Lakeview', '555-0103', 33, 70, 2,
 '["Pediatrics","Pediatric ICU","Neonatology","Pediatric Surgery"]',
 '["PICU","NICU","CT Scanner","Ventilators"]',
 260, 74, 12, 15,
 '[{"specialty":"Pediatrics","name":"Dr. J. Haddad","eta_minutes":5},{"specialty":"Pediatric Surgery","name":"Dr. R. Kowalski","eta_minutes":20}]',
 false),
('11111111-1111-1111-1111-111111111104', 'Mercy West Community Hospital', '6 Willow Park Rd, Westgate', '555-0104', 18, 38, 3,
 '["Emergency Medicine","Family Medicine","Internal Medicine"]',
 '["CT Scanner","X-Ray","Basic Lab"]',
 180, 21, 2, 45,
 '[{"specialty":"Internal Medicine","name":"Dr. T. Berger","eta_minutes":30}]',
 false),
('11111111-1111-1111-1111-111111111105', 'Riverside Stroke & Neuro Institute', '2100 Riverbend Dr, Southport', '555-0105', 62, 18, 2,
 '["Neurology","Neurosurgery","Stroke Care","Emergency Medicine"]',
 '["Stroke Unit","CT Scanner","MRI","Neuro ICU","Interventional Neuroradiology"]',
 300, 66, 11, 12,
 '[{"specialty":"Neurology","name":"Dr. L. Fontaine","eta_minutes":7},{"specialty":"Neurosurgery","name":"Dr. C. Adeyemi","eta_minutes":18}]',
 false),
('11111111-1111-1111-1111-111111111106', 'Harbor Maternity & Women''s Center', '45 Pier Ln, Bayside', '555-0106', 40, 25, 3,
 '["Obstetrics","Neonatology","Gynecology"]',
 '["Labor & Delivery","NICU","Level II Nursery"]',
 150, 38, 4, 8,
 '[{"specialty":"Obstetrics","name":"Dr. N. Villanueva","eta_minutes":6},{"specialty":"Neonatology","name":"Dr. E. Brandt","eta_minutes":10}]',
 false),
('11111111-1111-1111-1111-111111111107', 'Unity Heart & Vascular Center', '700 Summit Ave, Midtown', '555-0107', 58, 55, 2,
 '["Cardiology","Cardiac Surgery","Emergency Medicine"]',
 '["Cath Lab (x3)","Cardiac ICU","CT Scanner","ECMO","Blood Bank"]',
 340, 47, 8, 20,
 '[{"specialty":"Cardiology","name":"Dr. F. Marchetti","eta_minutes":10},{"specialty":"Cardiac Surgery","name":"Dr. H. Zhao","eta_minutes":22}]',
 false),
('11111111-1111-1111-1111-111111111108', 'Cedar Valley Regional Hospital', '9 Forest Gate Ct, Cedar Valley', '555-0108', 85, 30, 2,
 '["Emergency Medicine","General Surgery","Pulmonology","Infectious Disease"]',
 '["CT Scanner","ICU","Ventilators (x14)","Isolation Ward","Blood Bank"]',
 380, 83, 13, 22,
 '[{"specialty":"Pulmonology","name":"Dr. G. Santos","eta_minutes":14},{"specialty":"Infectious Disease","name":"Dr. B. Okonkwo","eta_minutes":25}]',
 false);
