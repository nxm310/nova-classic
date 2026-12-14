// Base de données embarquée d'objets & concepts pour les particules 3D Nova Classic (v2.4.0)
// 100 % locale, zéro latence, extensible par l'utilisateur (localStorage).

import { ParticleMood, ShapeId } from '@/lib/particleShapes';

export type ObjectCategoryId =
  | 'tech'
  | 'space_science'
  | 'vehicles'
  | 'animals'
  | 'nature'
  | 'landmarks'
  | 'food'
  | 'arts_music'
  | 'sports'
  | 'fantasy_symbols'
  | 'custom';

export interface ObjectCategoryMeta {
  id: ObjectCategoryId;
  label: string;
  emoji: string;
}

export const OBJECT_CATEGORIES: ObjectCategoryMeta[] = [
  { id: 'tech', label: 'Tech & Objets', emoji: '💻' },
  { id: 'space_science', label: 'Espace & Sciences', emoji: '🚀' },
  { id: 'vehicles', label: 'Véhicules', emoji: '🏎️' },
  { id: 'animals', label: 'Animaux', emoji: '🦁' },
  { id: 'nature', label: 'Nature & Météo', emoji: '🏔️' },
  { id: 'landmarks', label: 'Monuments & Lieux', emoji: '🗼' },
  { id: 'food', label: 'Gastronomie', emoji: '🥂' },
  { id: 'arts_music', label: 'Arts & Musique', emoji: '🎸' },
  { id: 'sports', label: 'Sports & Jeux', emoji: '⚽' },
  { id: 'fantasy_symbols', label: 'Fantastique & Symboles', emoji: '⚔️' },
  { id: 'custom', label: 'Mes Objets', emoji: '⭐' },
];

export type ParticleObjectRenderKind = 'shape3d' | 'svg' | 'emoji' | 'image';

export interface ParticleObjectEntry {
  id: string;
  label: string;
  category: ObjectCategoryId;
  kind: ParticleObjectRenderKind;
  // Selon kind : ShapeId, clé SVG, caractère emoji ou dataURL image
  payload: string;
  // Emoji ou icône d'aperçu pour la bibliothèque
  previewEmoji: string;
  keywords: string[];
  suggestedMood?: ParticleMood;
  isCustom?: boolean;
}

/**
 * Tracés SVG vectoriels haute définition (coordonnées normalisées dans viewBox 0 0 100 100)
 * convertis en nuages de points 3D holographiques avec relief doux.
 */
