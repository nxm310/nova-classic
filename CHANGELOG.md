# 📜 Journal des Mises à Jour — Nova Classic

Document récapitulatif centralisé de toutes les versions de Nova Classic, compagnon conversationnel IA universel propulsé par Google Gemini.

---

## [v2.4.1] — 2026-12-19

### 🌐 Connexion Internet Temps Réel Permanente
* **Grounding Google Search Systématique (`geminiClient.ts`)** :
  * Suppression du filtre regex restrictif `needsSearch` qui bloquait la recherche Web pour les questions sans mots-clés spécifiques (météo, scores, bourse, infos du jour...).
  * Activation systématique de `google_search` (+ `url_context` lorsqu'une URL est partagée) sur l'API Interactions **et** sur la voie de repli `generateContentStream` (`v1beta`).
* **Date & Heure Actuelles (`promptBuilder.ts`)** :
  * Injection automatique de la date et heure locales françaises (`Intl.DateTimeFormat`) et consigne explicite d'utiliser Google Search pour les faits récents en mode Chat et Appel Direct.

---

## [v2.4.0] — 2026-12-14

### 🗂️ Base de Données d'Objets 3D & Explorateur de Bibliothèque
* **Base Embarquée Hybride (`particleObjectDb.ts`)** :
  * Plus de 150 objets détaillés et **700+ mots-clés & synonymes FR/EN** répartis en 11 catégories (Tech & Objets, Espace & Sciences, Véhicules, Animaux, Nature & Météo, Monuments & Lieux, Gastronomie, Arts & Musique, Sports & Jeux, Fantastique & Symboles, Mes Objets).
  * **30+ tracés SVG vectoriels haute définition** (`SVG_VECTOR_PATHS` : Tour Eiffel, drone, casque VR, F1, moto, voilier, phare, château, pyramide, violon, guitare, satellite, télescope, microscope, épée, dragon, tesseract...) convertis en nuages de points 3D holographiques.
* **Explorateur de Bibliothèque & Objets Personnalisés (`ParticleLibraryModal.tsx`)** :
  * Bouton **Objets** dans l'en-tête d'Appel Direct : recherche instantanée, filtres par catégorie, aperçu et projection en 1 clic.
  * Création et sauvegarde locale (`localStorage`) d'objets personnalisés avec photo importée ou emoji + mots-clés vocaux.

---

## [v2.3.5] — 2026-12-14

### 🎙️ Particules Stables au Micro & Plein Écran Absolu
* **Neutralisation de la Réaction Micro (`JarvisParticleCanvas.tsx`)** :
  * Lorsque l'utilisateur parle au micro, les particules ne s'agitent plus (`targetVoiceIn = 0`) ; elles ne réagissent plus qu'à la voix de Nova (`metrics.output`).
* **Plein Écran Natif + Commande Vocale (`ConversationModal.tsx`)** :
  * Le bouton **Plein écran** (ou dire **« plein écran »** / **« mode cinéma »** à l'oral) masque 100 % des barres haut/bas et passe le navigateur en plein écran natif (`requestFullscreen`).
  * Appuyer sur **Échap** (`Escape`) sort simultanément du plein écran navigateur et réaffiche les contrôles d'appel.

---

## [v2.3.4] — 2026-12-14

### 🎬 Mode Cinéma Plein Écran Pur
* **100 % Particules Uniquement (`ConversationModal.tsx`)** :
  * Le mode Cinéma masque désormais **toute** l'interface (en-tête, badges, bannières, transcriptions, saisie et boutons d'appel) ainsi que le curseur, ne laissant que la scène WebGL 3D sur fond noir pur.
  * Appuyer sur **Échap** (`Escape`) quitte le mode Cinéma et réaffiche les contrôles d'appel (double-tap également supporté sur tactile).

---

## [v2.3.3] — 2026-12-14

### 💬 Écriture Particulaire des Réponses Courtes
* **Réponses Courtes de Nova en Particules 3D (`ConversationModal.tsx`, `particleShapes.ts`)** :
  * Lorsque Nova prononce une réponse courte (≤ 46 caractères et ≤ 8 mots), le texte complet s'affiche automatiquement en typographie 3D lumineuse sur 1 à 3 lignes centrées (`generateTextPoints` multi-lignes 520×210 px).

---

## [v2.3.2] — 2026-12-14

### ✨ Densité x2 (11 600 Particules) & Emojis 3D Affinés
* **Densité Doublée (`JarvisParticleCanvas.tsx`)** :
  * Passage de 3 800 / 5 800 à **7 600 particules (mobile)** et **11 600 particules (desktop)** avec taille de point affinée (`6.2 / 4.8 / 3.4`) et alpha équilibré.
  * **74 %** des particules participent aux mirages holographiques (~8 500 points) avec taille de point resserrée (`×0.76`) et oscillation/turbulence atténuées pour une lisibilité maximale.
* **Rasterisation Emoji Haute Définition (`particleShapes.ts`)** :
  * Passage à **224×224 px** (`164px` font), détection de gradient multi-canal (`alpha + luminance + RGB`) priorisant les contours et traits internes fins, et jitter quasi nul (`0.004`).

---

## [v2.3.1] — 2026-12-14

### 🔊 Correctif Connexion Gemini 4 Live (`Prompted voices not supported`)
* **Repli Automatique Garanti (`geminiLiveClient.ts`)** :
  * Détection universelle des voix personnalisées ou *prompted* refusées par `gemini-4-live` lors du handshake WebSocket (code `1007`), avec suppression du conflit `onclose`/`catch` et bascule immédiate vers une voix préconstruite sûre (`Aoede`, `Kore`, `Puck`, `Fenrir`, `Charon`, `Zephyr`, `Leda`, `Orus`).

---

## [v2.3.0] — 2026-12-14

### 🌈 16 Thèmes Couleurs, 10 Expressions d'Humeur & Tous les Emojis 3D en Vraies Couleurs
* **16 Thèmes Chromatiques (`particleShapes.ts`, `JarvisParticleCanvas.tsx`)** :
  * Ajout de **Prisme Arc-en-ciel** (dégradé spectral animé temps réel dans le shader GLSL), **Coucher de Soleil**, **Émeraude**, **Rubis Écarlate**, **Or Royal**, **Améthyste** et **Ultraviolet**.
* **10 Expressions d'Humeur Détectées en Temps Réel** :
  * Ajout de **Magie**, **Nostalgie**, **Pétillant**, **Triomphe** et **Harmonie** aux côtés de JARVIS, Émotion, Créatif, Serein et Intense.
* **Nuage de Points 3D Universel pour Tous les Emojis** :
  * Extraction des **vraies couleurs RGB** (`aTargetColor` + `uColorMix`) pour les emojis et photos, plancher lumineux pour les détails sombres (🐼, 🕶️, 🐧), support complet des drapeaux (`🇫🇷`), touches et séquences ZWJ, plus 120+ expressions parlées FR/EN et un sélecteur rapide dans le menu **Thèmes**.

---

## [v2.2.0] — 2026-12-14

### 🎙️ Correctifs Audio Critiques (Safari & Chrome)
* **Safari macOS / iOS (`AudioSession category is not compatible with audio capture`)** :
  * Ajout de `setLiveAudioSessionActive(true)` (`navigator.audioSession.type = 'play-and-record'`) avant l'initialisation audio et `getUserMedia` pendant un Appel Direct, avec protection contre le retour prématuré en mode `'playback'` et repli sans contraintes matérielles si nécessaire.
* **Chrome (`connecté mais muet`)** :
  * Correction de la vérification d'ouverture WebSocket dans `GeminiLiveManager` (`session.conn?.ws?.readyState === WebSocket.OPEN`) : le wrapper `BrowserWebSocket` de `@google/genai` exposait le vrai `WebSocket` sous `.ws`, empêchant l'envoi des paquets audio PCM 16 kHz et des frames Vision.

### 🎨 Particules 3D : Thèmes, Emojis & Mots-Clés Holographiques
* **Sélecteur de 9 Thèmes en 1 Clic (`ConversationModal.tsx`, `particleShapes.ts`)** :
  * Auto (Humeur), JARVIS Cyan, Nébuleuse, Solaire Or, Aurore Boréale, Matrix Néon, Cyber Rose, Magma Feu, Glace Polaire — transitions WebGL douces et sauvegarde `localStorage`.
* **Emojis 3D en Particules (`generateEmojiPoints`)** :
  * Détection directe des emojis Unicode + dictionnaire de plus de 100 mots-clés courants (gastronomie, animaux, sports, loisirs, nature, objets, émotions) rasterisés en nuages de points 3D holographiques (contours + détails internes).
* **Repli Mot-Clé Holographique (`extractFallbackKeyword`, `generateTextPoints`)** :
  * Lorsqu'aucune silhouette 3D ni emoji ne correspond au sujet évoqué, extraction d'un mot-clé saillant (hors mots vides FR/EN) et projection subreptice en typographie 3D lumineuse dans les particules.

---

## [v2.1.0] — 2026-12-14

### 🌌 Animation 3D Particules JARVIS en Appel Direct (WebGL GLSL)
* **Moteur WebGL 3D Natif Sur Mesure (`JarvisParticleCanvas.tsx`)** :
  * 3 800 à 5 800 particules 3D lumineuses en blending additif sur fond noir pur (60 fps sur Mac & iPhone, zéro dépendance externe, repli Canvas 2D automatique).
  * 3 couches organiques (noyau plasma sphérique, nuage nébulaire elliptique en filaments, poussière cosmique en profondeur).
* **Réactivité Voix Multi-Bandes (FFT) & Humeur Dynamique** :
  * Analyseur FFT 60 fps zéro re-render sur le micro et la sortie audio PCM : ta voix attire les particules vers le cœur, la voix de Nova rayonne en ondes radiales (basses sur le noyau, médiums sur le vortex, aigus sur le scintillement).
  * Transitions organiques de palette selon l'humeur du dialogue : bleu électrique JARVIS, magenta/violet émotion, cyan-or créatif, indigo-émeraude serein, ambre-corail intense.
* **Visuels Subreptices : 36 Formes Mots-Clés + Projection d'Images & Vision Écran (`particleShapes.ts`)** :
  * ~55 % des particules convergent doucement pendant 3 à 4 secondes en mirage holographique 3D à la détection de mots-clés (cœur, planète, galaxie, fusée, ADN, cerveau, musique, flamme, océan, montagne, œil, livre, code, éclair, renard...) puis se redissolvent dans la nébuleuse.
  * Échantillonneur de contours Sobel en temps réel : projette subrepticement la Vision écran ou n'importe quelle photo envoyée via le nouveau bouton **Image rapide** de l'Appel Direct (transmise simultanément à `gemini-4-live`).
* **Mode Cinéma 1 Clic** :
  * Bouton dédié dans l'en-tête d'Appel Direct pour masquer/réafficher instantanément les transcriptions flottantes et la barre texte.

---

## [v2.0.1] — 2026-12-14

### 🛠️ Correctif Erreur 400 Chat & TTS Streaming
* **Décodage Réel des Erreurs Google API** :
  * Extraction du vrai message Google dans le tableau JSON SSE `err.body` (ex: détection instantanée d'une clé API invalide) au lieu du message générique Speakeasy `400 API error occurred: {"httpMeta":{}}`.
* **Normalisation Stricte de l'Historique Multi-Tours** :
  * Filtrage automatique des messages d'erreur `_err`, garantie d'un premier tour `user` et fusion des tours consécutifs du même rôle.
  * Désactivation de `automatic_continuation` sur les appels `store: false` et suppression des plafonds `max_output_tokens` trop bas sur Gemini 4.
* **Repli Automatique Transparent (`generateContentStream` v1beta)** :
  * Si l'endpoint `/v1/interactions` renvoie une erreur non liée à la clé API, bascule instantanée vers `models.generateContentStream` (Chat et TTS) tout en conservant le streaming mot par mot et la voix PCM phrase par phrase.

---

## [v2.0.0] — 2026-12-14

### ⚡ Refonte Moteur Ultra-Faible Latence : Gemini 4 Live PCM Natif & TTS Streamé
* **Appel Direct Natif `gemini-4-live` (WebSocket Audio-à-Audio)** :
  * Abandon de l'ancien pipeline en cascade (Web Speech API + 1300 ms silence + LLM complet + WAV complet = 4 à 7 s).
  * Connexion WebSocket bidirectionnelle directe via `@google/genai` `3.9.0` (`v1beta`), mode rapide `MINIMAL`, VAD réactif (`350 ms`), interruption vocale instantanée (*barge-in*), transcriptions entrée/sortie temps réel, recherche Google et flux vision écran léger (1 img/s).
  * Résilience longue session : compression glissante (`contextWindowCompression`), reprise automatique (`sessionResumption`), gestion `GoAway` et repli transparent vers la voix préconstruite choisie si une voix personnalisée AI Studio n'est pas compatible Live.
* **Moteur Web Audio PCM Temps Réel (`src/lib/pcmAudioEngine.ts`)** :
  * Capture micro 16 kHz mono par paquets de 40 ms via `AudioWorklet` inline (compatible GitHub Pages `basePath` + repli `ScriptProcessor`) avec `echoCancellation`, `noiseSuppression` et `autoGainControl`.
  * Lecture Web Audio 24 kHz PCM gapless dès réception du tout premier paquet audio (~15 ms).
  * Bouton **Anti-écho 1 clic** dans l'interface d'appel pour les sessions sur haut-parleur iPhone/Mac sans écouteurs.
* **Chat Écrit & Documents Modernisés (Interactions API + TTS Streamé)** :
  * Passage à la gamme moderne `gemini-4-hydrogen` (défaut rapide, `thinking_level: low`), `gemini-3.5-flash-lite` (`thinking_level: minimal`) et `gemini-4-neon` (qualité avancée).
  * File vocale streamée phrase par phrase (`src/lib/streamingSpeechQueue.ts`) via `gemini-3.8-flash-lite-tts` (`stream: true`, PCM `audio/l16` 24 kHz) : la voix démarre dès la 1re phrase générée au lieu d'attendre la fin complète du texte et du fichier WAV.
* **Mesure Objective de Latence en Direct (ms)** :
  * Badge temps réel **TTFA** (Time-to-First-Audio) dans l'en-tête de l'Appel Direct, compteur dans l'en-tête principal et pastilles **TTFT / TTFA** sous chaque réponse.

---

## [v1.2.1] — 2026-11-01

### 🔓 Ergonomie & Accessibilité : Démarrage Sans Blocage & Badge Non-Intrusif
* **Suppression du Pop-up Bloquant au Démarrage** :
  * Élimination de l'ouverture automatique intempestive de la fenêtre Nouveautés sur l'écran d'accueil lors du lancement de l'application.
  * Les options « Appel Direct », « Réglages », « Vision » et le champ de saisie sont immédiatement cliquables et fonctionnels dès la première seconde.
* **Badge Discret et Animé de Nouveautés** :
  * Un repère lumineux animé signale l'existence d'une mise à jour directement sur le bouton de version de l'en-tête (`v1.2.1`) sans jamais entraver la navigation.
* **Support Clavier Échap (Escape)** :
  * Possibilité de fermer instantanément n'importe quelle boîte modale (Paramètres, Appel Mains-Libres, Nouveautés, État de mise à jour) avec la touche Échap.
* **Sécurisation de Contexte Web Audio** :
  * Gestion silencieuse des reprises de contexte audio pour éviter tout avertissement de console sur contextes audio suspendus.

---

## [v1.2.0] — 2026-11-01

### 🚀 Optimisation Globale : Streaming SSE, Bundle Réduit de 50% & Cues Audio
* **Streaming de Réponse en Temps Réel (`streamGenerateContent`)** :
  * Intégration de l'endpoint SSE (`alt=sse`) permettant l'affichage mot par mot dès les premières 300 ms de génération, éliminant l'attente passive.
* **Allègement Majeur du Bundle Client (-50% sur la route principale)** :
  * Chargement dynamique asynchrone de `jszip` à l'ouverture effective d'un fichier ePUB, réduisant la taille du code JavaScript initial de 70.8 Ko à 36.7 Ko.
* **Earcons Web Audio Procéduraux pour le Mode Appel Mains-Libres** :
  * Micro-bips sonores légers et synthétisés à la volée via l'API Web Audio pour indiquer à l'utilisateur quand Nova se met à écouter ou valide la fin de prise de parole sans avoir à fixer l'écran.
* **Gestion Mémoire & Nettoyage des Blobs Audio (`URL.revokeObjectURL`)** :
  * Libération instantanée de la mémoire RAM des flux audio décodés pour éviter les fuites de mémoire sur iOS Safari et navigateurs mobiles lors de longs échanges vocaux.
* **Sécurisation du Stockage Local (Protection contre `QuotaExceededError`)** :
  * Élagage automatique des textes lourds de documents dans le `localStorage` persistant pour garantir que l'application ne dépasse jamais le quota de 5 Mo.
* **Architecture Modulaire** :
  * Extraction du composant `UpdateModal.tsx` pour assainir et alléger le composant racine `page.tsx`.

---

## [v1.1.1] — 2026-10-08

### ⚡ Migration API Gemini 2026 : thinking_level & Paramètres Dépréciés
* **Migration `thinking_level` (Résolution de la Dépréciation Google)** :
  * Remplacement du paramètre `thinking_budget: 0` déprécié par `thinkingLevel: 'minimal'` dans `thinkingConfig`.
  * Évite toute erreur `400 INVALID_ARGUMENT` sur les modèles Gemini 3 récents tout en garantissant des réponses conversationnelles ultra-rapides.
* **Suppression des Paramètres d'Échantillonnage Dépréciés** :
  * Retrait des options `temperature`, `top_p` et `top_k` qui sont désormais sans effet ou déclencheront des erreurs selon la note officielle de Google.
* **Modernisation des Modèles** :
  * Remplacement des anciens modèles résiduels de repli par `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-pro-preview` et `gemini-3.8-flash-tts`.

---

## [v1.1.0] — 2026-10-07

### 📚 Lecture de Livres ePUB, Documents PDF & Fichiers Texte
* **Bouton d'Ajout de Fichiers (`+`) dans le Chat** :
  * Intégration d'un bouton d'envoi rapide `+` à gauche du micro dans la barre de saisie pour sélectionner un livre au format `.epub`, un document `.pdf`, ou un fichier texte `.txt` / `.md`.
* **Moteur d'Extraction ePUB Natif** :
  * Décompression de l'archive ePub et parsing intelligent des chapitres XHTML pour éliminer les balises de code et styles résiduels.
* **Lecteur & Décrypteur PDF Intégré** :
  * Extraction textuelle page par page des documents PDF côté navigateur via `pdfjs-dist`.
* **Badges Visuels & Contexte Enrichi** :
  * Affichage d'un badge clair avec le nom du fichier, le format et le nombre de pages/sections directement dans la bulle du message.
  * Injection structurée du texte extrait dans le prompt envoyé à Gemini avec suggestion d'analyse automatique.

---

## [v1.0.3] — 2026-10-07

### ⚡ Déblocage Voix Asynchrone & Libération Matérielle (iOS Safari)
* **Amorçage Audio Persistant (Autoplay Bypass iOS)** :
  * Pré-amorçage (`primeAudioElement()`) d'un élément `<audio>` natif dès le tap initial sur "Appel Direct".
  * Safari conserve l'autorisation de lecture accordée lors du clic utilisateur, permettant au son généré après la requête réseau asynchrone (1-3s) de se déclencher sans être bloqué par la politique d'autoplay mobile.
* **Libération Immédiate du Microphone (`recognition.abort()`)** :
  * Dès la fin de la prise de parole de l'utilisateur, interruption matérielle immédiate du micro pour restituer le canal audio au haut-parleur principal sans conflit duplex.
* **Sécurisation de la Session Média Multimédia** :
  * Réaffirmation du profil `playback` à chaque tour de parole garantissant l'utilisation de la barre de volume multimédia standard.

---

## [v1.0.2] — 2026-10-07

### 🔊 Routage Multimédia & Forçage Haut-Parleur (iOS)
* **Verrouillage du Canal Audio Multimédia (`navigator.audioSession`)** :
  * Désactivation du profil "appel téléphonique" (combiné earpiece étouffé) imposé par iOS Safari lors de l'activation du micro.
  * Forçage de la session en mode `'playback'` pour utiliser la barre de volume multimédia normale (musique / vidéo).
* **Forçage Haut-Parleur Externe (`setSinkId('speaker')`)** :
  * Redirection matérielle vers le haut-parleur principal pour restituer le son fort et clair.
* **Rétablissement Automatique du Canal Média** :
  * Restauration immédiate du mode multimédia dès que la prise de son s'interrompt ou marque une pause.

---

## [v1.0.1] — 2026-10-07

### 📱 Optimisations iOS Safari & Mobile (Son & Micro)
* **Amplification & Égalisation Dynamique Mobile** :
  * Amplification directe du flux audio PCM 16-bit et préamplification via `GainNode` Web Audio pour garantir un volume sonore net et puissant sur haut-parleur d'iPhone.
  * Attributs `playsinline` et `webkit-playsinline` intégrés au flux HTML5 Audio pour éliminer les interruptions matérielles.
* **Déverrouillage Audio Mobile (Audio Context Unlocker)** :
  * Déverrouillage automatique du canal audio dès la première interaction tactile (Micro, Envoi de message, Appel DirectLive) pour contourner les restrictions strictes d'AutoPlay sur iOS Safari.
* **Résilience du Microphone & Mode Appel Continu** :
  * Gestion du basculement matériel audio/micro avec temporisation protectrice de réarmement (150ms) pour éviter que Safari ne bloque l'accès au microphone après la parole de l'IA.
  * Filtrage des erreurs d'inactivité bénignes d'iOS (`no-speech`, `aborted`) avec reconnexion automatique transparente.

---

## [v1.0.0] — 2026-10-07

### 🚀 Lancement Initial de Nova Classic
* **Architecture Universelle & Épurée** :
  * Déclinaison de l'application Nova originale libérée de toute dépendance matérielle de simulation clavier (DirectInput, serveurs Python locaux, batchs d'élévation administrateur et raccourcis Star Citizen).
  * Chatbot web moderne et réactif utilisable sur n'importe quel ordinateur, tablette ou smartphone.
* **Moteur Vocal & Audio Natif Haute Fidélité** :
  * Synthèse vocale instantanée propulsée par le modèle officiel **Gemini 3.8 Flash TTS** (`gemini-3.8-flash-tts`).
  * Prise en charge complète des voix personnalisées créées dans **Google AI Studio** (Voice Design et Voice Replication).
  * Synchronisation en 1-clic avec Google AI Studio via l'API officielle `/v1beta/voices` et possibilité d'ajouter des voix par leur identifiant.
  * Bouton d'écoute unique et direct, vitesse d'élocution native (1.0x sans artefacts) et filtre robotique métallique optionnel.
* **Mode Appel Mains-Libres Continu (DirectLive)** :
  * Dialogue oral fluide avec détection intelligente des silences, visualiseur audio dynamique, commutateur muet et bouton d'interruption instantanée.
* **Vision d'Écran Multimodale en Temps Réel** :
  * Partage d'écran en 1 clic pour analyser des fenêtres, images ou documents avec l'IA.
* **Intelligence & Mémoire Personnalisée** :
  * 6 profils de personnalité (Léo, Robot Féminin & Sci-Fi, Coach, Complice, Philosophe, Sur-mesure).
  * Accès direct au moteur de recherche Google Web en temps réel (Grounding).
  * Télémétrie en temps réel des jetons traités et calcul des coûts de session en euros et dollars.
  * Sauvegarde et restauration des données au format JSON.
