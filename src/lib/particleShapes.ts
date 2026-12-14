// Bibliothèque de silhouettes holographiques 3D, détecteur d'humeur & échantillonneur d'images en nuage de points
// 100 % local, zéro latence, zéro dépendance externe.

import { PersonalityPresetId } from '@/types/companion';

export type ParticleMood = 'jarvis' | 'affection' | 'joy' | 'calm' | 'intense';

export interface MoodPalette {
  id: ParticleMood;
  label: string;
  // Couleurs normalisées RGB [0..1] pour shaders WebGL
  primary: [number, number, number];
  secondary: [number, number, number];
  core: [number, number, number];
}

export const MOOD_PALETTES: Record<ParticleMood, MoodPalette> = {
  // Bleu électrique cosmique JARVIS (frames principales de la vidéo de référence)
  jarvis: {
    id: 'jarvis',
    label: 'JARVIS',
    primary: [0.14, 0.56, 1.0],
    secondary: [0.24, 0.34, 0.96],
    core: [0.64, 0.91, 1.0],
  },
  // Magenta / Rose néon + Violet cosmique (frame émotion de la vidéo de référence)
  affection: {
    id: 'affection',
    label: 'Émotion',
    primary: [0.98, 0.22, 0.58],
    secondary: [0.46, 0.30, 0.98],
    core: [1.0, 0.72, 0.90],
  },
  // Cyan lumineux + Or solaire (joie, idée, créativité)
  joy: {
    id: 'joy',
    label: 'Créatif',
    primary: [0.10, 0.84, 0.98],
    secondary: [1.0, 0.72, 0.22],
    core: [1.0, 0.95, 0.76],
  },
  // Indigo profond + Émeraude boréale (calme, réflexion, nature)
  calm: {
    id: 'calm',
    label: 'Serein',
    primary: [0.12, 0.82, 0.68],
    secondary: [0.28, 0.42, 0.95],
    core: [0.74, 1.0, 0.94],
  },
  // Ambre électrique + Corail incandescent (énergie, urgence, motivation)
  intense: {
    id: 'intense',
    label: 'Intense',
    primary: [1.0, 0.48, 0.16],
    secondary: [0.96, 0.18, 0.40],
    core: [1.0, 0.86, 0.68],
  },
};

export function getBaseMoodForPreset(presetId?: PersonalityPresetId): ParticleMood {
  switch (presetId) {
    case 'robot_feminin':
      return 'jarvis';
    case 'bienveillant':
      return 'jarvis';
    case 'complice':
      return 'affection';
    case 'coach':
      return 'intense';
    case 'philosophe':
      return 'calm';
    default:
      return 'jarvis';
  }
}

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const MOOD_RULES: Array<{ mood: ParticleMood; regex: RegExp }> = [
  {
    mood: 'affection',
    regex:
      /\b(amour|aimer|adore|coeur|tendre|doux|douce|merci beaucoup|emouvant|emotion|bisou|touchant|magique|magnifique|sublime|poesie|reve|passion|triste|desole|courage|soutien)\b/,
  },
  {
    mood: 'intense',
    regex:
      /\b(urgent|urgence|alerte|danger|attention|feu|explosion|combat|guerre|colere|enerve|stress|fonce|objectif|victoire|puissance|rapide|vitesse|eclair|incroyable|boom|fort)\b/,
  },
  {
    mood: 'joy',
    regex:
      /\b(super|genial|bravo|excellent|heureux|heureuse|joie|rire|drole|humour|blague|fete|soleil|idee|creatif|creativite|lumiere|reussi|top|parfait|yay|sourire)\b/,
  },
  {
    mood: 'calm',
    regex:
      /\b(calme|zen|paix|repos|dormir|nuit|lune|ocean|mer|foret|arbre|nature|montagne|silence|meditation|philosophie|reflechir|sagesse|doucement|tranquille|etoile|cosmos)\b/,
  },
  {
    mood: 'jarvis',
    regex:
      /\b(ia|jarvis|code|programme|systeme|serveur|ordinateur|mac|iphone|technologie|algorithme|reseau|science|calcul|donnees|analyse|futur|robot|cyber)\b/,
  },
];

/**
 * Détecte l'humeur dominante d'un extrait de transcription en français/anglais.
 */
export function detectMoodFromText(text: string): ParticleMood | null {
  if (!text || text.trim().length < 3) return null;
  const norm = normalizeText(text);
  for (const rule of MOOD_RULES) {
    if (rule.regex.test(norm)) {
      return rule.mood;
    }
  }
  return null;
}