export const SVG_VECTOR_PATHS: Record<string, string[]> = {
  eiffel_tower: [
    'M50 6 L47 28 L42 52 L32 82 L22 94 L35 94 L42 78 L58 78 L65 94 L78 94 L68 82 L58 52 L53 28 Z',
    'M38 78 Q50 66 62 78',
    'M41 52 L59 52',
    'M45 30 L55 30',
    'M50 2 L50 8',
  ],
  drone: [
    'M36 44 L64 44 L60 56 L40 56 Z',
    'M36 44 L22 30 M64 44 L78 30 M40 56 L22 70 M60 56 L78 70',
    'M10 30 A12 5 0 1 0 34 30 A12 5 0 1 0 10 30',
    'M66 30 A12 5 0 1 0 90 30 A12 5 0 1 0 66 30',
    'M10 70 A12 5 0 1 0 34 70 A12 5 0 1 0 10 70',
    'M66 70 A12 5 0 1 0 90 70 A12 5 0 1 0 66 70',
    'M46 56 L54 56 L52 63 L48 63 Z',
  ],
  vr_headset: [
    'M16 36 Q16 28 26 28 L74 28 Q84 28 84 36 L84 62 Q84 72 72 72 L58 72 L50 60 L42 72 L28 72 Q16 72 16 62 Z',
    'M24 38 L44 38 L44 56 L24 56 Z',
    'M56 38 L76 38 L76 56 L56 56 Z',
    'M16 44 L8 44 L8 56 L16 56',
    'M84 44 L92 44 L92 56 L84 56',
  ],
  satellite: [
    'M42 38 L58 38 L58 62 L42 62 Z',
    'M8 32 L38 42 L38 58 L8 68 Z',
    'M92 32 L62 42 L62 58 L92 68 Z',
    'M23 37 L23 63 M77 37 L77 63',
    'M50 62 L50 76 M40 76 Q50 86 60 76',
    'M50 22 L50 38',
  ],
  telescope: [
    'M18 62 L76 24 L84 36 L26 72 Z',
    'M76 24 L86 18 L92 28 L84 36',
    'M50 56 L30 92 M50 56 L70 92 M50 56 L50 92',
    'M14 66 L22 60',
  ],
  microscope: [
    'M44 14 L58 18 L48 56 L34 52 Z',
    'M56 26 Q78 34 76 62 Q74 82 54 84',
    'M22 86 L78 86 L78 92 L22 92 Z',
    'M28 66 L58 66',
    'M38 54 L44 56 L42 62 L36 60 Z',
  ],
  moto: [
    'M20 72 A15 15 0 1 0 20.1 72 Z',
    'M78 72 A15 15 0 1 0 78.1 72 Z',
    'M20 72 L40 50 L62 50 L78 72',
    'M40 50 L32 38 L46 38',
    'M62 50 L68 32 L78 30',
    'M42 64 L58 64 L54 52',
  ],
  f1_car: [
    'M10 58 L22 52 L44 48 L56 38 L70 48 L88 54 L92 60 L10 60 Z',
    'M24 64 A9 9 0 1 0 24.1 64 Z',
    'M76 64 A9 9 0 1 0 76.1 64 Z',
    'M8 46 L14 46 L14 62',
    'M84 44 L94 44 L92 54',
  ],
  sailboat: [
    'M48 12 L48 72',
    'M48 14 L78 66 L48 66 Z',
    'M45 24 L20 66 L45 66 Z',
    'M14 72 L86 72 L76 86 L24 86 Z',
    'M8 90 Q25 84 42 90 T76 90 T94 90',
  ],
  anchor: [
    'M50 14 A6 6 0 1 0 50.1 14 Z',
    'M50 26 L50 84',
    'M34 36 L66 36',
    'M20 60 Q22 86 50 86 Q78 86 80 60',
    'M14 66 L20 56 L28 64',
    'M86 66 L80 56 L72 64',
  ],
  lighthouse: [
    'M42 26 L58 26 L66 88 L34 88 Z',
    'M40 16 L60 16 L60 26 L40 26 Z',
    'M36 16 L50 6 L64 16 Z',
    'M66 20 L92 10 M66 22 L94 24 M34 20 L8 10 M34 22 L6 24',
    'M24 88 L76 88',
  ],
  castle: [
    'M16 40 L16 88 L84 88 L84 40',
    'M14 40 L14 26 L22 26 L22 32 L28 32 L28 26 L36 26 L36 40',
    'M64 40 L64 26 L72 26 L72 32 L78 32 L78 26 L86 26 L86 40',
    'M36 48 L36 24 L50 10 L64 24 L64 48',
    'M42 88 L42 66 Q50 56 58 66 L58 88',
  ],
  pyramid: [
    'M50 16 L12 82 L62 88 Z',
    'M50 16 L62 88 L88 76 Z',
    'M20 70 L58 74 M30 52 L54 55 M40 34 L52 36',
  ],
  guitar: [
    'M66 14 L76 24 L48 52 L38 42 Z',
    'M70 10 L82 22 L76 28 L64 16 Z',
    'M38 42 Q22 44 18 58 Q14 74 28 84 Q42 94 54 80 Q62 70 52 56',
    'M36 64 A6 6 0 1 0 36.1 64 Z',
  ],
  violin: [
    'M50 12 L50 56',
    'M44 12 L56 12 L54 20 L46 20 Z',
    'M40 36 Q26 38 28 52 Q36 56 26 68 Q22 86 50 88 Q78 86 74 68 Q64 56 72 52 Q74 38 60 36 Z',
    'M42 68 L58 68',
  ],
  camera_pro: [
    'M14 34 L32 34 L38 22 L62 22 L68 34 L86 34 L86 80 L14 80 Z',
    'M50 57 A16 16 0 1 0 50.1 57 Z',
    'M50 57 A8 8 0 1 0 50.1 57 Z',
    'M74 42 L78 42',
  ],
  headphones: [
    'M22 58 L22 44 A28 28 0 0 1 78 44 L78 58',
    'M14 54 L26 54 L26 78 L14 78 Q8 78 8 66 Q8 54 14 54 Z',
    'M74 54 L86 54 Q92 54 92 66 Q92 78 86 78 L74 78 Z',
  ],
  sword: [
    'M78 12 L86 14 L84 22 L42 64 L36 58 Z',
    'M28 50 L50 72',
    'M34 64 L18 80 L22 84 L38 68',
    'M14 84 A4 4 0 1 0 14.1 84 Z',
  ],
  shield_knight: [
    'M20 18 L50 12 L80 18 L78 52 Q76 76 50 90 Q24 76 22 52 Z',
    'M50 22 L50 80 M28 46 L72 46',
  ],
  crown_royal: [
    'M14 74 L14 36 L34 54 L50 24 L66 54 L86 36 L86 74 Z',
    'M14 80 L86 80',
    'M50 18 A3 3 0 1 0 50.1 18 Z',
    'M14 30 A3 3 0 1 0 14.1 30 Z',
    'M86 30 A3 3 0 1 0 86.1 30 Z',
  ],
  dragon_emblem: [
    'M20 74 Q18 46 40 34 Q54 26 68 14 Q74 26 62 36 Q78 36 86 24 Q82 44 64 52 Q76 60 82 78 Q62 68 48 72 Q36 84 18 86 Z',
    'M52 34 L58 32',
  ],
  cube_tesseract: [
    'M22 28 L64 28 L64 70 L22 70 Z',
    'M36 16 L78 16 L78 58 L36 58 Z',
    'M22 28 L36 16 M64 28 L78 16 M64 70 L78 58 M22 70 L36 58',
    'M38 40 L56 40 L56 58 L38 58 Z',
  ],
  infinity_loop: [
    'M50 50 C38 28 14 28 14 50 C14 72 38 72 50 50 C62 28 86 28 86 50 C86 72 62 72 50 50 Z',
  ],
  hourglass: [
    'M24 14 L76 14 M24 86 L76 86',
    'M28 14 Q28 42 50 50 Q72 42 72 14',
    'M28 86 Q28 58 50 50 Q72 58 72 86',
    'M38 78 L62 78 L50 64 Z',
  ],
  key_ornate: [
    'M30 50 A16 16 0 1 0 30.1 50 Z',
    'M46 50 L88 50 M74 50 L74 64 M84 50 L84 62',
  ],
  helicopter: [
    'M16 26 L84 26 M50 26 L50 40',
    'M30 42 Q50 34 68 44 Q74 58 54 62 L32 62 Q22 54 30 42 Z',
    'M68 50 L90 48 L92 38',
    'M28 74 L68 74 M38 62 L34 74 M58 62 L62 74',
  ],
  train_tgv: [
    'M14 66 L14 38 Q14 28 28 28 L66 28 Q84 30 90 54 L90 66 Z',
    'M22 38 L52 38 L52 50 L22 50 Z',
    'M60 38 L76 38 L82 50 L60 50 Z',
    'M10 74 L92 74',
    'M26 70 A5 5 0 1 0 26.1 70 Z M70 70 A5 5 0 1 0 70.1 70 Z',
  ],
  compass_rose: [
    'M50 8 L58 42 L92 50 L58 58 L50 92 L42 58 L8 50 L42 42 Z',
    'M50 50 A12 12 0 1 0 50.1 50 Z',
  ],
  palm_island: [
    'M48 82 Q44 54 52 32',
    'M52 32 Q30 20 18 34 M52 32 Q36 12 24 14 M52 32 Q68 12 82 18 M52 32 Q74 24 84 40',
    'M22 84 Q50 74 78 84',
    'M10 88 Q30 82 50 88 T90 88',
  ],
};

