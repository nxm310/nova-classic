// File de lecture vocale streamée phrase par phrase (PCM 24kHz temps réel)
// Permet au chat écrit de commencer à parler dès la 1re phrase générée par Gemini, sans attendre la fin du texte ni un WAV complet !

import { PcmStreamPlayer } from './pcmAudioEngine';
import { geminiClient } from './geminiClient';
import { cleanTextForSpeech } from './speechUtils';

export interface StreamingSpeechQueueCallbacks {
  onStart?: () => void;
  onFirstAudio?: (ttfaMs: number) => void;
  onEnd?: () => void;
}

export class StreamingSpeechQueue {
  private player = new PcmStreamPlayer({ sampleRate: 24000, gain: 1.25 });
  private pendingSentences: string[] = [];
  private isProcessing = false;
  private isDraining = false;
  private abortController: AbortController | null = null;
  private currentConfig: {
    voice: string;
    apiKey: string;
    style?: string;
    robotEffect?: boolean;
    startedAt: number;
    firstAudioSent: boolean;
  } | null = null;
  private callbacks: StreamingSpeechQueueCallbacks = {};

  public async prime(robotEffect?: boolean): Promise<void> {
    this.player.setRobotEffect(Boolean(robotEffect));
    await this.player.init();
  }

  public startSession(options: {
    voice: string;
    apiKey: string;
    style?: string;
    robotEffect?: boolean;
    startedAt?: number;
    callbacks?: StreamingSpeechQueueCallbacks;
  }): void {
    this.stop();
    this.abortController = new AbortController();
    this.callbacks = options.callbacks || {};
    this.currentConfig = {
      voice: options.voice,
      apiKey: options.apiKey,
      style: options.style,
      robotEffect: options.robotEffect,
      startedAt: options.startedAt ?? performance.now(),
      firstAudioSent: false,
    };

    this.player.setRobotEffect(Boolean(options.robotEffect));
    this.player.setCallbacks(
      () => {
        this.callbacks.onStart?.();
      },
      () => {
        // Ne signaler la fin que si plus aucune phrase n'est en attente ou en cours de streaming
        if (!this.isProcessing && this.pendingSentences.length === 0 && !this.isDraining) {
          this.callbacks.onEnd?.();
        }
      }
    );
  }

  /**
   * Ajoute une phrase complète à lire dès qu'elle sort du stream texte Gemini.
   */
  public enqueueSentence(rawSentence: string): void {
    if (!this.currentConfig) return;
    const cleaned = cleanTextForSpeech(rawSentence);
    if (!cleaned) return;

    this.pendingSentences.push(cleaned);
    if (!this.isProcessing) {
      void this.processQueue();
    }
  }

  /**
   * Joue directement un texte complet (ex: clic sur "Écouter" ou bouton "Tester la voix") en streaming PCM immédiat.
   */
  public async speakNow(options: {
    text: string;
    voice: string;
    apiKey: string;
    style?: string;
    robotEffect?: boolean;
    callbacks?: StreamingSpeechQueueCallbacks;
  }): Promise<void> {
    await this.prime(options.robotEffect);
    this.startSession({
      voice: options.voice,
      apiKey: options.apiKey,
      style: options.style,
      robotEffect: options.robotEffect,
      startedAt: performance.now(),
      callbacks: options.callbacks,
    });
    this.enqueueSentence(options.text);
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing || !this.currentConfig) return;
    this.isProcessing = true;
    this.isDraining = true;

    const signal = this.abortController?.signal;
    const cfg = this.currentConfig;

    try {
      while (this.pendingSentences.length > 0) {
        if (signal?.aborted) break;
        const sentence = this.pendingSentences.shift()!;

        await geminiClient.streamSpeech({
          text: sentence,
          voice: cfg.voice,
          apiKey: cfg.apiKey,
          style: cfg.style,
          signal,
          onAudioChunk: (pcmBase64, sampleRate) => {
            if (signal?.aborted) return;
            this.player.enqueueBase64(pcmBase64, sampleRate);
            if (!cfg.firstAudioSent) {
              cfg.firstAudioSent = true;
              const ttfa = Math.round(performance.now() - cfg.startedAt);
              this.callbacks.onFirstAudio?.(ttfa);
            }
          },
        });
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.warn('[StreamingSpeechQueue] Erreur lecture streamée:', err);
      }
    } finally {
      this.isProcessing = false;
      this.isDraining = false;
      if (!this.player.getIsPlaying() && this.pendingSentences.length === 0) {
        this.callbacks.onEnd?.();
      }
    }
  }

  public getIsPlaying(): boolean {
    return this.isProcessing || this.player.getIsPlaying();
  }

  public stop(): void {
    this.pendingSentences = [];
    if (this.abortController) {
      try {
        this.abortController.abort();
      } catch {}
      this.abortController = null;
    }
    this.isProcessing = false;
    this.isDraining = false;
    this.player.interrupt();
    this.currentConfig = null;
  }
}

export const streamingSpeechQueue = new StreamingSpeechQueue();
