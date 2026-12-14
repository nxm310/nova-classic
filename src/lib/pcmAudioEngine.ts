// Moteur Audio PCM Temps Réel pour Nova Classic v2.0
// Capture micro 16 kHz PCM 16-bit LE (AudioWorklet + repli ScriptProcessor)
// Lecture streaming 24 kHz PCM 16-bit LE sans latence WAV (Web Audio API gapless queue)

import { enforceMediaAudioSession, setLiveAudioSessionActive } from './audio';

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return window.btoa(binary);
}

export function base64ToUint8(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Code du processeur AudioWorklet inline (chargé via Blob URL pour compatibilité 100% GitHub Pages basePath).
 * Rééchantillonne en continu le flux micro vers 16 000 Hz mono PCM 16-bit LE par paquets de ~40 ms (640 samples).
 */
const PCM_RECORDER_WORKLET_CODE = `
class Pcm16RecorderProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.targetSampleRate = (options.processorOptions && options.processorOptions.targetSampleRate) || 16000;
    this.chunkSamples = (options.processorOptions && options.processorOptions.chunkSamples) || 640; // 40 ms @ 16kHz
    this.outBuffer = new Int16Array(this.chunkSamples);
    this.outIndex = 0;
    this.resamplePhase = 0;
    this.prevSample = 0;
    this.energySum = 0;
    this.energyCount = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    const channel = input[0];
    const ratio = sampleRate / this.targetSampleRate;

    // Rééchantillonnage linéaire en temps réel vers 16 kHz
    let pos = this.resamplePhase;
    while (pos < channel.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = idx === 0 ? this.prevSample : channel[idx - 1];
      const s1 = channel[idx];
      const sample = s0 + (s1 - s0) * frac;

      const clamped = Math.max(-1, Math.min(1, sample));
      this.energySum += clamped * clamped;
      this.energyCount++;

      this.outBuffer[this.outIndex++] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);

      if (this.outIndex >= this.chunkSamples) {
        const rms = this.energyCount > 0 ? Math.sqrt(this.energySum / this.energyCount) : 0;
        const copy = new Int16Array(this.outBuffer);
        this.port.postMessage({ pcm: copy.buffer, rms }, [copy.buffer]);
        this.outIndex = 0;
        this.energySum = 0;
        this.energyCount = 0;
      }

      pos += ratio;
    }

    this.prevSample = channel[channel.length - 1];
    this.resamplePhase = pos - channel.length;
    return true;
  }
}

registerProcessor('pcm16-recorder-processor', Pcm16RecorderProcessor);
`;

export interface AudioSpectrum {
  level: number;
  bass: number;
  mid: number;
  treble: number;
}

const ZERO_SPECTRUM: AudioSpectrum = { level: 0, bass: 0, mid: 0, treble: 0 };

function computeSpectrumFromAnalyser(analyser: AnalyserNode, buf: Uint8Array<ArrayBuffer>): AudioSpectrum {
  analyser.getByteFrequencyData(buf);
  const len = buf.length;
  if (len === 0) return ZERO_SPECTRUM;

  // Graves (bins 1..5), Médiums voix (bins 6..24), Aigus / brillance (bins 25..end)
  const bassEnd = Math.min(len, Math.max(3, Math.floor(len * 0.12)));
  const midEnd = Math.min(len, Math.max(bassEnd + 2, Math.floor(len * 0.48)));

  let bassSum = 0;
  let midSum = 0;
  let trebleSum = 0;

  for (let i = 1; i < bassEnd; i++) bassSum += buf[i];
  for (let i = bassEnd; i < midEnd; i++) midSum += buf[i];
  for (let i = midEnd; i < len; i++) trebleSum += buf[i];

  const bass = Math.min(1, bassSum / (Math.max(1, bassEnd - 1) * 180));
  const mid = Math.min(1, midSum / (Math.max(1, midEnd - bassEnd) * 165));
  const treble = Math.min(1, trebleSum / (Math.max(1, len - midEnd) * 140));
  const level = Math.min(1, bass * 0.42 + mid * 0.43 + treble * 0.15);

  return { level, bass, mid, treble };
}

export interface PcmStreamPlayerOptions {
  sampleRate?: number;
  gain?: number;
  robotEffect?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

/**
 * Lecteur audio streaming PCM 16-bit LE (24 kHz par défaut) ultra-faible latence.
 * Joue immédiatement chaque paquet audio reçu dès les premières millisecondes, sans attendre de fichier WAV complet.
 */
export class PcmStreamPlayer {
  private ctx: AudioContext | null = null;
  private outputNode: AudioNode | null = null;
  private gainNode: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextPlayTime = 0;
  private leftoverByte: number | null = null;
  private isPlaying = false;
  private sampleRate: number;
  private gainValue: number;
  private robotEffect: boolean;
  private onStart?: () => void;
  private onEnd?: () => void;
  private firstChunkReceived = false;

  constructor(options: PcmStreamPlayerOptions = {}) {
    this.sampleRate = options.sampleRate || 24000;
    this.gainValue = options.gain ?? 1.25;
    this.robotEffect = Boolean(options.robotEffect);
    this.onStart = options.onStart;
    this.onEnd = options.onEnd;
  }

  public setCallbacks(onStart?: () => void, onEnd?: () => void): void {
    this.onStart = onStart;
    this.onEnd = onEnd;
  }

  public setRobotEffect(enabled: boolean): void {
    if (this.robotEffect === enabled) return;
    this.robotEffect = enabled;
    if (this.ctx && this.ctx.state !== 'closed') {
      this.rebuildAudioGraph();
    }
  }

  /**
   * Déverrouille et amorce le contexte Web Audio sur geste utilisateur (obligatoire sur iOS Safari).
   */
  public async init(): Promise<AudioContext | null> {
    if (typeof window === 'undefined') return null;
    enforceMediaAudioSession();

    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtxClass) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      try {
        this.ctx = new AudioCtxClass({ latencyHint: 'interactive' });
      } catch {
        this.ctx = new AudioCtxClass();
      }
      this.rebuildAudioGraph();
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {}
    }

    // Micro-buffer silencieux pour débloquer Safari iOS dès le clic initial
    if (this.ctx.state === 'running') {
      try {
        const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {}
    }

    return this.ctx;
  }

  private rebuildAudioGraph(): void {
    if (!this.ctx) return;

    try {
      this.gainNode?.disconnect();
      this.analyser?.disconnect();
    } catch {}

    const gain = this.ctx.createGain();
    gain.gain.value = this.gainValue;

    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.65;
    this.freqBuffer = new Uint8Array(analyser.frequencyBinCount);

    if (this.robotEffect) {
      try {
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 340;

        const peak = this.ctx.createBiquadFilter();
        peak.type = 'peaking';
        peak.frequency.value = 2400;
        peak.Q.value = 5.0;
        peak.gain.value = 8.0;

        const delay = this.ctx.createDelay();
        delay.delayTime.value = 0.007;

        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.55;

        const wet = this.ctx.createGain();
        wet.gain.value = 0.5;

        const dry = this.ctx.createGain();
        dry.gain.value = 0.72;

        const master = this.ctx.createGain();
        master.gain.value = 1.0;

        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);

        gain.connect(hp);
        hp.connect(peak);
        peak.connect(dry);
        peak.connect(delay);
        dry.connect(master);
        wet.connect(master);
        master.connect(analyser);
        analyser.connect(this.ctx.destination);
      } catch {
        gain.connect(analyser);
        analyser.connect(this.ctx.destination);
      }
    } else {
      gain.connect(analyser);
      analyser.connect(this.ctx.destination);
    }

    this.gainNode = gain;
    this.analyser = analyser;
    this.outputNode = gain;
  }

  /**
   * Ajoute un paquet PCM 16-bit LE base64 à la file de lecture immédiate.
   * Retourne true si c'est le tout premier paquet audio joué de ce tour (pour mesurer le TTFA).
   */
  public enqueueBase64(base64Pcm: string, chunkSampleRate?: number): boolean {
    if (!base64Pcm) return false;
    const rawBytes = base64ToUint8(base64Pcm);
    return this.enqueueBytes(rawBytes, chunkSampleRate);
  }

  /**
   * Ajoute un paquet PCM 16-bit LE binaire (ou WAV complet avec en-tête RIFF) à la file de lecture.
   */
  public enqueueBytes(inputBytes: Uint8Array, chunkSampleRate?: number): boolean {
    if (!inputBytes || inputBytes.length === 0) return false;

    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return false;
      this.ctx = new AudioCtxClass();
      this.rebuildAudioGraph();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    let pcmBytes = inputBytes;
    let rate = chunkSampleRate || this.sampleRate;

    // Si un en-tête RIFF WAV est présent (ex: repli unaire), extraire la fréquence et sauter les 44 octets
    if (
      pcmBytes.length > 44 &&
      pcmBytes[0] === 0x52 &&
      pcmBytes[1] === 0x49 &&
      pcmBytes[2] === 0x46 &&
      pcmBytes[3] === 0x46
    ) {
      const headerView = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, 44);
      const wavRate = headerView.getUint32(24, true);
      if (wavRate >= 8000 && wavRate <= 96000) {
        rate = wavRate;
      }
      pcmBytes = pcmBytes.subarray(44);
    }

    // Alignement 16-bit si le chunk précédent s'est terminé sur un octet impair
    let aligned: Uint8Array;
    if (this.leftoverByte !== null) {
      aligned = new Uint8Array(pcmBytes.length + 1);
      aligned[0] = this.leftoverByte;
      aligned.set(pcmBytes, 1);
      this.leftoverByte = null;
    } else {
      aligned = pcmBytes;
    }

    if (aligned.length % 2 !== 0) {
      this.leftoverByte = aligned[aligned.length - 1];
      aligned = aligned.subarray(0, aligned.length - 1);
    }

    const sampleCount = Math.floor(aligned.length / 2);
    if (sampleCount === 0) return false;

    const float32 = new Float32Array(sampleCount);
    const dataView = new DataView(aligned.buffer, aligned.byteOffset, aligned.byteLength);
    for (let i = 0; i < sampleCount; i++) {
      float32[i] = dataView.getInt16(i * 2, true) / 32768.0;
    }

    const audioBuffer = this.ctx.createBuffer(1, sampleCount, rate);
    audioBuffer.copyToChannel(float32, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.outputNode || this.ctx.destination);

    const now = this.ctx.currentTime;
    // Petit coussin anti-craquement de 15 ms au démarrage d'un nouveau tour
    if (this.nextPlayTime < now + 0.005) {
      this.nextPlayTime = now + 0.015;
    }

    const startTime = this.nextPlayTime;
    this.nextPlayTime = startTime + audioBuffer.duration;

    const isFirstChunk = !this.firstChunkReceived;
    this.firstChunkReceived = true;

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.onStart?.();
    }

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && this.isPlaying) {
        this.isPlaying = false;
        this.firstChunkReceived = false;
        this.onEnd?.();
      }
    };

    try {
      source.start(startTime);
    } catch {
      this.activeSources.delete(source);
    }

    return isFirstChunk;
  }

  public markTurnReset(): void {
    this.firstChunkReceived = false;
    this.leftoverByte = null;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying || this.activeSources.size > 0;
  }

  public getOutputLevel(): number {
    if (!this.analyser || !this.isPlaying) return 0;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const normalized = (data[i] - 128) / 128;
      sum += normalized * normalized;
    }
    return Math.min(1, Math.sqrt(sum / data.length) * 2.5);
  }

  public getOutputSpectrum(): AudioSpectrum {
    if (!this.analyser || !this.freqBuffer || !this.isPlaying) return ZERO_SPECTRUM;
    return computeSpectrumFromAnalyser(this.analyser, this.freqBuffer);
  }

  /**
   * Interruption instantanée (barge-in) : vide immédiatement tous les buffers audio en attente.
   */
  public interrupt(): void {
    this.leftoverByte = null;
    this.nextPlayTime = 0;
    this.firstChunkReceived = false;

    const wasPlaying = this.isPlaying;
    this.isPlaying = false;

    for (const source of Array.from(this.activeSources)) {
      try {
        source.onended = null;
        source.stop(0);
        source.disconnect();
      } catch {}
    }
    this.activeSources.clear();

    if (wasPlaying) {
      this.onEnd?.();
    }
  }

  public dispose(): void {
    this.interrupt();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.outputNode = null;
    this.gainNode = null;
    this.analyser = null;
  }
}

