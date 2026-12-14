'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CompanionProfile } from '@/types/companion';
import { TelemetryWidget } from '@/components/TelemetryWidget';
import { LiveConnectionState } from '@/lib/geminiLiveClient';
import {
  JarvisParticleCanvas,
  JarvisParticleHandle,
} from '@/components/JarvisParticleCanvas';
import { Avatar3DCanvas, Avatar3DModelInfo } from '@/components/Avatar3DCanvas';
import {
  StoredAvatar3D,
  clearAvatar3D,
  loadAvatar3D,
  saveAvatar3DFile,
} from '@/lib/avatarStorage';
import {
  MOOD_PALETTES,
  PARTICLE_THEMES,
  ParticleMood,
  ParticleThemeId,
  detectEmojiVisual,
  detectMoodFromText,
  detectShapeKeyword,
  extractFallbackKeyword,
  getBaseMoodForPreset,
  resolveParticlePalette,
} from '@/lib/particleShapes';
import {
  PhoneOff,
  Mic,
  MicOff,
  Loader2,
  Square,
  Sparkles,
  Send,
  Clipboard,
  Eye,
  EyeOff,
  Settings,
  X,
  Zap,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  ImagePlus,
  Maximize2,
  Minimize2,
  Palette,
  Box,
  Upload,
  Trash2,
  ExternalLink,
} from 'lucide-react';

export type LiveCallState = LiveConnectionState;

interface ConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: CompanionProfile;
  callState: LiveCallState;
  liveTranscript: string;
  lastReply: string;
  lastLatencyMs?: number | null;
  audioLevels?: { input: number; output: number };
  notice?: string | null;
  errorMsg?: string | null;
  onInterrupt: () => void;
  onSendMessage: (text: string) => void;
  onSendImage?: (jpegBase64: string, fileName?: string) => void;
  onCaptureVisionFrame?: () => string | null;
  onReconnect?: () => void;
  isVisionActive?: boolean;
  onToggleVision?: () => void;
  onOpenSettings?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  antiEcho?: boolean;
  onToggleAntiEcho?: () => void;
}

/**
 * Redimensionne proprement une image locale en JPEG (max 1024px) pour envoi instantané à Gemini 4 Live
 * + projection immédiate en nuage de points holographique.
 */
async function compressImageFileToJpeg(file: File): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1024;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas indisponible'));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          const base64 = dataUrl.split(',')[1] || '';
          resolve({ base64, dataUrl });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error("Impossible de lire cette image."));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier.'));
    reader.readAsDataURL(file);
  });
}

const PARTICLE_THEME_STORAGE_KEY = 'nova_particle_theme_v1';

function resolveDefaultAvatarUrl(): string {
  if (typeof window === 'undefined') return '/nova-avatar.glb';
  if (window.location.pathname.startsWith('/nova-classic')) {
    return '/nova-classic/nova-avatar.glb';
  }
  return '/nova-avatar.glb';
}

let cachedDefaultAvatarPromise: Promise<StoredAvatar3D | null> | null = null;
async function loadDefaultBuiltInAvatar3D(): Promise<StoredAvatar3D | null> {
  if (cachedDefaultAvatarPromise) return cachedDefaultAvatarPromise;
  cachedDefaultAvatarPromise = (async () => {
    try {
      let res = await fetch(resolveDefaultAvatarUrl());
      if (!res.ok) res = await fetch('./nova-avatar.glb');
      if (!res.ok) return null;
      const buffer = await res.arrayBuffer();
      return {
        name: 'Portrait 3D Réaliste (intégré)',
        size: buffer.byteLength,
        updatedAt: Date.now(),
        buffer,
      };
    } catch {
      return null;
    }
  })();
  return cachedDefaultAvatarPromise;
}

function loadSavedParticleTheme(): ParticleThemeId {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(PARTICLE_THEME_STORAGE_KEY);
    if (raw && PARTICLE_THEMES.some((t) => t.id === raw)) {
      return raw as ParticleThemeId;
    }
  } catch {}
  return 'auto';
}

