// Bibliothèque de silhouettes holographiques 3D, détecteur d'humeur & échantillonneur d'images en nuage de points
// 100 % local, zéro latence, zéro dépendance externe.

import { PersonalityPresetId } from '@/types/companion';

export type ParticleMood =
  | 'jarvis'
  | 'affection'
  | 'joy'
  | 'calm'
  | 'intense'
  | 'magic'
  | 'melancholy'
  | 'playful'
  | 'triumph'
  | 'zen';

export type ParticleThemeId =
  | 'auto'
  | 'jarvis'
  | 'nebula'
  | 'solar'
  | 'aurora'
  | 'matrix'
  | 'cyber'
  | 'magma'
  | 'ice'
  | 'prism'
  | 'amethyst'
  | 'ruby'
  | 'emerald'
  | 'sunset'
  | 'royal_gold'
  | 'ultraviolet';

export interface MoodPalette {
  id: string;
  label: string;
  // Couleurs normalisées RGB [0..1] pour shaders WebGL
  primary: [number, number, number];
  secondary: [number, number, number];
  core: [number, number, number];
  // Active le mode arc-en-ciel spectral dans le shader (pour Prisme)
  isRainbow?: boolean;
  // Gradient CSS du halo atmosphérique central
  glowCss?: string;
}

export interface ParticleThemeOption {
  id: ParticleThemeId;
  label: string;
  emoji: string;
  swatch: string;
  palette?: MoodPalette;
}

