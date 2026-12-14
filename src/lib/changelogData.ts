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
    version: '2.6.0',
    date: '14 Décembre 2026',
    isLatest: true,
    title: 'Vrai Avatar Humain 3D Complet (72 Blendshapes, Dents & Yeux 3D) + Micro Universel (Chrome, Safari & PWA)',
    highlights: [
      {
        category: '🎙️ Correctif Définitif Micros (Chrome, Safari & Application Installée PWA)',
        description:
          "Suppression du tour clientContent ouvert qui bloquait l'écoute serveur, alignement matériel du sampleRate micro sur macOS/AirPods, VU-mètre vert temps réel sur le bouton Micro, et repli MediaRecorder + transcription Gemini automatique pour la dictée en PWA/Safari.",
      },
      {
        category: '👩🏻‍🦰 Vrai Avatar Humain 3D Complet Intégré (Avaturn T2 · 72 Blendshapes)',
        description:
          "Remplacement du maillage photo 2.5D par un vrai modèle humain 3D intégral (vraie tête 3D, vraies dents 3D, vraie langue 3D, vrais yeux & cils 3D, cheveux ondulés 3D) : aucune transparence quand elle ouvre la bouche.",
      },
      {
        category: '🗣️ Lip-Sync Visèmes Oculus Normalisés & Éclairage Sans Fuite',
        description:
          "Pilotage exclusif et normalisé des visèmes Oculus (viseme_aa/O/E/SS/PP) synchronisés sur la tête, les dents et la langue sans sur-ouverture, éclairage portrait 85 mm latéral doux et aura HUD JARVIS procédurale instantanée (0 Ko).",
      },
    ],
  },
  {
    version: '2.5.0',
    date: '14 Décembre 2026',
    title: 'Portrait 3D Réaliste Animé Intégré (.GLB · 14 Morph Targets ARKit) — Zéro Points sur le Visage',
    highlights: [
      {
        category: '🎬 Vrai Maillage 3D Texturé & Sculpté Intégré (nova-avatar.glb)',
        description:
          "Chargement automatique d'un vrai visage 3D lisse (12 565 sommets, 13 242 triangles) éclairé en studio 3 points avec rim light dynamique — plus aucun nuage de points superposé sur le visage.",
      },
      {
        category: '👄 Lèvres Séparées Physiquement, Clignement Réel & Sourire',
        description:
          "14 morph targets ARKit/Oculus intégrés : la bouche s'ouvre réellement en lip-sync sur la voix (avec cavité buccale ombrée), les paupières supérieures clignent physiquement, les sourcils et le sourire réagissent à l'humeur et la tête bouge en 3D.",
      },
      {
        category: '🌌 Aura JARVIS & Symboles Latéraux Purs',
        description:
          "Les anneaux HUD rotatifs et les symboles occasionnels gravitent proprement autour du visage 3D sans jamais l'encombrer, et tu peux toujours importer ton propre .GLB (Avaturn / FaceBuilder) en 1 clic.",
      },
    ],
  },
  {
    version: '2.4.1',
    date: '14 Décembre 2026',
    title: 'Correctif Micro Universel (Safari & Chrome) + Visage Net & Particules 45k',
    highlights: [
      {
        category: '🎙️ Correctif Micro Chat & Appel Direct (Safari & Chrome)',
        description:
          "Création synchrone de l'AudioContext avant getUserMedia(), mode AudioSession 'auto' hors appel (ne verrouille plus le micro Safari), chien de garde ScriptProcessor automatique si AudioWorklet ne répond pas et support complet dictée vocale Chat.",
      },
      {
        category: '✨ Visage Détouré Net Sous les 45 000 Particules JARVIS',
        description:
          "Ajout d'un calque portrait détouré semi-opaque à bords fondus respirant avec la voix, sublimé par les 45 000 particules lumineuses WebGL en mode Screen, les anneaux HUD rotatifs et les symboles flottants.",
      },
    ],
  },
  {
    version: '2.4.0',
    date: '14 Décembre 2026',
    title: 'Moteur Avatar 3D Réaliste (.GLB · Three.js · 52 Blendshapes ARKit) + Aura JARVIS',
    highlights: [
      {
        category: '🎬 Vrai Visage 3D Réaliste (.GLB Avaturn / KeenTools FaceBuilder)',
        description:
          "Intégration de Three.js (GLTFLoader + DRACOLoader) avec éclairage studio cinéma 3 points + rim light dynamique calée sur le thème, cadrage portrait automatique (corps complet ou tête seule) et stockage IndexedDB permanent.",
      },
      {
        category: '🗣️ Animation 52 Blendshapes ARKit & Visèmes Oculus en Temps Réel',
        description:
          "Lip-sync multi-bandes FFT 60 fps synchronisé sur la voix de Gemini 4 Live, clignement naturel des yeux, micro-saccades du regard, expressions d'humeur (sourire, attention, sérénité) et mouvements doux de la tête.",
      },
      {
        category: '🌌 Aura Particules & Symboles JARVIS Autour de l’Avatar',
        description:
          "Lorsque ton avatar .GLB est actif, les particules basculent automatiquement en aura cosmique + anneaux HUD rotatifs + symboles flottants latéraux pour mettre le visage 3D parfaitement en valeur.",
      },
    ],
  },
  {
    version: '2.3.1',
    date: '14 Décembre 2026',
    title: 'Nouveau Visage Holographique de Face (45 000 Points) : Regard, Lip-Sync & Halo HUD',
    highlights: [
      {
        category: '🧬 Portrait de Face 3D Haute Fidélité (45 000 Particules)',
        description:
          "Remplacement du modèle par ton portrait de face détouré automatiquement du décor, avec ombrage tonal fidèle (iris, pupilles, sourcils, nez, sourire, ondulations de cheveux) et relief 3D anatomique.",
      },
      {
        category: '👁️ Calibration Précise Yeux, Lèvres & Anneaux HUD',
        description:
          "Alignement exact du clignement des paupières et de l'articulation vocale des lèvres sur les coordonnées du portrait de face, entouré d'anneaux HUD JARVIS rotatifs qui matérialisent de temps en temps les symboles.",
      },
    ],
  },
  {
    version: '2.3.0',
    date: '14 Décembre 2026',
    title: 'Hologramme 3D Haute Densité de Nova (45 000 Points) : Yeux, Lèvres & HUD Vivant',
    highlights: [
      {
        category: '🧬 Portrait Holographique 3D Haute Densité (45 000 Particules)',
        description:
          "Modélisation fidèle du personnage cybernétique cyan & or en 45 000 points 3D (25 500 sur mobile) avec relief anatomique réel, circuits lumineux et anneaux HUD rotatifs en 60 fps WebGL.",
      },
      {
        category: '👁️ Animation Vivante : Clignement, Lip-Sync Vocal & Cheveux',
        description:
          "Nova devient la priorité absolue de la scène : respiration douce, parallaxe 3D de la tête, clignement naturel des yeux, articulation des lèvres synchronisée à sa voix et mèches de cheveux ondulant sur les aigus.",
      },
      {
        category: '✨ Symboles Glissés en Hologramme Latéral',
        description:
          "De temps en temps, les 7 000 particules de l'aura HUD esquissent un symbole (forme 3D, emoji, mot-clé ou photo) à côté d'elle sans jamais effacer ni masquer son visage.",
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