export type ShapeId =
  | 'heart'
  | 'planet'
  | 'galaxy'
  | 'dna'
  | 'brain'
  | 'diamond'
  | 'rocket'
  | 'sun'
  | 'moon'
  | 'star'
  | 'music'
  | 'flame'
  | 'wave'
  | 'tree'
  | 'mountain'
  | 'eye'
  | 'clock'
  | 'book'
  | 'code'
  | 'lightning'
  | 'bird'
  | 'car'
  | 'plane'
  | 'house'
  | 'coffee'
  | 'cat'
  | 'fox'
  | 'compass'
  | 'mic'
  | 'shield'
  | 'crown'
  | 'smile'
  | 'cloud'
  | 'question'
  | 'lightbulb'
  | 'atom';

export interface KeywordShapeMatch {
  id: ShapeId;
  label: string;
  suggestedMood?: ParticleMood;
}

const KEYWORD_SHAPES: Array<{
  id: ShapeId;
  label: string;
  suggestedMood?: ParticleMood;
  regex: RegExp;
}> = [
  { id: 'heart', label: 'Cœur', suggestedMood: 'affection', regex: /\b(coeur|amour|aimer|amoureux|love|heart|romantique|passion)\b/ },
  { id: 'planet', label: 'Planète', suggestedMood: 'jarvis', regex: /\b(terre|planete|monde|globe|saturne|mars|jupiter|orbite|world|earth)\b/ },
  { id: 'galaxy', label: 'Galaxie', suggestedMood: 'calm', regex: /\b(galaxie|univers|cosmos|nebuleuse|voie lactee|espace|space|galaxy)\b/ },
  { id: 'rocket', label: 'Fusée', suggestedMood: 'intense', regex: /\b(fusee|vaisseau|decollage|astronaute|rocket|lancement|spatia\w*)\b/ },
  { id: 'dna', label: 'ADN', suggestedMood: 'jarvis', regex: /\b(adn|genetique|biologie|cellule|vie|science|dna|genome|molecule)\b/ },
  { id: 'atom', label: 'Atome', suggestedMood: 'jarvis', regex: /\b(atome|quantique|physique|nucleaire|energie|particule|quantum|atom)\b/ },
  { id: 'brain', label: 'Cerveau', suggestedMood: 'jarvis', regex: /\b(cerveau|penser|pensee|intelligence|memoire|neurone|mental|esprit|brain|mind)\b/ },
  { id: 'lightbulb', label: 'Idée', suggestedMood: 'joy', regex: /\b(idee|idees|invention|eureka|creatif|creativite|imagination|inspiration|concept|ampoule)\b/ },
  { id: 'sun', label: 'Soleil', suggestedMood: 'joy', regex: /\b(soleil|ete|chaleur|lumiere|rayon|matin|ensoleille|sun|sunny)\b/ },
  { id: 'moon', label: 'Lune', suggestedMood: 'calm', regex: /\b(lune|nuit|soir|minuit|sommeil|dormir|reve|reves|moon|night)\b/ },
  { id: 'star', label: 'Étoile', suggestedMood: 'joy', regex: /\b(etoile|etoiles|briller|constellation|star|stars|voeu)\b/ },
  { id: 'music', label: 'Musique', suggestedMood: 'affection', regex: /\b(musique|chanson|melodie|note|piano|guitare|concert|ecouter|rythme|audio|son|music|song)\b/ },
  { id: 'flame', label: 'Flamme', suggestedMood: 'intense', regex: /\b(feu|flamme|bruler|chaud|incendie|volcan|fire|flame|braise)\b/ },
  { id: 'wave', label: 'Océan', suggestedMood: 'calm', regex: /\b(mer|ocean|vague|vagues|plage|eau|riviere|nage|surf|wave|sea|water)\b/ },
  { id: 'cloud', label: 'Nuage', suggestedMood: 'calm', regex: /\b(nuage|pluie|meteo|ciel|orage|temps qu'il fait|cloud|rain|weather)\b/ },
  { id: 'tree', label: 'Nature', suggestedMood: 'calm', regex: /\b(arbre|foret|nature|plante|fleur|jardin|feuille|ecologie|bois|tree|forest)\b/ },
  { id: 'mountain', label: 'Montagne', suggestedMood: 'calm', regex: /\b(montagne|sommet|alpes|escalade|randonnee|pic|colline|mountain|summit)\b/ },
  { id: 'eye', label: 'Vision', suggestedMood: 'jarvis', regex: /\b(oeil|yeux|voir|regarde|regarder|ecran|vision|observer|image|photo|visuel|screen|look)\b/ },
  { id: 'clock', label: 'Temps', suggestedMood: 'jarvis', regex: /\b(temps|heure|horloge|montre|minute|seconde|calendrier|rendez-vous|demain|passe|futur|time|clock)\b/ },
  { id: 'book', label: 'Livre', suggestedMood: 'calm', regex: /\b(livre|roman|histoire|lire|lecture|chapitre|epub|pdf|page|bibliotheque|book|story)\b/ },
  { id: 'code', label: 'Code', suggestedMood: 'jarvis', regex: /\b(code|coder|programme|developp\w*|javascript|python|react|bug|terminal|ordinateur|mac|logiciel|api)\b/ },
  { id: 'lightning', label: 'Éclair', suggestedMood: 'intense', regex: /\b(eclair|foudre|electrique|rapide|vitesse|flash|latence|instantane|turbo|boost|lightning)\b/ },
  { id: 'bird', label: 'Oiseau', suggestedMood: 'calm', regex: /\b(oiseau|voler|ailes|liberte|aigle|colombe|bird|fly|freedom)\b/ },
  { id: 'plane', label: 'Avion', suggestedMood: 'jarvis', regex: /\b(avion|vol|aeroport|voyage|voyager|vacances|destination|plane|flight|travel)\b/ },
  { id: 'car', label: 'Route', suggestedMood: 'intense', regex: /\b(voiture|auto|conduire|route|moteur|autoroute|garage|car|drive)\b/ },
  { id: 'house', label: 'Maison', suggestedMood: 'calm', regex: /\b(maison|appartement|chez moi|foyer|famille|chambre|cuisine|home|house)\b/ },
  { id: 'coffee', label: 'Café', suggestedMood: 'joy', regex: /\b(cafe|the|boire|pause|matin|tasse|espresso|petit dejeuner|coffee|tea)\b/ },
  { id: 'cat', label: 'Chat', suggestedMood: 'affection', regex: /\b(chat|chaton|felin|chien|chiot|animal|animaux|cat|dog)\b/ },
  { id: 'fox', label: 'Renard', suggestedMood: 'joy', regex: /\b(renard|leo|compagnon|fox|nova)\b/ },
  { id: 'diamond', label: 'Diamant', suggestedMood: 'jarvis', regex: /\b(diamant|cristal|precieux|luxe|bijou|pierre|tresor|diamond|crystal)\b/ },
  { id: 'compass', label: 'Boussole', suggestedMood: 'jarvis', regex: /\b(boussole|direction|nord|sud|carte|chemin|explorer|aventure|guide|compass)\b/ },
  { id: 'mic', label: 'Voix', suggestedMood: 'jarvis', regex: /\b(micro|voix|parler|appel|podcast|radio|vocal|voice|call)\b/ },
  { id: 'shield', label: 'Bouclier', suggestedMood: 'jarvis', regex: /\b(bouclier|securite|proteger|protection|prive|chiffre|defense|echo|shield|security)\b/ },
  { id: 'crown', label: 'Couronne', suggestedMood: 'joy', regex: /\b(roi|reine|couronne|champion|meilleur|victoire|succes|gagner|crown|king)\b/ },
  { id: 'smile', label: 'Sourire', suggestedMood: 'joy', regex: /\b(sourire|content|heureux|blague|mdr|haha|lol|rigoler|smile|happy)\b/ },
  { id: 'question', label: 'Mystère', suggestedMood: 'jarvis', regex: /\b(mystere|enigme|pourquoi|question|secret|inconnu|curieux|mystery)\b/ },
];

/**
 * Analyse la partie la plus récente d'une transcription pour repérer un mot-clé visuel.
 */
export function detectShapeKeyword(text: string): KeywordShapeMatch | null {
  if (!text || text.trim().length < 2) return null;
  // Analyser surtout la fin du texte (les ~140 derniers caractères) pour réagir au mot qui vient d'être dit
  const tail = normalizeText(text.slice(-140));
  let bestMatch: { shape: (typeof KEYWORD_SHAPES)[number]; index: number } | null = null;

  for (const shape of KEYWORD_SHAPES) {
    const m = tail.match(shape.regex);
    if (m && typeof m.index === 'number') {
      // Préférer le mot-clé le plus récemment prononcé (index le plus grand dans tail)
      if (!bestMatch || m.index > bestMatch.index) {
        bestMatch = { shape, index: m.index };
      }
    }
  }

  if (!bestMatch) return null;
  return {
    id: bestMatch.shape.id,
    label: bestMatch.shape.label,
    suggestedMood: bestMatch.shape.suggestedMood,
  };
}

// Cache mémoire des nuages de points générés pour des transitions à 0 ms
const shapePointCache = new Map<string, Float32Array>();

/**
 * Génère un nuage de points 3D (Float32Array de longueur count * 3, coordonnées normalisées [-1..1])
 * pour une forme donnée de la bibliothèque.
 */
export function generateShapePoints(shapeId: ShapeId, count: number): Float32Array {
  const cacheKey = `${shapeId}_${count}`;
  const cached = shapePointCache.get(cacheKey);
  if (cached) return cached;

  let out: Float32Array;
  switch (shapeId) {
    case 'heart':
      out = build3DHeart(count);
      break;
    case 'planet':
      out = build3DPlanet(count);
      break;
    case 'galaxy':
      out = build3DGalaxy(count);
      break;
    case 'dna':
      out = build3DDna(count);
      break;
    case 'atom':
      out = build3DAtom(count);
      break;
    case 'diamond':
      out = build3DDiamond(count);
      break;
    case 'wave':
      out = build3DWave(count);
      break;
    case 'brain':
      out = build3DBrain(count);
      break;
    default:
      out = buildVectorSilhouettePoints(shapeId, count);
      break;
  }

  shapePointCache.set(cacheKey, out);
  return out;
}

function build3DHeart(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const shell = Math.pow(Math.random(), 0.25); // Concentration sur le contour lumineux + volume interne léger
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const thickness = (1 - Math.abs(shell - 0.85)) * 4.5;
    const z = (Math.random() - 0.5) * thickness;

    pts[i * 3] = (x / 18) * shell;
    pts[i * 3 + 1] = ((y + 1.5) / 18) * shell;
    pts[i * 3 + 2] = z / 18;
  }
  return pts;
}

function build3DPlanet(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  const sphereCount = Math.floor(count * 0.58);
  const tilt = 0.42;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    if (i < sphereCount) {
      // Sphère planétaire par distribution Fibonacci + légère brume
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const r = 0.56 + (Math.random() - 0.5) * 0.03;
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi);
      z = r * Math.sin(phi) * Math.sin(theta);
    } else {
      // Anneaux de Saturne inclinés
      const angle = Math.random() * Math.PI * 2;
      const r = 0.78 + Math.random() * 0.42;
      const rx = r * Math.cos(angle);
      const ry = (Math.random() - 0.5) * 0.03;
      const rz = r * Math.sin(angle);
      x = rx;
      y = ry * cosT - rz * sinT;
      z = ry * sinT + rz * cosT;
    }
    pts[i * 3] = x;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = z;
  }
  return pts;
}

