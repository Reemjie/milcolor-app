/** Radar (araignée) pour les 6 fonctions BAFA — SVG pur. */

const MAX = 4

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}

export default function EvalRadar({
  axes = [],
  size = 280,
  showLegend = true,
  compare = null, // { values, color, label }
  seriesLabel = null, // label de la série principale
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

  const values = axes.map((a) => a.value)
  const hasData = values.some((v) => v != null && v > 0)
  const hasCompare = Array.isArray(compare?.values) && compare.values.some((v) => v != null && v > 0)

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

        {hasCompare && (
          <>
            <polygon
              points={pointsFor(compare.values)}
              fill={cmpColor}
              fillOpacity={0.12}
              stroke={cmpColor}
              strokeWidth={2}
              strokeDasharray="5 4"
              strokeLinejoin="round"
            />
            {compare.values.map((v, i) => {
              if (v == null || v <= 0) return null
              const p = polar(cx, cy, (Math.min(MAX, v) / MAX) * R, i * step)
              return (
                <circle
                  key={`cmp-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={4}
                  fill={cmpColor}
                  stroke="white"
                  strokeWidth={1.5}
                />
              )
            })}
          </>
        )}

        {hasData && (
          <>
            <polygon
              points={pointsFor(values)}
              fill={mainColor}
              fillOpacity={0.22}
              stroke={mainColor}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {axes.map((axe, i) => {
              if (axe.value == null || axe.value <= 0) return null
              const p = polar(cx, cy, (Math.min(MAX, axe.value) / MAX) * R, i * step)
              return (
                <circle
                  key={`pt-${axe.id || i}`}
                  cx={p.x}
                  cy={p.y}
                  r={4.5}
                  fill={axe.color || mainColor}
                  stroke="white"
                  strokeWidth={1.5}
                />
              )
            })}
          </>
        )}

        <circle cx={cx} cy={cy} r={3} fill="var(--text2, #999)" />
      </svg>

      {(seriesLabel || hasCompare) && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
          {seriesLabel && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700 }}>
              <span style={{ width: 18, height: 3, borderRadius: 2, background: mainColor }} />
              {seriesLabel}
            </div>
          )}
          {hasCompare && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: cmpColor }}>
              <span style={{ width: 18, height: 0, borderTop: `3px dashed ${cmpColor}` }} />
              {compare.label || 'Comparaison'}
            </div>
          )}
        </div>
      )}

      {showLegend && (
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
    </div>
  )
}
