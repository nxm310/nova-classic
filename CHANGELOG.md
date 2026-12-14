# 📜 Journal des Mises à Jour — Nova Classic

Document récapitulatif centralisé de toutes les versions de Nova Classic, compagnon conversationnel IA universel propulsé par Google Gemini.

---

## [v2.6.0] — 2026-12-14

### 🎙️ Réparation Complète des Micros (Chrome, Safari & Application Installée PWA)
* **Appel Direct (`geminiLiveClient.ts`, `pcmAudioEngine.ts`, `promptBuilder.ts`)** :
  * Suppression de `sendClientContent({ turnComplete: false })` à l'ouverture du WebSocket (qui laissait un tour manuel ouvert et empêchait le serveur d'écouter le flux micro `realtimeInput.audio` dès qu'un historique de chat existait) ; l'historique récent est désormais injecté proprement dans `systemInstruction`.
  * Appel de `getUserMedia` avant l'instanciation de l'`AudioContext` en alignant le `sampleRate` sur la piste matérielle active (évite le silence/mismatch sur macOS & AirPods) et suppression de toute écriture `'playback'` sur `navigator.audioSession`.
  * Ajout d'un **VU-mètre vert en direct** dans le bouton *Micro actif* pour visualiser immédiatement la captation de la voix.
* **Dictée Vocale du Chat (`page.tsx`, `geminiClient.ts`, `audio.ts`)** :
  * Appel 100 % synchrone de `SpeechRecognition.start()` (zéro `await` avant) + **repli automatique universel `MediaRecorder` + transcription audio Gemini** (avec détection de silence 1,5 s) fonctionnant dans les applications PWA installées sur Mac/iPhone ainsi que sur Safari et Chrome.

### 👩🏻‍🦰 Vrai Avatar Humain 3D Intégral (`public/nova-avatar.glb`, `Avatar3DCanvas.tsx`)
* **Modèle 3D Complet Avaturn T2 (72 Blendshapes ARKit + Visèmes Oculus)** :
  * Vraie tête 3D opaque, vraies dents 3D (`Teeth_Mesh`), vraie langue 3D (`Tongue_Mesh`), vrais globes oculaires & cils 3D, cheveux 3D et squelette complet (`Head`, `Neck`, `LeftEye`, `RightEye`) — plus aucun trou ni transparence à l'ouverture de la bouche.
* **Calibration Lip-Sync & Éclairage** :
  * Suppression du cumul `jawOpen + mouthOpen + viseme_aa` au profit d'un pilotage normalisé exclusif des visèmes Oculus sur la tête, les dents et la langue ; repositionnement latéral des rim lights pour éviter toute fuite lumineuse arrière.

---

## [v2.5.0] — 2026-12-14

### 🎬 Vrai Portrait 3D Réaliste Animé Intégré (`public/nova-avatar.glb`)
* **Maillage 3D Sculpté & Texturé (12 565 sommets, 13 242 triangles)** :
  * Remplacement définitif de la superposition de points par un vrai modèle 3D `.GLB` chargé automatiquement dans Three.js (`Avatar3DCanvas.tsx`) avec éclairage cinéma 3 points + rim light dynamique calée sur le thème.
* **14 Morph Targets ARKit / Oculus Intégrés** :
  * Couture labiale séparée physiquement + cavité buccale interne pour un vrai lip-sync vocal (`jawOpen`, `viseme_aa`, `viseme_O`, `viseme_E`, `mouthFunnel`, `mouthStretchLeft/Right`), vrai clignement des paupières (`eyeBlinkLeft/Right`), sourires (`mouthSmileLeft/Right`) et sourcils (`browInnerUp`, `browDownLeft/Right`).
* **Zéro Points sur le Visage** :
  * `JarvisParticleCanvas` passe automatiquement en mode `auraOnly` pour afficher uniquement les anneaux HUD JARVIS rotatifs et les symboles latéraux autour du visage 3D réaliste.

---

## [v2.4.1] — 2026-12-14

### 🎙️ Correctif Micro Universel (Safari & Chrome, Chat + Appel Direct)
* **AudioContext Synchrone & Chien de Garde ScriptProcessor (`pcmAudioEngine.ts`, `geminiLiveClient.ts`)** :
  * Création et reprise synchrone de l'`AudioContext` micro dès le clic utilisateur (avant `await getUserMedia()`) + lancement parallèle avec le lecteur et le WebSocket.
  * Chien de garde 900 ms qui bascule automatiquement sur `ScriptProcessorNode` si `AudioWorklet` (Blob) ne produit pas de trame.
