import type { Hospital, RouteInfo } from '@/lib/types';

type Props = {
  hospitals: Hospital[];
  selectedId?: string | null;
  route?: RouteInfo | null;
  incident?: { x: number; y: number; label: string } | null;
  onHover?: (id: string | null) => void;
  highlightIds?: string[];
};

export function CityMap({ hospitals, selectedId, route, incident, onHover, highlightIds = [] }: Props) {
  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50" style={{ aspectRatio: '16 / 11' }}>
      <svg viewBox="0 0 100 70" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#e2e8f0" strokeWidth="0.3" />
          </pattern>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#0ea5e9" />
          </marker>
        </defs>
        <rect width="100" height="70" fill="url(#grid)" />
        {/* fictional river */}
        <path d="M -5 55 C 20 48, 35 60, 55 52 S 85 40, 105 46" fill="none" stroke="#bae6fd" strokeWidth="3.5" opacity="0.8" />
        {/* parks */}
        <rect x="10" y="12" width="14" height="10" rx="2" fill="#dcfce7" />
        <rect x="70" y="50" width="16" height="11" rx="2" fill="#dcfce7" />
        {/* district labels */}
        <text x="17" y="9" fontSize="2.6" fill="#94a3b8">Westgate</text>
        <text x="76" y="47" fontSize="2.6" fill="#94a3b8">East Ridge</text>
        <text x="45" y="66" fontSize="2.6" fill="#94a3b8">Southport</text>
        <text x="44" y="6" fontSize="2.6" fill="#94a3b8">Northfield</text>

        {route && (
          <polyline
            points={route.waypoints.map((w) => `${w.x},${w.y}`).join(' ')}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="1.4"
            strokeDasharray="4 2.5"
            markerEnd="url(#arrow)"
            strokeLinecap="round"
          />
        )}

        {hospitals.map((h) => {
          const highlighted = highlightIds.includes(h.id);
          const selected = selectedId === h.id;
          const color = h.on_diversion ? '#f87171' : selected ? '#059669' : highlighted ? '#0284c7' : '#64748b';
          return (
            <g
              key={h.id}
              onMouseEnter={() => onHover?.(h.id)}
              onMouseLeave={() => onHover?.(null)}
              className="cursor-pointer"
            >
              <circle cx={h.map_x} cy={h.map_y} r={selected || highlighted ? 3.4 : 2.6} fill={color} opacity={selected || highlighted ? 1 : 0.85} />
              {selected && <circle cx={h.map_x} cy={h.map_y} r="5.5" fill="none" stroke="#059669" strokeWidth="0.7" opacity="0.5" />}
              {(selected || highlighted) && (
                <text x={h.map_x} y={h.map_y - 4.5} fontSize="2.8" textAnchor="middle" fill="#0f172a" fontWeight="600">
                  {h.name.split(' ').slice(0, 2).join(' ')}
                </text>
              )}
            </g>
          );
        })}

        {incident && (
          <>
            <circle cx={incident.x} cy={incident.y} r="3.2" fill="#ef4444" />
            <circle cx={incident.x} cy={incident.y} r="5.5" fill="none" stroke="#ef4444" strokeWidth="0.8" opacity="0.45">
              <animate attributeName="r" values="4;7" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;0" dur="1.6s" repeatCount="indefinite" />
            </circle>
            <text x={incident.x} y={incident.y - 5.5} fontSize="2.8" textAnchor="middle" fill="#b91c1c" fontWeight="600">
              Scene
            </text>
          </>
        )}
      </svg>
      <div className="absolute bottom-2 left-2 flex gap-3 text-[11px] text-slate-500 bg-white/85 rounded px-2 py-1">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500 inline-block" /> Facility</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-600 inline-block" /> Highlighted</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" /> Selected</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Scene</span>
      </div>
      <span className="absolute top-2 right-2 text-[10px] uppercase tracking-wide text-slate-400 bg-white/80 rounded px-1.5">
        Simulated map — not a real GPS view
      </span>
    </div>
  );
}
