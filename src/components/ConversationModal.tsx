'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CompanionProfile } from '@/types/companion';
import { TelemetryWidget } from '@/components/TelemetryWidget';
import { LiveConnectionState } from '@/lib/geminiLiveClient';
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
  onReconnect?: () => void;
  isVisionActive?: boolean;
  onToggleVision?: () => void;
  onOpenSettings?: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  antiEcho?: boolean;
  onToggleAntiEcho?: () => void;
}

export const ConversationModal: React.FC<ConversationModalProps> = ({
  isOpen,
  onClose,
  profile,
  callState,
  liveTranscript,
  lastReply,
  lastLatencyMs,
  audioLevels = { input: 0, output: 0 },
  notice,
  errorMsg,
  onInterrupt,
  onSendMessage,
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
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isBusy = callState === 'connecting' || callState === 'reconnecting';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isBusy || callState === 'error') return;
    onSendMessage(inputText.trim());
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

  const latencyBadgeStyle =
    lastLatencyMs == null
      ? ''
      : lastLatencyMs < 700
      ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
      : lastLatencyMs < 1300
      ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300'
      : 'bg-amber-950/80 border-amber-500/40 text-amber-300';

  const activeLevel = callState === 'speaking' ? audioLevels.output : audioLevels.input;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-between p-4 sm:p-6 select-none animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      {/* BARRE SUPÉRIEURE (HEADER) */}
      <header className="w-full max-w-4xl flex items-center justify-between pb-3 border-b border-slate-800/80 shrink-0 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-indigo-500 p-0.5 shadow-lg shadow-cyan-500/20 transition-transform duration-100"
              style={{
                transform: `scale(${1 + Math.min(0.14, activeLevel * 0.16)})`,
              }}
            >
              <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center text-2xl">
                {profile.avatar || '🤖'}
              </div>
            </div>
            <span
              className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-950 ${
                callState === 'speaking'
                  ? 'bg-purple-500 animate-pulse'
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
              <h2 className="text-base sm:text-lg font-bold text-slate-100 tracking-tight truncate">
                {profile.name || 'Nova Classic'}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-[10px] font-mono font-semibold text-cyan-300">
                Gemini 4 Live
              </span>
              {lastLatencyMs != null && (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold flex items-center gap-1 ${latencyBadgeStyle}`}
                  title="Latence mesurée (Time-to-First-Audio) : délai entre fin de parole et 1er son reçu"
                >
                  <Zap className="w-2.5 h-2.5" />
                  <span>{lastLatencyMs} ms</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 truncate">
              {callState === 'connecting' && 'Connexion WebSocket PCM Gemini 4 Live...'}
              {callState === 'reconnecting' && 'Reconnexion transparente en cours...'}
              {callState === 'speaking' &&
                (antiEcho
                  ? 'Réponse en cours (Anti-écho : micro en pause)...'
                  : 'Réponse en cours (parlez pour interrompre)...')}
              {callState === 'thinking' && 'Génération audio temps réel...'}
              {callState === 'error' && 'Connexion interrompue'}
              {(callState === 'listening' || callState === 'idle') &&
                (isMuted
                  ? 'Micro coupé — réactivez-le ou écrivez ci-dessous'
                  : 'Écoute continue PCM 16 kHz · Parlez librement')}
            </p>
          </div>
        </div>

        {/* Commandes secondaires droite */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Télémétrie */}
          <div className="hidden md:block">
            <TelemetryWidget />
          </div>

          {/* Partage d'écran / Vision (1 img/s) */}
          {onToggleVision && (
            <button
              type="button"
              onClick={onToggleVision}
              className={`p-2.5 rounded-xl border transition active:scale-95 flex items-center gap-1.5 text-xs ${
                isVisionActive
                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title={
                isVisionActive
                  ? 'Arrêter la vision écran en direct (1 img/s)'
                  : 'Activer la vision écran en direct (1 img/s)'
              }
            >
              {isVisionActive ? (
                <Eye className="w-4 h-4 text-emerald-400 animate-pulse" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
              <span className="hidden md:inline">{isVisionActive ? 'Vision 1fps' : 'Vision'}</span>
            </button>
          )}

          {/* Réglages */}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-cyan-300 transition active:scale-95"
              title="Paramètres"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {/* Fermer */}
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-400 transition active:scale-95"
            title="Quitter le mode appel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* BANNIÈRES NOTICE / ERREUR */}
      {notice && !errorMsg && (
        <div className="w-full max-w-2xl mt-2 px-3.5 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-200 text-xs text-center animate-fade-in">
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="w-full max-w-2xl mt-2 p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {onReconnect && (
            <button
              type="button"
              onClick={onReconnect}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1 shrink-0 transition active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reconnecter</span>
            </button>
          )}
        </div>
      )}

      {/* ZONE CENTRALE DE DIALOGUE */}
      <main className="w-full max-w-4xl flex-1 flex flex-col items-center justify-center my-3 overflow-hidden relative">
        <div className="flex flex-col items-center justify-center gap-4 my-auto w-full px-4 text-center">
          {/* Visualiseur audio temps réel PCM */}
          <div className="flex items-center justify-center gap-1.5 h-16 sm:h-20">
            {callState === 'connecting' || callState === 'reconnecting' ? (
              <div className="flex items-center gap-2.5 text-cyan-300 text-sm font-medium">
                <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
                <span>
                  {callState === 'connecting'
                    ? 'Ouverture du canal PCM Gemini 4 Live...'
                    : 'Reconnexion de la session...'}
                </span>
              </div>
            ) : callState === 'speaking' ? (
              [0.55, 0.85, 1.0, 0.75, 0.95, 0.65, 0.9, 0.5].map((weight, i) => {
                const barH = Math.max(22, Math.min(100, Math.round((0.28 + audioLevels.output * 0.95) * weight * 100)));
                return (
                  <span
                    key={i}
                    className="w-1.5 sm:w-2 bg-gradient-to-t from-cyan-500 via-indigo-400 to-purple-400 rounded-full transition-all duration-75"
                    style={{ height: `${barH}%` }}
                  />
                );
              })
            ) : callState === 'thinking' ? (
              <div className="flex items-center gap-2 text-amber-300 text-sm font-medium animate-pulse">
                <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                <span>Réponse vocale imminente...</span>
              </div>
            ) : callState === 'error' ? (
              <div className="text-rose-400 text-xs font-mono">Session hors ligne</div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center justify-center gap-1.5 h-10">
                  {[0.45, 0.8, 1.0, 0.8, 0.45].map((weight, i) => {
                    const barH = isMuted
                      ? 18
                      : Math.max(20, Math.min(100, Math.round((0.18 + audioLevels.input * 1.15) * weight * 100)));
                    return (
                      <span
                        key={i}
                        className={`w-1.5 rounded-full transition-all duration-75 ${
                          isMuted ? 'bg-slate-700' : 'bg-emerald-400'
                        }`}
                        style={{ height: `${barH}%` }}
                      />
                    );
                  })}
                </div>
                <span className="text-slate-400 font-mono text-[11px]">
                  {isMuted
                    ? 'Micro en pause'
                    : antiEcho
                    ? 'Mode Anti-écho (haut-parleur) · Parlez librement'
                    : 'Full-duplex AEC · Parlez ou coupez la parole librement'}
                </span>
              </div>
            )}
          </div>

          {/* Transcription en direct des paroles de l'utilisateur */}
          {liveTranscript && (
            <div className="w-full max-w-2xl p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-200 text-sm sm:text-base animate-in fade-in shadow-lg">
              <span className="text-xs text-cyan-400/80 font-mono block mb-1">Vous :</span>
              « {liveTranscript} »
            </div>
          )}

          {/* Dernière réponse de l'IA (transcription temps réel) */}
          {lastReply && (
            <div className="w-full max-w-2xl p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-slate-200 text-sm sm:text-base leading-relaxed text-left max-h-48 overflow-y-auto custom-scrollbar shadow-xl">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 text-xs text-purple-400 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{profile.name || 'Nova Classic'} :</span>
                </div>
                {lastLatencyMs != null && (
                  <span className="text-[10px] font-mono text-slate-500">TTFA {lastLatencyMs} ms</span>
                )}
              </div>
              {lastReply}
            </div>
          )}
        </div>
      </main>

      {/* ZONE DE SAISIE DE COMMANDE / QUESTION RAPIDE */}
      <div className="w-full max-w-4xl px-1 pt-2 pb-1 shrink-0">
        {isVisionActive && (
          <div className="flex items-center justify-center mb-2">
            <button
              type="button"
              onClick={() =>
                onSendMessage("Que vois-tu à l'écran en ce moment ? Fais-moi un point rapide.")
              }
              disabled={isBusy || callState === 'error'}
              className="text-xs px-3.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/90 border border-emerald-500/50 text-emerald-300 flex items-center gap-1.5 transition active:scale-95 shadow-md"
            >
              <Eye className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>« Que vois-tu à l&apos;écran ? »</span>
            </button>
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 bg-slate-900/95 border border-slate-700/80 rounded-2xl p-2 shadow-xl focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/40 transition"
        >
          <button
            type="button"
            onClick={handlePaste}
            title="Coller un texte ou un lien du presse-papier"
            className="p-2.5 rounded-xl text-slate-400 hover:text-cyan-300 hover:bg-slate-800 active:scale-95 transition flex items-center justify-center shrink-0"
          >
            <Clipboard className="w-4 h-4" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Envoyer aussi un texte en direct dans l'appel..."
            disabled={isBusy || callState === 'error'}
            className="flex-1 bg-transparent px-2 py-1 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-50 min-w-0 font-sans"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isBusy || callState === 'error'}
            title="Envoyer"
            className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-30 disabled:hover:bg-cyan-600 text-white font-semibold transition active:scale-95 flex items-center justify-center gap-1 shrink-0 shadow-md shadow-cyan-600/30"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline text-xs">Envoyer</span>
          </button>
        </form>
      </div>

      {/* BOUTONS D'ACTION INFÉRIEURS */}
      <footer className="w-full max-w-md flex items-center justify-center gap-4 sm:gap-7 pt-2 pb-2 shrink-0">
        {/* Bouton Mute Micro */}
        {onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            className={`flex flex-col items-center gap-1.5 text-xs transition active:scale-95 ${
              isMuted ? 'text-amber-300' : 'text-slate-300 hover:text-white'
            }`}
            title={isMuted ? 'Réactiver le microphone' : 'Couper le microphone'}
          >
            <div
              className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border transition-all shadow-xl ${
                isMuted
                  ? 'bg-amber-950/90 border-amber-500 text-amber-300 shadow-amber-500/30 ring-2 ring-amber-500/40'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {isMuted ? <MicOff className="w-5 h-5 sm:w-6 sm:h-6" /> : <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />}
            </div>
            <span className="font-semibold text-[11px] sm:text-xs">
              {isMuted ? 'Micro coupé' : 'Micro actif'}
            </span>
          </button>
        )}

        {/* Bouton Anti-Écho 1 clic (haut-parleur iPhone/Mac) */}
        {onToggleAntiEcho && (
          <button
            type="button"
            onClick={onToggleAntiEcho}
            className={`flex flex-col items-center gap-1.5 text-xs transition active:scale-95 ${
              antiEcho ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
            }`}
            title={
              antiEcho
                ? 'Mode Anti-écho actif : le micro se met en pause pendant que Nova parle (idéal haut-parleur iPhone). Cliquer pour revenir en Full-duplex.'
                : 'Mode Full-duplex actif (interruption vocale instantanée). Cliquer pour activer Anti-écho si tu utilises le haut-parleur sans écouteurs.'
            }
          >
            <div
              className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border transition-all shadow-xl ${
                antiEcho
                  ? 'bg-cyan-950/90 border-cyan-400 text-cyan-300 shadow-cyan-500/25 ring-2 ring-cyan-500/30'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <span className="font-semibold text-[11px] sm:text-xs">
              {antiEcho ? 'Anti-écho ON' : 'Full-duplex'}
            </span>
          </button>
        )}

        {/* Bouton Interrompre si Nova parle */}
        {callState === 'speaking' && (
          <button
            type="button"
            onClick={onInterrupt}
            className="flex flex-col items-center gap-1.5 text-xs text-slate-300 hover:text-white transition active:scale-95"
            title="Couper immédiatement la parole de l'IA"
          >
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center text-rose-400 shadow-xl">
              <Square className="w-5 h-5" />
            </div>
            <span className="font-semibold text-[11px] sm:text-xs">Couper IA</span>
          </button>
        )}

        {/* Bouton Raccrocher */}
        <button
          type="button"
          onClick={onClose}
          className="flex flex-col items-center gap-1.5 text-xs text-rose-300 hover:text-white transition active:scale-95"
        >
          <div className="w-15 h-15 sm:w-16 sm:h-16 rounded-3xl bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 flex items-center justify-center text-white shadow-2xl shadow-rose-600/40 border border-rose-400/40">
            <PhoneOff className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <span className="font-bold text-[11px] sm:text-xs tracking-wide">Raccrocher</span>
        </button>
      </footer>
    </div>
  );
};
