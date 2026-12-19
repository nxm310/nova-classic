// Données centralisées du Changelog pour la modale Nouveautés
export interface ChangelogVersion {
  version: string;
  date: string;
  isLatest?: boolean;
  title: string;
  highlights: {
    category: string;
    description: string;
  }[];
}

export const CHANGELOG_DATA: ChangelogVersion[] = [
  {
    version: '2.4.1',
    date: '19 Décembre 2026',
    isLatest: true,
    title: 'Connexion Internet Temps Réel Permanente (Google Search + Date Live)',
    highlights: [
      {
        category: '🌐 Google Search Permanent (Chat, Repli & Appel Direct)',
        description:
          "Suppression du filtre restrictif par mots-clés : Google Search (et lecture d'URL via url_context) est désormais actif sur toutes les requêtes en Chat, sur la voie de repli generateContentStream et en Appel Direct Gemini 4 Live.",
      },
      {
        category: '🕒 Date & Heure Réelles Injectées en Direct',
        description:
          "Injection dynamique de la date et de l'heure exactes dans les instructions système pour ancrer météo, actualités, scores sportifs, cours financiers et événements récents.",
      },
    ],
  },
  {
    version: '2.4.0',
    date: '14 Décembre 2026',
    title: 'Base de Données d’Objets 3D (SVG, Modèles 3D, Emojis & Objets Perso)',
    highlights: [
      {
        category: '🗂️ Base Embarquée Hybride (11 Catégories · 700+ Mots-Clés)',
        description:
          "Tour Eiffel, drone, casque VR, Formule 1, moto, satellite, microscope, château, dragon, épée, violon, guitare, animaux, monuments, gastronomie... combinant modèles 3D volumétriques, tracés SVG haute définition et emojis couleurs 3D.",
      },
      {
        category: '🔍 Explorateur de Bibliothèque & Ajout d’Objets Personnalisés',
        description:
          "Nouveau bouton Objets en Appel Direct pour rechercher par catégorie/mot-clé, projeter instantanément n'importe quel objet ou enregistrer tes propres objets/photos avec leurs mots-clés vocaux.",
      },
    ],
  },
  {
    version: '2.3.5',
    date: '14 Décembre 2026',
    title: 'Particules Stables au Micro & Plein Écran Absolu (Bouton + Commande Vocale)',
    highlights: [
      {
        category: '🎙️ Particules Calmes Pendant Ta Parole',
        description:
          "Lorsque tu parles au micro, les particules ne bougent plus et restent sereines — elles réagissent uniquement à la voix de Nova.",
      },
      {
        category: '🖥️ Plein Écran Pur (Clic ou « Plein écran » à la Voix)',
        description:
          "En cliquant sur Plein écran ou en disant « Plein écran » / « Mode cinéma » à voix haute, l'écran passe en plein écran natif sans aucune barre haut/bas ni icône. Échap pour sortir.",
      },
    ],
  },
  {
    version: '2.3.4',
    date: '14 Décembre 2026',
    title: 'Mode Cinéma Plein Écran Pur (100 % Particules, Échap pour Sortir)',
    highlights: [
      {
        category: '🎬 Mode Cinéma Absolu',
        description:
          "En Mode Cinéma, absolument toute l'interface disparaît (en-tête, boutons, badges, transcriptions, saisie, curseur) pour ne laisser que les particules 3D sur fond noir pur. Appuyez sur Échap (ou double-clic sur mobile) pour réafficher les contrôles.",
      },
    ],
  },
  {
    version: '2.3.3',
    date: '14 Décembre 2026',
    title: 'Réponses Courtes Écrites Directement en Particules 3D',
    highlights: [
      {
        category: '💬 Typographie Holographique Multi-Lignes',
        description:
          "Lorsque Nova répond par une phrase courte (jusqu'à 46 caractères / 8 mots), les particules écrivent automatiquement toute sa réponse en 3D sur 1 à 3 lignes centrées.",
      },
    ],
  },
  {
    version: '2.3.2',
    date: '14 Décembre 2026',
    title: 'Densité x2 (11 600 Particules) & Emojis 3D Haute Définition',
    highlights: [
      {
        category: '✨ Double Densité WebGL (7 600 Mobile / 11 600 Desktop)',
        description:
          "Nombre de particules doublé avec des points plus fins et soyeux pour une nébuleuse JARVIS encore plus fluide et détaillée sans surexposition.",
      },
      {
        category: '🎯 Emojis 3D Ultra-Nets (224 px + Gradient RGB Multi-Canal)',
        description:
          "74 % des particules (~8 500 points) dessinent les emojis avec une rasterisation 224×224 px, extraction fine des contours et traits internes (yeux, sourires, rayures) et turbulence réduite.",
      },
    ],
  },
  {
    version: '2.3.1',
    date: '14 Décembre 2026',
    title: 'Correctif Connexion Live : Repli Automatique sur Voix Préconstruite',
    highlights: [
      {
        category: '🔊 Correctif Code 1007 (Prompted Voices)',
        description:
          "Si la voix sélectionnée est une voix personnalisée/prompted refusée par Gemini 4 Live au démarrage (code 1007), bascule immédiate et sans erreur vers la voix préconstruite sûre (Aoede/Kore/Puck...).",
      },
    ],
  },
  {
    version: '2.3.0',
    date: '14 Décembre 2026',
    title: '16 Couleurs & Thèmes, 10 Expressions d’Humeur & Tous les Emojis 3D en Couleurs',
    highlights: [
      {
        category: '🌈 16 Couleurs & Thèmes (dont Prisme Arc-en-ciel Spectral)',
        description:
          "7 nouveaux thèmes chromatiques (Prisme Arc-en-ciel, Coucher de Soleil, Émeraude, Rubis Écarlate, Or Royal, Améthyste, Ultraviolet) et 5 nouvelles humeurs expressives (Magie, Nostalgie, Pétillant, Triomphe, Harmonie).",
      },
      {
        category: '✨ Tous les Emojis Unicode en Particules 3D Couleurs',
        description:
          "Chaque emoji Unicode (y compris drapeaux 🇫🇷, séquences ZWJ, tons de peau et 120+ expressions parlées) est rasterisé avec ses vraies couleurs RGB en nuage de points 3D dans le shader WebGL, avec grille de test rapide dans le menu Thèmes.",
      },
    ],
  },
  {
    version: '2.2.0',
    date: '14 Décembre 2026',
    title: 'Correctif Micro Safari & Chrome + Thèmes, Emojis 3D & Mots-Clés en Particules',
    highlights: [
      {
        category: '🎙️ Correctif Micro Safari (AudioSession) & Chrome (WebSocket Live)',
        description:
          "Passage automatique d'AudioSession en mode 'play-and-record' sur Safari macOS/iOS (corrige 'AudioSession category is not compatible with audio capture') et correction de l'envoi temps réel PCM 16 kHz sur le WebSocket Chrome (@google/genai BrowserWebSocket).",
      },
      {
        category: '🎨 9 Thèmes de Particules Sélectionnables en 1 Clic',
        description:
          "Sélecteur de thèmes dans l'en-tête d'Appel Direct : Auto (Humeur), JARVIS Cyan, Nébuleuse, Solaire Or, Aurore Boréale, Matrix Néon, Cyber Rose, Magma Feu et Glace Polaire (mémorisé localement).",
      },
      {
        category: '😀 Emojis 3D & Typographie Mot-Clé de Repli',
        description:
          "Tous les emojis tapés ou évoqués (+100 mots-clés mappés : 🥂, 🍕, 🐶, ⚽, 🎸, 🌴, 😂, 🤖...) se forment en particules 3D, et lorsqu'aucun dessin/emoji n'existe, un mot-clé marquant de la phrase apparaît en typographie holographique.",
      },
    ],
  },
  {
    version: '2.1.0',
    date: '14 Décembre 2026',
    title: 'Animation 3D Particules JARVIS : Voix FFT, Humeur & Mirages Holographiques',
    highlights: [
      {
        category: '🌌 Scène WebGL 3D Particules JARVIS Plein Écran',
        description:
          "Moteur WebGL GLSL natif (4 000 à 6 000 particules additifs lumineuses à 60 fps sur Mac et iPhone, zéro dépendance) sur fond noir profond avec bouton Mode Cinéma 1 clic.",
      },
      {
        category: '🎙️ Réactivité Voix Multi-Bandes (FFT) & Humeur',
        description:
          "Ta voix attire le noyau, la voix de Nova fait vibrer les basses/médiums/aigus en ondes 3D, et la palette chromée évolue en douceur selon l'humeur du dialogue (bleu électrique JARVIS, magenta/rose, or, émeraude, ambre).",
      },
      {
        category: '✨ Mirages Holographiques Subreptices (36 Mots-Clés + Images)',
        description:
          "~55 % des particules esquissent subrepticement des silhouettes 3D (~36 thèmes : cœur, planète, galaxie, fusée, musique, cerveau, éclair...) ainsi que les contours Sobel de ta Vision écran ou de photos envoyées via le bouton Image rapide.",
      },
    ],
  },
  {
    version: '2.0.1',
    date: '14 Décembre 2026',
    title: 'Correctif API 400 : Normalisation Historique, Repli Stream & Erreurs Claires',
    highlights: [
      {
        category: '🛠️ Résolution Erreur 400 Interactions API',
        description:
          "Normalisation stricte de l'historique multi-tours (filtrage des erreurs passées, alternance user/model garantie), désactivation de automatic_continuation et repli automatique transparent vers generateContentStream (v1beta).",
      },
      {
        category: '🔍 Décodage Exact des Erreurs Google API',
        description:
          "Extraction du vrai message retourné par Google dans le corps JSON SSE (ex: clé API invalide ou quota), fini le message générique 400 httpMeta.",
      },
    ],
  },
  {
    version: '2.0.0',
    date: '14 Décembre 2026',
    title: 'Refonte Ultra-Faible Latence : Gemini 4 Live PCM Natif & TTS Streamé',
    highlights: [
      {
        category: '⚡ Appel Direct sur Gemini 4 Live (~300–500 ms)',
        description:
          "Remplacement complet de l'ancien pipeline en cascade (Web Speech + REST + WAV) par un canal WebSocket bidirectionnel natif gemini-4-live : latence divisée par 8 à 10, VAD rapide (350 ms) et interruption vocale instantanée (barge-in).",
      },
      {
        category: '🎙️ Moteur Audio PCM Temps Réel (AudioWorklet)',
        description:
          "Capture micro continue 16 kHz en paquets de 40 ms avec annulation d'écho (AEC) et lecture Web Audio 24 kHz sans coupure dès le 1er paquet reçu — zéro attente de fichier WAV.",
      },
      {
        category: '🛡️ Mode Anti-Écho 1 Clic (Haut-Parleur iPhone & Mac)',
        description:
          "Bascule instantanée entre Full-duplex (écouteurs) et Anti-écho (pause micro automatique pendant la parole de Nova sur haut-parleur) sans couper l'appel.",
      },
      {
        category: '🚀 Chat Gemini 4 Hydrogen & TTS Streamé Phrase par Phrase',
        description:
          "Migration vers l'API Interactions (gemini-4-hydrogen, gemini-3.5-flash-lite, gemini-4-neon) et synthèse vocale gemini-3.8-flash-lite-tts en streaming PCM audio/l16 démarrant dès la 1re phrase générée.",
      },
      {
        category: '📊 Compteur de Latence Réelle (ms) & Résilience Live',
        description:
          "Affichage en direct du délai TTFA / TTFT en millisecondes, vision écran 1 img/s en appel, compression de contexte et reprise transparente de session.",
      },
    ],
  },
  {
    version: '1.2.1',
    date: '01 Novembre 2026',
    title: 'Ergonomie & Accessibilité : Démarrage Instantané et Badge Non-Intrusif',
    highlights: [
      {
        category: '🔓 Démarrage Instantané Sans Blocage',
        description:
          "Suppression définitive du pop-up intrusif au lancement. L'écran d'accueil, l'Appel Direct et les Réglages sont désormais immédiatement accessibles dès l'ouverture.",
      },
      {
        category: '✨ Badge de Nouveautés Non-Intrusif',
        description:
          "Indicateur visuel animé discret sur le bouton de version dans l'en-tête pour signaler les mises à jour sans jamais bloquer vos interactions.",
      },
      {
        category: '⌨️ Raccourci Échap & Fermeture Clavier',
        description:
          "Fermeture universelle de toutes les fenêtres modales (Paramètres, Appel Direct, Nouveautés, Mises à jour) via la touche Échap.",
      },
      {
        category: '🔊 Fiabilité Web Audio',
        description:
          "Gestion propre et silencieuse de la reprise de contexte audio suspendu pour une réactivité maximale sur navigateurs mobiles et de bureau.",
      },
    ],
  },
  {
    version: '1.2.0',
    date: '01 Novembre 2026',
    title: 'Optimisation Globale : Streaming SSE, Bundle Réduit de 50% & Cues Audio',
    highlights: [
      {
        category: '⚡ Streaming de Réponse Temps Réel (SSE)',
        description:
          "Intégration du flux streamGenerateContent : les réponses textuelles s'affichent instantanément mot par mot (latence TTFT divisée par 4) pour une sensation d'interactivité immédiate.",
      },
      {
        category: '🚀 Réduction de 50% du Bundle Initial',
        description:
          "Chargement asynchrone à la demande de JSZip lors de la lecture d'ePubs. Le poids du bundle principal de la page d'accueil passe de 70 Ko à seulement 36 Ko.",
      },
      {
        category: '🔔 Earcons Web Audio Procéduraux (Mode Mains-Libres)',
        description:
          "Micro-bips sonores doux et instantanés générés nativement pour signaler les transitions d'écoute et de réflexion sans quitter la route ou son écran des yeux.",
      },
      {
        category: '🧹 Nettoyage Mémoire & Protection LocalStorage',
        description:
          "Révocation automatique des URLs blobs audio pour libérer la RAM sur mobile, et élagage automatique des documents lourds pour prévenir toute saturation du quota de stockage.",
      },
      {
        category: '🧩 Architecture Modulaire',
        description:
          "Découpage du composant principal avec l'extraction d'UpdateModal.tsx pour une maintenance facilitée et des rendus plus rapides.",
      },
    ],
  },
  {
    version: '1.1.1',
    date: '08 Octobre 2026',
    isLatest: false,
    title: 'Migration API Gemini 2026 : thinking_level & Paramètres Dépréciés',
    highlights: [
      {
        category: '⚡ Migration thinking_level (Recommandation Google)',
        description:
          "Remplacement du paramètre thinking_budget déprécié par thinkingLevel: 'minimal' pour garantir des temps de réponse instantanés sans erreur 400 sur la nouvelle génération Gemini 3.",
      },
      {
        category: '🧹 Suppression des Paramètres d\'Échantillonnage Dépréciés',
        description:
          "Retrait des paramètres obsolètes temperature, top_p et top_k conformément à la directive officielle Google pour utiliser les paramètres optimaux par défaut des modèles récents.",
      },
      {
        category: '🚀 Modèles Mis à Jour (Génération 3.x)',
        description:
          "Mise à niveau complète des chaînes de repli vers Gemini 3.8 Flash, Gemini 3.5 Flash-Lite, Gemini 3.1 Pro et Gemini 3.8 Flash TTS.",
      },
    ],
  },
  {
    version: '1.1.0',
    date: '07 Octobre 2026',
    isLatest: false,
    title: 'Lecture de Livres ePUB, Documents PDF & Fichiers Texte',
    highlights: [
      {
        category: '➕ Bouton d\'Ajout de Fichiers (+)',
        description:
          "Intégration d'un bouton '+' direct à côté du champ de message pour joindre et faire lire des livres numériques au format ePUB, des documents PDF ou des fichiers texte.",
      },
      {
        category: '📚 Analyse Complète de Livres ePUB',
        description:
          "Extraction automatique et propre des chapitres XHTML de vos fichiers .epub (sans balises de style ni code résiduel) pour résumer, poser des questions ou discuter d'un livre avec Nova.",
      },
      {
        category: '📄 Synthèse & Décryptage PDF',
        description:
          "Moteur de lecture PDF côté client capable d'extraire le texte page par page pour analyser rapports, manuels ou documents en un clic.",
      },
      {
        category: '💬 Badge Visuel & Prompt Enrichi',
        description:
          "Affichage d'un badge élégant indiquant le nom, le type et le nombre de pages du document dans la bulle de discussion, avec injection optimale dans le contexte de Gemini.",
      },
    ],
  },
  {
    version: '1.0.3',
    date: '07 Octobre 2026',
    isLatest: false,
    title: 'Déblocage Voix Asynchrone & Libération Matérielle iOS',
    highlights: [
      {
        category: '🔓 Amorçage Audio Persistant (iOS Safari)',
        description:
          "Pré-amorçage direct de l'élément HTMLAudio dès l'appui sur 'Appel Direct'. Cela contourne le blocage strict d'Autoplay d'iOS Safari qui rendait la réponse vocale muette après le temps de calcul de l'IA.",
      },
      {
        category: '🎙️ Libération Immédiate du Micro (abort)',
        description:
          "Arrêt forcé et immédiat du microphone dès la détection du silence de l'utilisateur (recognition.abort()), restituant instantanément à iOS le plein contrôle du haut-parleur principal pour la voix de Nova.",
      },
      {
        category: '🔊 Canal Média Haute Priorité',
        description:
          "Rétablissement strict et forcé de la session multimédia standard (musique/vidéo) à chaque réponse pour garantir la lecture à plein volume.",
      },
    ],
  },
  {
    version: '1.0.2',
    date: '07 Octobre 2026',
    isLatest: false,
    title: 'Canal Média Standard & Sortie Haut-Parleur (iOS)',
    highlights: [
      {
        category: '🎵 Canal Média (Non-Téléphonique)',
        description:
          "Verrouillage de l'API navigator.audioSession en mode 'playback'. Le retour audio utilise désormais la barre de volume multimédia normale (musique/vidéo) et non la barre d'appel téléphonique étouffée.",
      },
      {
        category: '📢 Forçage Haut-Parleur Principal',
        description:
          "Routage matériel forcé vers le haut-parleur externe (speaker) dès que l'IA parle, empêchant la bascule vers le petit écouteur d'oreille d'iPhone.",
      },
      {
        category: '🔄 Rétablissement Instantané du Canal',
        description:
          "Dès que le micro se coupe ou marque une pause, le canal média est réinitialisé immédiatement pour une écoute claire et forte.",
      },
    ],
  },
  {
    version: '1.0.1',
    date: '07 Octobre 2026',
    isLatest: false,
    title: 'Optimisations iOS Safari & Mobile (Son & Micro)',
    highlights: [
      {
        category: '🔊 Amplification & Son Puissant',
        description:
          "Préamplification PCM 16-bit (+35%) et routage Web Audio GainNode pour éliminer le son faible et étouffé sur haut-parleurs d'iPhone.",
      },
      {
        category: '⚡ Déverrouillage Audio Mobile',
        description:
          'Déverrouillage automatique du canal audio dès le premier tap tactile. Fini les blocages silencieux d’AutoPlay sur iOS Safari.',
      },
      {
        category: '🎙️ Stabilité du Microphone',
        description:
          'Temporisation de sécurité (150ms) entre la fin de parole de l’IA et la réouverture du micro pour éviter les conflits matériels sur iOS.',
      },
      {
        category: '🔄 Reconnexion Intelligente',
        description:
          'Gestion transparente des coupures Safari et relance automatique en mode Appel DirectLive sans blocage.',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '07 Octobre 2026',
    isLatest: false,
    title: 'Lancement Initial de Nova Classic',
    highlights: [
      {
        category: '🚀 Déclinaison Universelle',
        description:
          'Compagnon web fluide et réactif sans dépendances matérielles locales (exit serveurs Python et DirectInput).',
      },
      {
        category: '✨ Gemini 3.8 Flash TTS',
        description:
          'Synthèse vocale ultra-rapide et intégration des voix personnalisées Google AI Studio (Voice Design / Voice Replication).',
      },
      {
        category: '📞 Appel DirectLive Mains-Libres',
        description:
          'Mode appel continu avec détection vocale des silences, visualiseur dynamique et bouton d’interruption.',
      },
      {
        category: '👁️ Vision d’Écran Multimodale',
        description:
          'Partage d’écran en temps réel pour analyser documents, interfaces et code avec l’IA.',
      },
    ],
  },
];