function build3DGalaxy(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  const arms = 3;
  for (let i = 0; i < count; i++) {
    const arm = i % arms;
    const r = Math.pow(Math.random(), 0.72) * 1.05;
    const spin = r * 4.4 + (arm / arms) * Math.PI * 2;
    const spread = (0.06 + r * 0.16) * (Math.random() - 0.5);
    const x = Math.cos(spin) * r + spread;
    const z = Math.sin(spin) * r + (Math.random() - 0.5) * 0.12;
    const y = (Math.random() - 0.5) * (0.28 * Math.exp(-r * 2.2) + 0.04);
    // Légère inclinaison pour un bel angle de caméra
    pts[i * 3] = x;
    pts[i * 3 + 1] = y * 0.8 + z * 0.48;
    pts[i * 3 + 2] = z * 0.8 - y * 0.48;
  }
  return pts;
}

function build3DDna(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const ratio = i / count;
    const t = (ratio - 0.5) * Math.PI * 4.2;
    const y = (ratio - 0.5) * 1.85;
    const mode = i % 10;

    if (mode < 4) {
      // Brin 1
      pts[i * 3] = Math.cos(t) * 0.42 + (Math.random() - 0.5) * 0.04;
      pts[i * 3 + 1] = y;
      pts[i * 3 + 2] = Math.sin(t) * 0.42 + (Math.random() - 0.5) * 0.04;
    } else if (mode < 8) {
      // Brin 2 opposé
      pts[i * 3] = Math.cos(t + Math.PI) * 0.42 + (Math.random() - 0.5) * 0.04;
      pts[i * 3 + 1] = y;
      pts[i * 3 + 2] = Math.sin(t + Math.PI) * 0.42 + (Math.random() - 0.5) * 0.04;
    } else {
      // Barreaux horizontaux reliant les deux hélices
      const rungT = Math.round(t / 0.55) * 0.55;
      const rungY = (rungT / (Math.PI * 4.2)) * 1.85;
      const lerp = Math.random() * 2 - 1;
      pts[i * 3] = Math.cos(rungT) * 0.42 * lerp;
      pts[i * 3 + 1] = rungY;
      pts[i * 3 + 2] = Math.sin(rungT) * 0.42 * lerp;
    }
  }
  return pts;
}

