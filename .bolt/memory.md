# Project memory

## Product intent & audience

- **ReadyRoute**: AI-powered emergency hospital recommendation prototype for ambulance crews.
- Core flow: emergency registration → AI hospital matching → top-3 ranked recommendations → ambulance routing → advance hospital notification (with accept/decline) → automatic backup hospital selection → family tracking via shareable link.
- Secondary screen: hospital availability board (beds, ICU, ER waits, specialties, on-call doctors).
- Prototype uses simulated hospitals, availability, doctors, and routes; all simulated data must be clearly labeled, never presented as verified live data.
- System is decision support only: must never delay dispatch or override medical professionals; human-in-the-loop language is present throughout the UI.

## Brand personality & voice

- Professional, calm, trustworthy healthcare tone; urgency handled with clarity, not alarm.
- copy emphasizes transparency: ranking reasons shown explicitly, capability gaps flagged rather than hidden.
- Repeated safety framing: "simulated decision support" and "never overrides medical professionals" appear as persistent banners.

## Visual design & UX direction

- Modern healthcare dashboard aesthetic; optimized for in-ambulance use (fast, simple interaction under stress).
- Two-tab structure: dispatch workflow and availability board.
- Registration form uses tappable symptom chips and structured vital-sign inputs (HR, BP, SpO2, breathing, temp, consciousness) rather than free text where possible.
- Rankings display top 3 with explicit reasons; capability gaps shown in amber as a warning tier (distinct from hard failures).
- Interactive map with hospital markers, pulsing scene marker, recommended route, distance/ETA/traffic info — labeled simulated.
- Family tracking page is a minimal sign-in-free follow-along view (destination, ETA, route map).
- Browser offline indicator when connection drops; offline support for low-network areas is a spec requirement.
- Responsive for desktop and mobile.

## Decisions, constraints & rationale

- Framework: Vite + React (per setup), JSX + Tailwind, lucide-react icons, `@/` path alias (see `.bolt/prompt` for global instructions).
- Python/FastAPI, MongoDB, Google Maps API, and Firebase from the spec cannot run in this environment; persistence uses Supabase (hospitals, cases, matches, alerts), and AI matching/routing/notifications are simulated in the browser.
- Matching engine scores hospitals on required specialists/equipment/trauma level, simulated bed/ICU availability, ER wait, and estimated drive time.
- Availability board numbers drift slowly over time to feel live while remaining simulated.
- Single-tenant prototype: no sign-in; family tracking works via unauthenticated share links.
- Case data persists across reloads via the database.

## Open questions & assumptions

- Hospital network (8 seeded hospitals) and city geography are fictional placeholders pending real data.
- Whether Supabase persists as the backend or is replaced by the spec's Python/MongoDB stack in production is undecided.
- Real Maps, WebSockets, and Firebase integrations are deferred; current traffic/notifications are simulated.
- Accept/decline responses from hospitals are timed simulations, not real hospital systems.
- Offline behavior currently limited to an indicator; full offline caching of hospital info/routes is spec'd but not yet implemented.