* **AudioSession Non-Bloquante (`audio.ts`, `page.tsx`)** :
  * Utilisation de `'play-and-record'` pendant l'Appel Direct et la dictée vocale Chat, et `'auto'` (jamais `'playback'`) hors appel pour éviter tout blocage matériel du micro sur Safari macOS/iOS.

### ✨ Visage Détouré Net + Surcouche 45 000 Particules JARVIS
* **Calque Portrait Détouré Semi-Opaque (`public/nova-face-holo.png`, `JarvisParticleCanvas.tsx`)** :
  * Portrait de face détouré avec contour fondu doux centré sous les 45 000 particules WebGL en mode `mix-blend-screen`, animé en respiration et luminosité vocale 60 fps pour rendre le visage immédiatement net et reconnaissable.

---

## [v2.4.0] — 2026-12-14

### 🎬 Moteur Avatar 3D Réaliste (.GLB · Three.js · 52 Blendshapes ARKit)
* **Support Natif Avaturn / KeenTools FaceBuilder / Ready Player Me (`Avatar3DCanvas.tsx`, `avatarStorage.ts`)** :
  * Import en 1 clic de n'importe quel modèle `.glb` / `.gltf` depuis le nouveau menu **Avatar 3D** de l'Appel Direct, sauvegardé de façon permanente dans IndexedDB (supporte les fichiers volumineux hors-ligne).
  * Éclairage cinéma 3 points (Key chaude, Fill douce, Rim Lights arrière dynamiques calées sur le thème et l'humeur) avec `ACESFilmicToneMapping` et cadrage portrait automatique (corps complet Avaturn T2 ou tête seule FaceBuilder).
* **Animation Faciale 52 Blendshapes ARKit + Visèmes Oculus** :
  * Lip-sync multi-bandes FFT 60 fps sur la voix PCM de Gemini 4 Live (`jawOpen`, `viseme_aa/O/E/SS`, `mouthFunnel`, `mouthStretch`), clignement naturel des yeux (`eyeBlinkLeft/Right`), micro-saccades du regard, expressions d'humeur et mouvements d'os `Head`/`Neck`.
* **Synergie Aura Particules JARVIS (`auraOnly`)** :
  * Dès qu'un avatar `.glb` est chargé, la couche WebGL bascule en mode `auraOnly` pour conserver uniquement les anneaux HUD rotatifs, la poussière stellaire et les symboles flottants latéraux autour de ton avatar 3D.

---

## [v2.3.1] — 2026-12-14

### 🧬 Nouveau Portrait Holographique de Face (45 000 Particules)
* **Détourage & Modélisation 3D Haute Fidélité (`public/nova-portrait.bin`)** :
  * Remplacement du nuage 3D par le nouveau portrait bien de face (38 000 points visage/cheveux/épaules + 7 000 points d'anneaux HUD JARVIS synthétisés), avec détourage automatique de l'arrière-plan et préservation du contraste tonal (pupilles, iris, cils, sourcils, nez, lèvres et mèches ondulées).
* **Calibration Faciale WebGL (`JarvisParticleCanvas.tsx`)** :
  * Recalage exact des lignes de clignement des yeux (`eyeMidY = 0.197`) et d'articulation vocale des lèvres (`mouthMidY = -0.311`) pour le nouveau visage de face.

---

## [v2.3.0] — 2026-12-14

### 🧬 Hologramme 3D Haute Densité de Nova (45 000 Particules)
* **Portrait 3D Pré-calculé Ultra-Détaillé (`public/nova-portrait.bin`)** :
  * 45 000 particules 3D sur desktop (25 500 sur mobile) générées depuis le portrait cybernétique cyan & or avec détection de contours Sobel, conservation des couleurs authentiques (iris bleu glacé, circuits dorés) et relief anatomique 3D.
* **Animation Faciale & Corporelle Vivante (`JarvisParticleCanvas.tsx`)** :
  * Nova est désormais la priorité absolue et reste toujours intacte au centre de la scène : respiration douce des épaules, parallaxe 3D naturelle de la tête, clignement périodique des yeux, lip-sync vocal temps réel sur les lèvres, ondulation des mèches de cheveux et ondes énergétiques parcourant ses circuits.
* **Symboles Glissés de Temps en Temps dans l'Aura HUD (`ConversationModal.tsx`)** :
  * Cadence apaisée (toutes les 11–18s en conversation vocale) : les 7 000 particules de l'aura HUD matérialisent les symboles, emojis, mots-clés ou images sur le côté droit (ou halo supérieur sur mobile) sans jamais interrompre ni effacer le visage de Nova.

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