export const MOOD_PALETTES: Record<ParticleMood, MoodPalette> = {
  // Bleu électrique cosmique JARVIS
  jarvis: {
    id: 'jarvis',
    label: 'JARVIS',
    primary: [0.14, 0.56, 1.0],
    secondary: [0.24, 0.34, 0.96],
    core: [0.64, 0.91, 1.0],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(36, 142, 255, 0.26) 0%, rgba(62, 88, 250, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Magenta / Rose néon + Violet cosmique (émotion, tendresse, amour)
  affection: {
    id: 'affection',
    label: 'Émotion',
    primary: [0.98, 0.22, 0.58],
    secondary: [0.46, 0.30, 0.98],
    core: [1.0, 0.72, 0.90],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 48, 152, 0.26) 0%, rgba(112, 64, 245, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Cyan lumineux + Or solaire (joie, idée, créativité)
  joy: {
    id: 'joy',
    label: 'Créatif',
    primary: [0.10, 0.84, 0.98],
    secondary: [1.0, 0.72, 0.22],
    core: [1.0, 0.95, 0.76],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(20, 215, 255, 0.24) 0%, rgba(255, 185, 55, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Indigo profond + Émeraude boréale (calme, réflexion)
  calm: {
    id: 'calm',
    label: 'Serein',
    primary: [0.12, 0.82, 0.68],
    secondary: [0.28, 0.42, 0.95],
    core: [0.74, 1.0, 0.94],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(24, 215, 178, 0.22) 0%, rgba(70, 108, 245, 0.11) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Ambre électrique + Corail incandescent (énergie, urgence, motivation)
  intense: {
    id: 'intense',
    label: 'Intense',
    primary: [1.0, 0.48, 0.16],
    secondary: [0.96, 0.18, 0.40],
    core: [1.0, 0.86, 0.68],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 118, 40, 0.26) 0%, rgba(245, 42, 102, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Violet mystique + Cyan étoilé (magie, mystère, rêve, fantastique)
  magic: {
    id: 'magic',
    label: 'Magie',
    primary: [0.66, 0.28, 1.0],
    secondary: [0.16, 0.82, 0.96],
    core: [0.94, 0.84, 1.0],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(168, 72, 255, 0.26) 0%, rgba(40, 208, 245, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Bleu nuit + Lavande douce (nostalgie, tristesse, poésie)
  melancholy: {
    id: 'melancholy',
    label: 'Nostalgie',
    primary: [0.34, 0.44, 0.94],
    secondary: [0.58, 0.38, 0.86],
    core: [0.82, 0.86, 1.0],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(86, 112, 240, 0.24) 0%, rgba(148, 96, 220, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Turquoise + Corail pétillant (humour, espiègle, fête)
  playful: {
    id: 'playful',
    label: 'Pétillant',
    primary: [0.16, 0.92, 0.84],
    secondary: [1.0, 0.38, 0.62],
    core: [1.0, 0.96, 0.84],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(40, 235, 214, 0.24) 0%, rgba(255, 96, 158, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Or impérial + Ambre radieux (victoire, succès, fierté)
  triumph: {
    id: 'triumph',
    label: 'Triomphe',
    primary: [1.0, 0.78, 0.18],
    secondary: [1.0, 0.46, 0.14],
    core: [1.0, 0.97, 0.82],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 198, 46, 0.28) 0%, rgba(255, 118, 36, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
  // Émeraude + Menthe lumineuse (nature, zen, respiration)
  zen: {
    id: 'zen',
    label: 'Harmonie',
    primary: [0.16, 0.92, 0.56],
    secondary: [0.08, 0.68, 0.78],
    core: [0.80, 1.0, 0.90],
    glowCss:
      'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(40, 235, 142, 0.24) 0%, rgba(20, 174, 198, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
  },
};

export const PARTICLE_THEMES: ParticleThemeOption[] = [
  {
    id: 'auto',
    label: 'Auto (Humeur)',
    emoji: '✨',
    swatch: 'linear-gradient(135deg, #22d3ee, #a855f7, #f43f5e)',
  },
  {
    id: 'jarvis',
    label: 'JARVIS Cyan',
    emoji: '💠',
    swatch: 'linear-gradient(135deg, #38bdf8, #3b82f6)',
    palette: MOOD_PALETTES.jarvis,
  },
  {
    id: 'prism',
    label: 'Prisme Arc-en-ciel',
    emoji: '🌈',
    swatch: 'linear-gradient(135deg, #f43f5e, #f59e0b, #10b981, #3b82f6, #a855f7)',
    palette: {
      id: 'prism',
      label: 'Prisme',
      primary: [0.22, 0.84, 1.0],
      secondary: [1.0, 0.36, 0.72],
      core: [1.0, 0.98, 0.92],
      isRainbow: true,
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(56, 214, 255, 0.22) 0%, rgba(244, 63, 94, 0.14) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'nebula',
    label: 'Nébuleuse',
    emoji: '🌌',
    swatch: 'linear-gradient(135deg, #a855f7, #ec4899)',
    palette: {
      id: 'nebula',
      label: 'Nébuleuse',
      primary: [0.68, 0.24, 1.0],
      secondary: [0.98, 0.20, 0.68],
      core: [0.94, 0.80, 1.0],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(174, 62, 255, 0.26) 0%, rgba(248, 52, 174, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'solar',
    label: 'Solaire Or',
    emoji: '☀️',
    swatch: 'linear-gradient(135deg, #fbbf24, #f97316)',
    palette: {
      id: 'solar',
      label: 'Solaire Or',
      primary: [1.0, 0.74, 0.16],
      secondary: [1.0, 0.36, 0.12],
      core: [1.0, 0.96, 0.76],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 190, 42, 0.26) 0%, rgba(255, 92, 30, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'sunset',
    label: 'Coucher Soleil',
    emoji: '🌅',
    swatch: 'linear-gradient(135deg, #fb7185, #f97316, #a855f7)',
    palette: {
      id: 'sunset',
      label: 'Coucher Soleil',
      primary: [1.0, 0.42, 0.32],
      secondary: [0.78, 0.24, 0.92],
      core: [1.0, 0.88, 0.68],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 108, 82, 0.26) 0%, rgba(198, 62, 235, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'aurora',
    label: 'Aurore Boréale',
    emoji: '🌿',
    swatch: 'linear-gradient(135deg, #2dd4bf, #818cf8)',
    palette: {
      id: 'aurora',
      label: 'Aurore',
      primary: [0.12, 0.92, 0.74],
      secondary: [0.46, 0.36, 0.98],
      core: [0.80, 1.0, 0.95],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(30, 235, 188, 0.24) 0%, rgba(116, 92, 250, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'emerald',
    label: 'Émeraude',
    emoji: '💎',
    swatch: 'linear-gradient(135deg, #10b981, #06b6d4)',
    palette: {
      id: 'emerald',
      label: 'Émeraude',
      primary: [0.08, 0.90, 0.58],
      secondary: [0.08, 0.72, 0.88],
      core: [0.78, 1.0, 0.92],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(20, 230, 148, 0.25) 0%, rgba(20, 184, 224, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'matrix',
    label: 'Matrix Néon',
    emoji: '🟢',
    swatch: 'linear-gradient(135deg, #22c55e, #059669)',
    palette: {
      id: 'matrix',
      label: 'Matrix',
      primary: [0.10, 0.96, 0.42],
      secondary: [0.04, 0.56, 0.36],
      core: [0.76, 1.0, 0.84],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(24, 245, 108, 0.24) 0%, rgba(10, 142, 92, 0.11) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'cyber',
    label: 'Cyber Rose',
    emoji: '⚡',
    swatch: 'linear-gradient(135deg, #f43f5e, #06b6d4)',
    palette: {
      id: 'cyber',
      label: 'Cyber Rose',
      primary: [1.0, 0.18, 0.56],
      secondary: [0.08, 0.86, 0.98],
      core: [1.0, 0.84, 0.94],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 46, 142, 0.25) 0%, rgba(20, 220, 250, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'ruby',
    label: 'Rubis Écarlate',
    emoji: '❤️',
    swatch: 'linear-gradient(135deg, #ef4444, #db2777)',
    palette: {
      id: 'ruby',
      label: 'Rubis',
      primary: [1.0, 0.16, 0.28],
      secondary: [0.88, 0.12, 0.56],
      core: [1.0, 0.78, 0.82],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 42, 72, 0.26) 0%, rgba(224, 30, 142, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'magma',
    label: 'Magma Feu',
    emoji: '🔥',
    swatch: 'linear-gradient(135deg, #ef4444, #f59e0b)',
    palette: {
      id: 'magma',
      label: 'Magma',
      primary: [1.0, 0.28, 0.12],
      secondary: [0.92, 0.08, 0.24],
      core: [1.0, 0.88, 0.52],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 72, 30, 0.28) 0%, rgba(235, 20, 62, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'royal_gold',
    label: 'Or Royal',
    emoji: '👑',
    swatch: 'linear-gradient(135deg, #fde047, #ca8a04)',
    palette: {
      id: 'royal_gold',
      label: 'Or Royal',
      primary: [1.0, 0.84, 0.26],
      secondary: [0.84, 0.56, 0.10],
      core: [1.0, 0.98, 0.86],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(255, 214, 66, 0.26) 0%, rgba(214, 142, 26, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'amethyst',
    label: 'Améthyste',
    emoji: '🔮',
    swatch: 'linear-gradient(135deg, #9333ea, #6366f1)',
    palette: {
      id: 'amethyst',
      label: 'Améthyste',
      primary: [0.64, 0.28, 1.0],
      secondary: [0.38, 0.36, 0.98],
      core: [0.92, 0.84, 1.0],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(164, 72, 255, 0.26) 0%, rgba(96, 92, 250, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'ultraviolet',
    label: 'Ultraviolet',
    emoji: '👾',
    swatch: 'linear-gradient(135deg, #7c3aed, #22d3ee)',
    palette: {
      id: 'ultraviolet',
      label: 'Ultraviolet',
      primary: [0.54, 0.20, 1.0],
      secondary: [0.12, 0.86, 0.96],
      core: [0.88, 0.94, 1.0],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(138, 52, 255, 0.26) 0%, rgba(30, 220, 245, 0.13) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
  {
    id: 'ice',
    label: 'Glace Polaire',
    emoji: '❄️',
    swatch: 'linear-gradient(135deg, #e0f2fe, #60a5fa)',
    palette: {
      id: 'ice',
      label: 'Glace',
      primary: [0.56, 0.86, 1.0],
      secondary: [0.32, 0.52, 0.96],
      core: [0.96, 0.99, 1.0],
      glowCss:
        'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(145, 220, 255, 0.25) 0%, rgba(82, 132, 245, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
    },
  },
];

export function resolveParticlePalette(
  theme: ParticleThemeId,
  mood: ParticleMood
): MoodPalette {
  if (theme !== 'auto') {
    const found = PARTICLE_THEMES.find((t) => t.id === theme);
    if (found?.palette) return found.palette;
  }
  return MOOD_PALETTES[mood] || MOOD_PALETTES.jarvis;
}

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
      /\b(amour|aimer|adore|coeur|tendre|doux|douce|merci beaucoup|emouvant|emotion|bisou|touchant|sublime|passion|calin|cheri|amoureux)\b/,
  },
  {
    mood: 'magic',
    regex:
      /\b(magie|magique|mystere|enigme|feerie|sorcier|merveille|merveilleux|reve|rever|imaginaire|fantastique|illusion|cosmos|astral|etoile)\b/,
  },
  {
    mood: 'melancholy',
    regex:
      /\b(triste|tristesse|desole|nostalgie|nostalgique|melancolie|regret|solitude|seul|manque|pleurer|larme|difficile|dur|peine)\b/,
  },
  {
    mood: 'triumph',
    regex:
      /\b(victoire|champion|trophee|succes|gagne|gagner|reussi|reussite|bravo|felicitations|record|medaille|couronne|fier|fiere|triomphe)\b/,
  },
  {
    mood: 'playful',
    regex:
      /\b(haha|hahaha|mdr|ptdr|lol|blague|drole|humour|rigoler|marrant|fete|apero|soiree|danser|youpi|cool|fun|surprise)\b/,
  },
  {
    mood: 'intense',
    regex:
      /\b(urgent|urgence|alerte|danger|attention|feu|explosion|combat|guerre|colere|enerve|stress|fonce|objectif|puissance|rapide|vitesse|eclair|incroyable|boom|fort|panique)\b/,
  },
  {
    mood: 'joy',
    regex:
      /\b(super|genial|excellent|heureux|heureuse|joie|rire|soleil|idee|creatif|creativite|lumiere|top|parfait|yay|sourire|magnifique)\b/,
  },
  {
    mood: 'zen',
    regex:
      /\b(zen|yoga|meditation|respirer|foret|arbre|nature|jardin|fleur|ocean|mer|montagne|harmonie|ecologie|prairie|printemps)\b/,
  },
  {
    mood: 'calm',
    regex:
      /\b(calme|paix|repos|dormir|nuit|lune|silence|philosophie|reflechir|sagesse|doucement|tranquille|sieste|sommeil)\b/,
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

export interface ParticleCloudData {
  positions: Float32Array;
  colors?: Float32Array;
}

const imageCloudCache = new Map<string, ParticleCloudData>();
const emojiCloudCache = new Map<string, ParticleCloudData>();

/**
 * Convertit instantanément une image (capture Vision écran ou photo importée) en nuage de points 3D
 * avec ses couleurs RGB réelles par détection de contours Sobel + luminance locale (~3 ms, 100 % côté navigateur).
 */
export async function sampleImageToParticleCloud(
  imageSrc: string,
  count: number
): Promise<ParticleCloudData | null> {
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
        const weightedCandidates: Array<{
          x: number;
          y: number;
          l: number;
          w: number;
          r: number;
          g: number;
          b: number;
        }> = [];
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
            if (weight > 0.20) {
              if (weight > maxWeight) maxWeight = weight;
              const p4 = idx * 4;
              const r = Math.max(0.18, data[p4] / 255);
              const g = Math.max(0.18, data[p4 + 1] / 255);
              const b = Math.max(0.18, data[p4 + 2] / 255);
              weightedCandidates.push({ x, y, l: lum[idx], w: weight, r, g, b });
            }
          }
        }

        if (weightedCandidates.length < 40) {
          resolve(null);
          return;
        }

        // Échantillonnage pondéré par force du contour
        const pts = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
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
            colors[placed * 3] = cand.r;
            colors[placed * 3 + 1] = cand.g;
            colors[placed * 3 + 2] = cand.b;
            placed++;
          }
        }

        // Compléter si besoin
        while (placed < count) {
          const cand = weightedCandidates[placed % total];
          pts[placed * 3] = ((cand.x / size) * 2 - 1) * 1.25;
          pts[placed * 3 + 1] = (1 - (cand.y / size) * 2) * 1.25;
          pts[placed * 3 + 2] = (cand.l - 0.5) * 0.35;
          colors[placed * 3] = cand.r;
          colors[placed * 3 + 1] = cand.g;
          colors[placed * 3 + 2] = cand.b;
          placed++;
        }

        const out = { positions: pts, colors };
        if (imageSrc.length < 500) imageCloudCache.set(`${imageSrc}_${count}`, out);
        resolve(out);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}

// ============================================================================
// EMOJIS 3D EN PARTICULES + FALLBACK MOT-CLÉ HOLOGRAPHIQUE
// ============================================================================

export interface EmojiVisualMatch {
  emoji: string;
  label: string;
  suggestedMood?: ParticleMood;
}

const KEYWORD_EMOJIS: Array<{
  emoji: string;
  label: string;
  suggestedMood?: ParticleMood;
  regex: RegExp;
}> = [
  // Expressions faciales & émotions
  { emoji: '😂', label: 'Rire', suggestedMood: 'playful', regex: /\b(haha|hahaha|mdr|ptdr|lol|hilarant|mort de rire|fou rire|eclat de rire)\b/ },
  { emoji: '🥹', label: 'Ému', suggestedMood: 'affection', regex: /\b(emu|emue|larme de joie|touchant|trop mignon|adorable)\b/ },
  { emoji: '😍', label: 'Coup de cœur', suggestedMood: 'affection', regex: /\b(coup de coeur|magnifique|sublimissime|craquant|fan)\b/ },
  { emoji: '🤩', label: 'Émerveillé', suggestedMood: 'triumph', regex: /\b(waouh|wow|epoustouflant|hallucinant|genialissime|incroyable)\b/ },
  { emoji: '😎', label: 'Cool', suggestedMood: 'playful', regex: /\b(cool|style|classe|lunettes|swag|nickel|tranquille|bg)\b/ },
  { emoji: '🤔', label: 'Réflexion', suggestedMood: 'calm', regex: /\b(reflechir|hm+|hmm|bizarre|etrange|doute|hesiter|perplexe)\b/ },
  { emoji: '🤯', label: 'Esprit soufflé', suggestedMood: 'intense', regex: /\b(explosion|mind blown|dingue|ouf|fou|completement fou|choque)\b/ },
  { emoji: '😱', label: 'Stupeur', suggestedMood: 'intense', regex: /\b(peur|effraye|panique|horreur|cauchemar|terreur|sursaut)\b/ },
  { emoji: '😢', label: 'Tristesse', suggestedMood: 'melancholy', regex: /\b(triste|tristesse|pleurer|larme|chagrin|deprime|peine|malheureux)\b/ },
  { emoji: '😡', label: 'Colère', suggestedMood: 'intense', regex: /\b(colere|enerve|furieux|rage|agace|fache)\b/ },
  { emoji: '🥳', label: 'Fête', suggestedMood: 'playful', regex: /\b(fiesta|cotillon|celebration|boum|feter|reveillon)\b/ },
  { emoji: '😴', label: 'Sommeil', suggestedMood: 'calm', regex: /\b(fatigue|sieste|sommeil|dodo|bonne nuit|sleep|bailler)\b/ },
  { emoji: '🥶', label: 'Glaçant', suggestedMood: 'calm', regex: /\b(geler|glacial|frisson|cailler)\b/ },
  { emoji: '🥵', label: 'Canicule', suggestedMood: 'intense', regex: /\b(canicule|transpirer|etouffant|bouillant)\b/ },
  { emoji: '😇', label: 'Ange', suggestedMood: 'calm', regex: /\b(ange|innocent|sagesse|paradis|benediction)\b/ },
  { emoji: '😈', label: 'Malicieux', suggestedMood: 'playful', regex: /\b(diable|demon|malin|espiegle|coquin)\b/ },
  { emoji: '🤡', label: 'Clown', suggestedMood: 'playful', regex: /\b(clown|cirque|farce|bouffon)\b/ },
  { emoji: '👻', label: 'Fantôme', suggestedMood: 'magic', regex: /\b(fantome|halloween|esprit|spectre|ghost|hante)\b/ },
  { emoji: '👽', label: 'Alien', suggestedMood: 'magic', regex: /\b(alien|extraterrestre|ovni|ufo|martien)\b/ },
  { emoji: '💀', label: 'Crâne', suggestedMood: 'intense', regex: /\b(crane|squelette|pirate|mortel|skull)\b/ },
  { emoji: '🤖', label: 'Robot', suggestedMood: 'jarvis', regex: /\b(robot|android|cyborg|ia|intelligence artificielle|automate)\b/ },

  // Gestes & mains
  { emoji: '👍', label: 'Validé', suggestedMood: 'joy', regex: /\b(pouce|valide|d'accord|ok|impeccable|top|parfait)\b/ },
  { emoji: '👏', label: 'Bravo', suggestedMood: 'triumph', regex: /\b(bravo|applaudir|applaudissements|felicitations|ovation)\b/ },
  { emoji: '🙏', label: 'Merci', suggestedMood: 'affection', regex: /\b(merci|priere|s'il te plait|gratitude|reconnaissant)\b/ },
  { emoji: '💪', label: 'Force', suggestedMood: 'intense', regex: /\b(force|muscle|sport|musculation|courage|costaud|puissant)\b/ },
  { emoji: '✌️', label: 'Paix', suggestedMood: 'zen', regex: /\b(paix|peace|victoire|detente)\b/ },
  { emoji: '👋', label: 'Coucou', suggestedMood: 'joy', regex: /\b(coucou|salut|bonjour|au revoir|hello|bye)\b/ },
  { emoji: '🤝', label: 'Accord', suggestedMood: 'jarvis', regex: /\b(accord|contrat|partenariat|poignee de main|deal)\b/ },
  { emoji: '😘', label: 'Bisou', suggestedMood: 'affection', regex: /\b(bisou|bisous|calin|tendresse|kiss|baiser)\b/ },
  { emoji: '💔', label: 'Cœur brisé', suggestedMood: 'melancholy', regex: /\b(coeur brise|rupture|deception|chagrin d'amour)\b/ },

  // Gastronomie & boissons
  { emoji: '🥂', label: 'Champagne', suggestedMood: 'triumph', regex: /\b(champagne|trinquer|apero|aperitif|prosecco|cuvee|fete)\b/ },
  { emoji: '🍷', label: 'Vin', suggestedMood: 'affection', regex: /\b(vin|bordeaux|bourgogne|vignoble|vigne|raisin|sommelier|wine)\b/ },
  { emoji: '🍺', label: 'Bière', suggestedMood: 'playful', regex: /\b(biere|bieres|brasserie|beer|pinte)\b/ },
  { emoji: '🍸', label: 'Cocktail', suggestedMood: 'playful', regex: /\b(cocktail|mojito|spritz|bar|apero)\b/ },
  { emoji: '🍕', label: 'Pizza', suggestedMood: 'playful', regex: /\b(pizza|pizzeria|pepperoni|margherita)\b/ },
  { emoji: '🍔', label: 'Burger', suggestedMood: 'playful', regex: /\b(burger|hamburger|fastfood|cheeseburger)\b/ },
  { emoji: '🍟', label: 'Frites', suggestedMood: 'playful', regex: /\b(frite|frites|patate)\b/ },
  { emoji: '🌮', label: 'Tacos', suggestedMood: 'playful', regex: /\b(tacos|taco|mexicain|burrito)\b/ },
  { emoji: '🍣', label: 'Sushi', suggestedMood: 'calm', regex: /\b(sushi|sushis|japonais|ramen|maki|sashimi)\b/ },
  { emoji: '🍝', label: 'Pâtes', suggestedMood: 'joy', regex: /\b(pates|spaghetti|italien|carbonara|lasagne)\b/ },
  { emoji: '🥐', label: 'Croissant', suggestedMood: 'joy', regex: /\b(croissant|boulangerie|viennoiserie|baguette|pain)\b/ },
  { emoji: '🧀', label: 'Fromage', suggestedMood: 'joy', regex: /\b(fromage|raclette|fondue|camembert|cheese|comte)\b/ },
  { emoji: '🎂', label: 'Gâteau', suggestedMood: 'triumph', regex: /\b(gateau|anniversaire|patisserie|dessert|tarte|cake|birthday)\b/ },
  { emoji: '🍫', label: 'Chocolat', suggestedMood: 'affection', regex: /\b(chocolat|cacao|chocolate|nutella|praline)\b/ },
  { emoji: '🍩', label: 'Donut', suggestedMood: 'playful', regex: /\b(donut|donuts|beignet)\b/ },
  { emoji: '🍪', label: 'Cookie', suggestedMood: 'joy', regex: /\b(cookie|cookies|biscuit)\b/ },
  { emoji: '🍦', label: 'Glace', suggestedMood: 'joy', regex: /\b(glace|sorbet|ice cream)\b/ },
  { emoji: '🍓', label: 'Fraise', suggestedMood: 'affection', regex: /\b(fraise|fraises|framboise|cerise)\b/ },
  { emoji: '🍉', label: 'Pastèque', suggestedMood: 'joy', regex: /\b(pasteque|melon|ete)\b/ },
  { emoji: '🍍', label: 'Ananas', suggestedMood: 'joy', regex: /\b(ananas|exotique)\b/ },
  { emoji: '🥑', label: 'Avocat', suggestedMood: 'zen', regex: /\b(avocat|guacamole|healthy)\b/ },
  { emoji: '🌶️', label: 'Piment', suggestedMood: 'intense', regex: /\b(piment|epice|epicee|piquant|chili)\b/ },
  { emoji: '🍎', label: 'Fruit', suggestedMood: 'zen', regex: /\b(pomme|banane|orange|fruit|fruits|apple)\b/ },
  { emoji: '🍳', label: 'Cuisine', suggestedMood: 'joy', regex: /\b(cuisine|cuisiner|recette|repas|diner|dejeuner|manger|restaurant|chef)\b/ },

  // Animaux
  { emoji: '🐶', label: 'Chien', suggestedMood: 'affection', regex: /\b(chien|chiot|toutou|dog|puppy)\b/ },
  { emoji: '🐱', label: 'Chat', suggestedMood: 'affection', regex: /\b(chat|chaton|minou|felin|cat|kitten)\b/ },
  { emoji: '🐰', label: 'Lapin', suggestedMood: 'affection', regex: /\b(lapin|lapereau|rabbit|bunny)\b/ },
  { emoji: '🐼', label: 'Panda', suggestedMood: 'zen', regex: /\b(panda|bambou)\b/ },
  { emoji: '🦁', label: 'Lion', suggestedMood: 'intense', regex: /\b(lion|tigre|jungle|savane)\b/ },
  { emoji: '🐺', label: 'Loup', suggestedMood: 'calm', regex: /\b(loup|loups|meute|wolf)\b/ },
  { emoji: '🦊', label: 'Renard', suggestedMood: 'joy', regex: /\b(renard|fox|leo)\b/ },
  { emoji: '🐻', label: 'Ours', suggestedMood: 'calm', regex: /\b(ours|nounours|bear)\b/ },
  { emoji: '🐵', label: 'Singe', suggestedMood: 'playful', regex: /\b(singe|gorille|chimpanze|monkey)\b/ },
  { emoji: '🐸', label: 'Grenouille', suggestedMood: 'playful', regex: /\b(grenouille|crapaud|frog)\b/ },
  { emoji: '🐧', label: 'Pingouin', suggestedMood: 'calm', regex: /\b(pingouin|manchot|banquise|antarctique)\b/ },
  { emoji: '🦅', label: 'Aigle', suggestedMood: 'intense', regex: /\b(aigle|faucon|rapace|eagle)\b/ },
  { emoji: '🦉', label: 'Hibou', suggestedMood: 'calm', regex: /\b(hibou|chouette|owl)\b/ },
  { emoji: '🦩', label: 'Flamant', suggestedMood: 'affection', regex: /\b(flamant|flamingo)\b/ },
  { emoji: '🦋', label: 'Papillon', suggestedMood: 'affection', regex: /\b(papillon|papillons|butterfly)\b/ },
  { emoji: '🐝', label: 'Abeille', suggestedMood: 'joy', regex: /\b(abeille|miel|ruche|bee)\b/ },
  { emoji: '🐞', label: 'Coccinelle', suggestedMood: 'joy', regex: /\b(coccinelle|insecte)\b/ },
  { emoji: '🐢', label: 'Tortue', suggestedMood: 'zen', regex: /\b(tortue|lent|turtle)\b/ },
  { emoji: '🐍', label: 'Serpent', suggestedMood: 'intense', regex: /\b(serpent|cobra|vipere|snake)\b/ },
  { emoji: '🦖', label: 'Dinosaure', suggestedMood: 'intense', regex: /\b(dinosaure|dino|t-rex|jurassique)\b/ },
  { emoji: '🐉', label: 'Dragon', suggestedMood: 'magic', regex: /\b(dragon|dragons|mythologie)\b/ },
  { emoji: '🦄', label: 'Licorne', suggestedMood: 'magic', regex: /\b(licorne|unicorn|feerie)\b/ },
  { emoji: '🐙', label: 'Poulpe', suggestedMood: 'magic', regex: /\b(poulpe|pieuvre|tentacule|octopus)\b/ },
  { emoji: '🐳', label: 'Baleine', suggestedMood: 'calm', regex: /\b(baleine|dauphin|requin|poisson|aquarium|whale|shark)\b/ },
  { emoji: '🦀', label: 'Crabe', suggestedMood: 'playful', regex: /\b(crabe|homard|crevette|crustace)\b/ },
  { emoji: '🐊', label: 'Crocodile', suggestedMood: 'intense', regex: /\b(crocodile|alligator|croco)\b/ },
  { emoji: '🐘', label: 'Éléphant', suggestedMood: 'calm', regex: /\b(elephant|safari)\b/ },
  { emoji: '🐴', label: 'Cheval', suggestedMood: 'calm', regex: /\b(cheval|chevaux|equitation|horse)\b/ },

  // Sports, arts & loisirs
  { emoji: '⚽', label: 'Football', suggestedMood: 'intense', regex: /\b(foot|football|match|ballon|stade|but|soccer)\b/ },
  { emoji: '🏀', label: 'Basket', suggestedMood: 'intense', regex: /\b(basket|basketball|nba)\b/ },
  { emoji: '🎾', label: 'Tennis', suggestedMood: 'joy', regex: /\b(tennis|raquette|roland)\b/ },
  { emoji: '🥊', label: 'Boxe', suggestedMood: 'intense', regex: /\b(boxe|combat|ring|ko|karate|judo)\b/ },
  { emoji: '🚴', label: 'Vélo', suggestedMood: 'joy', regex: /\b(velo|cyclisme|bicyclette|bike|tour de france)\b/ },
  { emoji: '⛷️', label: 'Ski', suggestedMood: 'calm', regex: /\b(ski|skier|piste|snowboard)\b/ },
  { emoji: '🏄', label: 'Surf', suggestedMood: 'playful', regex: /\b(surf|surfer|planche)\b/ },
  { emoji: '🎸', label: 'Guitare', suggestedMood: 'intense', regex: /\b(guitare|rock|metal|guitar)\b/ },
  { emoji: '🎹', label: 'Piano', suggestedMood: 'calm', regex: /\b(piano|classique|clavier|symphonie)\b/ },
  { emoji: '🎧', label: 'Casque audio', suggestedMood: 'calm', regex: /\b(casque|ecouteurs|podcast|playlist|spotify)\b/ },
  { emoji: '🎮', label: 'Gaming', suggestedMood: 'jarvis', regex: /\b(jeu|jeux|gaming|gamer|console|playstation|xbox|nintendo|minecraft|zelda)\b/ },
  { emoji: '🎲', label: 'Jeu de dés', suggestedMood: 'playful', regex: /\b(de|des|hasard|casino|poker|jeu de societe)\b/ },
  { emoji: '♟️', label: 'Échecs', suggestedMood: 'calm', regex: /\b(echecs|strategie|roi|dame|echec et mat)\b/ },
  { emoji: '🎬', label: 'Cinéma', suggestedMood: 'affection', regex: /\b(film|cinema|serie|netflix|acteur|realisateur|movie|scene)\b/ },
  { emoji: '🎭', label: 'Théâtre', suggestedMood: 'magic', regex: /\b(theatre|spectacle|comedie|drame|scene)\b/ },
  { emoji: '📸', label: 'Photo', suggestedMood: 'joy', regex: /\b(camera|appareil photo|photographie|selfie|cliche)\b/ },
  { emoji: '🎨', label: 'Art', suggestedMood: 'affection', regex: /\b(art|peinture|dessin|dessiner|tableau|artiste|musee|palette|design)\b/ },
  { emoji: '🏆', label: 'Trophée', suggestedMood: 'triumph', regex: /\b(trophee|medaille|coupe|record|podium|trophy)\b/ },
  { emoji: '🎯', label: 'Objectif', suggestedMood: 'intense', regex: /\b(cible|objectif|viser|precis|precision|but)\b/ },

  // Objets, transport, monuments & tech
  { emoji: '📱', label: 'Mobile', suggestedMood: 'jarvis', regex: /\b(iphone|telephone|smartphone|mobile|android|appli|application)\b/ },
  { emoji: '💻', label: 'Ordinateur', suggestedMood: 'jarvis', regex: /\b(macbook|laptop|pc|ecran|clavier|bureau|travail)\b/ },
  { emoji: '💰', label: 'Finance', suggestedMood: 'triumph', regex: /\b(argent|euro|euros|dollar|banque|bourse|crypto|bitcoin|salaire|budget|facture|prix|money)\b/ },
  { emoji: '🎁', label: 'Cadeau', suggestedMood: 'affection', regex: /\b(cadeau|cadeaux|noel|surprise|offrir|gift)\b/ },
  { emoji: '🎈', label: 'Ballon', suggestedMood: 'playful', regex: /\b(ballon|baudruche|anniversaire)\b/ },
  { emoji: '🔑', label: 'Clé', suggestedMood: 'jarvis', regex: /\b(cle|clef|serrure|mot de passe|acces|key)\b/ },
  { emoji: '🔒', label: 'Sécurité', suggestedMood: 'jarvis', regex: /\b(cadenas|verrou|secret|prive|confidentiel|mot de passe)\b/ },
  { emoji: '🔭', label: 'Télescope', suggestedMood: 'magic', regex: /\b(telescope|astronomie|astrophysique|comete|eclipse)\b/ },
  { emoji: '🔬', label: 'Science', suggestedMood: 'jarvis', regex: /\b(microscope|laboratoire|experience|chimie|recherche)\b/ },
  { emoji: '⏳', label: 'Sablier', suggestedMood: 'calm', regex: /\b(sablier|delai|patience|attente)\b/ },
  { emoji: '🛸', label: 'Soucoupe', suggestedMood: 'magic', regex: /\b(soucoupe|ovni|espace)\b/ },
  { emoji: '🚂', label: 'Train', suggestedMood: 'calm', regex: /\b(train|tgv|gare|metro|rail|locomotive)\b/ },
  { emoji: '⛵', label: 'Bateau', suggestedMood: 'calm', regex: /\b(bateau|voilier|navire|croisiere|yacht|port)\b/ },
  { emoji: '🚲', label: 'Bicyclette', suggestedMood: 'zen', regex: /\b(trottinette|bicyclette|balade)\b/ },
  { emoji: '🏍️', label: 'Moto', suggestedMood: 'intense', regex: /\b(moto|motard|scooter|vespa)\b/ },
  { emoji: '🗼', label: 'Paris', suggestedMood: 'affection', regex: /\b(paris|tour eiffel|france)\b/ },
  { emoji: '🏰', label: 'Château', suggestedMood: 'magic', regex: /\b(chateau|palais|moyen age|conte|princesse)\b/ },
  { emoji: '💊', label: 'Santé', suggestedMood: 'zen', regex: /\b(medecin|sante|docteur|hopital|medicament|soin)\b/ },
  { emoji: '🧲', label: 'Aimant', suggestedMood: 'jarvis', regex: /\b(aimant|magnetique|attirer|attraction)\b/ },
  { emoji: '⚙️', label: 'Système', suggestedMood: 'jarvis', regex: /\b(engrenage|mecanisme|reglage|parametre|configuration)\b/ },

  // Nature, météo & symboles
  { emoji: '🌈', label: 'Arc-en-ciel', suggestedMood: 'playful', regex: /\b(arc en ciel|arc-en-ciel|couleurs|rainbow)\b/ },
  { emoji: '❄️', label: 'Flocon', suggestedMood: 'calm', regex: /\b(neige|hiver|froid|glace|flocon|snow|winter)\b/ },
  { emoji: '🌪️', label: 'Tornade', suggestedMood: 'intense', regex: /\b(tornade|tempete|cyclone|ouragan|vent)\b/ },
  { emoji: '🌧️', label: 'Pluie', suggestedMood: 'melancholy', regex: /\b(pluie|pleuvoir|averse|orage|parapluie|goutte)\b/ },
  { emoji: '🌹', label: 'Rose', suggestedMood: 'affection', regex: /\b(rose|bouquet|tulipe|orchidee)\b/ },
  { emoji: '🌸', label: 'Fleur', suggestedMood: 'affection', regex: /\b(fleur|fleurs|cerisier|sakura|floraison)\b/ },
  { emoji: '🌻', label: 'Tournesol', suggestedMood: 'joy', regex: /\b(tournesol|printemps|prairie)\b/ },
  { emoji: '🌵', label: 'Désert', suggestedMood: 'intense', regex: /\b(cactus|desert|sahara|aride)\b/ },
  { emoji: '🌴', label: 'Vacances', suggestedMood: 'joy', regex: /\b(palmier|ile|tropique|tropical|cocotier|paradis|vacances)\b/ },
  { emoji: '🍁', label: 'Automne', suggestedMood: 'melancholy', regex: /\b(automne|feuille morte|erable|octobre|novembre)\b/ },
  { emoji: '🌋', label: 'Volcan', suggestedMood: 'intense', regex: /\b(volcan|lave|eruption|magma)\b/ },
  { emoji: '🍀', label: 'Chance', suggestedMood: 'zen', regex: /\b(chance|trefle|bonheur|lucky|porte-bonheur)\b/ },
  { emoji: '✨', label: 'Magie', suggestedMood: 'magic', regex: /\b(magie|magique|sorcier|etincelle|merveille|magic)\b/ },
  { emoji: '🧘', label: 'Zen', suggestedMood: 'zen', regex: /\b(zen|yoga|meditation|respirer|detente|relax)\b/ },
  { emoji: '💯', label: '100%', suggestedMood: 'triumph', regex: /\b(100%|cent pour cent|totalement|carrement)\b/ },
  { emoji: '🇫🇷', label: 'France', suggestedMood: 'jarvis', regex: /\b(france|francais|francaise|cocorico)\b/ },
];

export const QUICK_TEST_EMOJIS = [
  '😂', '❤️', '🚀', '🌈', '🔥', '🍕', '🐶', '🦋', '👽', '👑', '⚽', '🎸', '❄️', '💎', '🇫🇷', '✨',
];

// Regex Unicode complète : drapeaux régionaux (🇫🇷), touches (#️⃣/1️⃣), séquences ZWJ (👨‍🚀, 🏳️‍🌈) et tous pictogrammes
const UNICODE_EMOJI_REGEX =
  /((?:[\u{1F1E6}-\u{1F1FF}]{2})|(?:[0-9#*]\uFE0F?\u20E3)|(?:\p{Extended_Pictographic}(?:[\u{1F3FB}-\u{1F3FF}\uFE0F\u20E3]|\u200D\p{Extended_Pictographic})*))/gu;

/**
 * Détecte soit un emoji littéral dans le texte, soit un mot-clé mappé vers un emoji expressif.
 */
export function detectEmojiVisual(text: string): EmojiVisualMatch | null {
  if (!text || text.trim().length < 1) return null;
  const recentRaw = text.slice(-140);

  // 1. Priorité aux vrais emojis directement présents dans le texte / la transcription
  const rawEmojis = Array.from(recentRaw.matchAll(UNICODE_EMOJI_REGEX));
  if (rawEmojis.length > 0) {
    const lastEmoji = rawEmojis[rawEmojis.length - 1][1];
    return {
      emoji: lastEmoji,
      label: lastEmoji,
    };
  }

  // 2. Sinon recherche dans le dictionnaire de mots-clés -> emojis
  const tail = normalizeText(recentRaw);
  let bestMatch: { item: (typeof KEYWORD_EMOJIS)[number]; index: number } | null = null;
  for (const item of KEYWORD_EMOJIS) {
    const m = tail.match(item.regex);
    if (m && typeof m.index === 'number') {
      if (!bestMatch || m.index > bestMatch.index) {
        bestMatch = { item, index: m.index };
      }
    }
  }

  if (!bestMatch) return null;
  return {
    emoji: bestMatch.item.emoji,
    label: `${bestMatch.item.emoji} ${bestMatch.item.label}`,
    suggestedMood: bestMatch.item.suggestedMood,
  };
}

/**
 * Rasterise n'importe quel emoji Unicode (y compris drapeaux, ZWJ, tons de peau, touches)
 * en nuage de points 3D holographique avec extraction des couleurs RGB réelles.
 */
export function generateEmojiCloud(emoji: string, count: number): ParticleCloudData {
  const cacheKey = `emoji_rgb_${emoji}_${count}`;
  const cached = emojiCloudCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') {
    return { positions: build3DPlanet(count) };
  }

  const size = 224;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { positions: build3DPlanet(count) };

  ctx.clearRect(0, 0, size, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '164px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(emoji, size / 2, size / 2 + 5);

  const imgData = ctx.getImageData(0, 0, size, size).data;
  const lum = new Float32Array(size * size);
  const alpha = new Float32Array(size * size);
  const redC = new Float32Array(size * size);
  const greenC = new Float32Array(size * size);
  const blueC = new Float32Array(size * size);

  for (let i = 0; i < size * size; i++) {
    const a = imgData[i * 4 + 3] / 255;
    alpha[i] = a;
    const r = imgData[i * 4] / 255;
    const g = imgData[i * 4 + 1] / 255;
    const b = imgData[i * 4 + 2] / 255;
    redC[i] = a * r;
    greenC[i] = a * g;
    blueC[i] = a * b;
    lum[i] = a * (0.299 * r + 0.587 * g + 0.114 * b);
  }

  const candidates: Array<{
    x: number;
    y: number;
    l: number;
    w: number;
    r: number;
    g: number;
    b: number;
  }> = [];
  let maxW = 0.001;

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      if (alpha[idx] < 0.20) continue;

      // Gradient multi-canal (alpha + luminance + couleur RGB) pour tracer avec précision yeux, bouche, rayures, drapeaux
      const gxA = alpha[idx + 1] - alpha[idx - 1];
      const gyA = alpha[idx + size] - alpha[idx - size];
      const gxL = lum[idx + 1] - lum[idx - 1];
      const gyL = lum[idx + size] - lum[idx - size];
      const gxC =
        Math.abs(redC[idx + 1] - redC[idx - 1]) +
        Math.abs(greenC[idx + 1] - greenC[idx - 1]) +
        Math.abs(blueC[idx + 1] - blueC[idx - 1]);
      const gyC =
        Math.abs(redC[idx + size] - redC[idx - size]) +
        Math.abs(greenC[idx + size] - greenC[idx - size]) +
        Math.abs(blueC[idx + size] - blueC[idx - size]);

      const edge =
        Math.sqrt(gxA * gxA + gyA * gyA) * 2.4 +
        Math.sqrt(gxL * gxL + gyL * gyL) * 2.8 +
        Math.sqrt(gxC * gxC + gyC * gyC) * 1.4;

      // Priorité forte aux traits et contours nets, remplissage interne plus léger
      const w = edge + 0.12 + lum[idx] * 0.16;
      if (w > maxW) maxW = w;

      const p4 = idx * 4;
      // Plancher lumineux pour que les détails sombres (yeux, lunettes, panda) restent visibles en additif
      const r = Math.max(0.24, imgData[p4] / 255);
      const g = Math.max(0.24, imgData[p4 + 1] / 255);
      const b = Math.max(0.24, imgData[p4 + 2] / 255);
      candidates.push({ x, y, l: lum[idx], w, r, g, b });
    }
  }

  if (candidates.length < 25) {
    return { positions: build3DPlanet(count) };
  }

  const pts = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const total = candidates.length;
  let placed = 0;
  let guard = 0;

  while (placed < count && guard < count * 10) {
    guard++;
    const c = candidates[Math.floor(Math.random() * total)];
    if (Math.random() <= c.w / maxW + 0.10) {
      const nx = ((c.x / size) * 2 - 1) * 1.24;
      const ny = (1 - (c.y / size) * 2) * 1.24;
      const r2 = nx * nx + ny * ny;
      const nz = Math.max(-0.18, (0.85 - r2) * 0.20) + (c.l - 0.5) * 0.12 + (Math.random() - 0.5) * 0.018;
      pts[placed * 3] = nx + (Math.random() - 0.5) * 0.004;
      pts[placed * 3 + 1] = ny + (Math.random() - 0.5) * 0.004;
      pts[placed * 3 + 2] = nz;
      colors[placed * 3] = c.r;
      colors[placed * 3 + 1] = c.g;
      colors[placed * 3 + 2] = c.b;
      placed++;
    }
  }

  while (placed < count) {
    const c = candidates[placed % total];
    pts[placed * 3] = ((c.x / size) * 2 - 1) * 1.24;
    pts[placed * 3 + 1] = (1 - (c.y / size) * 2) * 1.24;
    pts[placed * 3 + 2] = (Math.random() - 0.5) * 0.06;
    colors[placed * 3] = c.r;
    colors[placed * 3 + 1] = c.g;
    colors[placed * 3 + 2] = c.b;
    placed++;
  }

  const out: ParticleCloudData = { positions: pts, colors };
  emojiCloudCache.set(cacheKey, out);
  return out;
}

export function generateEmojiPoints(emoji: string, count: number): Float32Array {
  return generateEmojiCloud(emoji, count).positions;
}

// Mots vides (stop-words) FR/EN à ignorer lors du choix d'un mot-clé holographique de repli
const FALLBACK_STOPWORDS = new Set([
  'alors', 'ainsi', 'apres', 'assez', 'aussi', 'autre', 'autres', 'avant', 'avec', 'avoir',
  'beaucoup', 'bien', 'bonjour', 'bonsoir', 'cette', 'ceux', 'chaque', 'chose', 'choses',
  'comme', 'comment', 'coucou', 'dans', 'depuis', 'deux', 'dire', 'dois', 'doit', 'donc',
  'dont', 'elle', 'elles', 'encore', 'enfin', 'entre', 'etais', 'etait', 'etant', 'etes',
  'etre', 'faire', 'fais', 'fait', 'faut', 'fois', 'grand', 'grande', 'hello', 'ici',
  'jamais', 'juste', 'leur', 'leurs', 'mais', 'maintenant', 'meme', 'merci', 'mieux',
  'moins', 'notre', 'nous', 'parce', 'parler', 'partir', 'passe', 'pense', 'petit', 'petite',
  'peut', 'peux', 'plus', 'point', 'pour', 'pourquoi', 'pouvoir', 'prend', 'prendre', 'pres',
  'puis', 'quand', 'quel', 'quelle', 'quelles', 'quels', 'quelque', 'quelques', 'quoi',
  'rien', 'salut', 'sans', 'savoir', 'sais', 'sait', 'sera', 'serai', 'serait', 'seulement',
  'sont', 'sous', 'souvent', 'suis', 'super', 'surtout', 'tant', 'temps', 'tous', 'tout',
  'toute', 'toutes', 'tres', 'trop', 'trouver', 'vais', 'vers', 'veut', 'veux', 'voila',
  'voir', 'votre', 'vouloir', 'vous', 'vrai', 'vraiment',
  // EN
  'about', 'after', 'again', 'also', 'always', 'because', 'before', 'being', 'between',
  'could', 'does', 'doing', 'done', 'down', 'each', 'even', 'every', 'from', 'good', 'great',
  'have', 'having', 'here', 'into', 'just', 'know', 'like', 'make', 'many', 'more', 'most',
  'much', 'need', 'never', 'only', 'other', 'over', 'really', 'right', 'said', 'same',
  'should', 'some', 'something', 'still', 'such', 'take', 'than', 'that', 'their', 'them',
  'then', 'there', 'these', 'they', 'thing', 'things', 'think', 'this', 'those', 'through',
  'time', 'under', 'very', 'want', 'well', 'were', 'what', 'when', 'where', 'which', 'while',
  'will', 'with', 'without', 'would', 'your', 'yours',
]);

/**
 * Extrait un mot-clé saillant (nom propre, concept, mot significatif de 4 à 14 lettres)
 * lorsqu'aucune silhouette 3D ni emoji ne correspond, afin de l'afficher en particules holographiques.
 */
export function extractFallbackKeyword(text: string): string | null {
  if (!text || text.trim().length < 4) return null;
  const recent = text.slice(-110);
  const rawTokens = recent.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9'-]{4,16}/g);
  if (!rawTokens || rawTokens.length === 0) return null;

  let bestWord: string | null = null;
  let bestScore = -1;

  for (let i = 0; i < rawTokens.length; i++) {
    const raw = rawTokens[i].replace(/^['-]+|['-]+$/g, '');
    if (raw.length < 4 || raw.length > 14) continue;
    const norm = normalizeText(raw);
    if (FALLBACK_STOPWORDS.has(norm)) continue;
    if (/^\d+$/.test(norm)) continue;

    // Score : favoriser les mots récents, les noms propres (majuscule en milieu de phrase) et les mots descriptifs
    let score = (i / rawTokens.length) * 3.0 + Math.min(raw.length, 10) * 0.25;
    if (i > 0 && /^[A-ZÀ-ÖØ-Þ]/.test(raw)) {
      score += 2.2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestWord = raw;
    }
  }

  if (!bestWord) return null;
  // Formater élégamment en majuscules pour une lisibilité holographique nette
  return bestWord.toUpperCase();
}

/**
 * Découpe une réponse courte (<= 48 car.) en 1 à 3 lignes équilibrées pour un rendu lisible en particules.
 */
function wrapShortTextLines(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (text.length <= maxCharsPerLine) return [text];

  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

/**
 * Transforme un mot-clé ou une réponse courte (jusqu'à ~48 caractères) en typographie holographique 3D
 * multi-lignes formée par les particules.
 */
export function generateTextPoints(text: string, count: number): Float32Array {
  const clean = (text || '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 48);
  if (!clean || typeof document === 'undefined') {
    return build3DPlanet(count);
  }

  const cacheKey = `text_${clean}_${count}`;
  const cached = shapePointCache.get(cacheKey);
  if (cached) return cached;

  const isMultiWord = clean.length > 14;
  const width = isMultiWord ? 520 : 380;
  const height = isMultiWord ? 210 : 126;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return build3DPlanet(count);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = isMultiWord ? wrapShortTextLines(clean, 17) : [clean];
  let fontSize = lines.length === 1 ? 66 : lines.length === 2 ? 48 : 38;

  const fitsAll = (fs: number) => {
    ctx.font = `900 ${fs}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
    return lines.every((line) => ctx.measureText(line).width <= width - 36);
  };

  while (!fitsAll(fontSize) && fontSize > 22) {
    fontSize -= 2;
  }

  ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;
  const lineHeight = fontSize * 1.18;
  const totalHeight = lineHeight * lines.length;
  const startY = height / 2 - totalHeight / 2 + lineHeight / 2;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], width / 2, startY + i * lineHeight);
  }

  const data = ctx.getImageData(0, 0, width, height).data;
  const coords: Array<[number, number]> = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 90) {
        coords.push([x, y]);
      }
    }
  }

  if (coords.length < 20) {
    return build3DPlanet(count);
  }

  const pts = new Float32Array(count * 3);
  const aspect = width / height;
  const maxSpan = isMultiWord ? 1.56 : 1.42;
  for (let i = 0; i < count; i++) {
    const pick = coords[Math.floor(Math.random() * coords.length)];
    const nx = ((pick[0] / width) * 2 - 1) * maxSpan;
    const ny = (1 - (pick[1] / height) * 2) * (maxSpan / aspect);
    // Léger arc cylindrique holographique en Z
    const nz = Math.cos(nx * 0.78) * 0.12 + (Math.random() - 0.5) * 0.025;

    pts[i * 3] = nx + (Math.random() - 0.5) * 0.004;
    pts[i * 3 + 1] = ny + (Math.random() - 0.5) * 0.004;
    pts[i * 3 + 2] = nz;
  }

  shapePointCache.set(cacheKey, pts);
  return pts;
}
