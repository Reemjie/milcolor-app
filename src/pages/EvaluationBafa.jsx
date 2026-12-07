import { useState, useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import EvalRadar from '../components/EvalRadar'
import {
  FONCTIONS,
  MOMENTS,
  SCORES,
  ALL_CRITERES,
  moyennesRadar,
  moyenneFonction,
  totalRemplis,
  priorites,
} from '../lib/evaluationBafa'

export default function EvaluationBafa() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const isEdit = !!id && id !== 'nouvelle'
  const vueDirecteur = searchParams.get('vue') === 'directeur' && isAdmin

  const [step, setStep] = useState(0)
  const [nom, setNom] = useState(searchParams.get('nom') || '')
  const [prenom, setPrenom] = useState(searchParams.get('prenom') || '')
  const [pin, setPin] = useState('')
  const [moment, setMoment] = useState(searchParams.get('moment') || 'avant')
  const [scores, setScores] = useState({})
  const [scoresDirecteur, setScoresDirecteur] = useState({})
  const [objectifsDebut, setObjectifsDebut] = useState('')
  const [pointsATravailler, setPointsATravailler] = useState('')
  const [objectifsEval, setObjectifsEval] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeFn, setActiveFn] = useState(FONCTIONS[0].id)

  const activeScores = vueDirecteur ? scoresDirecteur : scores
  const setActiveScores = vueDirecteur ? setScoresDirecteur : setScores

  useEffect(() => {
    if (isEdit) fetchEval()
    else if (vueDirecteur && (nom || prenom)) setStep(1)
  }, [id])

  useEffect(() => {
    if (searchParams.get('vue') === 'directeur' && !isAdmin) {
      navigate(isEdit ? `/evaluations-bafa/${id}` : '/evaluations-bafa', { replace: true })
    }
  }, [isAdmin, searchParams, id, isEdit, navigate])

  async function fetchEval() {
    setLoading(true)
    const { data } = await supabase.from('evaluations_bafa').select('*').eq('id', id).single()
    if (data) {
      setNom(data.stagiaire_nom)
      setPrenom(data.stagiaire_prenom)
      setMoment(data.moment)
      const sc = normalizeScores(data.scores || {})
      const scDir = normalizeScores(data.scores_directeur || {})
      setScores(sc)
      setScoresDirecteur(scDir)
      setPin(data.pin || '')
      setObjectifsDebut(data.objectifs_debut || '')
      setPointsATravailler(data.points_a_travailler || '')
      setObjectifsEval(data.objectifs_evaluation || '')
      const filledActive = totalRemplis(vueDirecteur ? scDir : sc)
      if (filledActive > 0) setStep(2)
      else if (vueDirecteur) setStep(1)
    }
    setLoading(false)
  }

  function setScore(critereId, val) {
    setActiveScores((s) => ({ ...s, [critereId]: val }))
  }

  async function save() {
    if (!nom || !prenom) return
    if (!vueDirecteur && pin.length < 4) return
    setSaving(true)

    if (vueDirecteur) {
      const payload = {
        scores_directeur: scoresDirecteur,
        updated_at: new Date().toISOString(),
      }
      if (isEdit) {
        await supabase.from('evaluations_bafa').update(payload).eq('id', id)
      } else {
        const { data, error } = await supabase.from('evaluations_bafa').insert([{
          stagiaire_nom: nom.trim().toUpperCase(),
          stagiaire_prenom: prenom.trim(),
          pin: pin.trim() || '0000',
          moment,
          scores: {},
          scores_directeur: scoresDirecteur,
          updated_at: new Date().toISOString(),
        }]).select('id').single()
        if (error) { setSaving(false); alert(error.message); return }
        setSaving(false)
        navigate(`/evaluations-bafa/${data.id}?vue=directeur`)
        return
      }
    } else {
      const payload = {
        stagiaire_nom: nom.trim().toUpperCase(),
        stagiaire_prenom: prenom.trim(),
        pin: pin.trim(),
        moment,
        scores,
        objectifs_debut: objectifsDebut,
        points_a_travailler: pointsATravailler,
        objectifs_evaluation: objectifsEval,
        updated_at: new Date().toISOString(),
      }
      if (isEdit) {
        await supabase.from('evaluations_bafa').update(payload).eq('id', id)
      } else {
        await supabase.from('evaluations_bafa').insert([payload])
      }
    }
    setSaving(false)
    navigate('/evaluations-bafa')
  }

  const fn = FONCTIONS.find((f) => f.id === activeFn) || FONCTIONS[0]
  const filled = totalRemplis(activeScores)
  const total = ALL_CRITERES.length
  const radarAxes = moyennesRadar(activeScores)
  const otherAxes = moyennesRadar(scores)
  const otherFilled = totalRemplis(scores)
  const tops = priorites(activeScores, 3)
  // Comparaison réservée à l’espace directeur
  const compare = vueDirecteur && otherFilled > 0
    ? {
        values: otherAxes.map((a) => a.value),
        color: '#FF6B35',
        label: 'Auto-évaluation',
      }
    : null

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />

  return (
    <div className="page-enter" style={{ paddingBottom: 100 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '20px 16px 0' }}>
        <button
          onClick={() => (step > 0 ? setStep(step - 1) : navigate('/evaluations-bafa'))}
          style={backBtn}
        >
          ←
        </button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '1.3rem' }}>
            {vueDirecteur ? '✦ Évaluation directeur' : '⭐ Auto-évaluation'}
          </h1>
          {nom && (
            <p style={{ color: 'var(--text2)', fontSize: '0.82rem' }}>
              {prenom} {nom} · {MOMENTS.find((m) => m.id === moment)?.label}
            </p>
          )}
        </div>
        {step === 1 && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text2)', fontWeight: 700 }}>
            {filled}/{total}
          </div>
        )}
      </div>

      {vueDirecteur && (
        <div style={{
          margin: '10px 16px 0',
          padding: '10px 14px',
          borderRadius: 12,
          background: '#F3EDFA',
          border: '1.5px solid #9B5DE5',
          fontSize: '0.82rem',
          lineHeight: 1.4,
          color: '#5B3A8C',
          fontWeight: 600,
        }}>
          Même grille que l’auto-évaluation. Note {prenom || 'le/la stagiaire'} selon ce que tu observes —
          le radar comparera les deux avis.
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, padding: '12px 16px', alignItems: 'center' }}>
        {['Infos', 'Fonctions', 'Radar'].map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, flex: i < 2 ? 1 : 'none' }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: step >= i ? (vueDirecteur ? '#9B5DE5' : 'var(--orange)') : 'var(--border)',
              color: step >= i ? 'white' : 'var(--text2)',
              fontWeight: 700, fontSize: '0.78rem', flexShrink: 0,
            }}>
              {i + 1}
            </div>
            <span style={{
              fontSize: '0.75rem', fontWeight: 700,
              color: step >= i ? (vueDirecteur ? '#9B5DE5' : 'var(--orange)') : 'var(--text2)',
            }}>
              {s}
            </span>
            {i < 2 && (
              <div style={{
                flex: 1, height: 2, borderRadius: 2,
                background: step > i ? (vueDirecteur ? '#9B5DE5' : 'var(--orange)') : 'var(--border)',
              }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ padding: '0 16px' }}>
        {step === 0 && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              <div>
                <label style={lStyle}>Prénom *</label>
                <input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Emma" style={iStyle} />
              </div>
              <div>
                <label style={lStyle}>Nom *</label>
                <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="DUPONT" style={iStyle} />
              </div>
            </div>
            {!vueDirecteur && (
              <div style={{ marginBottom: 16 }}>
                <label style={lStyle}>Code PIN *</label>
                <input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 chiffres ex: 1234"
                  maxLength={4}
                  inputMode="numeric"
                  style={{ ...iStyle, letterSpacing: '0.3em', textAlign: 'center', fontSize: '1.2rem' }}
                />
                <p style={{ fontSize: '0.75rem', color: 'var(--text2)', marginTop: 4 }}>
                  Ce code te permettra de retrouver ton évaluation plus tard
                </p>
              </div>
            )}
            <label style={lStyle}>Moment de l&apos;évaluation</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              {MOMENTS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMoment(m.id)}
                  style={{
                    padding: '14px 16px', borderRadius: 14,
                    border: `2px solid ${moment === m.id ? m.color : 'var(--border)'}`,
                    background: moment === m.id ? m.bg : 'white',
                    textAlign: 'left', fontWeight: 700, fontSize: '0.95rem',
                    color: moment === m.id ? m.color : 'var(--text)',
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}
                >
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: m.color, flexShrink: 0 }} />
                  {m.label}
                </button>
              ))}
            </div>
            <button
              className="btn btn-primary"
              style={{
                width: '100%', padding: '15px',
                opacity: !nom || !prenom || (!vueDirecteur && pin.length < 4) ? 0.6 : 1,
                background: vueDirecteur ? '#9B5DE5' : undefined,
              }}
              onClick={() => setStep(1)}
              disabled={!nom || !prenom || (!vueDirecteur && pin.length < 4)}
            >
              Suivant →
            </button>
          </div>
        )}

        {step === 1 && (
          <div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text2)', marginBottom: 12, lineHeight: 1.45 }}>
              {vueDirecteur
                ? <>Note <b>{prenom || 'le/la stagiaire'}</b> sur les 6 missions : 1 = pas du tout, 4 = oui clairement.</>
                : <>Note-toi sur les <b>6 missions</b> de l’animateur : 1 = pas du tout, 4 = oui clairement.</>}
            </p>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14, overflowX: 'auto', paddingBottom: 4 }}>
              {FONCTIONS.map((f) => {
                const nFilled = f.criteres.filter((c) => activeScores[c.id] > 0).length
                const active = activeFn === f.id
                return (
                  <button
                    key={f.id}
                    onClick={() => setActiveFn(f.id)}
                    style={{
                      flexShrink: 0,
                      padding: '8px 12px',
                      borderRadius: 14,
                      border: `2px solid ${active ? f.color : 'var(--border)'}`,
                      background: active ? f.bg : 'white',
                      color: active ? f.color : 'var(--text)',
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      maxWidth: 140,
                      textAlign: 'left',
                      lineHeight: 1.25,
                    }}
                  >
                    {f.titre}
                    <div style={{ opacity: 0.75, fontWeight: 600, marginTop: 2 }}>
                      {nFilled}/{f.criteres.length}
                    </div>
                  </button>
                )
              })}
            </div>

            <div style={{
              background: fn.bg,
              border: `2px solid ${fn.color}`,
              borderRadius: 14,
              padding: '12px 14px',
              marginBottom: 14,
            }}>
              <div style={{ fontWeight: 800, color: fn.color, fontSize: '0.95rem', marginBottom: 4 }}>{fn.titre}</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)', lineHeight: 1.4, margin: 0 }}>{fn.phrase}</p>
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
              {SCORES.map((s) => (
                <div key={s.value} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 16, height: 16, borderRadius: 4, background: s.color }} />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text2)', fontWeight: 600 }}>
                    {s.value} — {s.label}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {fn.criteres.map((critere) => {
                const score = activeScores[critere.id] || 0
                return (
                  <div
                    key={critere.id}
                    style={{
                      background: score > 0 ? fn.bg : 'white',
                      border: `1.5px solid ${score > 0 ? fn.color : 'var(--border)'}`,
                      borderRadius: 12,
                      padding: '12px 14px',
                    }}
                  >
                    <p style={{
                      fontSize: '0.85rem',
                      lineHeight: 1.4,
                      fontWeight: score > 0 ? 700 : 400,
                      margin: '0 0 10px',
                    }}>
                      {critere.label}
                    </p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {SCORES.map((s) => (
                        <button
                          key={s.value}
                          onClick={() => setScore(critere.id, s.value)}
                          style={{
                            flex: 1,
                            padding: '10px 4px',
                            borderRadius: 8,
                            border: `2px solid ${score === s.value ? s.color : 'var(--border)'}`,
                            background: score === s.value ? s.color : 'white',
                            color: score === s.value ? 'white' : 'var(--text2)',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                          }}
                          aria-label={`${s.value} — ${s.label}`}
                        >
                          {s.value}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              {FONCTIONS.map((f, idx) => {
                if (f.id !== activeFn) return null
                const prev = FONCTIONS[idx - 1]
                const next = FONCTIONS[idx + 1]
                return (
                  <div key="nav" style={{ display: 'flex', gap: 8, width: '100%' }}>
                    {prev ? (
                      <button className="btn" style={{ flex: 1, padding: '12px', background: 'white', border: '1.5px solid var(--border)' }} onClick={() => setActiveFn(prev.id)}>
                        ← {prev.court}
                      </button>
                    ) : <div style={{ flex: 1 }} />}
                    {next ? (
                      <button className="btn btn-primary" style={{ flex: 1, padding: '12px', background: vueDirecteur ? '#9B5DE5' : undefined }} onClick={() => setActiveFn(next.id)}>
                        {next.court} →
                      </button>
                    ) : (
                      <button className="btn btn-primary" style={{ flex: 1, padding: '12px', background: vueDirecteur ? '#9B5DE5' : undefined }} onClick={() => setStep(2)}>
                        Voir le radar →
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            {activeFn !== FONCTIONS[FONCTIONS.length - 1].id && (
              <button
                onClick={() => setStep(2)}
                style={{
                  width: '100%', marginTop: 8, padding: '10px',
                  background: 'transparent', border: 'none',
                  color: 'var(--text2)', fontWeight: 700, fontSize: '0.8rem',
                }}
              >
                Passer au radar ({filled}/{total} notés)
              </button>
            )}
          </div>
        )}

        {step === 2 && (
          <div>
            <div style={{
              background: 'white',
              border: '2px solid var(--border)',
              borderRadius: 16,
              padding: '16px 12px 12px',
              marginBottom: 16,
            }}>
              <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '1rem', marginBottom: 4 }}>
                {compare ? 'Comparaison des radars' : vueDirecteur ? 'Profil vu par le directeur' : 'Ton profil d’animateur'}
              </div>
              <p style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text2)', marginBottom: 8 }}>
                {filled}/{total} critères notés
                {compare ? ' · trait plein = ton avis, pointillés = l’auto' : ''}
              </p>
              <EvalRadar
                axes={radarAxes}
                size={300}
                compare={compare}
                seriesLabel={vueDirecteur ? 'Directeur' : 'Auto-évaluation'}
              />
            </div>

            {!vueDirecteur && totalRemplis(scoresDirecteur) > 0 && (
              <div style={{
                background: 'white',
                border: '2px solid #9B5DE5',
                borderRadius: 16,
                padding: '16px 12px 12px',
                marginBottom: 16,
              }}>
                <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '1rem', marginBottom: 4, color: '#9B5DE5' }}>
                  Radar du directeur
                </div>
                <p style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text2)', marginBottom: 8 }}>
                  Comment le directeur te voit sur les 6 missions
                </p>
                <EvalRadar
                  axes={moyennesRadar(scoresDirecteur)}
                  size={300}
                  seriesLabel="Directeur"
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
              {FONCTIONS.map((f) => {
                const avg = moyenneFonction(f, activeScores)
                const avgAuto = vueDirecteur ? moyenneFonction(f, scores) : null
                return (
                  <button
                    key={f.id}
                    onClick={() => { setActiveFn(f.id); setStep(1) }}
                    style={{
                      textAlign: 'left',
                      background: f.bg,
                      border: `1.5px solid ${f.color}`,
                      borderRadius: 12,
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: f.color }}>{f.titre}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: f.color, fontFamily: 'Fredoka, sans-serif' }}>
                      {avg == null ? '—' : `${avg.toFixed(1)}`}<span style={{ fontSize: '0.75rem' }}>/4</span>
                    </div>
                    {avgAuto != null && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--text2)', marginTop: 2 }}>
                        Auto : {avgAuto.toFixed(1)}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {tops.length > 0 && (
              <div style={{
                background: '#FFE8E8',
                border: '2px solid #FF6B6B',
                borderRadius: 14,
                padding: '14px 16px',
                marginBottom: 16,
              }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#CC3333', marginBottom: 10 }}>
                  🎯 À travailler en priorité
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {tops.map((c, i) => (
                    <div key={c.id} style={{ display: 'flex', gap: 10, background: 'white', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%', background: '#CC3333', color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: '0.75rem', flexShrink: 0,
                      }}>
                        {i + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: c.fonction?.color, marginBottom: 2 }}>
                          {c.fonction?.titre}
                        </div>
                        <p style={{ fontSize: '0.82rem', lineHeight: 1.35, margin: '0 0 4px' }}>{c.label}</p>
                        <span style={{ fontSize: '0.7rem', color: '#CC3333', fontWeight: 700 }}>{c.score}/4</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!vueDirecteur && (
              <>
                <label style={lStyle}>Points supplémentaires à travailler</label>
                <textarea
                  value={pointsATravailler}
                  onChange={(e) => setPointsATravailler(e.target.value)}
                  placeholder="Ajoute ici d’autres points à travailler…"
                  rows={3}
                  style={{ ...iStyle, resize: 'vertical', marginBottom: 16 }}
                />

                <label style={lStyle}>Objectifs fixés en début de stage</label>
                <textarea
                  value={objectifsDebut}
                  onChange={(e) => setObjectifsDebut(e.target.value)}
                  placeholder="Quels objectifs tu t’étais fixés au départ ?"
                  rows={3}
                  style={{ ...iStyle, resize: 'vertical', marginBottom: 16 }}
                />

                <label style={lStyle}>Évaluation des objectifs</label>
                <textarea
                  value={objectifsEval}
                  onChange={(e) => setObjectifsEval(e.target.value)}
                  placeholder="Où en es-tu par rapport à ces objectifs ?"
                  rows={3}
                  style={{ ...iStyle, resize: 'vertical', marginBottom: 20 }}
                />
              </>
            )}

            <button
              className="btn btn-primary"
              style={{
                width: '100%', padding: '15px',
                opacity: saving ? 0.6 : 1,
                background: vueDirecteur ? '#9B5DE5' : undefined,
              }}
              onClick={save}
              disabled={saving}
            >
              {saving ? '⏳ Enregistrement…' : vueDirecteur ? '💾 Enregistrer mon évaluation' : '💾 Soumettre l’évaluation'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function normalizeScores(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const byLabel = new Map(ALL_CRITERES.map((c) => [c.label, c.id]))
  const out = {}
  for (const [k, v] of Object.entries(raw)) {
    if (!v) continue
    if (ALL_CRITERES.some((c) => c.id === k)) out[k] = v
    else if (byLabel.has(k)) out[byLabel.get(k)] = v
  }
  return out
}

const backBtn = {
  width: 40, height: 40, borderRadius: 12, background: 'white',
  border: '1.5px solid var(--border)', display: 'flex',
  alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0,
}
const lStyle = { display: 'block', marginBottom: 6, fontWeight: 700, fontSize: '0.85rem' }
const iStyle = {
  width: '100%', padding: '12px 14px', borderRadius: 10,
  border: '2px solid var(--border)', fontSize: '0.9rem',
  background: 'var(--bg)', color: 'var(--text)',
}
