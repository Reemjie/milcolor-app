/** Radar (araignée) pour les 6 fonctions BAFA — SVG pur. */

const MAX = 4

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}

/**
 * Props:
 * - axes: [{ id, label, color, value? }] — labels des axes (+ série principale si value)
 * - series: [{ label, color, values, dashed? }] — multi-séries (évolution)
 * - compare: { values, color, label } — 2e série (compat)
 * - seriesLabel: label de la série principale (compat)
 */
export default function EvalRadar({
  axes = [],
  size = 280,
  showLegend = true,
  compare = null,
  seriesLabel = null,
  series = null,
}) {
  const n = axes.length
  if (n < 3) return null

  const pad = 36
  const cx = size / 2
  const cy = size / 2
  const R = size / 2 - pad
  const step = 360 / n
  const rings = [1, 2, 3, 4]
  const mainColor = 'var(--orange, #FF6B35)'
  const cmpColor = compare?.color || '#118AB2'

  function pointsFor(values) {
    return values
      .map((v, i) => {
        const val = v == null || Number.isNaN(v) ? 0 : Math.max(0, Math.min(MAX, v))
        const { x, y } = polar(cx, cy, (val / MAX) * R, i * step)
        return `${x},${y}`
      })
      .join(' ')
  }

  const multi = Array.isArray(series) && series.length > 0
    ? series.filter((s) => Array.isArray(s.values) && s.values.some((v) => v != null && v > 0))
    : null

  const values = axes.map((a) => a.value)
  const hasData = !multi && values.some((v) => v != null && v > 0)
  const hasCompare = !multi && Array.isArray(compare?.values) && compare.values.some((v) => v != null && v > 0)

  const drawn = multi || [
    ...(hasData ? [{ label: seriesLabel, color: mainColor, values, dashed: false, fill: true }] : []),
    ...(hasCompare ? [{ label: compare.label, color: cmpColor, values: compare.values, dashed: true, fill: true }] : []),
  ]

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width="100%"
        style={{ maxWidth: size, display: 'block' }}
        role="img"
        aria-label="Radar des 6 fonctions de l’animateur"
      >
        {rings.map((lvl) => (
          <circle
            key={lvl}
            cx={cx}
            cy={cy}
            r={(lvl / MAX) * R}
            fill="none"
            stroke="var(--border, #e5e5e5)"
            strokeWidth={lvl === MAX ? 1.5 : 1}
            strokeDasharray={lvl < MAX ? '3 4' : undefined}
          />
        ))}

        {axes.map((axe, i) => {
          const tip = polar(cx, cy, R, i * step)
          const lab = polar(cx, cy, R + 18, i * step)
          return (
            <g key={axe.id || i}>
              <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke="var(--border, #ddd)" strokeWidth={1} />
              <text
                x={lab.x}
                y={lab.y}
                textAnchor="middle"
                dominantBaseline="middle"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  fill: axe.color || 'var(--text, #333)',
                  fontFamily: 'inherit',
                }}
              >
                {axe.label}
              </text>
            </g>
          )
        })}

        {drawn.map((s, si) => (
          <g key={s.label || si}>
            <polygon
              points={pointsFor(s.values)}
              fill={s.color}
              fillOpacity={multi ? 0.08 : (s.fill ? 0.18 : 0.1)}
              stroke={s.color}
              strokeWidth={multi ? 2.2 : 2.5}
              strokeDasharray={s.dashed ? '5 4' : undefined}
              strokeLinejoin="round"
            />
            {s.values.map((v, i) => {
              if (v == null || v <= 0) return null
              const p = polar(cx, cy, (Math.min(MAX, v) / MAX) * R, i * step)
              return (
                <circle
                  key={`${si}-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={multi ? 3.5 : 4.5}
                  fill={s.color}
                  stroke="white"
                  strokeWidth={1.5}
                />
              )
            })}
          </g>
        ))}

        <circle cx={cx} cy={cy} r={3} fill="var(--text2, #999)" />
      </svg>

      {drawn.length > 0 && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
          {drawn.map((s) => (
            <div
              key={s.label}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: s.color }}
            >
              <span style={{
                width: 18,
                height: 0,
                borderTop: s.dashed ? `3px dashed ${s.color}` : `3px solid ${s.color}`,
              }} />
              {s.label}
            </div>
          ))}
        </div>
      )}

      {showLegend && !multi && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: size + 40 }}>
          {axes.map((axe, i) => {
            const cmpVal = hasCompare ? compare.values[i] : null
            return (
              <div
                key={axe.id || axe.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'white',
                  border: '1.5px solid var(--border)',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--text)',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: axe.color, flexShrink: 0 }} />
                {axe.label}
                <span style={{ color: 'var(--orange, #FF6B35)' }}>
                  {axe.value == null ? '—' : axe.value.toFixed(1)}
                </span>
                {hasCompare && (
                  <span style={{ color: cmpColor }}>
                    / {cmpVal == null ? '—' : Number(cmpVal).toFixed(1)}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}

      {showLegend && multi && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: size + 40 }}>
          {axes.map((axe, i) => (
            <div
              key={axe.id || axe.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                background: 'white',
                border: '1.5px solid var(--border)',
                borderRadius: 12,
                padding: '6px 10px',
                fontSize: '0.7rem',
                fontWeight: 700,
                minWidth: 88,
              }}
            >
              <span style={{ color: axe.color }}>{axe.label}</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {drawn.map((s) => (
                  <span key={s.label} style={{ color: s.color }}>
                    {s.values[i] == null ? '—' : Number(s.values[i]).toFixed(1)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