export interface PcmMicRecorderOptions {
  targetSampleRate?: number;
  chunkSamples?: number;
  onAudioChunk: (pcmBase64: string, rms: number) => void;
  onError?: (err: Error) => void;
}

/**
 * Capture micro temps réel en PCM 16 kHz mono 16-bit LE via AudioWorklet (avec repli ScriptProcessor).
 * Conçu pour le streaming continu vers Gemini 4 Live avec annulation d'écho matérielle (AEC).
 */
export class PcmMicRecorder {
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private silentGain: GainNode | null = null;
  private workletUrl: string | null = null;
  private workletWatchdog: ReturnType<typeof setTimeout> | null = null;
  private receivedWorkletFrame = false;
  private isPaused = false;
  private isRunning = false;
  private options: PcmMicRecorderOptions;

  constructor(options: PcmMicRecorderOptions) {
    this.options = options;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public getIsPaused(): boolean {
    return this.isPaused;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("L'accès au microphone n'est pas disponible sur ce navigateur.");
    }

    const targetSampleRate = this.options.targetSampleRate || 16000;
    const chunkSamples = this.options.chunkSamples || 640; // 40 ms @ 16kHz

    // 1. Safari macOS/iOS : activer 'play-and-record' puis appeler getUserMedia EN PREMIER
    //    (créer l'AudioContext APRÈS getUserMedia évite le désalignement de sampleRate matériel sur macOS/AirPods !)
    setLiveAudioSessionActive(true);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch (firstErr: any) {
      if (firstErr?.name === 'OverconstrainedError' || firstErr?.name === 'NotSupportedError') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } else {
        throw firstErr;
      }
    }
    this.stream = stream;

    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtxClass) {
      throw new Error("Web Audio API non supportée par ce navigateur.");
    }

    // Aligner la fréquence de l'AudioContext sur celle de la piste micro matérielle active si disponible
    const trackRate = stream.getAudioTracks()[0]?.getSettings?.()?.sampleRate;
    try {
      this.ctx = trackRate
        ? new AudioCtxClass({ latencyHint: 'interactive', sampleRate: trackRate })
        : new AudioCtxClass({ latencyHint: 'interactive' });
    } catch {
      this.ctx = new AudioCtxClass();
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.sourceNode = this.ctx.createMediaStreamSource(stream);

    // Analyseur FFT léger (128 bins) sur le micro pour la réactivité multi-bandes des particules
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.65;
    this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
    this.sourceNode.connect(this.analyser);

    // Gain muet vers destination pour maintenir le graphe actif sur Safari/Chrome sans retour micro dans les enceintes
    this.silentGain = this.ctx.createGain();
    this.silentGain.gain.value = 0;
    this.silentGain.connect(this.ctx.destination);

    const attachScriptProcessor = () => {
      if (!this.ctx || !this.sourceNode || !this.silentGain || this.scriptNode) return;
      const bufferSize = 2048;
      this.scriptNode = this.ctx.createScriptProcessor(bufferSize, 1, 1);
      const inputRate = this.ctx.sampleRate;
      const ratio = inputRate / targetSampleRate;

      this.scriptNode.onaudioprocess = (event) => {
        if (!this.isRunning || this.isPaused) return;
        const input = event.inputBuffer.getChannelData(0);
        const outLen = Math.floor(input.length / ratio);
        if (outLen <= 0) return;

        const outInt16 = new Int16Array(outLen);
        let energySum = 0;

        for (let i = 0; i < outLen; i++) {
          const pos = i * ratio;
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const s0 = input[idx] || 0;
          const s1 = input[Math.min(idx + 1, input.length - 1)] || 0;
          const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
          energySum += sample * sample;
          outInt16[i] = sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767);
        }

        const rms = Math.sqrt(energySum / outLen);
        const base64 = uint8ToBase64(new Uint8Array(outInt16.buffer));
        this.options.onAudioChunk(base64, rms);
      };

      this.sourceNode.connect(this.scriptNode);
      this.scriptNode.connect(this.silentGain);
    };

    let usedWorklet = false;
    this.receivedWorkletFrame = false;

    if (this.ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      try {
        const blob = new Blob([PCM_RECORDER_WORKLET_CODE], { type: 'application/javascript' });
        this.workletUrl = URL.createObjectURL(blob);
        await this.ctx.audioWorklet.addModule(this.workletUrl);

        this.workletNode = new AudioWorkletNode(this.ctx, 'pcm16-recorder-processor', {
          processorOptions: {
            targetSampleRate,
            chunkSamples,
          },
        });

        this.workletNode.port.onmessage = (event) => {
          this.receivedWorkletFrame = true;
          if (!this.isRunning || this.isPaused) return;
          const { pcm, rms } = event.data as { pcm: ArrayBuffer; rms: number };
          if (!pcm || pcm.byteLength === 0) return;
          const base64 = uint8ToBase64(new Uint8Array(pcm));
          this.options.onAudioChunk(base64, rms || 0);
        };

        this.sourceNode.connect(this.workletNode);
        this.workletNode.connect(this.silentGain);
        usedWorklet = true;

        // Chien de garde : si AudioWorklet ne produit aucune trame sous 900 ms (ex: Safari Blob worklet bloqué),
        // basculer automatiquement sur ScriptProcessorNode !
        this.workletWatchdog = setTimeout(() => {
          this.workletWatchdog = null;
          if (this.isRunning && !this.receivedWorkletFrame) {
            console.warn('[PcmMicRecorder] Aucune trame AudioWorklet reçue, bascule automatique ScriptProcessor.');
            try {
              this.workletNode?.disconnect();
              this.workletNode = null;
            } catch {}
            attachScriptProcessor();
          }
        }, 900);
      } catch (err) {
        console.warn('[PcmMicRecorder] AudioWorklet indisponible, repli ScriptProcessor:', err);
        this.revokeWorkletUrl();
      }
    }

    if (!usedWorklet) {
      attachScriptProcessor();
    }

    this.isRunning = true;
  }

  public getInputSpectrum(): AudioSpectrum {
    if (!this.analyser || !this.freqBuffer || !this.isRunning || this.isPaused) {
      return ZERO_SPECTRUM;
    }
    return computeSpectrumFromAnalyser(this.analyser, this.freqBuffer);
  }

  private revokeWorkletUrl(): void {
    if (this.workletUrl) {
      try {
        URL.revokeObjectURL(this.workletUrl);
      } catch {}
      this.workletUrl = null;
    }
  }

  public stop(): void {
    this.isRunning = false;
    this.isPaused = false;

    if (this.workletWatchdog) {
      clearTimeout(this.workletWatchdog);
      this.workletWatchdog = null;
    }

    try {
      if (this.workletNode) {
        this.workletNode.port.onmessage = null;
        this.workletNode.disconnect();
        this.workletNode = null;
      }
    } catch {}

    try {
      if (this.scriptNode) {
        this.scriptNode.onaudioprocess = null;
        this.scriptNode.disconnect();
        this.scriptNode = null;
      }
    } catch {}

    try {
      this.analyser?.disconnect();
      this.analyser = null;
      this.freqBuffer = null;
    } catch {}

    try {
      this.sourceNode?.disconnect();
      this.sourceNode = null;
    } catch {}

    try {
      this.silentGain?.disconnect();
      this.silentGain = null;
    } catch {}

    this.revokeWorkletUrl();

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      this.stream = null;
    }

    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}
