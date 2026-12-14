// Client WebSocket temps réel natif Gemini 4 Live (gemini-4-live)
// Streaming audio bidirectionnel PCM 16kHz -> PCM 24kHz avec VAD rapide, barge-in, anti-écho,
// compression de contexte, reprise de session (sessionResumption) et mesure TTFA en millisecondes.

import { CompanionProfile, MemoryItem, ChatMessage } from '@/types/companion';
import { storage } from '@/lib/storage';
import { buildSystemInstruction } from '@/lib/promptBuilder';
import { PcmMicRecorder, PcmStreamPlayer, AudioSpectrum } from '@/lib/pcmAudioEngine';
import { audioManager, setLiveAudioSessionActive } from '@/lib/audio';

export type LiveConnectionState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'reconnecting'
  | 'error';

export interface LiveSessionCallbacks {
  onStateChange: (state: LiveConnectionState) => void;
  onInputTranscript: (text: string) => void;
  onOutputTranscript: (text: string) => void;
  onTurnComplete: (userText: string, assistantText: string, latencyMs?: number) => void;
  onLatencyMeasure: (ttfaMs: number) => void;
  onAudioLevel?: (inputLevel: number, outputLevel: number) => void;
  onNotice?: (message: string) => void;
  onError: (message: string) => void;
}

export interface LiveConnectOptions {
  apiKey: string;
  profile: CompanionProfile;
  memories: MemoryItem[];
  recentMessages?: ChatMessage[];
  antiEcho?: boolean;
  isMuted?: boolean;
  callbacks: LiveSessionCallbacks;
}

const LIVE_MODEL = 'gemini-4-live';
const SPEECH_RMS_THRESHOLD = 0.022;
const SPEECH_END_DEBOUNCE_MS = 220;
const SAFE_LIVE_PREBUILT_VOICES = new Set([
  'Aoede',
  'Kore',
  'Puck',
  'Fenrir',
  'Charon',
  'Zephyr',
  'Leda',
  'Orus',
]);

export class GeminiLiveManager {
  private session: any = null;
  private mic: PcmMicRecorder | null = null;
  private player: PcmStreamPlayer | null = null;
  private options: LiveConnectOptions | null = null;

  private isActive = false;
  private isConnecting = false;
  private isMuted = false;
  private antiEcho = false;
  private sessionReady = false;
  private resumptionHandle: string | null = null;
  private forcePrebuiltVoiceFallback = false;
  private hasCompletedAnyTurn = false;
  private reconnectAttempts = 0;

  // Transcriptions accumulées pour le tour en cours
  private currentInputTranscript = '';
  private currentOutputTranscript = '';

  // Mesure précise de la latence réelle (Time-to-First-Audio en ms)
  private userWasSpeaking = false;
  private lastSpeechDetectedAt = 0;
  private turnStartTimestamp: number | null = null;
  private measuredTurnLatency: number | null = null;
  private speechSilenceCheckTimer: ReturnType<typeof setTimeout> | null = null;
  private antiEchoResumeTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private levelRafTimer: ReturnType<typeof setInterval> | null = null;
  private latestMicRms = 0;

  /**
   * Précharge le module @google/genai en arrière-plan pour une connexion Live instantanée au clic.
   */
  public static preloadSdk(): void {
    if (typeof window !== 'undefined') {
      import('@google/genai').catch(() => {});
    }
  }