function build3DAtom(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  const coreCount = Math.floor(count * 0.24);
  for (let i = 0; i < count; i++) {
    if (i < coreCount) {
      const r = Math.pow(Math.random(), 0.5) * 0.22;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pts[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pts[i * 3 + 1] = r * Math.cos(phi);
      pts[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    } else {
      // 3 anneaux orbitaux inclinés à 60°
      const ringIdx = i % 3;
      const angle = Math.random() * Math.PI * 2;
      const rx = 0.92 * Math.cos(angle);
      const ry = 0.36 * Math.sin(angle);
      const rz = (Math.random() - 0.5) * 0.05;
      const rot = (ringIdx * Math.PI) / 3;
      pts[i * 3] = rx * Math.cos(rot) - ry * Math.sin(rot);
      pts[i * 3 + 1] = rx * Math.sin(rot) + ry * Math.cos(rot);
      pts[i * 3 + 2] = rz + Math.sin(angle) * 0.25 * (ringIdx - 1);
    }
  }
  return pts;
}

function build3DDiamond(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  const edges: Array<[[number, number, number], [number, number, number]]> = [];
  const crownY = 0.42;
  const girdleY = 0.14;
  const tipY = -0.88;
  const sides = 8;

  for (let s = 0; s < sides; s++) {
    const a1 = (s / sides) * Math.PI * 2;
    const a2 = ((s + 1) / sides) * Math.PI * 2;
    const c1: [number, number, number] = [0.52 * Math.cos(a1), crownY, 0.52 * Math.sin(a1)];
    const c2: [number, number, number] = [0.52 * Math.cos(a2), crownY, 0.52 * Math.sin(a2)];
    const g1: [number, number, number] = [0.85 * Math.cos(a1), girdleY, 0.85 * Math.sin(a1)];
    const g2: [number, number, number] = [0.85 * Math.cos(a2), girdleY, 0.85 * Math.sin(a2)];
    const tip: [number, number, number] = [0, tipY, 0];

    edges.push([c1, c2], [g1, g2], [c1, g1], [g1, tip]);
  }

  for (let i = 0; i < count; i++) {
    const [p0, p1] = edges[i % edges.length];
    const t = Math.random();
    const jitter = 0.025;
    pts[i * 3] = p0[0] + (p1[0] - p0[0]) * t + (Math.random() - 0.5) * jitter;
    pts[i * 3 + 1] = p0[1] + (p1[1] - p0[1]) * t + (Math.random() - 0.5) * jitter;
    pts[i * 3 + 2] = p0[2] + (p1[2] - p0[2]) * t + (Math.random() - 0.5) * jitter;
  }
  return pts;
}

function build3DWave(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const v = Math.random() * 2 - 1;
    const y = Math.sin(u * 4.2 + v * 1.4) * 0.28 + Math.cos(u * 2.1 - v * 2.3) * 0.16;
    pts[i * 3] = u * 1.05;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = v * 0.65;
  }
  return pts;
}

function build3DBrain(count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(2 * Math.random() - 1);
    const fold = 1 + 0.11 * Math.sin(u * 5) * Math.sin(v * 6);
    const r = (0.48 + (Math.random() - 0.5) * 0.06) * fold;
    const x = side * (0.28 + Math.abs(r * Math.sin(v) * Math.cos(u)) * 0.85);
    const y = r * Math.cos(v) * 0.88 + 0.04;
    const z = r * Math.sin(v) * Math.sin(u) * 1.15;
    pts[i * 3] = x;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = z;
  }
  return pts;
}

