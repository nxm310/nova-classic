'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  CompanionProfile,
  ChatMessage,
  MemoryItem,
} from '@/types/companion';
import { DEFAULT_PROFILE, PERSONALITY_PRESETS } from '@/lib/constants';
import { storage } from '@/lib/storage';
import { audioManager, setLiveAudioSessionActive } from '@/lib/audio';
import { cleanTextForSpeech } from '@/lib/speechUtils';
import { SettingsModal } from '@/components/SettingsModal';
import { AudioVisualizer } from '@/components/AudioVisualizer';
import { ConversationModal, LiveCallState } from '@/components/ConversationModal';
import { ChangelogModal } from '@/components/ChangelogModal';
import { UpdateModal, UpdateInfoData } from '@/components/UpdateModal';
import { TelemetryWidget } from '@/components/TelemetryWidget';
import { visionManager } from '@/lib/vision';
import { geminiClient } from '@/lib/geminiClient';
import { geminiLiveManager, GeminiLiveManager } from '@/lib/geminiLiveClient';
import { streamingSpeechQueue } from '@/lib/streamingSpeechQueue';
import { parseDocumentFile, ExtractedDocument } from '@/lib/documentReader';
import {
  Settings,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Square,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Phone,
  Trash2,
  Eye,
  EyeOff,
  X,
  Zap,
  Radio,
  User,
  MessageSquare,
  Plus,
  Paperclip,
  FileText,
  BookOpen,
  FileUp,
} from 'lucide-react';
import { APP_VERSION } from '@/lib/version';