  public async connect(options: LiveConnectOptions): Promise<void> {
    this.stop();

    const apiKey = (options.apiKey || '').trim();
    if (!apiKey) {
      const msg = 'Clé API Gemini manquante. Configure ta clé dans les Paramètres ⚙️.';
      options.callbacks.onError(msg);
      options.callbacks.onStateChange('error');
      return;
    }

    this.options = options;
    this.isActive = true;
    this.isMuted = Boolean(options.isMuted);
    this.antiEcho = Boolean(options.antiEcho);
    this.resumptionHandle = null;
    this.forcePrebuiltVoiceFallback = false;
    this.hasCompletedAnyTurn = false;
    this.reconnectAttempts = 0;

    options.callbacks.onStateChange('connecting');

    // 0. Basculer immédiatement la session audio Safari iOS/macOS en mode "play-and-record"
    // avant toute création d'AudioContext ou demande getUserMedia
    setLiveAudioSessionActive(true);

    // 1. Déverrouiller immédiatement le lecteur Web Audio dans le geste utilisateur (indispensable iOS Safari)
    this.player = new PcmStreamPlayer({
      sampleRate: 24000,
      gain: 1.25,
      robotEffect: Boolean(options.profile.robotEffect),
      onStart: () => {
        if (!this.isActive) return;
        this.clearAntiEchoTimer();
        // En mode Anti-Écho (haut-parleur iPhone/Mac), on suspend le micro pendant que Nova parle
        if (this.antiEcho && this.mic) {
          this.mic.setPaused(true);
        }
        this.options?.callbacks.onStateChange('speaking');
      },
      onEnd: () => {
        if (!this.isActive) return;
        if (this.antiEcho && this.mic && !this.isMuted) {
          this.clearAntiEchoTimer();
          // 140 ms pour laisser l'écho résiduel de la pièce retomber avant de rouvrir le micro
          this.antiEchoResumeTimer = setTimeout(() => {
            if (this.isActive && this.mic && !this.isMuted && !this.player?.getIsPlaying()) {
              this.mic.setPaused(false);
            }
          }, 140);
        }
        if (this.sessionReady) {
          this.options?.callbacks.onStateChange('listening');
        }
      },
    });
    await this.player.init();

    // 2. Démarrer le micro PCM 16 kHz en parallèle de l'ouverture WebSocket (réduit le temps de connexion)
    const micPromise = this.startMicrophone();
    const wsPromise = this.openLiveWebSocket(false);

    try {
      await Promise.all([micPromise, wsPromise]);
      if (this.isActive) {
        audioManager.playListeningCue();
        this.startLevelMonitor();
      }
    } catch (err: any) {
      if (!this.isActive) return;
      console.error('[Gemini 4 Live] Échec initialisation:', err);
      this.options?.callbacks.onError(
        err?.message || 'Impossible de démarrer la session vocale Gemini 4 Live.'
      );
      this.options?.callbacks.onStateChange('error');
      this.stop();
    }
  }

  private async startMicrophone(): Promise<void> {
    if (this.mic) {
      this.mic.stop();
      this.mic = null;
    }

    this.mic = new PcmMicRecorder({
      targetSampleRate: 16000,
      chunkSamples: 640, // 40 ms de latence de capture seulement !
      onAudioChunk: (pcmBase64, rms) => {
        this.latestMicRms = rms;
        if (!this.isActive || !this.sessionReady || !this.session || this.isMuted) return;

        // Détection locale de l'activité vocale uniquement pour mesurer la latence TTFA réelle
        const now = performance.now();
        if (rms >= SPEECH_RMS_THRESHOLD) {
          this.userWasSpeaking = true;
          this.lastSpeechDetectedAt = now;
          if (this.speechSilenceCheckTimer) {
            clearTimeout(this.speechSilenceCheckTimer);
            this.speechSilenceCheckTimer = null;
          }
        } else if (this.userWasSpeaking && !this.speechSilenceCheckTimer) {
          this.speechSilenceCheckTimer = setTimeout(() => {
            this.speechSilenceCheckTimer = null;
            if (this.userWasSpeaking && performance.now() - this.lastSpeechDetectedAt >= SPEECH_END_DEBOUNCE_MS) {
              this.userWasSpeaking = false;
              // L'utilisateur vient de finir sa phrase : démarrage du chronomètre TTFA
              this.turnStartTimestamp = this.lastSpeechDetectedAt;
              this.measuredTurnLatency = null;
              if (!this.player?.getIsPlaying()) {
                this.options?.callbacks.onStateChange('thinking');
              }
            }
          }, SPEECH_END_DEBOUNCE_MS);
        }

        // Envoi temps réel sur le WebSocket (audio PCM 16 kHz)
        try {
          if (this.isSessionSocketOpen()) {
            this.session.sendRealtimeInput({
              audio: {
                data: pcmBase64,
                mimeType: 'audio/pcm;rate=16000',
              },
            });
          }
        } catch {
          // Ignorer une frame si la reconnexion est en cours
        }
      },
      onError: (err) => {
        this.options?.callbacks.onError(err.message);
      },
    });

    await this.mic.start();
    if (this.isMuted) {
      this.mic.setPaused(true);
    }
  }