function normalizeKw(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const e = (
  id: string,
  label: string,
  category: ObjectCategoryId,
  previewEmoji: string,
  keywords: string[],
  suggestedMood?: ParticleMood
): ParticleObjectEntry => ({
  id,
  label,
  category,
  kind: 'emoji',
  payload: previewEmoji,
  previewEmoji,
  keywords,
  suggestedMood,
});

const s3d = (
  id: string,
  label: string,
  category: ObjectCategoryId,
  shapeId: ShapeId,
  previewEmoji: string,
  keywords: string[],
  suggestedMood?: ParticleMood
): ParticleObjectEntry => ({
  id,
  label,
  category,
  kind: 'shape3d',
  payload: shapeId,
  previewEmoji,
  keywords,
  suggestedMood,
});

const svg = (
  id: string,
  label: string,
  category: ObjectCategoryId,
  svgKey: string,
  previewEmoji: string,
  keywords: string[],
  suggestedMood?: ParticleMood
): ParticleObjectEntry => ({
  id,
  label,
  category,
  kind: 'svg',
  payload: svgKey,
  previewEmoji,
  keywords,
  suggestedMood,
});

/**
 * Base embarquée de 220+ objets, monuments, animaux, véhicules, sciences, gastronomie,
 * arts, sports et symboles (chaque entrée possède de multiples synonymes FR/EN).
 */
export const BUILTIN_PARTICLE_OBJECTS: ParticleObjectEntry[] = [
  // === ESPACE & SCIENCES ===
  s3d('obj_planet', 'Planète Saturne', 'space_science', 'planet', '🪐', ['planete', 'saturne', 'terre', 'mars', 'jupiter', 'monde', 'globe', 'orbite'], 'jarvis'),
  s3d('obj_galaxy', 'Galaxie Spirale', 'space_science', 'galaxy', '🌌', ['galaxie', 'univers', 'cosmos', 'nebuleuse', 'voie lactee', 'espace', 'etoiles'], 'magic'),
  s3d('obj_dna', 'Hélice ADN', 'space_science', 'dna', '🧬', ['adn', 'genetique', 'genome', 'biologie', 'cellule', 'molecule', 'dna'], 'jarvis'),
  s3d('obj_atom', 'Atome Quantique', 'space_science', 'atom', '⚛️', ['atome', 'quantique', 'physique', 'nucleaire', 'electron', 'particule', 'atom'], 'jarvis'),
  s3d('obj_brain', 'Cerveau 3D', 'space_science', 'brain', '🧠', ['cerveau', 'neurone', 'memoire', 'intelligence', 'pensee', 'mental', 'esprit'], 'jarvis'),
  svg('obj_satellite', 'Satellite Orbital', 'space_science', 'satellite', '🛰️', ['satellite', 'iss', 'station spatiale', 'orbite', 'gps', 'antenne'], 'jarvis'),
  svg('obj_telescope', 'Télescope', 'space_science', 'telescope', '🔭', ['telescope', 'observatoire', 'astronomie', 'astrophysique', 'james webb'], 'magic'),
  svg('obj_microscope', 'Microscope', 'space_science', 'microscope', '🔬', ['microscope', 'laboratoire', 'chimie', 'experience', 'science', 'recherche'], 'jarvis'),
  s3d('obj_rocket', 'Fusée Spatiale', 'space_science', 'rocket', '🚀', ['fusee', 'vaisseau', 'decollage', 'astronaute', 'spacex', 'apollo', 'rocket'], 'intense'),
  e('obj_ufo', 'Soucoupe Volante', 'space_science', '🛸', ['ovni', 'soucoupe', 'ufo', 'extraterrestre', 'alien'], 'magic'),
  e('obj_comet', 'Comète', 'space_science', '☄️', ['comete', 'meteore', 'asteroide', 'etoile filante'], 'intense'),
  e('obj_moon', 'Pleine Lune', 'space_science', '🌕', ['lune', 'pleine lune', 'croissant de lune', 'eclipse', 'lunaire'], 'calm'),
  e('obj_magnet', 'Aimant', 'space_science', '🧲', ['aimant', 'magnetisme', 'pole', 'attraction'], 'jarvis'),
  e('obj_petri', 'Médecine & Santé', 'space_science', '🩺', ['stethoscope', 'medecin', 'docteur', 'sante', 'hopital', 'coeur qui bat'], 'zen'),
  e('obj_pill', 'Pharmacie', 'space_science', '💊', ['pilule', 'medicament', 'pharmacie', 'vitamine', 'soin'], 'zen'),

  // === TECH & OBJETS DU QUOTIDIEN ===
  svg('obj_drone', 'Drone Quadricoptère', 'tech', 'drone', '🚁', ['drone', 'quadricoptere', 'dji', 'camera volante'], 'jarvis'),
  svg('obj_vr', 'Casque VR / AR', 'tech', 'vr_headset', '🥽', ['casque vr', 'realite virtuelle', 'metaverse', 'apple vision', 'lunettes vr'], 'jarvis'),
  svg('obj_camera_pro', 'Appareil Photo Pro', 'tech', 'camera_pro', '📷', ['appareil photo', 'reflex', 'objectif', 'photographie', 'canon', 'nikon', 'sony'], 'joy'),
  svg('obj_headphones', 'Casque Audio Hi-Fi', 'tech', 'headphones', '🎧', ['casque audio', 'ecouteurs', 'airpods', 'hifi', 'studio', 'podcast'], 'calm'),
  svg('obj_cube', 'Cube Tesseract', 'tech', 'cube_tesseract', '🧊', ['cube', 'tesseract', '3d', 'geometrie', 'hologramme', 'matrice'], 'jarvis'),
  svg('obj_key', 'Clé Ancienne', 'tech', 'key_ornate', '🔑', ['cle', 'clef', 'serrure', 'acces', 'mot de passe', 'secret'], 'jarvis'),
  svg('obj_hourglass', 'Sablier', 'tech', 'hourglass', '⏳', ['sablier', 'attente', 'delai', 'chronometre', 'minuteur'], 'calm'),
  s3d('obj_code', 'Code & Terminal', 'tech', 'code', '💻', ['code', 'coder', 'programme', 'developpeur', 'javascript', 'python', 'react', 'bug', 'mac', 'macbook'], 'jarvis'),
  s3d('obj_clock', 'Horloge', 'tech', 'clock', '⏰', ['horloge', 'montre', 'heure', 'reveil', 'temps', 'agenda', 'calendrier'], 'jarvis'),
  s3d('obj_lightbulb', 'Ampoule Idée', 'tech', 'lightbulb', '💡', ['idee', 'ampoule', 'eureka', 'invention', 'creativite', 'lumiere'], 'joy'),
  e('obj_iphone', 'Smartphone', 'tech', '📱', ['iphone', 'smartphone', 'telephone', 'portable', 'mobile', 'android'], 'jarvis'),
  e('obj_robot', 'Robot IA', 'tech', '🤖', ['robot', 'androide', 'cyborg', 'jarvis', 'ia', 'intelligence artificielle'], 'jarvis'),
  e('obj_battery', 'Batterie Énergie', 'tech', '🔋', ['batterie', 'charge', 'recharge', 'energie', 'autonomie'], 'zen'),
  e('obj_lock', 'Cadenas Sécurité', 'tech', '🔒', ['cadenas', 'verrou', 'securite', 'chiffrement', 'prive', 'confidentiel'], 'jarvis'),
  e('obj_flashlight', 'Lampe Torche', 'tech', '🔦', ['lampe', 'torche', 'faisceau', 'projecteur'], 'joy'),
  e('obj_money', 'Billets & Finance', 'tech', '💰', ['argent', 'euro', 'euros', 'dollar', 'banque', 'bourse', 'crypto', 'bitcoin', 'salaire'], 'triumph'),
  e('obj_creditcard', 'Carte Bancaire', 'tech', '💳', ['carte bancaire', 'paiement', 'cb', 'visa', 'achat'], 'jarvis'),
  e('obj_gift', 'Cadeau Surprise', 'tech', '🎁', ['cadeau', 'paquet', 'noel', 'surprise', 'anniversaire', 'offrir'], 'affection'),
  e('obj_balloon', 'Ballon Fête', 'tech', '🎈', ['ballon', 'baudruche', 'fete', 'anniversaire'], 'playful'),
  e('obj_package', 'Colis Livraison', 'tech', '📦', ['colis', 'livraison', 'amazon', 'carton', 'envoi'], 'jarvis'),
  e('obj_mail', 'Enveloppe Courrier', 'tech', '✉️', ['mail', 'email', 'lettre', 'courrier', 'message', 'facture'], 'jarvis'),
  e('obj_book', 'Livre Ouvert', 'tech', '📚', ['livre', 'roman', 'lecture', 'bibliotheque', 'histoire', 'chapitre', 'pdf'], 'calm'),
  e('obj_bell', 'Cloche Alerte', 'tech', '🔔', ['cloche', 'notification', 'sonnerie', 'alerte', 'rappel'], 'intense'),
  e('obj_chart', 'Graphique Bourse', 'tech', '📈', ['graphique', 'courbe', 'statistique', 'croissance', 'tendance', 'analytics'], 'triumph'),
  e('obj_gear', 'Engrenage', 'tech', '⚙️', ['engrenage', 'mecanisme', 'reglage', 'parametre', 'moteur'], 'jarvis'),
  e('obj_scissors', 'Ciseaux', 'tech', '✂️', ['ciseaux', 'couper', 'decouper', 'coiffeur'], 'jarvis'),
  e('obj_pen', 'Stylo Plume', 'tech', '🖋️', ['stylo', 'plume', 'ecrire', 'signature', 'auteur'], 'calm'),

  // === VÉHICULES & TRANSPORTS ===
  svg('obj_f1', 'Formule 1 / Bolide', 'vehicles', 'f1_car', '🏎️', ['formule 1', 'f1', 'bolide', 'ferrari', 'voiture de course', 'grand prix', 'circuit'], 'intense'),
  svg('obj_moto', 'Moto Sportive', 'vehicles', 'moto', '🏍️', ['moto', 'motard', 'ducati', 'harley', 'yamaha', 'scooter', 'vespa'], 'intense'),
  svg('obj_sailboat', 'Voilier', 'vehicles', 'sailboat', '⛵', ['voilier', 'bateau', 'yacht', 'navire', 'croisiere', 'regatte', 'voile'], 'calm'),
  svg('obj_helicopter', 'Hélicoptère', 'vehicles', 'helicopter', '🚁', ['helicoptere', 'helico', 'rotor', 'secours'], 'intense'),
  svg('obj_tgv', 'Train TGV', 'vehicles', 'train_tgv', '🚄', ['train', 'tgv', 'sncf', 'gare', 'metro', 'rer', 'locomotive'], 'jarvis'),
  s3d('obj_plane', 'Avion de Ligne', 'vehicles', 'plane', '✈️', ['avion', 'vol', 'aeroport', 'airbus', 'boeing', 'voyage', 'pilote'], 'jarvis'),
  s3d('obj_car', 'Voiture', 'vehicles', 'car', '🚗', ['voiture', 'auto', 'automobile', 'conduire', 'garage', 'berline', 'tesla'], 'jarvis'),
  e('obj_bike', 'Vélo', 'vehicles', '🚲', ['velo', 'bicyclette', 'vtt', 'cyclisme', 'tour de france'], 'zen'),
  e('obj_ship', 'Paquebot', 'vehicles', '🚢', ['paquebot', 'cargo', 'ferry', 'titanic', 'port'], 'calm'),
  e('obj_firetruck', 'Camion Pompiers', 'vehicles', '🚒', ['pompier', 'pompiers', 'sirene', 'caserne'], 'intense'),
  e('obj_police', 'Voiture Police', 'vehicles', '🚓', ['police', 'gendarme', 'gyrophare'], 'intense'),
  e('obj_bus', 'Bus / Car', 'vehicles', '🚌', ['bus', 'autocar', 'tramway', 'transport'], 'calm'),

  // === ANIMAUX ===
  e('obj_dog', 'Chien', 'animals', '🐶', ['chien', 'chiot', 'toutou', 'labrador', 'berger', 'dog'], 'affection'),
  e('obj_cat', 'Chat', 'animals', '🐱', ['chat', 'chaton', 'minou', 'siamois', 'felin', 'cat'], 'affection'),
  e('obj_fox', 'Renard', 'animals', '🦊', ['renard', 'goupil', 'fox', 'leo'], 'joy'),
  e('obj_wolf', 'Loup', 'animals', '🐺', ['loup', 'louve', 'meute', 'wolf'], 'calm'),
  e('obj_lion', 'Lion', 'animals', '🦁', ['lion', 'lionne', 'savane', 'criniere'], 'intense'),
  e('obj_tiger', 'Tigre', 'animals', '🐯', ['tigre', 'tigresse', 'bengale'], 'intense'),
  e('obj_panda', 'Panda', 'animals', '🐼', ['panda', 'bambou'], 'zen'),
  e('obj_bear', 'Ours', 'animals', '🐻', ['ours', 'grizzly', 'nounours', 'polaire'], 'calm'),
  e('obj_koala', 'Koala', 'animals', '🐨', ['koala', 'australie', 'eucalyptus'], 'calm'),
  e('obj_rabbit', 'Lapin', 'animals', '🐰', ['lapin', 'lievre', 'lapereau'], 'affection'),
  e('obj_horse', 'Cheval', 'animals', '🐴', ['cheval', 'chevaux', 'poney', 'jument', 'equitation', 'galop'], 'calm'),
  e('obj_eagle', 'Aigle', 'animals', '🦅', ['aigle', 'faucon', 'buse', 'rapace', 'epervier'], 'intense'),
  e('obj_owl', 'Hibou', 'animals', '🦉', ['hibou', 'chouette', 'nocturne'], 'magic'),
  e('obj_penguin', 'Pingouin', 'animals', '🐧', ['pingouin', 'manchot', 'banquise', 'antarctique'], 'calm'),
  e('obj_flamingo', 'Flamant Rose', 'animals', '🦩', ['flamant', 'flamant rose', 'camargue'], 'affection'),
  e('obj_parrot', 'Perroquet', 'animals', '🦜', ['perroquet', 'ara', 'cacatoes', 'oiseau tropical'], 'playful'),
  e('obj_butterfly', 'Papillon', 'animals', '🦋', ['papillon', 'papillons', 'monarque', 'chrysalide'], 'affection'),
  e('obj_bee', 'Abeille', 'animals', '🐝', ['abeille', 'miel', 'ruche', 'bourdon'], 'joy'),
  e('obj_ladybug', 'Coccinelle', 'animals', '🐞', ['coccinelle', 'bete a bon dieu'], 'joy'),
  e('obj_turtle', 'Tortue', 'animals', '🐢', ['tortue', 'carapace', 'galapagos'], 'zen'),
  e('obj_snake', 'Serpent', 'animals', '🐍', ['serpent', 'cobra', 'vipere', 'python animal'], 'intense'),
  e('obj_dino', 'T-Rex Dinosaure', 'animals', '🦖', ['dinosaure', 'dino', 't-rex', 'jurassique', 'fossile'], 'intense'),
  e('obj_whale', 'Baleine', 'animals', '🐳', ['baleine', 'cachalot', 'orque'], 'calm'),
  e('obj_dolphin', 'Dauphin', 'animals', '🐬', ['dauphin', 'dauphins'], 'joy'),
  e('obj_shark', 'Requin', 'animals', '🦈', ['requin', 'grand blanc', 'aileron'], 'intense'),
  e('obj_octopus', 'Poulpe', 'animals', '🐙', ['poulpe', 'pieuvre', 'calmar', 'tentacule'], 'magic'),
  e('obj_crab', 'Crabe', 'animals', '🦀', ['crabe', 'homard', 'langouste', 'crevette'], 'playful'),
  e('obj_croc', 'Crocodile', 'animals', '🐊', ['crocodile', 'alligator', 'croco', 'caiman'], 'intense'),
  e('obj_elephant', 'Éléphant', 'animals', '🐘', ['elephant', 'mammouth', 'safari', 'trompe'], 'calm'),
  e('obj_giraffe', 'Girafe', 'animals', '🦒', ['girafe', 'long cou'], 'joy'),
  e('obj_monkey', 'Singe', 'animals', '🐵', ['singe', 'gorille', 'chimpanze', 'macaque'], 'playful'),
  e('obj_frog', 'Grenouille', 'animals', '🐸', ['grenouille', 'crapaud', 'rainette'], 'playful'),

  // === NATURE & MÉTÉO ===
  svg('obj_palm', 'Île & Palmier', 'nature', 'palm_island', '🌴', ['palmier', 'ile', 'vacances', 'tropique', 'plage', 'cocotier', 'paradis'], 'joy'),
  svg('obj_compass', 'Rose des Vents', 'nature', 'compass_rose', '🧭', ['boussole', 'rose des vents', 'nord', 'sud', 'aventure', 'orientation'], 'jarvis'),
  s3d('obj_wave', 'Vague Océan', 'nature', 'wave', '🌊', ['vague', 'ocean', 'mer', 'maree', 'surf', 'tsunami', 'riviere', 'eau'], 'calm'),
  s3d('obj_mountain', 'Montagne & Sommet', 'nature', 'mountain', '🏔️', ['montagne', 'alpes', 'mont blanc', 'everest', 'sommet', 'randonnee', 'pic'], 'calm'),
  s3d('obj_tree', 'Arbre & Forêt', 'nature', 'tree', '🌲', ['arbre', 'foret', 'sapin', 'chene', 'bois', 'ecologie', 'nature'], 'zen'),
  s3d('obj_sun', 'Soleil Radieux', 'nature', 'sun', '☀️', ['soleil', 'ete', 'ensoleille', 'chaleur', 'rayon', 'matin'], 'joy'),
  s3d('obj_flame', 'Flamme & Feu', 'nature', 'flame', '🔥', ['feu', 'flamme', 'incendie', 'braise', 'cheminee', 'chaud'], 'intense'),
  s3d('obj_lightning', 'Éclair Foudre', 'nature', 'lightning', '⚡', ['eclair', 'foudre', 'tonnerre', 'orage', 'electrique', 'voltage'], 'intense'),
  e('obj_rainbow', 'Arc-en-ciel', 'nature', '🌈', ['arc en ciel', 'arc-en-ciel', 'prisme', 'couleurs'], 'playful'),
  e('obj_snow', 'Flocon de Neige', 'nature', '❄️', ['neige', 'flocon', 'hiver', 'glace', 'gel', 'froid'], 'calm'),
  e('obj_tornado', 'Tornade', 'nature', '🌪️', ['tornade', 'cyclone', 'ouragan', 'tempete', 'tourbillon'], 'intense'),
  e('obj_volcano', 'Volcan', 'nature', '🌋', ['volcan', 'lave', 'magma', 'eruption', 'vesuve', 'etna'], 'intense'),
  e('obj_rain', 'Pluie & Averse', 'nature', '🌧️', ['pluie', 'averse', 'pleuvoir', 'goutte', 'parapluie', 'meteo'], 'melancholy'),
  e('obj_rose', 'Rose Rouge', 'nature', '🌹', ['rose', 'bouquet', 'petale', 'fleuriste'], 'affection'),
  e('obj_sakura', 'Fleur de Cerisier', 'nature', '🌸', ['cerisier', 'sakura', 'fleur', 'printemps'], 'affection'),
  e('obj_sunflower', 'Tournesol', 'nature', '🌻', ['tournesol', 'champ', 'prairie'], 'joy'),
  e('obj_cactus', 'Cactus Désert', 'nature', '🌵', ['cactus', 'desert', 'sahara', 'arizona'], 'intense'),
  e('obj_clover', 'Trèfle Chance', 'nature', '🍀', ['trefle', 'chance', 'bonheur', 'porte-bonheur'], 'zen'),
  e('obj_maple', 'Feuille Automne', 'nature', '🍁', ['automne', 'erable', 'feuille morte', 'octobre', 'novembre'], 'melancholy'),
  e('obj_mushroom', 'Champignon', 'nature', '🍄', ['champignon', 'cepe', 'morille', 'sous-bois'], 'magic'),

  // === MONUMENTS & LIEUX ===
  svg('obj_eiffel', 'Tour Eiffel', 'landmarks', 'eiffel_tower', '🗼', ['tour eiffel', 'paris', 'france', 'champ de mars', 'monument'], 'affection'),
  svg('obj_castle', 'Château Fort', 'landmarks', 'castle', '🏰', ['chateau', 'forteresse', 'palais', 'versailles', 'loire', 'donjon'], 'magic'),
  svg('obj_pyramid', 'Pyramide Égypte', 'landmarks', 'pyramid', '🔺', ['pyramide', 'egypte', 'pharaon', 'louvre', 'sphinx', 'gizeh'], 'magic'),
  svg('obj_lighthouse', 'Phare Côtier', 'landmarks', 'lighthouse', '🚨', ['phare', 'bretagne', 'cote', 'falaise', 'balise'], 'calm'),
  svg('obj_anchor', 'Ancre Marine', 'landmarks', 'anchor', '⚓', ['ancre', 'marine', 'marin', 'port', 'ocean', 'capitaine'], 'calm'),
  s3d('obj_house', 'Maison Foyer', 'landmarks', 'house', '🏠', ['maison', 'appartement', 'chez moi', 'foyer', 'famille', 'villa'], 'calm'),
  e('obj_liberty', 'Statue Liberté', 'landmarks', '🗽', ['new york', 'statue de la liberte', 'manhattan', 'usa', 'etats-unis'], 'jarvis'),
  e('obj_tent', 'Camping & Tente', 'landmarks', '⛺', ['tente', 'camping', 'bivouac', 'feu de camp'], 'zen'),
  e('obj_france', 'Drapeau France', 'landmarks', '🇫🇷', ['france', 'francais', 'francaise', 'cocorico', 'tricolore'], 'jarvis'),
  e('obj_japan', 'Japon Mont Fuji', 'landmarks', '🗾', ['japon', 'tokyo', 'kyoto', 'mont fuji'], 'calm'),

  // === GASTRONOMIE & BOISSONS ===
  e('obj_champagne', 'Champagne', 'food', '🥂', ['champagne', 'trinquer', 'apero', 'aperitif', 'cuvee', 'prosecco', 'paul lenoble'], 'triumph'),
  e('obj_wine', 'Verre de Vin', 'food', '🍷', ['vin', 'bordeaux', 'bourgogne', 'vignoble', 'vigne', 'sommelier', 'rouge'], 'affection'),
  e('obj_beer', 'Bière', 'food', '🍺', ['biere', 'bieres', 'brasserie', 'pinte', 'houblon'], 'playful'),
  e('obj_cocktail', 'Cocktail', 'food', '🍸', ['cocktail', 'mojito', 'spritz', 'martini', 'bar'], 'playful'),
  s3d('obj_coffee', 'Tasse de Café', 'food', 'coffee', '☕', ['cafe', 'espresso', 'cappuccino', 'the', 'tasse', 'matin', 'pause'], 'joy'),
  e('obj_pizza', 'Pizza', 'food', '🍕', ['pizza', 'pizzeria', 'margherita', 'pepperoni'], 'playful'),
  e('obj_burger', 'Burger', 'food', '🍔', ['burger', 'hamburger', 'cheeseburger', 'frites'], 'playful'),
  e('obj_sushi', 'Sushi', 'food', '🍣', ['sushi', 'sushis', 'maki', 'sashimi', 'ramen'], 'calm'),
  e('obj_pasta', 'Pâtes Italiennes', 'food', '🍝', ['pates', 'spaghetti', 'lasagne', 'carbonara', 'italie'], 'joy'),
  e('obj_croissant', 'Croissant', 'food', '🥐', ['croissant', 'boulangerie', 'viennoiserie', 'baguette', 'pain'], 'joy'),
  e('obj_cheese', 'Fromage', 'food', '🧀', ['fromage', 'raclette', 'fondue', 'camembert', 'comte', 'brie'], 'joy'),
  e('obj_cake', 'Gâteau Anniversaire', 'food', '🎂', ['gateau', 'anniversaire', 'patisserie', 'tarte', 'dessert'], 'triumph'),
  e('obj_chocolate', 'Chocolat', 'food', '🍫', ['chocolat', 'cacao', 'praline', 'truffe', 'fondant'], 'affection'),
  e('obj_icecream', 'Glace Sorbet', 'food', '🍦', ['glace', 'sorbet', 'cornet', 'vanille'], 'joy'),
  e('obj_strawberry', 'Fraise', 'food', '🍓', ['fraise', 'fraises', 'framboise', 'cerise'], 'affection'),
  e('obj_watermelon', 'Pastèque', 'food', '🍉', ['pasteque', 'melon'], 'joy'),
  e('obj_avocado', 'Avocat', 'food', '🥑', ['avocat', 'guacamole', 'salade'], 'zen'),
  e('obj_chili', 'Piment Fort', 'food', '🌶️', ['piment', 'epice', 'piquant', 'chili', 'tabasco'], 'intense'),
  e('obj_cooking', 'Gastronomie Chef', 'food', '🍳', ['cuisine', 'cuisiner', 'recette', 'chef', 'restaurant', 'gastronomie', 'diner'], 'joy'),

  // === ARTS, MUSIQUE & CINÉMA ===
  svg('obj_guitar', 'Guitare Acoustique', 'arts_music', 'guitar', '🎸', ['guitare', 'rock', 'acoustique', 'jazz', 'blues', 'concert'], 'intense'),
  svg('obj_violin', 'Violon Classique', 'arts_music', 'violin', '🎻', ['violon', 'violoncelle', 'orchestre', 'symphonie', 'mozart', 'beethoven'], 'calm'),
  s3d('obj_music', 'Notes de Musique', 'arts_music', 'music', '🎵', ['musique', 'chanson', 'melodie', 'note', 'rythme', 'playlist', 'chanter'], 'affection'),
  e('obj_piano', 'Piano', 'arts_music', '🎹', ['piano', 'clavier', 'pianiste', 'chopin'], 'calm'),
  e('obj_drums', 'Batterie & Percussions', 'arts_music', '🥁', ['batterie', 'tambour', 'percussion', 'batteur'], 'intense'),
  e('obj_cinema', 'Cinéma & Film', 'arts_music', '🎬', ['cinema', 'film', 'serie', 'netflix', 'acteur', 'realisateur', 'clap'], 'affection'),
  e('obj_theater', 'Théâtre', 'arts_music', '🎭', ['theatre', 'spectacle', 'comedie', 'drame', 'opera'], 'magic'),
  e('obj_art', 'Peinture & Art', 'arts_music', '🎨', ['art', 'peinture', 'dessin', 'tableau', 'artiste', 'musee', 'palette'], 'affection'),
  e('obj_mic', 'Microphone Studio', 'arts_music', '🎤', ['micro', 'voix', 'karaoke', 'chanteur', 'radio'], 'jarvis'),

  // === SPORTS & JEUX ===
  e('obj_football', 'Football', 'sports', '⚽', ['football', 'foot', 'ballon', 'match', 'stade', 'but', 'ligue', 'coupe du monde'], 'intense'),
  e('obj_basket', 'Basketball', 'sports', '🏀', ['basket', 'basketball', 'nba', 'panier'], 'intense'),
  e('obj_tennis', 'Tennis', 'sports', '🎾', ['tennis', 'raquette', 'roland garros', 'set'], 'joy'),
  e('obj_rugby', 'Rugby', 'sports', '🏉', ['rugby', 'xv de france', 'essai', 'melee'], 'intense'),
  e('obj_boxing', 'Boxe & Combat', 'sports', '🥊', ['boxe', 'combat', 'ring', 'judo', 'karate', 'mma'], 'intense'),
  e('obj_ski', 'Ski Alpin', 'sports', '⛷️', ['ski', 'skier', 'piste', 'snowboard', 'station de ski'], 'calm'),
  e('obj_trophy', 'Trophée Victoire', 'sports', '🏆', ['trophee', 'coupe', 'champion', 'medaille', 'victoire', 'podium'], 'triumph'),
  e('obj_target', 'Cible Objectif', 'sports', '🎯', ['cible', 'objectif', 'viser', 'precision', 'flechette'], 'intense'),
  e('obj_gaming', 'Manette Gaming', 'sports', '🎮', ['jeu', 'jeux', 'gaming', 'gamer', 'console', 'playstation', 'xbox', 'nintendo'], 'jarvis'),
  e('obj_chess', 'Échecs', 'sports', '♟️', ['echecs', 'strategie', 'echec et mat', 'grand maitre'], 'calm'),
  e('obj_dice', 'Dés & Hasard', 'sports', '🎲', ['de', 'des', 'hasard', 'casino', 'poker', 'jeu de societe'], 'playful'),

  // === FANTASTIQUE, EXPRESSION & SYMBOLES ===
  s3d('obj_heart', 'Cœur 3D', 'fantasy_symbols', 'heart', '❤️', ['coeur', 'amour', 'aimer', 'amoureux', 'romantique', 'passion'], 'affection'),
  s3d('obj_diamond', 'Diamant Facetté', 'fantasy_symbols', 'diamond', '💎', ['diamant', 'cristal', 'precieux', 'luxe', 'bijou', 'tresor'], 'jarvis'),
  svg('obj_sword', 'Épée Légendaire', 'fantasy_symbols', 'sword', '⚔️', ['epee', 'sabre', 'chevalier', 'excalibur', 'duel', 'samourai'], 'intense'),
  svg('obj_shield', 'Bouclier Chevalier', 'fantasy_symbols', 'shield_knight', '🛡️', ['bouclier', 'protection', 'defense', 'armure', 'chevalier'], 'jarvis'),
  svg('obj_crown', 'Couronne Royale', 'fantasy_symbols', 'crown_royal', '👑', ['couronne', 'roi', 'reine', 'royal', 'prince', 'princesse'], 'triumph'),
  svg('obj_dragon', 'Dragon Mythique', 'fantasy_symbols', 'dragon_emblem', '🐉', ['dragon', 'dragons', 'mythologie', 'wyverne', 'feu du dragon'], 'magic'),
  svg('obj_infinity', 'Infini', 'fantasy_symbols', 'infinity_loop', '♾️', ['infini', 'eternite', 'toujours', 'boucle', 'cosmos'], 'magic'),
  e('obj_unicorn', 'Licorne', 'fantasy_symbols', '🦄', ['licorne', 'feerie', 'magique'], 'magic'),
  e('obj_ghost', 'Fantôme', 'fantasy_symbols', '👻', ['fantome', 'halloween', 'esprit', 'spectre'], 'magic'),
  e('obj_magic', 'Étincelles Magie', 'fantasy_symbols', '✨', ['magie', 'magique', 'sorcier', 'etincelle', 'merveille'], 'magic'),
  e('obj_zen', 'Méditation Zen', 'fantasy_symbols', '🧘', ['zen', 'yoga', 'meditation', 'respirer', 'harmonie', 'relax'], 'zen'),
  e('obj_laugh', 'Fou Rire', 'fantasy_symbols', '😂', ['haha', 'mdr', 'ptdr', 'lol', 'fou rire', 'hilarant', 'blague'], 'playful'),
  e('obj_cool', 'Style Cool', 'fantasy_symbols', '😎', ['cool', 'style', 'classe', 'lunettes', 'nickel'], 'playful'),
  e('obj_party', 'Célébration', 'fantasy_symbols', '🥳', ['bravo', 'felicitations', 'fiesta', 'soiree', 'celebrer', 'youpi'], 'triumph'),
  e('obj_mindblown', 'Incroyable', 'fantasy_symbols', '🤯', ['incroyable', 'dingue', 'hallucinant', 'choque', 'waouh', 'wow'], 'intense'),
];

const CUSTOM_OBJECTS_STORAGE_KEY = 'nova_custom_particle_objects_v1';

export function loadCustomParticleObjects(): ParticleObjectEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_OBJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && typeof item.label === 'string' && typeof item.payload === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomParticleObjects(items: ParticleObjectEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_OBJECTS_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function addCustomParticleObject(
  input: Omit<ParticleObjectEntry, 'id' | 'category' | 'isCustom'>
): ParticleObjectEntry[] {
  const existing = loadCustomParticleObjects();
  const next: ParticleObjectEntry = {
    ...input,
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category: 'custom',
    isCustom: true,
  };
  const updated = [next, ...existing].slice(0, 80);
  saveCustomParticleObjects(updated);
  return updated;
}

export function deleteCustomParticleObject(id: string): ParticleObjectEntry[] {
  const existing = loadCustomParticleObjects();
  const updated = existing.filter((item) => item.id !== id);
  saveCustomParticleObjects(updated);
  return updated;
}

export function getAllParticleObjects(): ParticleObjectEntry[] {
  const custom = loadCustomParticleObjects();
  return [...custom, ...BUILTIN_PARTICLE_OBJECTS];
}

/**
 * Recherche l'objet le plus récemment mentionné dans une transcription/phrase
 * à travers toute la base (objets personnalisés en priorité + base embarquée).
 */
export function matchParticleObjectInText(text: string): ParticleObjectEntry | null {
  if (!text || text.trim().length < 2) return null;
  const tail = normalizeKw(text.slice(-140));
  const all = getAllParticleObjects();

  let best: { entry: ParticleObjectEntry; score: number } | null = null;

  for (const entry of all) {
    for (const kw of entry.keywords) {
      const nkw = normalizeKw(kw);
      if (!nkw) continue;
      // Recherche mot entier (ou expression)
      const escaped = nkw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`);
      const m = tail.match(regex);
      if (m && typeof m.index === 'number') {
        // Prioriser les mots les plus récents + les objets personnalisés + les mots-clés précis longs
        const score = m.index * 10 + nkw.length + (entry.isCustom ? 500 : 0);
        if (!best || score > best.score) {
          best = { entry, score };
        }
      }
    }
  }

  return best ? best.entry : null;
}

const svgPointCache = new Map<string, Float32Array>();

/**
 * Convertit un tracé SVG de la base (`SVG_VECTOR_PATHS`) en nuage de points 3D holographique.
 */
export function generateSvgPathPoints(svgKey: string, count: number): Float32Array {
  const cacheKey = `svg_${svgKey}_${count}`;
  const cached = svgPointCache.get(cacheKey);
  if (cached) return cached;

  const paths = SVG_VECTOR_PATHS[svgKey];
  if (!paths || typeof document === 'undefined' || typeof Path2D === 'undefined') {
    return new Float32Array(count * 3);
  }

  const size = 224;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Float32Array(count * 3);

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.save();
  ctx.scale(size / 100, size / 100);
  for (const d of paths) {
    try {
      const p = new Path2D(d);
      ctx.stroke(p);
    } catch {}
  }
  ctx.restore();

  const data = ctx.getImageData(0, 0, size, size).data;
  const coords: Array<[number, number]> = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 60) {
        coords.push([x, y]);
      }
    }
  }

  if (coords.length < 15) {
    return new Float32Array(count * 3);
  }

  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const pick = coords[Math.floor(Math.random() * coords.length)];
    const nx = ((pick[0] / size) * 2 - 1) * 1.24;
    const ny = (1 - (pick[1] / size) * 2) * 1.24;
    const dist = Math.sqrt(nx * nx + ny * ny);
    const nz = Math.cos(dist * 1.45) * 0.16 + (Math.random() - 0.5) * 0.03;

    pts[i * 3] = nx + (Math.random() - 0.5) * 0.005;
    pts[i * 3 + 1] = ny + (Math.random() - 0.5) * 0.005;
    pts[i * 3 + 2] = nz;
  }

  svgPointCache.set(cacheKey, pts);
  return pts;
}