export const ConversationModal: React.FC<ConversationModalProps> = ({
  isOpen,
  onClose,
  profile,
  callState,
  liveTranscript,
  lastReply,
  lastLatencyMs,
  audioLevels,
  notice,
  errorMsg,
  onInterrupt,
  onSendMessage,
  onSendImage,
  onCaptureVisionFrame,
  onReconnect,
  isVisionActive,
  onToggleVision,
  onOpenSettings,
  isMuted = false,
  onToggleMute,
  antiEcho = false,
  onToggleAntiEcho,
}) => {
  const [inputText, setInputText] = useState('');
  const [isCinemaMode, setIsCinemaMode] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [avatar3D, setAvatar3D] = useState<StoredAvatar3D | null>(null);
  const [isCustomAvatar, setIsCustomAvatar] = useState(false);
  const [avatarInfo, setAvatarInfo] = useState<Avatar3DModelInfo | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isAvatarLoading, setIsAvatarLoading] = useState(false);
  const [particleTheme, setParticleTheme] = useState<ParticleThemeId>(loadSavedParticleTheme);
  const [activeMood, setActiveMood] = useState<ParticleMood>(() =>
    getBaseMoodForPreset(profile.presetId)
  );
  const [activeVisualLabel, setActiveVisualLabel] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const particleRef = useRef<JarvisParticleHandle | null>(null);

  // Charger automatiquement l'avatar 3D (.GLB) sauvegardé en IndexedDB, ou le portrait 3D réaliste intégré par défaut
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    loadAvatar3D().then(async (stored) => {
      if (cancelled) return;
      if (stored) {
        setAvatar3D(stored);
        setIsCustomAvatar(true);
      } else {
        const builtIn = await loadDefaultBuiltInAvatar3D();
        if (!cancelled && builtIn) {
          setAvatar3D(builtIn);
          setIsCustomAvatar(false);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleSelectTheme = (themeId: ParticleThemeId) => {
    setParticleTheme(themeId);
    setIsThemeMenuOpen(false);
    try {
      window.localStorage.setItem(PARTICLE_THEME_STORAGE_KEY, themeId);
    } catch {}
  };

  const handleGlbPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setIsAvatarLoading(true);
    try {
      const saved = await saveAvatar3DFile(file);
      setAvatarInfo(null);
      setAvatar3D(saved);
      setIsCustomAvatar(true);
      setIsAvatarMenuOpen(false);
    } catch (err: any) {
      setAvatarError(err?.message || "Impossible d'importer ce fichier .GLB.");
    } finally {
      setIsAvatarLoading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    await clearAvatar3D();
    setAvatarInfo(null);
    setAvatarError(null);
    const builtIn = await loadDefaultBuiltInAvatar3D();
    setAvatar3D(builtIn);
    setIsCustomAvatar(false);
    setIsAvatarMenuOpen(false);
  };

  // Anti-spam / cooldown pour garder les apparitions de visuels vraiment subreptices et élégantes
  const lastTriggerAtRef = useRef<number>(0);
  const lastShapeIdRef = useRef<string>('');
  const moodResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevVisionActiveRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveMood(getBaseMoodForPreset(profile.presetId));
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (moodResetTimerRef.current) clearTimeout(moodResetTimerRef.current);
    };
  }, [isOpen, onClose, profile.presetId]);

  // Analyse temps réel des transcriptions (voix utilisateur + voix Nova) pour l'humeur & les visuels subreptices
  useEffect(() => {
    if (!isOpen) return;
    const combinedRecent = `${liveTranscript || ''} ${lastReply || ''}`.trim();
    if (!combinedRecent) return;

    const baseMood = getBaseMoodForPreset(profile.presetId);

    // 1. Modulation dynamique d'humeur
    const detectedMood =
      detectMoodFromText(lastReply.slice(-140)) || detectMoodFromText(liveTranscript.slice(-120));
    if (detectedMood) {
      setActiveMood(detectedMood);
      if (moodResetTimerRef.current) clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = setTimeout(() => {
        setActiveMood(baseMood);
      }, 22000);
    }

    // 2. Cascade visuelle occasionnelle ("de temps en temps") : Nova reste toujours prioritaire au centre,
    //    et l'aura HUD glisse subrepticement un symbole (forme 3D, emoji ou mot-clé) à côté d'elle.
    const now = performance.now();
    if (now - lastTriggerAtRef.current < 11000) return;

    const primaryText = liveTranscript.trim() || lastReply.trim();
    const secondaryText = liveTranscript.trim() ? lastReply.trim() : '';

    // 2a. Forme 3D / silhouette dédiée
    const shapeMatch =
      detectShapeKeyword(primaryText) || detectShapeKeyword(secondaryText);

    if (shapeMatch) {
      // Si la Vision écran est active et qu'on parle d'écran/regarder/voir -> projeter la vraie capture d'écran !
      if (shapeMatch.id === 'eye' && isVisionActive && onCaptureVisionFrame) {
        const frame = onCaptureVisionFrame();
        if (frame) {
          lastTriggerAtRef.current = now;
          lastShapeIdRef.current = 'vision_frame';
          void particleRef.current?.triggerImageCloud(
            `data:image/jpeg;base64,${frame}`,
            'Vision Écran'
          );
          return;
        }
      }

      if (shapeMatch.id !== lastShapeIdRef.current || now - lastTriggerAtRef.current > 24000) {
        lastTriggerAtRef.current = now;
        lastShapeIdRef.current = shapeMatch.id;
        if (shapeMatch.suggestedMood) {
          setActiveMood(shapeMatch.suggestedMood);
          if (moodResetTimerRef.current) clearTimeout(moodResetTimerRef.current);
          moodResetTimerRef.current = setTimeout(() => setActiveMood(baseMood), 20000);
        }
        particleRef.current?.triggerShape(shapeMatch.id, shapeMatch.label);
        return;
      }
    }

    // 2b. Emoji littéral ou mot-clé mappé vers un emoji expressif (100+ thèmes)
    const emojiMatch =
      detectEmojiVisual(primaryText) || detectEmojiVisual(secondaryText);

    if (emojiMatch) {
      const emojiKey = `emoji:${emojiMatch.emoji}`;
      if (emojiKey !== lastShapeIdRef.current || now - lastTriggerAtRef.current > 22000) {
        lastTriggerAtRef.current = now;
        lastShapeIdRef.current = emojiKey;
        if (emojiMatch.suggestedMood) {
          setActiveMood(emojiMatch.suggestedMood);
          if (moodResetTimerRef.current) clearTimeout(moodResetTimerRef.current);
          moodResetTimerRef.current = setTimeout(() => setActiveMood(baseMood), 20000);
        }
        particleRef.current?.triggerEmoji(emojiMatch.emoji, emojiMatch.label);
        return;
      }
    }

    // 2c. Repli intelligent (plus rare : toutes les 18s max) : mot-clé saillant en typographie holographique
    if (now - lastTriggerAtRef.current >= 18000) {
      const fallbackWord =
        extractFallbackKeyword(primaryText) || extractFallbackKeyword(secondaryText);
      if (fallbackWord) {
        const wordKey = `word:${fallbackWord}`;
        if (wordKey !== lastShapeIdRef.current || now - lastTriggerAtRef.current > 30000) {
          lastTriggerAtRef.current = now;
          lastShapeIdRef.current = wordKey;
          particleRef.current?.triggerKeyword(fallbackWord);
        }
      }
    }
  }, [isOpen, liveTranscript, lastReply, isVisionActive, onCaptureVisionFrame, profile.presetId]);

  // Quand l'utilisateur active la Vision écran en plein appel, projeter subrepticement une 1re silhouette de l'écran
  useEffect(() => {
    if (isOpen && isVisionActive && !prevVisionActiveRef.current && onCaptureVisionFrame) {
      const timer = setTimeout(() => {
        const frame = onCaptureVisionFrame();
        if (frame) {
          lastTriggerAtRef.current = performance.now();
          void particleRef.current?.triggerImageCloud(
            `data:image/jpeg;base64,${frame}`,
            'Vision Écran'
          );
        }
      }, 450);
      prevVisionActiveRef.current = true;
      return () => clearTimeout(timer);
    }
    prevVisionActiveRef.current = Boolean(isVisionActive);
  }, [isOpen, isVisionActive, onCaptureVisionFrame]);

  if (!isOpen) return null;

  const isBusy = callState === 'connecting' || callState === 'reconnecting';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isBusy || callState === 'error') return;
    const text = inputText.trim();
    // Vérifier immédiatement les formes, emojis ou mots-clés saisis au clavier dans l'appel
    const shapeMatch = detectShapeKeyword(text);
    const emojiMatch = detectEmojiVisual(text);
    if (shapeMatch) {
      lastTriggerAtRef.current = performance.now();
      lastShapeIdRef.current = shapeMatch.id;
      if (shapeMatch.suggestedMood) setActiveMood(shapeMatch.suggestedMood);
      particleRef.current?.triggerShape(shapeMatch.id, shapeMatch.label);
    } else if (emojiMatch) {
      lastTriggerAtRef.current = performance.now();
      lastShapeIdRef.current = `emoji:${emojiMatch.emoji}`;
      if (emojiMatch.suggestedMood) setActiveMood(emojiMatch.suggestedMood);
      particleRef.current?.triggerEmoji(emojiMatch.emoji, emojiMatch.label);
    } else {
      const fallbackWord = extractFallbackKeyword(text);
      if (fallbackWord) {
        lastTriggerAtRef.current = performance.now();
        lastShapeIdRef.current = `word:${fallbackWord}`;
        particleRef.current?.triggerKeyword(fallbackWord);
      }
    }
    onSendMessage(text);
    setInputText('');
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputText((prev) => (prev ? `${prev} ${text}` : text));
        inputRef.current?.focus();
      }
    } catch {}
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const { base64, dataUrl } = await compressImageFileToJpeg(file);
      // 1. Projeter immédiatement l'image en nuage de points 3D holographique dans les particules
      lastTriggerAtRef.current = performance.now();
      lastShapeIdRef.current = `img_${Date.now()}`;
      void particleRef.current?.triggerImageCloud(dataUrl, 'Image');

      // 2. Envoyer l'image à Gemini 4 Live pour que Nova la voie et la commente en temps réel
      if (onSendImage && base64) {
        onSendImage(base64, file.name);
      }
    } catch (err) {
      console.warn('[Live Image] Impossible de traiter image:', err);
    }
  };

  const latencyBadgeStyle =
    lastLatencyMs == null
      ? ''
      : lastLatencyMs < 700
      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
      : lastLatencyMs < 1300
      ? 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300'
      : 'bg-amber-950/70 border-amber-500/40 text-amber-300';

  const activePaletteInfo = resolveParticlePalette(particleTheme, activeMood);
  const selectedThemeMeta =
    PARTICLE_THEMES.find((t) => t.id === particleTheme) || PARTICLE_THEMES[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-between p-3.5 sm:p-5 select-none animate-in fade-in duration-300 overflow-hidden"
      role="dialog"
      aria-modal="true"
    >
      {/* SCÈNE PLEIN ÉCRAN WEBGL 3D PARTICULES / AURA HUD JARVIS */}
      <JarvisParticleCanvas
        ref={particleRef}
        callState={callState}
        mood={activeMood}
        theme={particleTheme}
        isMuted={isMuted}
        auraOnly={Boolean(avatar3D)}
        onActiveVisualChange={setActiveVisualLabel}
      />

      {/* VRAI AVATAR 3D .GLB CINÉMATIQUE (THREE.JS + 52 BLENDSHAPES ARKIT) AU PREMIER PLAN */}
      {avatar3D && (
        <Avatar3DCanvas
          glbBuffer={avatar3D.buffer}
          callState={callState}
          mood={activeMood}
          theme={particleTheme}
          isMuted={isMuted}
          onModelInfo={setAvatarInfo}
          onLoadError={(msg) => setAvatarError(msg)}
        />
      )}

      {/* Input image caché pour le bouton photo rapide */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* Input .GLB caché pour l'import d'avatar 3D (Avaturn / KeenTools FaceBuilder / Ready Player Me) */}
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        onChange={handleGlbPick}
        className="hidden"
      />

      {/* BARRE SUPÉRIEURE FLOTTANTE EN VERRE FUMÉ */}
      <header className="relative z-10 w-full max-w-4xl flex items-center justify-between px-3 py-2.5 rounded-2xl bg-black/45 backdrop-blur-md border border-white/10 shrink-0 gap-2 shadow-2xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-cyan-500/30 to-indigo-500/30 p-0.5 border border-white/15">
              <div className="w-full h-full bg-black/70 rounded-[14px] flex items-center justify-center text-xl">
                {profile.avatar || '🤖'}
              </div>
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-black ${
                callState === 'speaking'
                  ? 'bg-purple-400 animate-pulse'
                  : callState === 'thinking' || callState === 'connecting' || callState === 'reconnecting'
                  ? 'bg-amber-400 animate-pulse'
                  : callState === 'error'
                  ? 'bg-rose-500'
                  : isMuted
                  ? 'bg-slate-500'
                  : 'bg-emerald-400 animate-ping'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                {profile.name || 'Nova Classic'}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono font-semibold text-cyan-200">
                Gemini 4 Live
              </span>
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300"
                title="Thème / ambiance chromatique active des particules"
              >
                <Sparkles className="w-2.5 h-2.5 text-cyan-300" />
                <span>
                  {particleTheme === 'auto'
                    ? `Auto · ${activePaletteInfo.label}`
                    : selectedThemeMeta.label}
                </span>
              </span>
              {lastLatencyMs != null && (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold flex items-center gap-1 ${latencyBadgeStyle}`}
                  title="Latence mesurée (Time-to-First-Audio)"
                >
                  <Zap className="w-2.5 h-2.5" />
                  <span>{lastLatencyMs} ms</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {callState === 'connecting' && 'Connexion WebSocket PCM Gemini 4 Live...'}
              {callState === 'reconnecting' && 'Reconnexion transparente en cours...'}
              {callState === 'speaking' &&
                (antiEcho
                  ? 'Nova parle (Anti-écho actif)...'
                  : 'Nova parle (interruption vocale libre)...')}
              {callState === 'thinking' && 'Traitement temps réel...'}
              {callState === 'error' && 'Connexion interrompue'}
              {(callState === 'listening' || callState === 'idle') &&
                (isMuted
                  ? 'Micro coupé — réactivez-le ou écrivez ci-dessous'
                  : 'Écoute PCM 16 kHz · Parlez librement')}
            </p>
          </div>
        </div>

        {/* Commandes secondaires droite */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:block">
            <TelemetryWidget />
          </div>

          {/* Bouton Avatar 3D (.GLB Avaturn / FaceBuilder + 52 Blendshapes ARKit) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsAvatarMenuOpen((prev) => !prev);
                setIsThemeMenuOpen(false);
              }}
              className={`p-2 rounded-xl border transition active:scale-95 flex items-center gap-1.5 text-xs ${
                isAvatarMenuOpen || avatar3D
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Importer ou gérer ton avatar 3D .GLB (Avaturn / KeenTools FaceBuilder)"
            >
              <Box className="w-4 h-4" />
              <span className="hidden sm:inline text-[11px] font-medium">
                {avatar3D ? 'Avatar 3D ON' : 'Avatar 3D'}
              </span>
            </button>

            {isAvatarMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 p-3 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/15 shadow-2xl z-30 animate-in fade-in zoom-in-95 duration-150 text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
                    Avatar 3D (.GLB · ARKit)
                  </span>
                  {avatarInfo && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono text-emerald-300">
                      {avatarInfo.blendshapeCount > 0
                        ? `${avatarInfo.blendshapeCount} blendshapes`
                        : 'Mesh 3D'}
                    </span>
                  )}
                </div>

                {avatar3D ? (
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 mb-2.5 space-y-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {avatar3D.name}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span>{(avatar3D.size / (1024 * 1024)).toFixed(2)} Mo · Stocké en local</span>
                      {avatarInfo?.hasLipSync && (
                        <span className="text-emerald-300 font-medium">Lip-Sync ON</span>
                      )}
                    </div>
                    {avatarInfo && !avatarInfo.hasLipSync && (
                      <p className="text-[10px] text-amber-300/90 leading-snug pt-1">
                        Modèle sans blendshapes ARKit : mouvement de tête actif. Utilise Avaturn (T2) ou Faceit pour le lip-sync des lèvres.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-2.5">
                    Importe un vrai visage 3D <code className="text-cyan-300">.glb</code> pour un rendu cinéma éclairé avec lip-sync, clignement des yeux et expressions temps réel.
                  </p>
                )}

                {avatarError && (
                  <p className="text-[11px] text-rose-300 bg-rose-950/60 border border-rose-500/30 rounded-lg p-2 mb-2">
                    {avatarError}
                  </p>
                )}

                <div className="flex items-center gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => glbInputRef.current?.click()}
                    disabled={isAvatarLoading}
                    className="flex-1 py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{avatar3D ? 'Changer .GLB' : 'Importer .GLB'}</span>
                  </button>
                  {isCustomAvatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/30 text-rose-300 transition active:scale-95"
                      title="Revenir au portrait 3D réaliste intégré"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="border-t border-white/10 pt-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Créer ton visage 3D parfait (.GLB) :
                  </div>
                  <a
                    href="https://avaturn.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200 transition"
                  >
                    <span>
                      <strong className="text-cyan-300">Avaturn</strong> (Gratuit · 2 min · 52 ARKit)
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                  <a
                    href="https://keentools.io/products/facebuilder-for-blender"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200 transition"
                  >
                    <span>
                      <strong className="text-purple-300">KeenTools FaceBuilder</strong> (Blender)
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Sélecteur de Thèmes de Particules */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsThemeMenuOpen((prev) => !prev);
                setIsAvatarMenuOpen(false);
              }}
              className={`p-2 rounded-xl border transition active:scale-95 flex items-center gap-1.5 text-xs ${
                isThemeMenuOpen || particleTheme !== 'auto'
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Choisir le thème de couleurs des particules"
            >
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline text-[11px] font-medium">Thèmes</span>
            </button>

            {isThemeMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 p-2 rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-white/15 shadow-2xl z-30 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Thèmes Particules</span>
                  <span>{selectedThemeMeta.emoji}</span>
                </div>
                <div className="grid grid-cols-1 gap-1 mt-1">
                  {PARTICLE_THEMES.map((t) => {
                    const isSelected = t.id === particleTheme;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTheme(t.id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left text-xs transition ${
                          isSelected
                            ? 'bg-white/15 text-white font-semibold border border-white/25'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white border border-transparent'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-white/30 shadow-sm"
                          style={{ background: t.swatch }}
                        />
                        <span className="flex-1 truncate">{t.label}</span>
                        <span className="text-[11px]">{t.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Bascule Mode Cinéma (masquer/afficher les textes flottants) */}
          <button
            type="button"
            onClick={() => setIsCinemaMode((prev) => !prev)}
            className={`p-2 rounded-xl border transition active:scale-95 flex items-center gap-1 text-xs ${
              isCinemaMode
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
            }`}
            title={
              isCinemaMode
                ? 'Afficher les transcriptions et la barre texte'
                : 'Mode Cinéma : masquer les textes pour profiter des particules plein écran'
            }
          >
            {isCinemaMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline text-[11px] font-medium">
              {isCinemaMode ? 'Textes' : 'Cinéma'}
            </span>
          </button>

          {/* Partage d'écran / Vision (1 img/s) */}
          {onToggleVision && (
            <button
              type="button"
              onClick={onToggleVision}
              className={`p-2 rounded-xl border transition active:scale-95 flex items-center gap-1.5 text-xs ${
                isVisionActive
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title={
                isVisionActive
                  ? 'Arrêter la vision écran (1 img/s)'
                  : 'Activer la vision écran en direct (1 img/s)'
              }
            >
              {isVisionActive ? (
                <Eye className="w-4 h-4 text-emerald-300 animate-pulse" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
              <span className="hidden md:inline text-[11px]">{isVisionActive ? 'Vision ON' : 'Vision'}</span>
            </button>
          )}

          {/* Réglages */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-cyan-200 transition active:scale-95"
              title="Paramètres"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {/* Fermer */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-rose-500/25 hover:text-rose-200 text-slate-300 transition active:scale-95"
            title="Quitter le mode appel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* BANNIÈRES NOTICE / ERREUR FLOTTANTES */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-2 mt-2 pointer-events-auto">
        {notice && !errorMsg && (
          <div className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-cyan-400/30 text-cyan-200 text-xs text-center animate-fade-in">
            {notice}
          </div>
        )}

        {errorMsg && (
          <div className="w-full p-3 rounded-2xl bg-rose-950/75 backdrop-blur-md border border-rose-500/40 text-rose-100 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {onReconnect && (
              <button
                type="button"
                onClick={onReconnect}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1 shrink-0 transition active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reconnecter</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ZONE CENTRALE : LAISSÉE LIBRE POUR LA NÉBULEUSE 3D, TRANSCRIPTIONS DISCRÈTES EN BAS */}
      <main className="relative z-10 w-full max-w-3xl flex-1 flex flex-col items-center justify-end pb-2 overflow-hidden pointer-events-none">
        {/* Indicateur discret lors de la connexion ou d'un mirage holographique actif */}
        {(callState === 'connecting' || callState === 'reconnecting') && (
          <div className="mb-auto mt-auto flex items-center gap-2 px-4 py-2 rounded-full bg-black/60 backdrop-blur-md border border-cyan-400/30 text-cyan-200 text-xs font-medium">
            <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
            <span>
              {callState === 'connecting'
                ? 'Initialisation du flux vocal Gemini 4 Live...'
                : 'Reconnexion de la session...'}
            </span>
          </div>
        )}

        {activeVisualLabel && (
          <div className="mb-2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-mono text-cyan-200/90 flex items-center gap-1.5 animate-fade-in">
            <Sparkles className="w-3 h-3 text-cyan-300" />
            <span>Projection · {activeVisualLabel}</span>
          </div>
        )}

        {/* Transcriptions flottantes ultra-légères (masquées en Mode Cinéma) */}
        {!isCinemaMode && (liveTranscript || lastReply) && (
          <div className="w-full flex flex-col items-center gap-2 px-1 pointer-events-auto">
            {liveTranscript && (
              <div className="w-full max-w-2xl px-3.5 py-2 rounded-2xl bg-black/50 backdrop-blur-md border border-cyan-400/25 text-cyan-100 text-xs sm:text-sm animate-in fade-in shadow-lg">
                <span className="text-[10px] text-cyan-300/80 font-mono mr-1.5">Vous :</span>
                <span>« {liveTranscript} »</span>
              </div>
            )}

            {lastReply && (
              <div className="w-full max-w-2xl px-4 py-2.5 rounded-2xl bg-black/55 backdrop-blur-md border border-white/10 text-slate-100 text-xs sm:text-sm leading-relaxed text-left max-h-32 overflow-y-auto custom-scrollbar shadow-xl">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-cyan-300 font-semibold">
                    <Sparkles className="w-3 h-3" />
                    <span>{profile.name || 'Nova Classic'}</span>
                  </div>
                  {lastLatencyMs != null && (
                    <span className="text-[10px] font-mono text-slate-400">TTFA {lastLatencyMs} ms</span>
                  )}
                </div>
                {lastReply}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ZONE DE SAISIE RAPIDE + PHOTO + CONTRÔLES D'APPEL */}
      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-2 shrink-0">
        {!isCinemaMode && (
          <div className="w-full px-1">
            {isVisionActive && (
              <div className="flex items-center justify-center mb-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (onCaptureVisionFrame) {
                      const frame = onCaptureVisionFrame();
                      if (frame) {
                        lastTriggerAtRef.current = performance.now();
                        void particleRef.current?.triggerImageCloud(
                          `data:image/jpeg;base64,${frame}`,
                          'Vision Écran'
                        );
                      }
                    }
                    onSendMessage("Que vois-tu à l'écran en ce moment ? Fais-moi un point rapide.");
                  }}
                  disabled={isBusy || callState === 'error'}
                  className="text-xs px-3.5 py-1.5 rounded-full bg-emerald-950/70 hover:bg-emerald-900/80 backdrop-blur-md border border-emerald-400/40 text-emerald-200 flex items-center gap-1.5 transition active:scale-95 shadow-md"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                  <span>« Que vois-tu à l&apos;écran ? »</span>
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-1.5 bg-black/55 backdrop-blur-xl border border-white/15 rounded-2xl p-1.5 shadow-2xl focus-within:border-cyan-400/60 transition"
            >
              {/* Bouton Photo / Image rapide (projette dans les particules + envoie à Gemini 4 Live) */}
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={isBusy}
                title="Envoyer une photo/image dans l'appel (Nova la voit et les particules la projettent)"
                className="p-2.5 rounded-xl text-cyan-300 hover:text-white hover:bg-white/10 active:scale-95 transition flex items-center justify-center shrink-0 disabled:opacity-40"
              >
                <ImagePlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handlePaste}
                title="Coller un texte ou un lien du presse-papier"
                className="p-2.5 rounded-xl text-slate-400 hover:text-cyan-200 hover:bg-white/10 active:scale-95 transition flex items-center justify-center shrink-0"
              >
                <Clipboard className="w-4 h-4" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Écrire ou envoyer une image pendant l'appel..."
                disabled={isBusy || callState === 'error'}
                className="flex-1 bg-transparent px-2 py-1 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none disabled:opacity-50 min-w-0 font-sans"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || isBusy || callState === 'error'}
                title="Envoyer"
                className="px-3.5 py-2 rounded-xl bg-cyan-600/90 hover:bg-cyan-500 disabled:opacity-30 text-white font-semibold transition active:scale-95 flex items-center justify-center gap-1 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline text-xs">Envoyer</span>
              </button>
            </form>
          </div>
        )}

        {/* BOUTONS D'ACTION INFÉRIEURS FLOTTANTS */}
        <footer className="w-full max-w-md flex items-center justify-center gap-4 sm:gap-7 pt-1 pb-1">
          {/* Bouton Mute Micro avec VU-mètre vert temps réel */}
          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              className={`flex flex-col items-center gap-1 text-xs transition active:scale-95 ${
                isMuted ? 'text-amber-300' : 'text-slate-200 hover:text-white'
              }`}
              title={isMuted ? 'Réactiver le microphone' : 'Couper le microphone'}
            >
              <div
                className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border backdrop-blur-md transition-all shadow-xl overflow-hidden ${
                  isMuted
                    ? 'bg-amber-950/80 border-amber-400/70 text-amber-300 ring-2 ring-amber-500/30'
                    : (audioLevels?.input || 0) > 0.04
                    ? 'bg-emerald-950/75 border-emerald-400/80 text-white ring-2 ring-emerald-400/40'
                    : 'bg-black/55 hover:bg-white/10 border-white/15 text-slate-200 hover:text-white'
                }`}
              >
                {!isMuted && (audioLevels?.input || 0) > 0.01 && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-emerald-400/30 transition-all duration-75 pointer-events-none"
                    style={{ height: `${Math.min(100, Math.round((audioLevels?.input || 0) * 120))}%` }}
                  />
                )}
                {isMuted ? (
                  <MicOff className="relative z-10 w-5 h-5 sm:w-6 sm:h-6" />
                ) : (
                  <Mic className="relative z-10 w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
                )}
              </div>
              <span className="font-semibold text-[11px]">
                {isMuted ? 'Micro coupé' : 'Micro actif'}
              </span>
            </button>
          )}

          {/* Bouton Anti-Écho 1 clic */}
          {onToggleAntiEcho && (
            <button
              type="button"
              onClick={onToggleAntiEcho}
              className={`flex flex-col items-center gap-1 text-xs transition active:scale-95 ${
                antiEcho ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
              }`}
              title={
                antiEcho
                  ? 'Mode Anti-écho actif : le micro se met en pause pendant que Nova parle.'
                  : 'Mode Full-duplex actif. Cliquer pour activer Anti-écho sur haut-parleur.'
              }
            >
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border backdrop-blur-md transition-all shadow-xl ${
                  antiEcho
                    ? 'bg-cyan-950/80 border-cyan-400/70 text-cyan-200 ring-2 ring-cyan-500/30'
                    : 'bg-black/55 hover:bg-white/10 border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="font-semibold text-[11px]">
                {antiEcho ? 'Anti-écho ON' : 'Full-duplex'}
              </span>
            </button>
          )}

          {/* Bouton Interrompre si Nova parle */}
          {callState === 'speaking' && (
            <button
              type="button"
              onClick={onInterrupt}
              className="flex flex-col items-center gap-1 text-xs text-slate-200 hover:text-white transition active:scale-95"
              title="Couper immédiatement la parole de l'IA"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-black/60 hover:bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-rose-400 shadow-xl">
                <Square className="w-5 h-5" />
              </div>
              <span className="font-semibold text-[11px]">Couper IA</span>
            </button>
          )}

          {/* Bouton Raccrocher */}
          <button
            type="button"
            onClick={onClose}
            className="flex flex-col items-center gap-1 text-xs text-rose-300 hover:text-white transition active:scale-95"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 flex items-center justify-center text-white shadow-2xl shadow-rose-600/40 border border-rose-400/40">
              <PhoneOff className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <span className="font-bold text-[11px] tracking-wide">Raccrocher</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