  private resolveLiveVoiceConfig(profile: CompanionProfile): {
    voiceConfig: any;
    usedCustomVoice: boolean;
    voiceLabel: string;
    safeFallback: string;
  } {
    const requestedPrebuilt = profile.geminiVoice?.trim() || 'Aoede';
    const safeFallback = SAFE_LIVE_PREBUILT_VOICES.has(requestedPrebuilt)
      ? requestedPrebuilt
      : 'Aoede';

    if (this.forcePrebuiltVoiceFallback) {
      return {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: safeFallback } },
        usedCustomVoice: false,
        voiceLabel: safeFallback,
        safeFallback,
      };
    }

    const hasCustomRequested = Boolean(profile.customGeminiVoice && profile.customGeminiVoice.trim());
    const requested = (profile.customGeminiVoice && profile.customGeminiVoice.trim()) || requestedPrebuilt;
    const customVoices = storage.getCustomVoices();
    const matchedCustom = customVoices.find(
      (cv) =>
        cv.id.toLowerCase() === requested.toLowerCase() ||
        cv.name.toLowerCase() === requested.toLowerCase()
    );
    const resolvedId = matchedCustom ? matchedCustom.id : requested;

    const isCustomId =
      resolvedId.startsWith('voice_') ||
      resolvedId.startsWith('voicekey_') ||
      resolvedId.startsWith('voices/');

    if (isCustomId) {
      return {
        voiceConfig: { voice: resolvedId },
        usedCustomVoice: true,
        voiceLabel: matchedCustom?.name || resolvedId,
        safeFallback,
      };
    }

    // Voix préconstruite Gemini (Aoede, Kore, Puck, Fenrir, Charon, ou l'une des 2000+ voix preset)
    return {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: resolvedId } },
      usedCustomVoice: hasCustomRequested || !SAFE_LIVE_PREBUILT_VOICES.has(resolvedId),
      voiceLabel: resolvedId,
      safeFallback,
    };
  }

  private async openLiveWebSocket(isReconnect: boolean): Promise<void> {
    if (!this.options || !this.isActive || this.isConnecting) return;
    this.isConnecting = true;
    this.sessionReady = false;

    const { apiKey, profile, memories, recentMessages } = this.options;
    const { voiceConfig, usedCustomVoice, safeFallback } = this.resolveLiveVoiceConfig(profile);

    try {
      const genai = await import('@google/genai');
      const { GoogleGenAI, Modality, StartSensitivity, EndSensitivity, ActivityHandling } = genai;

      if (!this.isActive) {
        this.isConnecting = false;
        return;
      }

      // v1beta obligatoire pour Gemini 4 Live (SDK >= 3.0.0 utilise v1 par défaut)
      const ai = new GoogleGenAI({
        apiKey: apiKey.trim(),
        httpOptions: { apiVersion: 'v1beta' },
      });

      const systemText = buildSystemInstruction(profile, memories, 'live');

      const liveConfig: any = {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig,
        },
        systemInstruction: {
          parts: [{ text: systemText }],
        },
        // Transcriptions temps réel entrée & sortie pour synchroniser l'historique du chat
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        // Compression glissante pour éviter les coupures à 2 min (vidéo) / 15 min (audio)
        contextWindowCompression: {
          slidingWindow: {},
        },
        // Reprise transparente de session sur GoAway ou reconnexion réseau
        sessionResumption: this.resumptionHandle
          ? { handle: this.resumptionHandle }
          : {},
        // VAD ultra-réactif pour minimiser le temps de réaction dès la fin de phrase
        realtimeInputConfig: {
          automaticActivityDetection: {
            disabled: false,
            startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
            endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
            prefixPaddingMs: 120,
            silenceDurationMs: 350,
          },
          activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
        },
      };

      // Grounding Google Search actif pendant l'appel si activé dans les réglages
      if (profile.webSearch !== false) {
        liveConfig.tools = [{ googleSearch: {} }];
      }

      const session = await ai.live.connect({
        model: LIVE_MODEL,
        config: liveConfig,
        callbacks: {
          onopen: () => {
            if (!this.isActive) return;
            this.reconnectAttempts = 0;
          },
          onmessage: (msg: any) => {
            if (!this.isActive) return;
            this.handleServerMessage(msg);
          },
          onerror: (err: any) => {
            console.warn('[Gemini 4 Live] Erreur WebSocket:', err);
          },
          onclose: (event: any) => {
            if (!this.isActive) return;
            const code = event?.code;
            const reason = String(event?.reason || '');
            console.info(`[Gemini 4 Live] Session fermée (code=${code}, reason=${reason})`);

            this.sessionReady = false;
            this.session = null;

            // Pendant le handshake initial, laisser le bloc catch de ai.live.connect gérer la bascule proprement
            if (this.isConnecting) {
              return;
            }

            // Si une voix personnalisée / prompted est rejetée par gemini-4-live,
            // basculer automatiquement et sans friction vers la voix préconstruite sûre !
            if (
              !this.forcePrebuiltVoiceFallback &&
              (usedCustomVoice || /voice|prompted|invalid|unsupported/i.test(reason)) &&
              !this.hasCompletedAnyTurn &&
              (code === 1007 || code === 1008 || /voice|prompted|invalid|unsupported/i.test(reason))
            ) {
              this.forcePrebuiltVoiceFallback = true;
              this.options?.callbacks.onNotice?.(
                `Voix non compatible Live — bascule automatique sur ${safeFallback}.`
              );
              this.scheduleReconnect(150);
              return;
            }

            // Fermeture volontaire (1000) ou arrêt utilisateur
            if (code === 1000) {
              return;
            }

            // Clé API invalide ou erreur d'authentification fatale
            if (/api.?key|permission|unauthorized|quota|billing/i.test(reason)) {
              this.options?.callbacks.onError(
                `Connexion Gemini 4 Live refusée : ${reason || `code ${code}`}`
              );
              this.options?.callbacks.onStateChange('error');
              this.stop();
              return;
            }

            // Reconnexion automatique transparente (timeout 120s code 1008, coupure réseau 1006, serveur 1011)
            if (this.reconnectAttempts < 4) {
              this.reconnectAttempts++;
              this.options?.callbacks.onStateChange('reconnecting');
              const noticeText =
                code === 1008 && /inactivity/i.test(reason)
                  ? 'Session mise en veille (inactivité), reconnexion...'
                  : 'Reconnexion au flux Gemini 4 Live...';
              this.options?.callbacks.onNotice?.(noticeText);
              this.scheduleReconnect(Math.min(2000, 400 * this.reconnectAttempts));
            } else {
              this.options?.callbacks.onError(
                `Connexion Live interrompue (${reason || `code ${code}`}). Relance l'appel.`
              );
              this.options?.callbacks.onStateChange('error');
            }
          },
        },
      });

      this.session = session;
      this.isConnecting = false;
      this.sessionReady = true;

      // Injecter les 6 derniers échanges du chat pour continuité contextuelle (uniquement nouvelle session)
      if (!isReconnect && !this.resumptionHandle && recentMessages && recentMessages.length > 0) {
        const lastTurns = recentMessages
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content?.trim())
          .slice(-6)
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content.slice(0, 1200) }],
          }));

        if (lastTurns.length > 0) {
          try {
            session.sendClientContent({
              turns: lastTurns,
              turnComplete: false,
            });
          } catch (e) {
            console.warn('[Gemini 4 Live] Injection historique ignorée:', e);
          }
        }
      }

      if (!this.player?.getIsPlaying()) {
        this.options?.callbacks.onStateChange('listening');
      }
    } catch (err: any) {
      this.isConnecting = false;
      const errMsg = String(err?.message || '');
      // Si une voix personnalisée / prompted a fait rejeter le handshake setup (code 1007),
      // annuler tout timer résiduel et basculer immédiatement sur la voix préconstruite sûre.
      if (
        !this.forcePrebuiltVoiceFallback &&
        this.isActive &&
        (usedCustomVoice || /voice|prompted|1007|unsupported/i.test(errMsg))
      ) {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.forcePrebuiltVoiceFallback = true;
        this.options?.callbacks.onNotice?.(
          `Voix non compatible Live — bascule automatique sur ${safeFallback}.`
        );
        return this.openLiveWebSocket(isReconnect);
      }
      throw err;
    }
  }

  private handleServerMessage(msg: any): void {
    // 1. Mise à jour du jeton de reprise de session (Session Resumption)
    if (msg.sessionResumptionUpdate) {
      const update = msg.sessionResumptionUpdate;
      if (update.resumable !== false && update.newHandle) {
        this.resumptionHandle = update.newHandle;
      }
    }

    // 2. Signal GoAway : le serveur va recycler la connexion -> reconnexion proactive transparente
    if (msg.goAway) {
      console.info('[Gemini 4 Live] Signal GoAway reçu, reconnexion préventive...');
      this.options?.callbacks.onNotice?.('Rafraîchissement transparent de la session Live...');
      this.reconnectProactively();
      return;
    }

    // 3. Télémétrie des jetons consommés
    if (msg.usageMetadata) {
      const promptTokens = Number(msg.usageMetadata.promptTokenCount) || 0;
      const responseTokens = Number(msg.usageMetadata.responseTokenCount) || 0;
      if (promptTokens > 0 || responseTokens > 0) {
        try {
          storage.addTokens(promptTokens, responseTokens);
        } catch {}
      }
    }

    const sc = msg.serverContent;
    if (!sc) return;

    // 4. Interruption détectée par le serveur (barge-in) : couper la lecture immédiatement !
    if (sc.interrupted === true) {
      this.player?.interrupt();
      this.turnStartTimestamp = null;
      this.currentOutputTranscript = '';
      this.options?.callbacks.onStateChange('listening');
      return;
    }

    // 5. Transcription temps réel de ce que dit l'utilisateur
    if (sc.inputTranscription?.text) {
      const chunk = sc.inputTranscription.text;
      this.currentInputTranscript = this.mergeTranscript(this.currentInputTranscript, chunk);
      this.options?.callbacks.onInputTranscript(this.currentInputTranscript);
    }

    // 6. Transcription temps réel de ce que répond Nova
    if (sc.outputTranscription?.text) {
      const chunk = sc.outputTranscription.text;
      this.currentOutputTranscript = this.mergeTranscript(this.currentOutputTranscript, chunk);
      this.options?.callbacks.onOutputTranscript(this.currentOutputTranscript);
    }

    // 7. Traitement de TOUTES les parts du tour modèle (audio PCM 24kHz et/ou texte)
    if (sc.modelTurn?.parts && Array.isArray(sc.modelTurn.parts)) {
      for (const part of sc.modelTurn.parts) {
        if (part.inlineData?.data) {
          // Mesurer le Time-to-First-Audio (TTFA) dès le 1er paquet PCM
          const isFirstChunk = this.player?.enqueueBase64(part.inlineData.data, 24000);
          if (isFirstChunk && this.turnStartTimestamp !== null && this.measuredTurnLatency === null) {
            const elapsed = Math.round(performance.now() - this.turnStartTimestamp);
            if (elapsed >= 40 && elapsed <= 20000) {
              this.measuredTurnLatency = elapsed;
              this.options?.callbacks.onLatencyMeasure(elapsed);
            }
          }
        } else if (part.text && !sc.outputTranscription?.text) {
          this.currentOutputTranscript = this.mergeTranscript(this.currentOutputTranscript, part.text);
          this.options?.callbacks.onOutputTranscript(this.currentOutputTranscript);
        }
      }
    }

    // 8. Fin du tour modèle : synchroniser les transcriptions dans l'historique du chat
    if (sc.turnComplete === true) {
      this.hasCompletedAnyTurn = true;
      const userFinal = this.currentInputTranscript.trim();
      const assistantFinal = this.currentOutputTranscript.trim();
      const latency = this.measuredTurnLatency ?? undefined;

      if (userFinal || assistantFinal) {
        this.options?.callbacks.onTurnComplete(userFinal, assistantFinal, latency);
      }

      this.currentInputTranscript = '';
      this.currentOutputTranscript = '';
      this.turnStartTimestamp = null;
      this.measuredTurnLatency = null;
      this.player?.markTurnReset();
    }
  }

  private mergeTranscript(existing: string, incoming: string): string {
    if (!existing) return incoming.trimStart();
    if (!incoming) return existing;
    // Les deltas de transcription arrivent souvent avec leur espace de tête déjà inclus
    if (/^[\s.,!?;:'’)-]/.test(incoming) || existing.endsWith(' ')) {
      return existing + incoming;
    }
    return `${existing}${incoming}`;
  }

  private scheduleReconnect(delayMs: number): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.isActive) {
        this.openLiveWebSocket(true).catch((err) => {
          console.warn('[Gemini 4 Live] Échec reconnexion:', err);
        });
      }
    }, delayMs);
  }

  private reconnectProactively(): void {
    try {
      this.session?.close();
    } catch {}
    this.session = null;
    this.sessionReady = false;
    this.scheduleReconnect(100);
  }

  private startLevelMonitor(): void {
    this.stopLevelMonitor();
    this.levelRafTimer = setInterval(() => {
      if (!this.isActive) return;
      const outLevel = this.player?.getOutputLevel() || 0;
      const inLevel = this.isMuted ? 0 : Math.min(1, this.latestMicRms * 6);
      this.options?.callbacks.onAudioLevel?.(inLevel, outLevel);
    }, 60);
  }

  private stopLevelMonitor(): void {
    if (this.levelRafTimer) {
      clearInterval(this.levelRafTimer);
      this.levelRafTimer = null;
    }
  }

  private clearAntiEchoTimer(): void {
    if (this.antiEchoResumeTimer) {
      clearTimeout(this.antiEchoResumeTimer);
      this.antiEchoResumeTimer = null;
    }
  }

  /**
   * Envoie un message texte directement dans la session Live active (réponse audio immédiate).
   */
  public sendText(text: string): void {
    const clean = text.trim();
    if (!clean || !this.session || !this.sessionReady) return;

    this.player?.interrupt();
    this.currentInputTranscript = clean;
    this.currentOutputTranscript = '';
    this.turnStartTimestamp = performance.now();
    this.measuredTurnLatency = null;
    this.options?.callbacks.onInputTranscript(clean);
    this.options?.callbacks.onStateChange('thinking');

    try {
      this.session.sendRealtimeInput({ text: clean });
    } catch (err) {
      console.warn('[Gemini 4 Live] Échec sendText:', err);
    }
  }

  /**
   * Lecture synchrone à 60 fps des spectres audio (graves/médiums/aigus) pour le rendu WebGL
   * sans provoquer aucun re-render React.
   */
  public getLiveAudioMetrics(): { input: AudioSpectrum; output: AudioSpectrum } {
    const zero: AudioSpectrum = { level: 0, bass: 0, mid: 0, treble: 0 };
    if (!this.isActive) return { input: zero, output: zero };
    const output = this.player?.getOutputSpectrum() || zero;
    const input = this.isMuted ? zero : this.mic?.getInputSpectrum() || zero;
    return { input, output };
  }

  /**
   * Vérifie si le WebSocket sous-jacent de la session @google/genai est bien ouvert.
   * Dans @google/genai/web, session.conn est un wrapper BrowserWebSocket dont le vrai WebSocket est session.conn.ws.
   */
  private isSessionSocketOpen(): boolean {
    if (!this.session || !this.sessionReady) return false;
    const rawWs = this.session.conn?.ws ?? this.session.conn;
    if (rawWs && typeof rawWs.readyState === 'number') {
      return rawWs.readyState === WebSocket.OPEN;
    }
    return true;
  }

  /**
   * Envoie une frame JPEG de partage d'écran ou une image importée directement dans la session Live.
   */
  public sendVideoFrame(jpegBase64: string): void {
    if (!jpegBase64 || !this.session || !this.sessionReady) return;
    try {
      if (this.isSessionSocketOpen()) {
        this.session.sendRealtimeInput({
          video: {
            data: jpegBase64,
            mimeType: 'image/jpeg',
          },
        });
      }
    } catch {}
  }

  /**
   * Envoie une image/photo dans la session Live et invite immédiatement Nova à la commenter.
   */
  public sendImagePrompt(jpegBase64: string, promptText?: string): void {
    if (!jpegBase64 || !this.session || !this.sessionReady) return;
    this.sendVideoFrame(jpegBase64);
    if (promptText && promptText.trim()) {
      this.sendText(promptText.trim());
    }
  }

  /**
   * Coupe immédiatement la voix en cours (interruption manuelle).
   */
  public interruptPlayback(): void {
    this.player?.interrupt();
    if (this.antiEcho && this.mic && !this.isMuted) {
      this.clearAntiEchoTimer();
      this.mic.setPaused(false);
    }
    if (this.isActive && this.sessionReady) {
      this.options?.callbacks.onStateChange('listening');
    }
  }

  /**
   * Active ou désactive le micro (Mute). Flushe proprement le buffer audio via audioStreamEnd.
   */
  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.mic) {
      this.mic.setPaused(muted || (this.antiEcho && Boolean(this.player?.getIsPlaying())));
    }
    if (muted && this.session && this.sessionReady) {
      try {
        this.session.sendRealtimeInput({ audioStreamEnd: true });
      } catch {}
    }
  }

  /**
   * Active ou désactive le mode Anti-Écho (pause automatique du micro pendant que Nova parle sur haut-parleur).
   */
  public setAntiEcho(enabled: boolean): void {
    this.antiEcho = enabled;
    this.clearAntiEchoTimer();
    if (!this.mic) return;
    if (enabled && this.player?.getIsPlaying()) {
      this.mic.setPaused(true);
    } else if (!this.isMuted) {
      this.mic.setPaused(false);
    }
  }

  public setRobotEffect(enabled: boolean): void {
    this.player?.setRobotEffect(enabled);
  }

  public getIsActive(): boolean {
    return this.isActive;
  }

  public stop(): void {
    this.isActive = false;
    this.isConnecting = false;
    this.sessionReady = false;

    this.stopLevelMonitor();
    this.clearAntiEchoTimer();

    if (this.speechSilenceCheckTimer) {
      clearTimeout(this.speechSilenceCheckTimer);
      this.speechSilenceCheckTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.mic) {
      this.mic.stop();
      this.mic = null;
    }

    if (this.session) {
      try {
        this.session.close();
      } catch {}
      this.session = null;
    }

    if (this.player) {
      this.player.dispose();
      this.player = null;
    }

    // Relâcher le verrou play-and-record pour revenir au canal média standard hors appel
    setLiveAudioSessionActive(false);

    this.currentInputTranscript = '';
    this.currentOutputTranscript = '';
    this.turnStartTimestamp = null;
    this.measuredTurnLatency = null;
    this.resumptionHandle = null;
  }
}

export const geminiLiveManager = new GeminiLiveManager();