/**
 * Dessine une silhouette vectorielle propre sur un canvas 160x160 hors-écran
 * et extrait un nuage de points 3D organique avec profondeur douce.
 */
function buildVectorSilhouettePoints(shapeId: ShapeId, count: number): Float32Array {
  const pts = new Float32Array(count * 3);
  if (typeof document === 'undefined') {
    return build3DPlanet(count);
  }

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return build3DPlanet(count);

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.translate(size / 2, size / 2);

  switch (shapeId) {
    case 'rocket': {
      ctx.rotate(-0.45);
      // Corps fusée
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.quadraticCurveTo(26, -24, 22, 26);
      ctx.lineTo(-22, 26);
      ctx.quadraticCurveTo(-26, -24, 0, -56);
      ctx.stroke();
      // Hublot
      ctx.beginPath();
      ctx.arc(0, -10, 9, 0, Math.PI * 2);
      ctx.stroke();
      // Ailerons
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.lineTo(-42, 34);
      ctx.lineTo(-18, 28);
      ctx.moveTo(22, 6);
      ctx.lineTo(42, 34);
      ctx.lineTo(18, 28);
      ctx.stroke();
      // Flamme
      ctx.beginPath();
      ctx.moveTo(-10, 32);
      ctx.lineTo(0, 56);
      ctx.lineTo(10, 32);
      ctx.stroke();
      break;
    }
    case 'sun': {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 36, Math.sin(a) * 36);
        ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58);
        ctx.stroke();
      }
      break;
    }
    case 'moon': {
      ctx.beginPath();
      ctx.arc(-4, 0, 48, 0.55, Math.PI * 2 - 0.55);
      ctx.quadraticCurveTo(-18, 0, 37, 25);
      ctx.stroke();
      // Petite étoile compagne
      ctx.beginPath();
      ctx.moveTo(30, -34);
      ctx.lineTo(30, -14);
      ctx.moveTo(20, -24);
      ctx.lineTo(40, -24);
      ctx.stroke();
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? 56 : 24;
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'music': {
      // Double croche lumineuse
      ctx.beginPath();
      ctx.arc(-28, 32, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, 22, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-15, 32);
      ctx.lineTo(-15, -38);
      ctx.lineTo(37, -48);
      ctx.lineTo(37, 22);
      ctx.moveTo(-15, -22);
      ctx.lineTo(37, -32);
      ctx.stroke();
      break;
    }
    case 'flame': {
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.bezierCurveTo(38, -22, 46, 26, 0, 52);
      ctx.bezierCurveTo(-46, 26, -38, -16, -6, -36);
      ctx.quadraticCurveTo(-12, -16, 0, -56);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(18, 18, 0, 38);
      ctx.quadraticCurveTo(-18, 18, 0, -10);
      ctx.stroke();
      break;
    }
    case 'tree': {
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.lineTo(0, -10);
      ctx.moveTo(0, 14);
      ctx.lineTo(-22, -6);
      ctx.moveTo(0, 4);
      ctx.lineTo(24, -14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -24, 30, 0, Math.PI * 2);
      ctx.arc(-26, -4, 22, 0, Math.PI * 2);
      ctx.arc(26, -4, 22, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'mountain': {
      ctx.beginPath();
      ctx.moveTo(-62, 40);
      ctx.lineTo(-16, -38);
      ctx.lineTo(14, 16);
      ctx.lineTo(34, -22);
      ctx.lineTo(64, 40);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-28, -16);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-4, -18);
      ctx.stroke();
      break;
    }
    case 'eye': {
      ctx.beginPath();
      ctx.moveTo(-60, 0);
      ctx.quadraticCurveTo(0, -48, 60, 0);
      ctx.quadraticCurveTo(0, 48, -60, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'clock': {
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -32);
      ctx.moveTo(0, 0);
      ctx.lineTo(26, 12);
      ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 42, Math.sin(a) * 42);
        ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
        ctx.stroke();
      }
      break;
    }
    case 'book': {
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.quadraticCurveTo(-30, -44, -56, -30);
      ctx.lineTo(-56, 36);
      ctx.quadraticCurveTo(-30, 22, 0, 36);
      ctx.quadraticCurveTo(30, 22, 56, 36);
      ctx.lineTo(56, -30);
      ctx.quadraticCurveTo(30, -44, 0, -32);
      ctx.moveTo(0, -32);
      ctx.lineTo(0, 36);
      ctx.stroke();
      break;
    }
    case 'code': {
      // </>
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-26, -30);
      ctx.lineTo(-56, 0);
      ctx.lineTo(-26, 30);
      ctx.moveTo(26, -30);
      ctx.lineTo(56, 0);
      ctx.lineTo(26, 30);
      ctx.moveTo(12, -38);
      ctx.lineTo(-12, 38);
      ctx.stroke();
      break;
    }
    case 'lightning': {
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(14, -56);
      ctx.lineTo(-26, 4);
      ctx.lineTo(4, 4);
      ctx.lineTo(-14, 56);
      ctx.lineTo(30, -8);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'bird': {
      ctx.beginPath();
      ctx.moveTo(-58, 12);
      ctx.quadraticCurveTo(-24, -44, 0, 2);
      ctx.quadraticCurveTo(26, -44, 58, 12);
      ctx.moveTo(-36, 22);
      ctx.quadraticCurveTo(0, -6, 36, 22);
      ctx.stroke();
      break;
    }
    case 'plane': {
      ctx.rotate(-0.4);
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(10, -14);
      ctx.lineTo(56, 10);
      ctx.lineTo(56, 20);
      ctx.lineTo(10, 8);
      ctx.lineTo(8, 36);
      ctx.lineTo(24, 48);
      ctx.lineTo(24, 54);
      ctx.lineTo(0, 46);
      ctx.lineTo(-24, 54);
      ctx.lineTo(-24, 48);
      ctx.lineTo(-8, 36);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-56, 20);
      ctx.lineTo(-56, 10);
      ctx.lineTo(-10, -14);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'car': {
      ctx.beginPath();
      ctx.moveTo(-54, 18);
      ctx.lineTo(-54, 0);
      ctx.lineTo(-34, -22);
      ctx.lineTo(22, -22);
      ctx.lineTo(44, 0);
      ctx.lineTo(56, 4);
      ctx.lineTo(56, 18);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-30, 22, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(32, 22, 12, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'house': {
      ctx.beginPath();
      ctx.moveTo(-54, -4);
      ctx.lineTo(0, -50);
      ctx.lineTo(54, -4);
      ctx.moveTo(-40, -14);
      ctx.lineTo(-40, 46);
      ctx.lineTo(40, 46);
      ctx.lineTo(40, -14);
      ctx.moveTo(-12, 46);
      ctx.lineTo(-12, 12);
      ctx.lineTo(12, 12);
      ctx.lineTo(12, 46);
      ctx.stroke();
      break;
    }
    case 'coffee': {
      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.lineTo(-28, 40);
      ctx.lineTo(24, 40);
      ctx.lineTo(32, -12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(32, 12, 14, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      // Vapeur
      ctx.beginPath();
      ctx.moveTo(-14, -24);
      ctx.quadraticCurveTo(-22, -38, -12, -50);
      ctx.moveTo(6, -24);
      ctx.quadraticCurveTo(-2, -38, 8, -50);
      ctx.stroke();
      break;
    }
    case 'cat':
    case 'fox': {
      // Tête stylisée de renard / chat
      ctx.beginPath();
      ctx.moveTo(-44, -48);
      ctx.lineTo(-14, -22);
      ctx.lineTo(14, -22);
      ctx.lineTo(44, -48);
      ctx.lineTo(46, 6);
      ctx.lineTo(0, 46);
      ctx.lineTo(-46, 6);
      ctx.closePath();
      ctx.stroke();
      // Yeux & truffe
      ctx.beginPath();
      ctx.arc(-18, 2, 5, 0, Math.PI * 2);
      ctx.arc(18, 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 34, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'compass': {
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 40);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'mic': {
      ctx.beginPath();
      ctx.roundRect(-18, -48, 36, 56, 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 32, 0.15, Math.PI - 0.15);
      ctx.moveTo(0, 28);
      ctx.lineTo(0, 50);
      ctx.moveTo(-20, 50);
      ctx.lineTo(20, 50);
      ctx.stroke();
      break;
    }
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(44, -36);
      ctx.quadraticCurveTo(44, 24, 0, 54);
      ctx.quadraticCurveTo(-44, 24, -44, -36);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-50, 32);
      ctx.lineTo(-56, -24);
      ctx.lineTo(-22, 4);
      ctx.lineTo(0, -38);
      ctx.lineTo(22, 4);
      ctx.lineTo(56, -24);
      ctx.lineTo(50, 32);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'smile': {
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-18, -12, 6, 0, Math.PI * 2);
      ctx.arc(18, -12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 4, 26, 0.25, Math.PI - 0.25);
      ctx.stroke();
      break;
    }
    case 'cloud': {
      ctx.beginPath();
      ctx.arc(-28, 12, 22, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(-6, -10, 26, Math.PI * 1.0, Math.PI * 1.9);
      ctx.arc(24, 4, 24, Math.PI * 1.4, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'question': {
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(0, -24, 24, Math.PI, Math.PI * 2 + 0.5);
      ctx.quadraticCurveTo(22, 2, 0, 12);
      ctx.lineTo(0, 26);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 46, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lightbulb': {
      ctx.beginPath();
      ctx.arc(0, -14, 34, Math.PI * 0.78, Math.PI * 2.22);
      ctx.lineTo(16, 28);
      ctx.lineTo(-16, 28);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, 40);
      ctx.lineTo(14, 40);
      ctx.moveTo(-10, 50);
      ctx.lineTo(10, 50);
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();

  const imgData = ctx.getImageData(0, 0, size, size).data;
  const brightCoords: Array<[number, number]> = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const alpha = imgData[(y * size + x) * 4 + 3];
      if (alpha > 90) {
        brightCoords.push([x, y]);
      }
    }
  }

  if (brightCoords.length === 0) {
    return build3DPlanet(count);
  }

  for (let i = 0; i < count; i++) {
    const pick = brightCoords[Math.floor(Math.random() * brightCoords.length)];
    const nx = ((pick[0] / size) * 2 - 1) * 1.15;
    // Inverser Y car WebGL a +Y vers le haut
    const ny = (1 - (pick[1] / size) * 2) * 1.15;
    const dist = Math.sqrt(nx * nx + ny * ny);
    // Courbure holographique 3D organique (relief subtil en Z)
    const nz = Math.cos(dist * 1.6) * 0.16 + (Math.random() - 0.5) * 0.12;

    pts[i * 3] = nx + (Math.random() - 0.5) * 0.025;
    pts[i * 3 + 1] = ny + (Math.random() - 0.5) * 0.025;
    pts[i * 3 + 2] = nz;
  }

  return pts;
}

/**
 * Convertit instantanément une image (capture Vision écran ou photo importée) en nuage de points 3D
 * par détection de contours Sobel + luminance locale (~3 ms, 100 % côté navigateur).
 */
export async function sampleImageToParticleCloud(
  imageSrc: string,
  count: number
): Promise<Float32Array | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // Conserver les proportions centrées dans le carré 128x128
        const aspect = img.width / Math.max(1, img.height);
        let drawW = size;
        let drawH = size;
        let offX = 0;
        let offY = 0;
        if (aspect > 1) {
          drawH = size / aspect;
          offY = (size - drawH) / 2;
        } else {
          drawW = size * aspect;
          offX = (size - drawW) / 2;
        }

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, offX, offY, drawW, drawH);

        const data = ctx.getImageData(0, 0, size, size).data;
        const lum = new Float32Array(size * size);
        for (let i = 0; i < size * size; i++) {
          lum[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
        }

        // Filtre Sobel rapide pour faire ressortir les contours nets (silhouette holographique)
        const weightedCandidates: Array<{ x: number; y: number; l: number; w: number }> = [];
        let maxWeight = 0.001;

        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const idx = y * size + x;
            const gx =
              -lum[idx - size - 1] +
              lum[idx - size + 1] -
              2 * lum[idx - 1] +
              2 * lum[idx + 1] -
              lum[idx + size - 1] +
              lum[idx + size + 1];
            const gy =
              -lum[idx - size - 1] -
              2 * lum[idx - size] -
              lum[idx - size + 1] +
              lum[idx + size - 1] +
              2 * lum[idx + size] +
              lum[idx + size + 1];

            const edge = Math.sqrt(gx * gx + gy * gy);
            const weight = edge * 1.65 + lum[idx] * 0.35;
            if (weight > 0.22) {
              if (weight > maxWeight) maxWeight = weight;
              weightedCandidates.push({ x, y, l: lum[idx], w: weight });
            }
          }
        }

        if (weightedCandidates.length < 40) {
          resolve(null);
          return;
        }

        // Échantillonnage pondéré par force du contour
        const pts = new Float32Array(count * 3);
        const total = weightedCandidates.length;
        let placed = 0;
        let guard = 0;

        while (placed < count && guard < count * 8) {
          guard++;
          const cand = weightedCandidates[Math.floor(Math.random() * total)];
          if (Math.random() <= cand.w / maxWeight + 0.18) {
            const nx = ((cand.x / size) * 2 - 1) * 1.25;
            const ny = (1 - (cand.y / size) * 2) * 1.25;
            // Profondeur 3D douce pilotée par la luminance (effet relief holographique)
            const nz = (cand.l - 0.5) * 0.42 + (Math.random() - 0.5) * 0.06;

            pts[placed * 3] = nx;
            pts[placed * 3 + 1] = ny;
            pts[placed * 3 + 2] = nz;
            placed++;
          }
        }

        // Compléter si besoin
        while (placed < count) {
          const cand = weightedCandidates[placed % total];
          pts[placed * 3] = ((cand.x / size) * 2 - 1) * 1.25;
          pts[placed * 3 + 1] = (1 - (cand.y / size) * 2) * 1.25;
          pts[placed * 3 + 2] = (cand.l - 0.5) * 0.35;
          placed++;
        }

        resolve(pts);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}