export default function NovaClassicApp() {
  const [profile, setProfile] = useState<CompanionProfile>(DEFAULT_PROFILE);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Document attaché (ePub, PDF, TXT)
  const [attachedDoc, setAttachedDoc] = useState<ExtractedDocument | null>(null);
  const [isReadingDoc, setIsReadingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Vision écran et flux d'analyse
  const [isVisionActive, setIsVisionActive] = useState(false);

  // États du Pop-up Nouveautés & Version (Changelog)
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [hasNewVersion, setHasNewVersion] = useState(false);

  // États de la Mise à Jour GitHub
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfoData | null>(null);

  // États pour le Mode Appel Direct (Gemini 4 Live WebSocket PCM)
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [callState, setCallState] = useState<LiveCallState>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastReply, setLastReply] = useState('');
  const [isCallMuted, setIsCallMuted] = useState<boolean>(false);
  const [isAntiEcho, setIsAntiEcho] = useState<boolean>(false);
  const [liveLatencyMs, setLiveLatencyMs] = useState<number | null>(null);
  const [lastMeasuredLatency, setLastMeasuredLatency] = useState<{ label: string; ms: number } | null>(null);
  const [liveAudioLevels, setLiveAudioLevels] = useState<{ input: number; output: number }>({
    input: 0,
    output: 0,
  });
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef(messages);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const silenceMonitorRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxDictationRef = useRef<AudioContext | null>(null);
  const visionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAntiEchoRef = useRef(false);

  const showLiveNotice = (msg: string) => {
    setLiveNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setLiveNotice(null), 4500);
  };

  const handleToggleCallMute = () => {
    setIsCallMuted((prev) => {
      const next = !prev;
      geminiLiveManager.setMuted(next);
      return next;
    });
  };

  const handleToggleAntiEcho = () => {
    setIsAntiEcho((prev) => {
      const next = !prev;
      isAntiEchoRef.current = next;
      geminiLiveManager.setAntiEcho(next);
      setProfile((curr) => {
        const updated = { ...curr, antiEcho: next };
        storage.saveProfile(updated);
        return updated;
      });
      showLiveNotice(
        next
          ? 'Mode Anti-écho activé : micro en pause pendant la parole de Nova.'
          : 'Mode Full-duplex activé : vous pouvez interrompre Nova à tout moment.'
      );
      return next;
    });
  };

  useEffect(() => {
    const loadedProfile = storage.getProfile();
    const loadedMessages = storage.getMessages();
    const loadedMemories = storage.getMemories();

    setProfile(loadedProfile);
    setIsAntiEcho(Boolean(loadedProfile.antiEcho));
    isAntiEchoRef.current = Boolean(loadedProfile.antiEcho);
    setMessages(loadedMessages);
    messagesRef.current = loadedMessages;
    setMemories(loadedMemories);

    // Précharger le SDK @google/genai en arrière-plan pour un démarrage Live instantané
    GeminiLiveManager.preloadSdk();

    // Vérification discrète de version sans pop-up intrusif au démarrage
    if (typeof window !== 'undefined') {
      const lastSeenVersion = localStorage.getItem('nova_classic_last_seen_version');
      if (lastSeenVersion !== APP_VERSION) {
        setHasNewVersion(true);
      }
    }

    return () => {
      geminiLiveManager.stop();
      streamingSpeechQueue.stop();
      if (visionIntervalRef.current) clearInterval(visionIntervalRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Flux vidéo léger (1 image/seconde) envoyé à Gemini 4 Live uniquement quand Appel Direct + Vision sont actifs
  useEffect(() => {
    if (visionIntervalRef.current) {
      clearInterval(visionIntervalRef.current);
      visionIntervalRef.current = null;
    }

    if (isCallModalOpen && isVisionActive) {
      // Envoyer une première frame immédiatement
      const initialFrame = visionManager.captureFrameBase64();
      if (initialFrame) {
        geminiLiveManager.sendVideoFrame(initialFrame);
      }
      visionIntervalRef.current = setInterval(() => {
        if (!geminiLiveManager.getIsActive()) return;
        const frame = visionManager.captureFrameBase64();
        if (frame) {
          geminiLiveManager.sendVideoFrame(frame);
        }
      }, 1000);
    }

    return () => {
      if (visionIntervalRef.current) {
        clearInterval(visionIntervalRef.current);
        visionIntervalRef.current = null;
      }
    };
  }, [isCallModalOpen, isVisionActive]);

  useEffect(() => {
    messagesRef.current = messages;
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const updateMessages = (newMessages: ChatMessage[]) => {
    setMessages(newMessages);
    messagesRef.current = newMessages;
    storage.saveMessages(newMessages);
  };

  const handleCheckUpdate = async () => {
    setIsUpdateModalOpen(true);
    setUpdateChecking(true);
    try {
      const res = await fetch('https://api.github.com/repos/nxm310/nova-classic/commits/main');
      if (res.ok) {
        const cJson = await res.json();
        setUpdateInfo({
          currentVersion: APP_VERSION,
          latestVersion: APP_VERSION,
          commit: {
            sha: cJson.sha ? cJson.sha.slice(0, 7) : '',
            message: cJson.commit?.message || '',
            author: cJson.commit?.author?.name || 'nxm310',
            date: cJson.commit?.author?.date || '',
            url: cJson.html_url || '',
          },
        });
      } else {
        setUpdateInfo({
          currentVersion: APP_VERSION,
          latestVersion: APP_VERSION,
          error: "Dépôt GitHub en cours d'initialisation ou quota API temporaire.",
        });
      }
    } catch (err: any) {
      setUpdateInfo({ error: "Impossible de joindre GitHub : " + (err?.message || err) });
    } finally {
      setUpdateChecking(false);
    }
  };

  const handleToggleVision = async () => {
    if (isVisionActive) {
      visionManager.stopScreenShare();
      setIsVisionActive(false);
    } else {
      const ok = await visionManager.startScreenShare(() => {
        setIsVisionActive(false);
      });
      setIsVisionActive(ok);
    }
  };

  const playSpeech = async (
    text: string,
    messageId?: string,
    onEndCallback?: () => void
  ) => {
    try {
      if (!text || !text.trim()) {
        onEndCallback?.();
        return;
      }

      const apiKey = storage.getApiKey();
      const voiceToUse =
        (profile.customGeminiVoice && profile.customGeminiVoice.trim()) ||
        profile.geminiVoice ||
        'Aoede';
      const customList = storage.getCustomVoices();
      const customVoiceObj = customList.find(
        (cv) =>
          cv.id.toLowerCase() === voiceToUse.toLowerCase() ||
          cv.name.toLowerCase() === voiceToUse.toLowerCase()
      );

      setIsPlayingAudio(true);
      if (messageId) setPlayingMessageId(messageId);

      await streamingSpeechQueue.speakNow({
        text,
        voice: voiceToUse,
        apiKey,
        style: customVoiceObj?.description,
        robotEffect: profile.robotEffect,
        callbacks: {
          onStart: () => {
            setIsPlayingAudio(true);
            if (messageId) setPlayingMessageId(messageId);
          },
          onFirstAudio: (ttfaMs) => {
            setLastMeasuredLatency({ label: 'TTS', ms: ttfaMs });
          },
          onEnd: () => {
            setIsPlayingAudio(false);
            setPlayingMessageId(null);
            onEndCallback?.();
          },
        },
      });
    } catch (err) {
      console.warn('Erreur lors de la lecture vocale streamée:', err);
      setIsPlayingAudio(false);
      setPlayingMessageId(null);
      onEndCallback?.();
    }
  };

  // Gestion de la sélection d'un fichier (ePub, PDF, TXT)
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input pour permettre de sélectionner à nouveau le même fichier
    e.target.value = '';

    setIsReadingDoc(true);
    try {
      const extracted = await parseDocumentFile(file);
      setAttachedDoc(extracted);
      // Pré-remplir la barre avec une consigne par défaut si elle est vide
      if (!inputText.trim()) {
        if (extracted.type === 'epub') {
          setInputText(`J'ai attaché le livre ePub « ${extracted.name} ». Fais-moi un résumé du contenu et explique-moi de quoi il parle.`);
        } else if (extracted.type === 'pdf') {
          setInputText(`J'ai attaché le document PDF « ${extracted.name} » (${extracted.pageCount || '?'} pages). Peux-tu analyser son contenu et m'en faire une synthèse claire ?`);
        } else {
          setInputText(`J'ai attaché le fichier « ${extracted.name} ». Peux-tu le lire et me dire ce que tu en penses ?`);
        }
      }
    } catch (err: any) {
      console.error('Erreur lecture document:', err);
      alert(err.message || 'Impossible de lire ce document.');
    } finally {
      setIsReadingDoc(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = (textToSend || inputText).trim();
    if ((!rawText && !attachedDoc) || isLoading) return;

    // Déverrouiller immédiatement le pipeline Web Audio PCM sur le geste utilisateur (indispensable iOS Safari)
    const requestStartedAt = performance.now();
    if (profile.autoPlayVoice) {
      streamingSpeechQueue.prime(profile.robotEffect).catch(() => {});
    }
    audioManager.unlock().catch(() => {});

    if (!textToSend) setInputText('');

    // Sauvegarde et réinitialisation du document en cours d'envoi
    const currentDoc = attachedDoc;
    setAttachedDoc(null);

    const promptText = rawText || (currentDoc ? `Voici le document « ${currentDoc.name} ». Peux-tu l'analyser et m'expliquer ce qu'il contient ?` : '');

    // Construire le prompt complet envoyé à Gemini (incluant le texte extrait du document)
    let fullPromptForGemini = promptText;
    if (currentDoc) {
      // Limiter à ~250 000 caractères (~60k tokens) pour rester largement dans le context window de Gemini 3.8 / 2.5
      const truncatedDocText =
        currentDoc.text.length > 250000
          ? currentDoc.text.slice(0, 250000) + '\n\n[... Le document est très long, suite tronquée pour analyse optimale ...]'
          : currentDoc.text;

      fullPromptForGemini = `[DOCUMENT FOURNI PAR L'UTILISATEUR : ${currentDoc.name} (${currentDoc.type.toUpperCase()}${currentDoc.pageCount ? `, ${currentDoc.pageCount} pages` : ''})]
${truncatedDocText}
[FIN DU DOCUMENT]

Demande de l'utilisateur concernant ce document :
${promptText}`;
    }

    const userMessage: ChatMessage = {
      id: 'msg_' + Date.now() + '_u',
      role: 'user',
      content: promptText,
      timestamp: Date.now(),
      attachedDocument: currentDoc
        ? {
            name: currentDoc.name,
            size: currentDoc.size,
            type: currentDoc.type,
            pageCount: currentDoc.pageCount,
            charCount: currentDoc.charCount,
          }
        : undefined,
    };

    const newHistory = [...messagesRef.current, userMessage];
    updateMessages(newHistory);
    setIsLoading(true);

    let imageBase64: string | undefined = undefined;
    if (isVisionActive) {
      imageBase64 = visionManager.captureFrameBase64() || undefined;
    }

    try {
      const apiKey = storage.getApiKey();
      const formattedHistory = newHistory
        .filter((m) => !m.id.endsWith('_err'))
        .map((m, index, arr) => {
          // Pour le dernier message utilisateur, on injecte le texte complet avec le document
          const isLatest = index === arr.length - 1;
          return {
            role: m.role as 'user' | 'assistant',
            content: isLatest ? fullPromptForGemini : m.content,
          };
        });

      const assistantMessageId = 'msg_' + Date.now() + '_a';
      let measuredTtftMs: number | undefined;
      let measuredTtfaMs: number | undefined;

      // Si la voix auto est activée, on ouvre la file TTS PCM AVANT le stream texte
      // pour que la 1re phrase soit lue à voix haute dès qu'elle sort de Gemini !
      const shouldStreamVoice = Boolean(profile.autoPlayVoice && apiKey?.trim());
      if (shouldStreamVoice) {
        const voiceToUse =
          (profile.customGeminiVoice && profile.customGeminiVoice.trim()) ||
          profile.geminiVoice ||
          'Aoede';
        const customList = storage.getCustomVoices();
        const customVoiceObj = customList.find(
          (cv) =>
            cv.id.toLowerCase() === voiceToUse.toLowerCase() ||
            cv.name.toLowerCase() === voiceToUse.toLowerCase()
        );

        streamingSpeechQueue.startSession({
          voice: voiceToUse,
          apiKey: apiKey || '',
          style: customVoiceObj?.description,
          robotEffect: profile.robotEffect,
          startedAt: requestStartedAt,
          callbacks: {
            onStart: () => {
              setIsPlayingAudio(true);
              setPlayingMessageId(assistantMessageId);
            },
            onFirstAudio: (ttfaMs) => {
              measuredTtfaMs = ttfaMs;
              setLastMeasuredLatency({ label: 'Audio', ms: ttfaMs });
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, latency: { ...m.latency, ttfaMs, mode: 'chat' } }
                    : m
                )
              );
            },
            onEnd: () => {
              setIsPlayingAudio(false);
              setPlayingMessageId(null);
            },
          },
        });
      }

      const botReply = await geminiClient.sendMessage({
        messages: formattedHistory,
        profile,
        apiKey: apiKey || '',
        memories,
        imageBase64,
        onFirstToken: (ttftMs) => {
          measuredTtftMs = ttftMs;
          setLastMeasuredLatency({ label: 'TTFT', ms: ttftMs });
        },
        onSentence: shouldStreamVoice
          ? (sentence) => {
              streamingSpeechQueue.enqueueSentence(sentence);
            }
          : undefined,
        onChunk: (streamedText) => {
          setIsLoading(false);
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.id === assistantMessageId) {
              return prev.map((m) =>
                m.id === assistantMessageId
                  ? {
                      ...m,
                      content: streamedText,
                      latency: { ttftMs: measuredTtftMs, ttfaMs: measuredTtfaMs, mode: 'chat' },
                    }
                  : m
              );
            } else {
              return [
                ...prev,
                {
                  id: assistantMessageId,
                  role: 'assistant',
                  content: streamedText,
                  timestamp: Date.now(),
                  latency: { ttftMs: measuredTtftMs, ttfaMs: measuredTtfaMs, mode: 'chat' },
                },
              ];
            }
          });
        },
      });

      const displayReply = botReply.trim();

      const botMessage: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: displayReply,
        timestamp: Date.now(),
        latency: {
          ttftMs: measuredTtftMs,
          ttfaMs: measuredTtfaMs,
          mode: 'chat',
        },
      };

      const finalHistory = [...newHistory, botMessage];
      updateMessages(finalHistory);
      messagesRef.current = finalHistory;
      setLastReply(displayReply);
    } catch (err: any) {
      console.error('Erreur chat:', err);
      const errorMessage: ChatMessage = {
        id: 'msg_' + Date.now() + '_err',
        role: 'assistant',
        content: `Désolé, une erreur s'est produite : ${err.message || 'Échec de connexion à Gemini.'}`,
        timestamp: Date.now(),
      };
      updateMessages([...newHistory, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Dictée Vocale Universelle (SpeechRecognition synchrone + Repli MediaRecorder -> Gemini Audio pour Safari/PWA) ---
  const cleanupMediaDictation = () => {
    if (silenceMonitorRef.current) {
      clearInterval(silenceMonitorRef.current);
      silenceMonitorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      mediaStreamRef.current = null;
    }
    if (audioCtxDictationRef.current) {
      audioCtxDictationRef.current.close().catch(() => {});
      audioCtxDictationRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const startFallbackGeminiDictation = async () => {
    try {
      setLiveAudioSessionActive(true);
      if (!navigator.mediaDevices?.getUserMedia) {
        alert("L'accès au microphone n'est pas autorisé dans ce navigateur.");
        setIsRecording(false);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      mediaStreamRef.current = stream;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let chosenMime = '';
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      }

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        const finalMime = recorder.mimeType || chosenMime || 'audio/webm';
        cleanupMediaDictation();
        setIsRecording(false);

        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: finalMime });
        if (blob.size < 400) return;

        const apiKey = storage.getApiKey();
        if (!apiKey) {
          setIsSettingsOpen(true);
          return;
        }

        try {
          setIsLoading(true);
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let bin = '';
          const step = 0x8000;
          for (let i = 0; i < bytes.length; i += step) {
            bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + step)));
          }
          const b64 = window.btoa(bin);
          const cleanMime = finalMime.split(';')[0] || 'audio/webm';
          const transcript = await geminiClient.transcribeAudio(apiKey, b64, cleanMime);
          setIsLoading(false);
          if (transcript.trim()) {
            setInputText('');
            handleSendMessage(transcript.trim());
          }
        } catch (err) {
          console.warn('[Dictée Gemini] Échec transcription:', err);
          setIsLoading(false);
        }
      };

      recorder.start(200);
      setIsRecording(true);

      // Détection automatique de fin de parole (1,5s de silence après avoir parlé -> envoi automatique !)
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const actx = new AudioCtx();
          audioCtxDictationRef.current = actx;
          if (actx.state === 'suspended') await actx.resume().catch(() => {});
          const src = actx.createMediaStreamSource(stream);
          const analyser = actx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          let heardSpeech = false;
          let lastVoiceAt = Date.now();
          const startedAt = Date.now();

          silenceMonitorRef.current = setInterval(() => {
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            const now = Date.now();
            if (rms > 0.025) {
              heardSpeech = true;
              lastVoiceAt = now;
            } else if (heardSpeech && now - lastVoiceAt > 1500) {
              try {
                mediaRecorderRef.current.stop();
              } catch {}
            } else if (!heardSpeech && now - startedAt > 12000) {
              try {
                mediaRecorderRef.current.stop();
              } catch {}
            }
          }, 100);
        }
      } catch {}
    } catch (err: any) {
      console.warn('[Micro] Accès refusé ou indisponible:', err);
      cleanupMediaDictation();
      setIsRecording(false);
      alert(
        "Impossible d'accéder au microphone (" +
          (err?.message || err?.name || 'autorisation refusée') +
          '). Vérifie les autorisations Micro du navigateur / macOS.'
      );
    }
  };

  const toggleVoiceRecording = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          cleanupMediaDictation();
          setIsRecording(false);
        }
        return;
      }
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsRecording(false);
      return;
    }

    // IMPORTANT : ZÉRO await avant rec.start() / getUserMedia pour préserver le geste utilisateur Safari & PWA !
    setLiveAudioSessionActive(true);
    streamingSpeechQueue.stop();
    audioManager.stopAll();
    setIsPlayingAudio(false);
    setPlayingMessageId(null);

    // En mode PWA standalone (application installée sur Mac/iPhone), SpeechRecognition est souvent bloqué par l'OS :
    // utiliser directement MediaRecorder + Gemini Audio si SpeechRecognition est absent ou échoue !
    const isStandalonePwa =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(display-mode: standalone)')?.matches ||
        Boolean((window.navigator as any).standalone));

    if (isStandalonePwa) {
      void startFallbackGeminiDictation();
      return;
    }

    let handledByFallback = false;
    const rec = audioManager.createSpeechRecognition(
      (transcript) => {
        setIsRecording(false);
        setInputText('');
        if (transcript.trim()) {
          handleSendMessage(transcript.trim());
        }
      },
      (errCode) => {
        console.warn('[SpeechRecognition] Repli automatique vers capture audio Gemini suite à:', errCode);
        try {
          recognitionRef.current?.abort?.();
        } catch {}
        if (!handledByFallback && errCode !== 'aborted') {
          handledByFallback = true;
          void startFallbackGeminiDictation();
        } else {
          setIsRecording(false);
        }
      },
      () => {
        if (!handledByFallback && !mediaRecorderRef.current) {
          setIsRecording(false);
        }
      },
      (interimText) => {
        setInputText(interimText);
      }
    );

    if (rec) {
      recognitionRef.current = rec;
      try {
        rec.start();
        setIsRecording(true);
      } catch (e) {
        console.warn('[SpeechRecognition] Échec start(), bascule MediaRecorder:', e);
        handledByFallback = true;
        void startFallbackGeminiDictation();
      }
    } else {
      void startFallbackGeminiDictation();
    }
  };

  // --- Mode Appel Direct Temps Réel (Gemini 4 Live WebSocket PCM) ---
  const launchLiveSession = () => {
    streamingSpeechQueue.stop();
    audioManager.stopAll();
    setIsPlayingAudio(false);
    setPlayingMessageId(null);
    setIsCallMuted(false);
    setLiveTranscript('');
    setLiveError(null);
    setLiveNotice(null);
    setCallState('connecting');

    const apiKey = storage.getApiKey();

    void geminiLiveManager.connect({
      apiKey,
      profile,
      memories,
      recentMessages: messagesRef.current,
      antiEcho: isAntiEchoRef.current,
      isMuted: false,
      callbacks: {
        onStateChange: (nextState) => {
          setCallState(nextState);
        },
        onInputTranscript: (text) => {
          setLiveTranscript(text);
        },
        onOutputTranscript: (text) => {
          setLastReply(text);
        },
        onLatencyMeasure: (ttfaMs) => {
          setLiveLatencyMs(ttfaMs);
          setLastMeasuredLatency({ label: 'Live', ms: ttfaMs });
        },
        onAudioLevel: (input, output) => {
          setLiveAudioLevels({ input, output });
        },
        onNotice: (msg) => {
          showLiveNotice(msg);
        },
        onError: (errMsg) => {
          setLiveError(errMsg);
        },
        onTurnComplete: (userText, assistantText, latencyMs) => {
          const additions: ChatMessage[] = [];
          const now = Date.now();
          if (userText) {
            additions.push({
              id: `msg_${now}_lu`,
              role: 'user',
              content: userText,
              timestamp: now,
            });
          }
          if (assistantText) {
            additions.push({
              id: `msg_${now + 1}_la`,
              role: 'assistant',
              content: assistantText,
              timestamp: now + 1,
              latency: latencyMs != null ? { ttfaMs: latencyMs, mode: 'live' } : { mode: 'live' },
            });
          }
          if (additions.length > 0) {
            const updatedHistory = [...messagesRef.current, ...additions];
            updateMessages(updatedHistory);
          }
        },
      },
    });
  };

  const startHandsFreeCall = () => {
    setIsCallModalOpen(true);
    launchLiveSession();
  };

  const stopHandsFreeCall = () => {
    setIsCallModalOpen(false);
    setCallState('idle');
    setLiveError(null);
    setLiveNotice(null);
    setLiveAudioLevels({ input: 0, output: 0 });
    geminiLiveManager.stop();
    streamingSpeechQueue.stop();
    audioManager.stopAll();
    setIsPlayingAudio(false);
    setPlayingMessageId(null);
  };

  const handleInterruptCall = () => {
    geminiLiveManager.interruptPlayback();
  };

  const handleSendCallText = (text: string) => {
    geminiLiveManager.sendText(text);
  };

  const handleSendCallImage = (jpegBase64: string, fileName?: string) => {
    showLiveNotice(
      fileName ? `Image « ${fileName} » transmise à ${profile.name}` : 'Image transmise en direct'
    );
    geminiLiveManager.sendImagePrompt(
      jpegBase64,
      "Je viens de te montrer une image. Décris-moi brièvement ce que tu vois et ce que tu en penses."
    );
  };

  const currentPreset = PERSONALITY_PRESETS.find((p) => p.id === profile.presetId);

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-slate-950 text-slate-100 overflow-hidden relative selection:bg-cyan-500/30">
      {/* HEADER PRINCIPAL */}
      <header className="flex flex-col bg-slate-900/95 border-b border-slate-800/80 backdrop-blur-xl z-30 safe-top select-none shrink-0 shadow-lg">
        {/* ÉTAGE 1 : HUD & TÉLÉMÉTRIE */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-2 border-b border-slate-800/50 gap-2">
          {/* Identité */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg bg-gradient-to-br from-cyan-500/20 to-indigo-600/30 border transition-all duration-300 ${
                  isPlayingAudio
                    ? 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-lg shadow-cyan-500/20 scale-105'
                    : 'border-slate-700/80'
                }`}
              >
                {profile.avatar}
              </div>
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
                  isPlayingAudio
                    ? 'bg-cyan-400 animate-pulse'
                    : isRecording
                    ? 'bg-rose-400 animate-ping'
                    : 'bg-emerald-400'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-sm text-white tracking-tight truncate">
                  {profile.name}
                </h1>
                <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 font-medium border border-cyan-500/20 uppercase tracking-wider">
                  {currentPreset?.name.split('&')[0].trim() || 'Compagnon'}
                </span>
                {/* Bouton Nouveautés / Changelog */}
                <button
                  type="button"
                  onClick={() => {
                    setIsChangelogOpen(true);
                    setHasNewVersion(false);
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('nova_classic_last_seen_version', APP_VERSION);
                    }
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-500/30 text-cyan-300 font-bold transition active:scale-95 group cursor-pointer relative"
                  title="Voir les nouveautés de Nova Classic"
                >
                  <Sparkles className="w-2.5 h-2.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>v{APP_VERSION}</span>
                  {hasNewVersion && (
                    <span className="flex h-1.5 w-1.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-400"></span>
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Visualiseur, Latence & Télémétrie */}
          <div className="flex items-center gap-2 shrink-0">
            {lastMeasuredLatency && (
              <div
                className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-mono font-bold ${
                  lastMeasuredLatency.ms < 700
                    ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-300'
                    : lastMeasuredLatency.ms < 1400
                    ? 'bg-cyan-950/60 border-cyan-500/30 text-cyan-300'
                    : 'bg-amber-950/60 border-amber-500/30 text-amber-300'
                }`}
                title="Dernière latence mesurée en temps réel"
              >
                <Zap className="w-3 h-3" />
                <span>
                  {lastMeasuredLatency.label} {lastMeasuredLatency.ms} ms
                </span>
              </div>
            )}
            <AudioVisualizer isPlaying={isPlayingAudio} isListening={isRecording} />
            <TelemetryWidget />
          </div>
        </div>

        {/* ÉTAGE 2 : ACTIONS & CONTRÔLES */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-2 gap-2">
          {/* Actions Vocales & Visuelles */}
          <div className="flex items-center gap-2">
            {/* Bouton Appel Direct Mains-Libres */}
            <button
              type="button"
              onClick={startHandsFreeCall}
              className="h-10 px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-cyan-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-cyan-500/25 active:scale-95 transition flex items-center gap-2"
              title="Démarrer un appel vocal direct mains-libres"
            >
              <Phone className="w-4 h-4 text-cyan-200 animate-pulse" />
              <span className="font-bold tracking-wide">Appel Direct</span>
              <span className="hidden sm:inline text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/10 text-cyan-100">Live</span>
            </button>

            {/* Bouton Vision Écran */}
            <button
              type="button"
              onClick={handleToggleVision}
              className={`h-10 px-3 rounded-xl border text-xs font-semibold shadow-sm active:scale-95 transition flex items-center gap-1.5 ${
                isVisionActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white shadow-emerald-500/20 animate-pulse'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-700/80 text-slate-300'
              }`}
              title={
                isVisionActive
                  ? "Désactiver le flux vidéo d'écran"
                  : "Activer la vision d'écran (partager une fenêtre ou tout l'écran avec votre compagnon)"
              }
            >
              {isVisionActive ? (
                <Eye className="w-4 h-4 text-white" />
              ) : (
                <EyeOff className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">
                {isVisionActive ? 'Vision ON' : 'Vision'}
              </span>
            </button>
          </div>

          {/* Outils & Configuration */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Bascule lecture auto voix */}
            <button
              type="button"
              onClick={() => {
                const updated = { ...profile, autoPlayVoice: !profile.autoPlayVoice };
                setProfile(updated);
                storage.saveProfile(updated);
              }}
              title={profile.autoPlayVoice ? 'Voix activée (cliquer pour couper)' : 'Voix coupée (cliquer pour activer)'}
              className={`w-10 h-10 rounded-xl border transition active:scale-95 flex items-center justify-center ${
                profile.autoPlayVoice
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25'
                  : 'bg-slate-800/70 border-slate-700/70 text-slate-400 hover:bg-slate-800'
              }`}
            >
              {profile.autoPlayVoice ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Bouton Effacer la conversation */}
            <button
              type="button"
              onClick={() => {
                if (confirm('Effacer tous les messages de la conversation ?')) {
                  updateMessages([]);
                  storage.clearMessages();
                }
              }}
              title="Effacer l'historique"
              className="w-10 h-10 rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 text-slate-400 hover:text-rose-400 transition active:scale-95 flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            {/* Bouton Réglages */}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title="Paramètres du compagnon"
              className="h-10 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/80 text-slate-300 hover:text-cyan-300 transition active:scale-95 flex items-center gap-1.5"
            >
              <Settings className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline text-xs font-semibold">Réglages</span>
            </button>
          </div>
        </div>
      </header>

      {/* ZONE CENTRALE : CHAT STREAM & ACCUEIL */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900/30 to-slate-950 relative">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #06b6d4 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4 relative z-10 custom-scrollbar">
          <div className="max-w-4xl mx-auto w-full">
            {messages.length === 0 ? (
              /* ACCUEIL CONVERSATIONNEL IA */
              <div className="flex flex-col items-center min-h-[70vh] text-center px-2 sm:px-4 py-4 animate-fade-in space-y-6">
                <div className="relative pt-2">
                  <div className="absolute -inset-4 rounded-full bg-cyan-500/20 blur-2xl animate-pulse" />
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-cyan-600/30 via-slate-900/90 to-purple-600/30 border-2 border-cyan-400/50 flex items-center justify-center text-4xl sm:text-5xl shadow-2xl shadow-cyan-500/30 ring-4 ring-cyan-500/10">
                    {profile.avatar}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-[11px] font-mono text-cyan-300 shadow-sm">
                    <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    <span>COMPAGNON CONVERSATIONNEL IA</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Bonjour, je suis {profile.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                    Échangez à la voix ou à l&apos;écrit, partagez votre écran et profitez de l&apos;intelligence artificielle Gemini avec fluidité.
                  </p>
                </div>

                {/* Badges fonctionnels */}
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/90 border border-emerald-500/30 text-[11px] text-emerald-200 shadow-sm">
                    <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Gemini 4 Live (~300–500 ms)</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 shadow-sm">
                    <Mic className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>PCM Bidirectionnel & Anti-Écho</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 shadow-sm">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Lecteur ePUB & PDF</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>TTS Streamé Temps Réel</span>
                  </div>
                </div>

                {/* Suggestions de départ */}
                <div className="w-full max-w-2xl pt-4 text-left">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Suggestions de discussion :</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      {
                        title: 'Actualités Tech en direct',
                        prompt: 'Quelles sont les dernières actualités technologiques marquantes de ces derniers jours ?',
                        desc: 'Recherche Google Web instantanée',
                      },
                      {
                        title: 'Idée créative',
                        prompt: 'Donne-moi 3 idées de projets créatifs stimulants à développer ce mois-ci.',
                        desc: 'Brainstorming & imagination',
                      },
                      {
                        title: 'Analyse d\'écran',
                        prompt: "J'active la vision : que vois-tu à l'écran et que me conseilles-tu ?",
                        desc: 'Multimodal vision Gemini',
                      },
                      {
                        title: 'Discussion amicale',
                        prompt: 'Comment te sens-tu aujourd\'hui ? De quoi as-tu envie de discuter ?',
                        desc: 'Dialogue naturel & spontané',
                      },
                    ].map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(s.prompt)}
                        className="p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-850 border border-slate-800/80 hover:border-cyan-500/40 text-left transition active:scale-[0.98] group shadow-sm"
                      >
                        <div className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 mb-1">
                          {s.title}
                        </div>
                        <div className="text-[11px] text-slate-400 italic mb-1.5 truncate">
                          « {s.prompt} »
                        </div>
                        <div className="text-[10px] text-slate-500">{s.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* FLUX DE MESSAGES */
              <div className="space-y-4">
                {messages.map((message) => {
                  const isUser = message.role === 'user';
                  const isPlaying = isPlayingAudio && playingMessageId === message.id;

                  return (
                    <div
                      key={message.id}
                      className={`flex gap-3 text-sm animate-fade-in ${
                        isUser ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0 select-none shadow-sm ${
                          isUser
                            ? 'bg-slate-800 text-slate-200 border border-slate-700'
                            : 'bg-gradient-to-br from-cyan-600/30 to-indigo-600/30 border border-cyan-500/40 text-cyan-200'
                        }`}
                      >
                        {isUser ? '👤' : profile.avatar}
                      </div>

                      {/* Bulle de message */}
                      <div className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
                        {/* Badge document attaché si présent */}
                        {message.attachedDocument && (
                          <div
                            className={`mb-1.5 px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 border shadow-sm ${
                              isUser
                                ? 'bg-cyan-900/60 border-cyan-400/50 text-cyan-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {message.attachedDocument.type === 'epub' ? (
                              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                            ) : message.attachedDocument.type === 'pdf' ? (
                              <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                            ) : (
                              <Paperclip className="w-4 h-4 text-cyan-400 shrink-0" />
                            )}
                            <div className="flex flex-col min-w-0">
                              <span className="font-semibold truncate max-w-[220px] sm:max-w-[300px]">
                                {message.attachedDocument.name}
                              </span>
                              <span className="text-[10px] opacity-75">
                                {message.attachedDocument.type.toUpperCase()}
                                {message.attachedDocument.pageCount
                                  ? ` · ${message.attachedDocument.pageCount} ${
                                      message.attachedDocument.type === 'epub' ? 'sections' : 'pages'
                                    }`
                                  : ''}
                                {` · ${(message.attachedDocument.size / 1024).toFixed(0)} Ko`}
                              </span>
                            </div>
                          </div>
                        )}

                        <div
                          className={`p-3.5 rounded-2xl shadow-md whitespace-pre-wrap leading-relaxed ${
                            isUser
                              ? 'bg-cyan-600 text-white rounded-tr-none'
                              : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
                          }`}
                        >
                          {message.content}
                        </div>

                        {/* Actions sous la bulle */}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 px-1 text-[11px] text-slate-500">
                          <span>
                            {new Date(message.timestamp).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>

                          {!isUser && message.latency && (message.latency.ttftMs != null || message.latency.ttfaMs != null) && (
                            <>
                              <span>·</span>
                              <span
                                className={`font-mono text-[10px] px-1.5 py-0.2 rounded border ${
                                  (message.latency.ttfaMs ?? message.latency.ttftMs ?? 9999) < 700
                                    ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                                    : 'bg-slate-900 border-slate-700/80 text-cyan-300'
                                }`}
                                title="Latence mesurée (TTFT = premier texte, TTFA = premier son)"
                              >
                                ⚡
                                {message.latency.mode === 'live' && message.latency.ttfaMs != null
                                  ? ` Live ${message.latency.ttfaMs}ms`
                                  : [
                                      message.latency.ttftMs != null ? ` ${message.latency.ttftMs}ms` : '',
                                      message.latency.ttfaMs != null ? ` 🔊${message.latency.ttfaMs}ms` : '',
                                    ]
                                      .filter(Boolean)
                                      .join(' ·')}
                              </span>
                            </>
                          )}

                          {!isUser && (
                            <>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isPlaying) {
                                    streamingSpeechQueue.stop();
                                    audioManager.stopAll();
                                    setIsPlayingAudio(false);
                                    setPlayingMessageId(null);
                                  } else {
                                    const speechText = cleanTextForSpeech(message.content);
                                    if (speechText) {
                                      playSpeech(speechText, message.id);
                                    }
                                  }
                                }}
                                className="hover:text-cyan-400 transition flex items-center gap-0.5"
                                title="Écouter ce message"
                              >
                                {isPlaying ? (
                                  <>
                                    <Square className="w-3 h-3 text-rose-400" />
                                    <span className="text-rose-400 font-medium">Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3 h-3" />
                                    <span>Écouter</span>
                                  </>
                                )}
                              </button>

                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(message.content);
                                  setCopiedId(message.id);
                                  setTimeout(() => setCopiedId(null), 2000);
                                }}
                                className="hover:text-slate-300 transition flex items-center gap-0.5"
                                title="Copier le texte"
                              >
                                {copiedId === message.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    <span className="text-emerald-400 font-medium">Copié</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copier</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex gap-3 text-sm animate-fade-in items-center">
                    <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-sm text-cyan-400">
                      {profile.avatar}
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                      <span className="text-xs">Réflexion en cours...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* FOOTER : CHAMP DE SAISIE AVEC BOUTON + FICHIER */}
        <footer className="p-3 sm:p-4 bg-slate-900/95 border-t border-slate-800/80 backdrop-blur-xl z-20 safe-bottom">
          <div className="max-w-4xl mx-auto w-full space-y-2">
            {/* Input fichier caché pour ePub, PDF, TXT, MD */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".epub,.pdf,.txt,.md,text/plain,application/pdf,application/epub+zip"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Bannière de chargement du document en cours de traitement */}
            {isReadingDoc && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-cyan-400" />
                <span>Lecture et extraction du contenu du document en cours...</span>
              </div>
            )}

            {/* Aperçu du document attaché prêt à être envoyé */}
            {attachedDoc && !isReadingDoc && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 border border-cyan-500/40 text-xs shadow-md animate-fade-in">
                <div className="flex items-center gap-2 min-w-0">
                  {attachedDoc.type === 'epub' ? (
                    <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : attachedDoc.type === 'pdf' ? (
                    <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <Paperclip className="w-4 h-4 text-cyan-400 shrink-0" />
                  )}
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-slate-100 truncate max-w-[200px] sm:max-w-sm">
                      {attachedDoc.name}
                    </span>
                    <span className="text-[10px] text-cyan-300/80 font-mono shrink-0">
                      ({attachedDoc.type.toUpperCase()}
                      {attachedDoc.pageCount
                        ? ` · ${attachedDoc.pageCount} ${attachedDoc.type === 'epub' ? 'chapitres' : 'pages'}`
                        : ''}
                      {` · ${(attachedDoc.size / 1024).toFixed(0)} Ko`})
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAttachedDoc(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/80 transition"
                  title="Retirer ce fichier"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              {/* Bouton '+' d'envoi de fichier (ePub, PDF, TXT) */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || isReadingDoc}
                className="h-12 w-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 hover:border-cyan-500/50 text-slate-200 hover:text-cyan-300 transition-all duration-200 flex items-center justify-center flex-shrink-0 relative shadow-md active:scale-95 disabled:opacity-40"
                title="Envoyer un livre ePUB ou un document PDF au compagnon"
              >
                <Plus className="w-5 h-5 text-cyan-400" />
              </button>

              {/* Bouton Microphone */}
              <button
                type="button"
                onClick={toggleVoiceRecording}
                className={`h-12 w-12 rounded-2xl border transition-all duration-200 flex items-center justify-center flex-shrink-0 relative shadow-md active:scale-95 ${
                  isRecording
                    ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse shadow-rose-500/30 ring-2 ring-rose-500/40'
                    : 'bg-slate-800/90 hover:bg-slate-700/90 border-slate-700 text-slate-200 hover:text-white'
                }`}
                title={isRecording ? 'Arrêter la dictée' : 'Parler au micro'}
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-cyan-400" />}
              </button>

              {/* Champ texte */}
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    isReadingDoc
                      ? 'Lecture du fichier...'
                      : isRecording
                      ? 'Écoute en cours...'
                      : attachedDoc
                      ? `Demander une analyse de ${attachedDoc.name}...`
                      : `Message pour ${profile.name}...`
                  }
                  className="w-full h-12 px-4 bg-slate-950/90 border border-slate-700/80 rounded-2xl focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 text-sm text-white placeholder-slate-500 transition shadow-inner font-sans"
                />
              </div>

              {/* Bouton Envoyer */}
              <button
                type="submit"
                disabled={(!inputText.trim() && !attachedDoc) || isLoading || isReadingDoc}
                className="h-12 px-4 rounded-2xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-40 disabled:hover:from-cyan-600 disabled:hover:to-indigo-600 text-white font-semibold transition shadow-lg shadow-cyan-600/25 flex items-center justify-center gap-1.5 flex-shrink-0 active:scale-95"
                title="Envoyer le message"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline text-xs">Envoyer</span>
              </button>
            </form>
          </div>
        </footer>
      </div>

      {/* MODAL PARAMÈTRES */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        profile={profile}
        onSaveProfile={(newProf) => {
          setProfile(newProf);
          storage.saveProfile(newProf);
          const nextAntiEcho = Boolean(newProf.antiEcho);
          setIsAntiEcho(nextAntiEcho);
          isAntiEchoRef.current = nextAntiEcho;
          geminiLiveManager.setAntiEcho(nextAntiEcho);
          geminiLiveManager.setRobotEffect(Boolean(newProf.robotEffect));
        }}
        memories={memories}
        onUpdateMemories={(newMems) => setMemories(newMems)}
        onClearHistory={() => {
          updateMessages([]);
          storage.clearMessages();
        }}
        onCheckUpdate={handleCheckUpdate}
        currentVersion={APP_VERSION}
      />

      {/* MODAL APPEL DIRECT MAINS-LIBRES (GEMINI 4 LIVE) */}
      <ConversationModal
        isOpen={isCallModalOpen}
        onClose={stopHandsFreeCall}
        profile={profile}
        callState={callState}
        liveTranscript={liveTranscript}
        lastReply={lastReply}
        lastLatencyMs={liveLatencyMs}
        audioLevels={liveAudioLevels}
        notice={liveNotice}
        errorMsg={liveError}
        onInterrupt={handleInterruptCall}
        onSendMessage={handleSendCallText}
        onSendImage={handleSendCallImage}
        onCaptureVisionFrame={() => visionManager.captureFrameBase64()}
        onReconnect={launchLiveSession}
        isVisionActive={isVisionActive}
        onToggleVision={handleToggleVision}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isMuted={isCallMuted}
        onToggleMute={handleToggleCallMute}
        antiEcho={isAntiEcho}
        onToggleAntiEcho={handleToggleAntiEcho}
      />

      {/* MODAL NOUVEAUTÉS / CHANGELOG */}
      <ChangelogModal
        isOpen={isChangelogOpen}
        onClose={() => setIsChangelogOpen(false)}
        onCheckUpdate={handleCheckUpdate}
        isCheckingUpdate={updateChecking}
      />

      {/* MODAL MISE À JOUR GITHUB */}
      <UpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        updateChecking={updateChecking}
        updateInfo={updateInfo}
        currentVersion={APP_VERSION}
      />
    </div>
  );
}
