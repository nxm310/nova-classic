// Client Gemini Moderne v2.0 pour Nova Classic
// Propulsé par l'API Interactions (@google/genai >= 3.9.0) :
// - Chat & Documents : gemini-4-hydrogen / gemini-3.5-flash-lite / gemini-4-neon (streaming SSE)
// - Synthèse vocale temps réel : gemini-3.8-flash-lite-tts / gemini-3.8-flash-tts en streaming PCM audio/l16 24kHz

import { CompanionProfile, MemoryItem } from '@/types/companion';
import { storage } from '@/lib/storage';
import { buildSystemInstruction, getLengthConfig } from '@/lib/promptBuilder';

export interface ChatRequestOptions {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile: CompanionProfile;
  apiKey: string;
  memories?: MemoryItem[];
  imageBase64?: string;
  onChunk?: (streamedText: string) => void;
  onSentence?: (sentence: string) => void;
  onFirstToken?: (ttftMs: number) => void;
  signal?: AbortSignal;
}

export interface StreamSpeechOptions {
  text: string;
  voice?: string;
  apiKey?: string;
  style?: string;
  signal?: AbortSignal;
  onAudioChunk: (pcmBase64: string, sampleRate: number) => void;
}

function getModelCandidates(quality?: string): string[] {
  switch (quality) {
    case '3.5-flash-lite':
    case 'fast':
      return ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
    case '4-neon':
    case 'high':
      return ['gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
    case '4-hydrogen':
    case '3.8-flash-tts':
    case '3.8-flash':
    case '3.8-live':
    default:
      return ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  }
}

function getThinkingLevelForModel(model: string, selectedLength: string): 'minimal' | 'low' | 'medium' {
  if (model.includes('flash-lite')) {
    return 'minimal';
  }
  if (model.includes('neon')) {
    return selectedLength === 'detailed' ? 'medium' : 'low';
  }
  // gemini-4-hydrogen supporte low / medium / high / xhigh (low = latence minimale)
  return 'low';
}

function resolveVoiceDetails(voice?: string, style?: string): {
  resolvedVoiceId: string;
  isCustomVoice: boolean;
  effectiveStyle?: string;
} {
  const cleanVoice = (voice || 'Aoede').trim();
  const customVoices = storage.getCustomVoices();
  const matchingCustom = customVoices.find(
    (cv) =>
      cv.id.toLowerCase() === cleanVoice.toLowerCase() ||
      cv.name.toLowerCase() === cleanVoice.toLowerCase()
  );
  const resolvedVoiceId = matchingCustom ? matchingCustom.id : cleanVoice;
  const isCustomVoice =
    Boolean(matchingCustom) ||
    resolvedVoiceId.startsWith('voice_') ||
    resolvedVoiceId.startsWith('voicekey_') ||
    resolvedVoiceId.startsWith('voices/');
  const effectiveStyle = style || matchingCustom?.description || undefined;
  return { resolvedVoiceId, isCustomVoice, effectiveStyle };
}

export const geminiClient = {
  /**
   * Envoie une conversation au modèle Gemini (Interactions API streamée) avec :
   * - Émission de texte en temps réel (onChunk)
   * - Découpage progressif par phrases complètes (onSentence) pour démarrer la voix dès la 1re phrase !
   * - Mesure exacte du TTFT en millisecondes (onFirstToken)
   */
  async sendMessage({
    messages,
    profile,
    apiKey,
    memories,
    imageBase64,
    onChunk,
    onSentence,
    onFirstToken,
    signal,
  }: ChatRequestOptions): Promise<string> {
    const key = (apiKey || '').trim();
    if (!key) {
      throw new Error('Clé API Gemini manquante. Renseigne ta clé dans les Paramètres ⚙️.');
    }

    const startTime = performance.now();
    const selectedLength = profile.responseLength || 'short';
    const lengthSetting = getLengthConfig(profile);
    const systemInstruction = buildSystemInstruction(profile, memories, 'chat');

    // Fenêtre glissante des 16 derniers messages pour garder un prompt léger et rapide
    const recentMessages = messages.length > 16 ? messages.slice(-16) : messages;

    const inputSteps: any[] = recentMessages.map((m, idx) => {
      const isLastUser = m.role === 'user' && idx === recentMessages.length - 1;
      const content: any[] = [{ type: 'text', text: m.content }];

      if (isLastUser && imageBase64) {
        content.push({
          type: 'image',
          data: imageBase64,
          mime_type: 'image/jpeg',
        });
      }

      return {
        type: m.role === 'assistant' ? 'model_output' : 'user_input',
        content,
      };
    });

    const lastUserText = messages.slice().reverse().find((m) => m.role === 'user')?.content || '';
    const needsSearch =
      profile.webSearch !== false &&
      /(https?:\/\/|recherche|google|actualit|nouvelle|prix|date de sortie|qui est|qu'est-ce que|qu'est ce que|c'est quoi|meteo|météo|version|derni[eè]re minute|aujourd'hui|hier|2026)/i.test(
        lastUserText
      );

    const candidateModels = getModelCandidates(profile.responseQuality);
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: key });

    let lastError: any = null;

    for (const model of candidateModels) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const thinkingLevel = getThinkingLevelForModel(model, selectedLength);

      const attemptConfigs = needsSearch
        ? [
            { withSearch: true, withThinking: true },
            { withSearch: false, withThinking: true },
            { withSearch: false, withThinking: false },
          ]
        : [
            { withSearch: false, withThinking: true },
            { withSearch: false, withThinking: false },
          ];

      for (const cfg of attemptConfigs) {
        try {
          const requestBody: any = {
            model,
            input: inputSteps,
            system_instruction: systemInstruction,
            store: false,
            stream: true,
            generation_config: {
              max_output_tokens: lengthSetting.maxTokens,
              ...(cfg.withThinking ? { thinking_level: thinkingLevel } : {}),
            },
            ...(cfg.withSearch ? { tools: [{ type: 'google_search' }] } : {}),
          };

          const stream = await client.interactions.create(
            requestBody,
            signal ? { fetchOptions: { signal } } : undefined
          );

          let accumulatedText = '';
          let emittedCharOffset = 0;
          let firstTokenFired = false;

          for await (const event of stream as unknown as AsyncIterable<any>) {
            if (signal?.aborted) break;

            if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
              if (!firstTokenFired) {
                firstTokenFired = true;
                onFirstToken?.(Math.round(performance.now() - startTime));
              }

              accumulatedText += event.delta.text;
              onChunk?.(accumulatedText);

              // Émission progressive phrase par phrase pour démarrer le TTS streamé sans attendre la fin !
              if (onSentence) {
                const pending = accumulatedText.slice(emittedCharOffset);
                const match = pending.match(/^([\s\S]*?[.!?…])(?:\s+|\n+)/);
                if (match && match[1].trim().length >= 18) {
                  const sentence = match[1].trim();
                  emittedCharOffset += match[0].length;
                  onSentence(sentence);
                }
              }
            } else if (event.event_type === 'interaction.completed') {
              const usage = event.interaction?.usage;
              if (usage) {
                const pTokens = Number(usage.total_input_tokens || usage.initial_input_tokens) || 0;
                const cTokens = Number(usage.total_output_tokens) || 0;
                if (pTokens > 0 || cTokens > 0) {
                  try {
                    storage.addTokens(pTokens, cTokens);
                  } catch {}
                }
              }
            }
          }

          if (accumulatedText.trim()) {
            const finalized = ensureCompleteSentence(accumulatedText);
            // Émettre le dernier fragment restant s'il n'a pas encore été envoyé au TTS
            if (onSentence) {
              const remainder = finalized.slice(emittedCharOffset).trim();
              if (remainder) {
                onSentence(remainder);
              }
            }
            return finalized;
          }
        } catch (err: any) {
          if (err?.name === 'AbortError') throw err;
          lastError = err;
          console.warn(`[Gemini Chat] Échec tentative ${model} (search=${cfg.withSearch}, thinking=${cfg.withThinking}):`, err?.message || err);
        }
      }
    }

    throw lastError || new Error("Impossible de joindre l'API Gemini après plusieurs tentatives.");
  },

  /**
   * Synthèse vocale en STREAMING PCM temps réel (audio/l16 24kHz mono) via Interactions API v1beta.
   * Utilise gemini-3.8-flash-lite-tts en priorité (latence minimale), avec repli sur gemini-3.8-flash-tts.
   * Retourne true si au moins un paquet audio a été streamé.
   */
  async streamSpeech({
    text,
    voice = 'Aoede',
    apiKey,
    style,
    signal,
    onAudioChunk,
  }: StreamSpeechOptions): Promise<boolean> {
    const cleanText = (text || '').trim();
    if (!cleanText) return false;

    const key = (apiKey || storage.getApiKey() || '').trim();
    if (!key) {
      throw new Error('Clé API Gemini manquante pour la synthèse vocale.');
    }

    const { resolvedVoiceId, isCustomVoice, effectiveStyle } = resolveVoiceDetails(voice, style);

    const { GoogleGenAI } = await import('@google/genai');
    // v1beta requis pour TTS streaming sur Interactions API
    const client = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: 'v1beta' },
    });

    // Priorité à gemini-3.8-flash-lite-tts (le plus rapide pour les agents vocaux), repli sur gemini-3.8-flash-tts
    const attempts: Array<{ model: string; voiceId: string; useStyle: boolean }> = [
      { model: 'gemini-3.8-flash-lite-tts', voiceId: resolvedVoiceId, useStyle: Boolean(effectiveStyle) },
      { model: 'gemini-3.8-flash-tts', voiceId: resolvedVoiceId, useStyle: Boolean(effectiveStyle) },
    ];

    if (isCustomVoice) {
      attempts.push({ model: 'gemini-3.8-flash-lite-tts', voiceId: 'Aoede', useStyle: false });
    }

    for (const attempt of attempts) {
      if (signal?.aborted) return false;

      try {
        const textPart: any = {
          type: 'text',
          text: cleanText,
          ...(attempt.useStyle && effectiveStyle
            ? {
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: effectiveStyle,
                  },
                ],
              }
            : {}),
        };

        const stream = await client.interactions.create(
          {
            model: attempt.model,
            input: [
              {
                type: 'user_input',
                content: [textPart],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ voice: attempt.voiceId }],
            },
            store: false,
            stream: true,
          } as any,
          signal ? { fetchOptions: { signal } } : undefined
        );

        let receivedAnyAudio = false;

        for await (const event of stream as unknown as AsyncIterable<any>) {
          if (signal?.aborted) return receivedAnyAudio;
          if (event.event_type === 'step.delta' && event.delta?.type === 'audio' && event.delta.data) {
            receivedAnyAudio = true;
            const rate = Number(event.delta.sample_rate || event.delta.rate) || 24000;
            onAudioChunk(event.delta.data, rate);
          }
        }

        if (receivedAnyAudio) {
          return true;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return false;
        console.warn(`[Gemini TTS Stream] Échec ${attempt.model} (${attempt.voiceId}):`, err?.message || err);
      }
    }

    return false;
  },

  /**
   * Interroge l'API Google Gemini (/v1beta/voices) pour récupérer les voix préconstruites et personnalisées.
   */
  async listVoices(apiKey?: string): Promise<Array<{ id: string; name: string; description?: string; type?: string }>> {
    const key = (apiKey || storage.getApiKey() || '').trim();
    if (!key) return [];
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/voices?key=${key}`);
      if (res.ok) {
        const data = await res.json();
        const rawVoices = data.voices || [];
        return rawVoices.map((v: any) => {
          const rawId = (v.voiceId || v.voice_id || v.name || v.id || '').trim();
          const cleanId = rawId.replace(/^voices\//, '');
          return {
            id: cleanId,
            name: v.displayName || v.display_name || v.name || cleanId || 'Voix AI Studio',
            description: v.description || (v.gender ? `${v.gender} - ${v.accent || 'Natif'}` : undefined),
            type: v.type,
          };
        });
      }
    } catch (e) {
      console.warn('Erreur lors de la récupération des voix Gemini depuis Google AI Studio:', e);
    }
    return [];
  },
};

/**
 * Garantit que la réponse texte se termine proprement par une ponctuation finale.
 */
export function ensureCompleteSentence(text: string, finishReason?: string): string {
  if (!text) return text;
  const prose = text.trim();
  if (!prose) return '';

  const terminalRegex = /[.!?…"»]$/;
  if (terminalRegex.test(prose)) {
    return prose;
  }

  const lastPeriod = Math.max(
    prose.lastIndexOf('.'),
    prose.lastIndexOf('!'),
    prose.lastIndexOf('?'),
    prose.lastIndexOf('…')
  );

  const danglingWordRegex =
    /(?:^|\s+)(?:à|de|du|des|en|au|aux|dans|par|pour|sur|sous|vers|avec|sans|et|ou|mais|donc|car|ni|que|qui|quoi|dont|où|d'|l'|qu'|[a-zÀ-ÿ]{1,2})\s*$/iu;

  if (lastPeriod > 0 && (finishReason === 'MAX_TOKENS' || danglingWordRegex.test(prose))) {
    return prose.slice(0, lastPeriod + 1).trim();
  }

  if (danglingWordRegex.test(prose)) {
    const cleaned = prose.replace(danglingWordRegex, '').trim();
    return `${cleaned}.`;
  }

  return `${prose}.`;
}
