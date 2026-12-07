/** Auto-évaluation BAFA — 6 fonctions de l’animateur (vulgarisées). */

export const MOMENTS = [
  { id: 'avant', label: 'Avant la session', color: '#118AB2', bg: '#E8F4FF' },
  { id: 'pendant', label: 'Pendant la session', color: '#FF9F43', bg: '#FFF3E0' },
  { id: 'apres', label: 'Après la session', color: '#06D6A0', bg: '#E0FBF1' },
]

export const SCORES = [
  { value: 1, label: 'Pas du tout', color: '#e74c3c' },
  { value: 2, label: 'Un peu', color: '#FF9F43' },
  { value: 3, label: 'Plutôt oui', color: '#118AB2' },
  { value: 4, label: 'Oui, clairement', color: '#06D6A0' },
]

/**
 * Chaque fonction = axe du radar.
 * `court` = libellé radar (très court).
 * `titre` = libellé onglet.
 * `phrase` = explication simple pour l’animateur.
 */
export const FONCTIONS = [
  {
    id: 'securite',
    court: 'Sécurité',
    titre: 'La sécurité',
    phrase: 'Je veille à ce que les enfants soient bien — dans leur corps et dans leur tête.',
    color: '#E74C3C',
    bg: '#FDECEA',
    criteres: [
      { id: 'secu-1', label: 'Je repère les dangers et j’agis avant qu’il y ait un problème' },
      { id: 'secu-2', label: 'Je sais quoi faire en cas d’accident, de malaise ou de blessure' },
      { id: 'secu-3', label: 'Je fais attention au bien-être de chaque enfant (fatigue, tristesse, isolement…)' },
      { id: 'secu-4', label: 'Je sais quand et à qui parler si une situation m’inquiète' },
      { id: 'secu-5', label: 'Je fais respecter les règles de sécurité sans être brutal' },
    ],
  },
  {
    id: 'projet',
    court: 'Projet',
    titre: 'Le projet du centre',
    phrase: 'Je m’appuie sur le projet pédagogique et je respecte les règles du centre de loisirs.',
    color: '#9B5DE5',
    bg: '#F3EDFA',
    criteres: [
      { id: 'proj-1', label: 'Je connais le projet pédagogique du centre (même dans les grandes lignes)' },
      { id: 'proj-2', label: 'Je comprends ce qu’on attend de moi comme animateur' },
      { id: 'proj-3', label: 'Je respecte le cadre (nombre d’enfants, sorties, activités autorisées…)' },
      { id: 'proj-4', label: 'Mes activités vont dans le sens du projet du centre' },
      { id: 'proj-5', label: 'Je pose des questions quand je ne suis pas sûr' },
    ],
  },
  {
    id: 'quotidien',
    court: 'Quotidien',
    titre: 'Le quotidien & les activités',
    phrase: 'J’organise la vie du centre et je mène des activités avec les enfants.',
    color: '#FF9F43',
    bg: '#FFF3E0',
    criteres: [
      { id: 'quot-1', label: 'Je gère bien les moments du quotidien (accueil, repas, goûter, rangement…)' },
      { id: 'quot-2', label: 'Je prépare mes activités à l’avance (matériel, déroulé, objectif)' },
      { id: 'quot-3', label: 'Je mène une activité du début jusqu’à la fin' },
      { id: 'quot-4', label: 'Je m’adapte si ça ne se passe pas comme prévu' },
      { id: 'quot-5', label: 'Je laisse de la place aux enfants : je ne décide pas tout à leur place' },
    ],
  },
  {
    id: 'relation',
    court: 'Relation',
    titre: 'La relation',
    phrase: 'Je crée un lien de confiance avec chaque enfant et avec le groupe.',
    color: '#118AB2',
    bg: '#E8F4FF',
    criteres: [
      { id: 'rel-1', label: 'J’écoute vraiment ce que les enfants me disent' },
      { id: 'rel-2', label: 'Je parle à chaque enfant, pas seulement au groupe' },
      { id: 'rel-3', label: 'Je reste calme même quand c’est tendu' },
      { id: 'rel-4', label: 'Je respecte le rythme et la personnalité de chacun' },
      { id: 'rel-5', label: 'Je mets des limites claires, sans crier ni humilier' },
    ],
  },
  {
    id: 'projets-enfants',
    court: 'Projets enfants',
    titre: 'Les projets des enfants',
    phrase: 'J’aide les enfants à imaginer et à réaliser ce qu’ils ont envie de faire.',
    color: '#06D6A0',
    bg: '#E0FBF1',
    criteres: [
      { id: 'enf-1', label: 'Je donne la parole aux enfants pour qu’ils proposent leurs idées' },
      { id: 'enf-2', label: 'J’aide à transformer une idée en vrai projet (étapes, matériel, rôles)' },
      { id: 'enf-3', label: 'Je valorise les réussites, même les petites' },
      { id: 'enf-4', label: 'Je laisse les enfants faire par eux-mêmes quand c’est possible' },
      { id: 'enf-5', label: 'Je recadre sans casser l’envie' },
    ],
  },
  {
    id: 'equipe-familles',
    court: 'Équipe & familles',
    titre: 'L’équipe & les familles',
    phrase: 'J’accueille, je communique, et je travaille avec les familles et l’équipe.',
    color: '#FF6B35',
    bg: '#FFF3EC',
    criteres: [
      { id: 'eq-1', label: 'J’accueille les enfants et les familles avec le sourire' },
      { id: 'eq-2', label: 'Je partage les infos utiles avec l’équipe' },
      { id: 'eq-3', label: 'Je communique clairement avec les parents (sans inventer)' },
      { id: 'eq-4', label: 'Je joue le jeu en équipe (réunions, transmission, entraide)' },
      { id: 'eq-5', label: 'Je demande de l’aide quand j’en ai besoin' },
    ],
  },
]

