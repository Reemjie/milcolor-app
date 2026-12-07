import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import EvalRadar from '../components/EvalRadar'
import {
  moyennesRadar,
  moyenneGlobale,
  totalRemplis,
  axesRadarVides,
  seriesEvolution,
} from '../lib/evaluationBafa'

const MOMENTS = {
  avant: { label: 'Avant', color: '#118AB2', bg: '#E8F4FF' },
  pendant: { label: 'Pendant', color: '#FF9F43', bg: '#FFF3E0' },
  apres: { label: 'Après', color: '#06D6A0', bg: '#E0FBF1' },
}

export default function EvaluationsList() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [evals, setEvals] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchNom, setSearchNom] = useState('')
  const [searchPrenom, setSearchPrenom] = useState('')
  const [searchPin, setSearchPin] = useState('')
  const [pinError, setPinError] = useState(false)
  const [searched, setSearched] = useState(false)
  const [myEvals, setMyEvals] = useState([])
  const [radarOpen, setRadarOpen] = useState(null)
  const [evoMode, setEvoMode] = useState('auto') // 'auto' | 'dir'
  const [creating, setCreating] = useState(null)

  useEffect(() => { if (isAdmin) fetchEvals() }, [isAdmin])

  async function fetchEvals() {
    setLoading(true)
    const { data } = await supabase.from('evaluations_bafa').select('*').order('stagiaire_nom').order('created_at')
    setEvals(data || [])
    setLoading(false)
  }

  async function searchMyEvals() {
    if (!searchNom || !searchPrenom || searchPin.length < 4) return
    setLoading(true)
    setPinError(false)
    const { data } = await supabase.from('evaluations_bafa').select('*')
      .ilike('stagiaire_nom', `%${searchNom.trim()}%`)
      .ilike('stagiaire_prenom', `%${searchPrenom.trim()}%`)
      .eq('pin', searchPin.trim())
      .order('created_at')
    if (!data || data.length === 0) {
      setPinError(true)
      setLoading(false)
      return
    }
    setMyEvals(data)
    setSearched(true)
    setLoading(false)
  }

  async function deleteEval(id) {
    if (!confirm('Supprimer cette évaluation ?')) return
    await supabase.from('evaluations_bafa').delete().eq('id', id)
    fetchEvals()
  }

  async function ouvrirAvisDirecteur(stagiairePrenom, stagiaireNom, moment, existing) {
    if (existing) {
      navigate(`/evaluations-bafa/${existing.id}?vue=directeur`)
      return
    }
    const key = `${stagiairePrenom}|${stagiaireNom}|${moment}`
    setCreating(key)
    const { data, error } = await supabase.from('evaluations_bafa').insert([{
      stagiaire_prenom: stagiairePrenom,
      stagiaire_nom: stagiaireNom,
      moment,
      pin: '0000',
      scores: {},
      scores_directeur: {},
    }]).select('id').single()
    setCreating(null)
    if (error) { alert(error.message); return }
    navigate(`/evaluations-bafa/${data.id}?vue=directeur`)
  }

  const grouped = evals.reduce((acc, e) => {
    const key = `${e.stagiaire_prenom} ${e.stagiaire_nom}`
    if (!acc[key]) acc[key] = { prenom: e.stagiaire_prenom, nom: e.stagiaire_nom, list: [] }
    acc[key].list.push(e)
    return acc
  }, {})

  function avgScore(scores) {
    const m = moyenneGlobale(scores || {})
    return m == null ? null : m.toFixed(1)
  }

  function radarCompare(ev) {
    const auto = moyennesRadar(ev.scores || {})
    const dir = moyennesRadar(ev.scores_directeur || {})
    const hasAuto = totalRemplis(ev.scores || {}) > 0
    const hasDir = totalRemplis(ev.scores_directeur || {}) > 0
    if (hasDir) {
      return {
        axes: dir,
        seriesLabel: 'Directeur',
        compare: hasAuto
          ? { values: auto.map((a) => a.value), color: '#FF6B35', label: 'Auto-évaluation' }
          : null,
      }
    }
    return {
      axes: auto,
      seriesLabel: 'Auto-évaluation',
      compare: null,
    }
  }

  return (
    <div className="page-enter" style={{ padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem' }}>⭐ Évaluations BAFA</h1>
          {isAdmin && (
            <p style={{ color: 'var(--text2)', fontSize: '0.85rem', marginTop: 2 }}>
              {Object.keys(grouped).length} stagiaire{Object.keys(grouped).length > 1 ? 's' : ''}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {isAdmin && (
            <button
              className="btn"
              style={{ background: '#9B5DE5', color: 'white', border: 'none', padding: '10px 12px', fontSize: '0.8rem' }}
              onClick={() => navigate('/evaluations-bafa/nouvelle?vue=directeur')}
            >
              + Mon avis
            </button>
          )}
          <button className="btn btn-primary" onClick={() => navigate('/evaluations-bafa/nouvelle')}>+ Auto</button>
        </div>
      </div>

      {loading && <div className="spinner" />}

      {!isAdmin && !searched && (
        <div style={{ background: 'white', borderRadius: 16, padding: '24px 20px', boxShadow: 'var(--shadow)', marginBottom: 20 }}>
          <div style={{ fontSize: '2rem', textAlign: 'center', marginBottom: 12 }}>⭐</div>
          <p style={{ textAlign: 'center', fontWeight: 700, marginBottom: 4 }}>Retrouve ton évaluation</p>
          <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text2)', marginBottom: 16 }}>
            Entre ton nom et prénom pour accéder à tes auto-évaluations
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: '0.82rem' }}>Prénom</label>
              <input value={searchPrenom} onChange={e => setSearchPrenom(e.target.value)} placeholder="ex: Emma"
                style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '2px solid var(--border)', fontSize: '0.9rem', background: 'var(--bg)' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: '0.82rem' }}>Nom</label>
              <input value={searchNom} onChange={e => setSearchNom(e.target.value)} placeholder="ex: DUPONT"
                style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: '2px solid var(--border)', fontSize: '0.9rem', background: 'var(--bg)' }} />
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 700, fontSize: '0.82rem' }}>Code PIN</label>
            <input value={searchPin} onChange={e => { setSearchPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinError(false) }}
              placeholder="4 chiffres" maxLength={4} inputMode="numeric"
              style={{ width: '100%', padding: '11px 12px', borderRadius: 10, border: `2px solid ${pinError ? '#e74c3c' : 'var(--border)'}`, fontSize: '1.1rem', background: 'var(--bg)', letterSpacing: '0.3em', textAlign: 'center' }}
              onKeyDown={e => e.key === 'Enter' && searchMyEvals()} />
            {pinError && <p style={{ color: '#e74c3c', fontSize: '0.78rem', marginTop: 4 }}>⚠️ PIN incorrect ou nom introuvable</p>}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: '13px', opacity: (!searchNom || !searchPrenom || searchPin.length < 4) ? 0.6 : 1 }}
            onClick={searchMyEvals} disabled={!searchNom || !searchPrenom || searchPin.length < 4}>
            🔍 Voir mes évaluations
          </button>
        </div>
      )}

      {!isAdmin && searched && (
        <div>
          <button onClick={() => { setSearched(false); setMyEvals([]); setRadarOpen(null); setEvoMode('auto') }} style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 10, padding: '7px 14px', fontWeight: 700, fontSize: '0.82rem', color: 'var(--text2)', marginBottom: 16 }}>← Retour</button>

          {(() => {
            const byMoment = Object.fromEntries(myEvals.map((e) => [e.moment, e]))
            const evoAuto = seriesEvolution(byMoment, 'scores')
            const evoDir = seriesEvolution(byMoment, 'scores_directeur')
            if (evoAuto.length < 2 && evoDir.length < 2) return null
            const active = evoMode === 'dir' && evoDir.length >= 2
              ? 'dir'
              : (evoAuto.length >= 2 ? 'auto' : 'dir')
            return (
              <div style={{ background: 'white', border: '2px solid var(--border)', borderRadius: 16, padding: '16px 12px', marginBottom: 16 }}>
                <div style={{ fontWeight: 800, fontSize: '1rem', textAlign: 'center', marginBottom: 4 }}>📈 Mon évolution</div>
                <p style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text2)', marginBottom: 12 }}>
                  Avant → pendant → après, sur le même radar
                </p>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
                  {evoAuto.length >= 2 && (
                    <button
                      onClick={() => setEvoMode('auto')}
                      style={{
                        padding: '8px 14px', borderRadius: 10, fontWeight: 700, fontSize: '0.8rem',
                        border: `2px solid ${active === 'auto' ? 'var(--orange)' : 'var(--border)'}`,
                        background: active === 'auto' ? '#FFF3EC' : 'white',
                        color: active === 'auto' ? 'var(--orange)' : 'var(--text)',
                      }}
                    >
                      Mon auto-éval
                    </button>
                  )}
                  {evoDir.length >= 2 && (
                    <button
                      onClick={() => setEvoMode('dir')}
                      style={{
                        padding: '8px 14px', borderRadius: 10, fontWeight: 700, fontSize: '0.8rem',
                        border: `2px solid ${active === 'dir' ? '#9B5DE5' : 'var(--border)'}`,
                        background: active === 'dir' ? '#F3EDFA' : 'white',
                        color: active === 'dir' ? '#9B5DE5' : 'var(--text)',
                      }}
                    >
                      Avis directeur
                    </button>
                  )}
                </div>
                {active === 'auto' && <EvalRadar axes={axesRadarVides()} size={300} series={evoAuto} />}
                {active === 'dir' && <EvalRadar axes={axesRadarVides()} size={300} series={evoDir} />}
              </div>
            )
          })()}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {['avant', 'pendant', 'apres'].map(m => {
              const ev = myEvals.find(e => e.moment === m)
              const mom = MOMENTS[m]
              return (
                <div key={m}>
                  <div style={{ background: ev ? mom.bg : 'var(--bg)', border: `1.5px solid ${ev ? mom.color : 'var(--border)'}`, borderRadius: 14, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: ev ? mom.color : 'var(--border)', flexShrink: 0 }} />
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: ev ? mom.color : 'var(--text2)', flex: 1 }}>{mom.label}</span>
                      {ev ? (
                        <>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: mom.color }}>{avgScore(ev.scores)}/4</span>
                          <button
                            onClick={() => navigate(`/evaluations-bafa/${ev.id}`)}
                            style={{ padding: '6px 10px', borderRadius: 8, background: 'white', border: `1.5px solid ${mom.color}`, color: mom.color, fontWeight: 700, fontSize: '0.72rem' }}
                          >
                            Voir
                          </button>
                          <button
                            onClick={() => setRadarOpen(radarOpen === ev.id ? null : ev.id)}
                            style={{ padding: '6px 10px', borderRadius: 8, background: 'white', border: `1.5px solid ${mom.color}`, color: mom.color, fontWeight: 700, fontSize: '0.72rem' }}
                          >
                            Mon radar
                          </button>
                          {totalRemplis(ev.scores_directeur || {}) > 0 && (
                            <button
                              onClick={() => setRadarOpen(radarOpen === `${ev.id}-dir` ? null : `${ev.id}-dir`)}
                              style={{ padding: '6px 10px', borderRadius: 8, background: '#9B5DE5', border: 'none', color: 'white', fontWeight: 700, fontSize: '0.72rem' }}
                            >
                              Radar directeur
                            </button>
                          )}
                        </>
                      ) : (
                        <button onClick={() => navigate('/evaluations-bafa/nouvelle')} style={{ padding: '6px 12px', borderRadius: 8, background: 'var(--orange)', color: 'white', border: 'none', fontWeight: 700, fontSize: '0.75rem' }}>+ Remplir</button>
                      )}
                    </div>
                  </div>
                  {ev && radarOpen === ev.id && (
                    <div style={{ marginTop: 8, background: 'white', border: '1.5px solid var(--border)', borderRadius: 14, padding: '12px 8px' }}>
                      <EvalRadar axes={moyennesRadar(ev.scores || {})} size={260} seriesLabel="Mon auto-évaluation" />
                    </div>
                  )}
                  {ev && radarOpen === `${ev.id}-dir` && (
                    <div style={{ marginTop: 8, background: 'white', border: '1.5px solid #9B5DE5', borderRadius: 14, padding: '12px 8px' }}>
                      <p style={{ textAlign: 'center', fontSize: '0.8rem', fontWeight: 700, color: '#9B5DE5', marginBottom: 8 }}>
                        Évaluation du directeur
                      </p>
                      <EvalRadar axes={moyennesRadar(ev.scores_directeur || {})} size={260} seriesLabel="Directeur" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {isAdmin && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {evals.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text2)' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>⭐</div>
              <p style={{ fontWeight: 700 }}>Aucune évaluation</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/evaluations-bafa/nouvelle')}>+ Nouvelle évaluation</button>
            </div>
          )}
          {Object.entries(grouped).map(([stagiaire, { prenom, nom, list: evList }]) => (
            <div key={stagiaire} className="card" style={{ overflow: 'hidden' }}>
              <div style={{ background: 'var(--bg)', padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                  {stagiaire.charAt(0)}
                </div>
                <span style={{ fontWeight: 700, fontSize: '1rem', flex: 1 }}>{stagiaire}</span>
              </div>
              <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(() => {
                  const byMoment = Object.fromEntries(evList.map((e) => [e.moment, e]))
                  const evoAuto = seriesEvolution(byMoment, 'scores')
                  const evoDir = seriesEvolution(byMoment, 'scores_directeur')
                  const evoKey = `evo-${stagiaire}`
                  if (evoAuto.length < 2 && evoDir.length < 2) return null
                  const show = radarOpen === evoKey || radarOpen === `${evoKey}-dir`
                  const dirMode = radarOpen === `${evoKey}-dir` && evoDir.length >= 2
                  return (
                    <div style={{ background: 'var(--bg)', borderRadius: 12, padding: '12px 10px', border: '1.5px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: show ? 10 : 0 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', flex: 1 }}>📈 Évolution</span>
                        {evoAuto.length >= 2 && (
                          <button
                            onClick={() => setRadarOpen(radarOpen === evoKey ? null : evoKey)}
                            style={{ padding: '5px 10px', borderRadius: 8, fontWeight: 700, fontSize: '0.7rem', border: '1.5px solid var(--orange)', background: radarOpen === evoKey ? '#FFF3EC' : 'white', color: 'var(--orange)' }}
                          >
                            Auto
                          </button>
                        )}
                        {evoDir.length >= 2 && (
                          <button
                            onClick={() => setRadarOpen(radarOpen === `${evoKey}-dir` ? null : `${evoKey}-dir`)}
                            style={{ padding: '5px 10px', borderRadius: 8, fontWeight: 700, fontSize: '0.7rem', border: '1.5px solid #9B5DE5', background: radarOpen === `${evoKey}-dir` ? '#F3EDFA' : 'white', color: '#9B5DE5' }}
                          >
                            Dir.
                          </button>
                        )}
                      </div>
                      {show && (
                        <EvalRadar
                          axes={axesRadarVides()}
                          size={260}
                          series={dirMode ? evoDir : evoAuto}
                        />
                      )}
                    </div>
                  )
                })()}
                {['avant', 'pendant', 'apres'].map(m => {
                  const ev = evList.find(e => e.moment === m)
                  const mom = MOMENTS[m]
                  const hasAuto = ev && totalRemplis(ev.scores || {}) > 0
                  const hasDir = ev && totalRemplis(ev.scores_directeur || {}) > 0
                  const createKey = `${prenom}|${nom}|${m}`
                  return (
                    <div key={m}>
                      <div style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: ev ? mom.bg : 'var(--bg)',
                        border: `1.5px solid ${ev ? mom.color : 'var(--border)'}`,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: ev ? mom.color : 'var(--border)', flexShrink: 0 }} />
                          <span style={{ fontWeight: 700, fontSize: '0.85rem', color: ev ? mom.color : 'var(--text2)', flex: 1, minWidth: 70 }}>{mom.label}</span>

                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: hasAuto ? '#FF6B35' : 'var(--text2)' }}>
                            Auto {hasAuto ? `${avgScore(ev.scores)}` : '—'}
                          </span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: hasDir ? '#9B5DE5' : 'var(--text2)' }}>
                            Dir. {hasDir ? `${avgScore(ev.scores_directeur)}` : '—'}
                          </span>

                          {ev && (
                            <button
                              onClick={() => navigate(`/evaluations-bafa/${ev.id}`)}
                              style={{ background: 'white', border: `1.5px solid ${mom.color}`, color: mom.color, borderRadius: 8, padding: '4px 8px', fontWeight: 700, fontSize: '0.7rem' }}
                            >
                              Auto
                            </button>
                          )}
                          <button
                            onClick={() => ouvrirAvisDirecteur(prenom, nom, m, ev)}
                            disabled={creating === createKey}
                            style={{ background: '#9B5DE5', border: 'none', color: 'white', borderRadius: 8, padding: '4px 8px', fontWeight: 700, fontSize: '0.7rem', opacity: creating === createKey ? 0.6 : 1 }}
                          >
                            {hasDir ? 'Mon avis' : '+ Mon avis'}
                          </button>
                          {(hasAuto || hasDir) && (
                            <button
                              onClick={() => setRadarOpen(radarOpen === `${ev.id}-cmp` ? null : `${ev.id}-cmp`)}
                              style={{ background: 'white', border: '1.5px solid var(--border)', color: 'var(--text)', borderRadius: 8, padding: '4px 8px', fontWeight: 700, fontSize: '0.7rem' }}
                            >
                              Comparer
                            </button>
                          )}
                          {ev && (
                            <button onClick={() => deleteEval(ev.id)} style={{ background: 'none', border: 'none', color: 'var(--text2)', opacity: 0.4, fontSize: '0.85rem' }}>🗑</button>
                          )}
                          {!ev && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text2)' }}>Pas encore d’auto</span>
                          )}
                        </div>
                      </div>
                      {ev && radarOpen === `${ev.id}-cmp` && (
                        <div style={{ marginTop: 8, background: 'white', border: '1.5px solid var(--border)', borderRadius: 12, padding: '12px 8px' }}>
                          {(() => {
                            const rc = radarCompare(ev)
                            return <EvalRadar axes={rc.axes} size={260} compare={rc.compare} seriesLabel={rc.seriesLabel} />
                          })()}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