export const ALL_CRITERES = FONCTIONS.flatMap((f) => f.criteres)

export function fonctionById(id) {
  return FONCTIONS.find((f) => f.id === id)
}

/** Moyenne 0–4 d’une fonction (ignore les critères non notés). */
export function moyenneFonction(fonction, scores = {}) {
  const vals = fonction.criteres.map((c) => scores[c.id]).filter((v) => v > 0)
  if (!vals.length) return null
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

/** Tableau des moyennes par fonction pour le radar. */
export function moyennesRadar(scores = {}) {
  return FONCTIONS.map((f) => ({
    id: f.id,
    label: f.court,
    color: f.color,
    value: moyenneFonction(f, scores),
  }))
}

export function totalRemplis(scores = {}) {
  return ALL_CRITERES.filter((c) => scores[c.id] > 0).length
}

export function moyenneGlobale(scores = {}) {
  const vals = ALL_CRITERES.map((c) => scores[c.id]).filter((v) => v > 0)
  if (!vals.length) return null
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

/** 3 critères les plus bas (parmi ceux notés). */
export function priorites(scores = {}, n = 3) {
  return ALL_CRITERES
    .filter((c) => scores[c.id] > 0)
    .sort((a, b) => scores[a.id] - scores[b.id])
    .slice(0, n)
    .map((c) => {
      const f = FONCTIONS.find((fn) => fn.criteres.some((x) => x.id === c.id))
      return { ...c, score: scores[c.id], fonction: f }
    })
}

/** Axes radar sans valeurs (pour multi-séries évolution). */
export function axesRadarVides() {
  return FONCTIONS.map((f) => ({
    id: f.id,
    label: f.court,
    color: f.color,
    value: null,
  }))
}

/**
 * Séries avant / pendant / après pour un radar d’évolution.
 * `champ` = 'scores' | 'scores_directeur'
 */
export function seriesEvolution(evalsByMoment = {}, champ = 'scores') {
  const styles = {
    avant: { dashed: false },
    pendant: { dashed: true },
    apres: { dashed: false },
  }
  return MOMENTS.map((m) => {
    const ev = evalsByMoment[m.id]
    const scores = ev?.[champ] || {}
    if (totalRemplis(scores) === 0) return null
    const axes = moyennesRadar(scores)
    return {
      label: m.label.replace(' la session', ''),
      color: m.color,
      values: axes.map((a) => a.value),
      dashed: styles[m.id]?.dashed ?? false,
    }
  }).filter(Boolean)
}
