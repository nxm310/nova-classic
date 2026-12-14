// Client Gemini Moderne v2.0.1 pour Nova Classic
// Propulsé par @google/genai >= 3.9.0 :
// - Chat & Documents : API Interactions (gemini-4-hydrogen / gemini-3.5-flash-lite / gemini-4-neon)
//   avec normalisation stricte d'historique, décodage exact des erreurs Google et repli automatique generateContentStream
// - Synthèse vocale temps réel : gemini-3.8-flash-lite-tts / gemini-3.8-flash-tts en streaming PCM audio/l16 24kHz

import { CompanionProfile, MemoryItem } from '@/types/companion';
import { storage } from '@/lib/storage';
import { buildSystemInstruction } from '@/lib/promptBuilder';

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

/**
 * Extrait le vrai message d'erreur Google API depuis les erreurs Speakeasy / @google/genai
 * (qui masquent parfois le tableau JSON SSE `[{ "error": { "message": "..." } }]` dans `err.body`).
 */
export function extractGeminiErrorMessage(err: any): { message: string; isAuthError: boolean } {
  let rawMessage = '';

  // 1. Inspecter err.body (cas typique des erreurs SSE 400 sur /v1/interactions)
  if (typeof err?.body === 'string' && err.body.trim()) {
    try {
      const parsed = JSON.parse(err.body);
      const first = Array.isArray(parsed) ? parsed[0] : parsed;
      const apiMsg = first?.error?.message || first?.message;
      const apiStatus = first?.error?.status || first?.status;
      if (apiMsg) {
        rawMessage = apiStatus ? `${apiMsg} (${apiStatus})` : apiMsg;
      }
    } catch {
      rawMessage = err.body.slice(0, 260);
    }
  }

  // 2. Inspecter err.error?.message ou err.data$?.error?.message
  if (!rawMessage) {
    rawMessage =
      err?.error?.message ||
      err?.data$?.error?.message ||
      err?.message ||
      String(err || 'Erreur inconnue');
  }

  // 3. Si rawMessage contient encore un JSON brut embarqué
  if (rawMessage.includes('"message"') && rawMessage.includes('{')) {
    try {
      const jsonMatch = rawMessage.match(/(\[?\s*\{[\s\S]*\}\s*\]?)/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1]);
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        if (first?.error?.message) {
          rawMessage = first.error.message;
        }
      }
    } catch {}
  }

  const isAuthError =
    /API_KEY_INVALID|API key not valid|invalid api key|PERMISSION_DENIED|UNAUTHENTICATED/i.test(
      rawMessage + ' ' + String(err?.body || '')
    );

  if (isAuthError) {
    return {
      message:
        'Clé API Gemini invalide ou expirée. Vérifie ta clé dans Paramètres ⚙️ → Clé & Modèle.',
      isAuthError: true,
    };
  }

  return { message: rawMessage, isAuthError: false };
}

/**
 * Nettoie et normalise l'historique conversationnel :
 * - Supprime les messages vides et les anciens messages d'erreur système
 * - Garantit que la séquence démarre toujours par un tour 'user'
 * - Fusionne les tours consécutifs du même rôle (exigence stricte de l'API Gemini)
 */
function normalizeChatHistory(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
): Array<{ role: 'user' | 'assistant'; content: string }> {
  const cleaned = messages
    .filter((m) => {
      const txt = (m.content || '').trim();
      if (!txt) return false;
      if (m.role === 'assistant' && txt.startsWith("Désolé, une erreur s'est produite")) {
        return false;
      }
      return true;
    })
    .slice(-16);

  // Garantir que l'historique commence par un message utilisateur
  while (cleaned.length > 0 && cleaned[0].role !== 'user') {
    cleaned.shift();
  }

  // Fusionner les messages consécutifs du même rôle pour respecter l'alternance stricte
  const alternating: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  for (const msg of cleaned) {
    const prev = alternating[alternating.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${msg.content.trim()}`;
    } else {
      alternating.push({ role: msg.role, content: msg.content.trim() });
    }
  }

  return alternating;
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
   * Envoie une conversation au modèle Gemini en streaming temps réel :
   * 1) Tente l'API moderne Interactions (v1, streaming SSE, store: false)
   * 2) Repli automatique transparent vers models.generateContentStream (v1beta) en cas d'incompatibilité 400
   * - Émission de texte mot à mot (onChunk)
   * - Découpage progressif par phrases complètes (onSentence) pour démarrer la voix dès la 1re phrase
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
    const systemInstruction = buildSystemInstruction(profile, memories, 'chat');

    const normalized = normalizeChatHistory(messages);
    if (normalized.length === 0) {
      throw new Error('Message vide : aucun texte à envoyer.');
    }

    const inputSteps: any[] = normalized.map((m, idx) => {
      const isLastUser = m.role === 'user' && idx === normalized.length - 1;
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

    const lastUserText = normalized[normalized.length - 1]?.content || '';
    const needsSearch =
      profile.webSearch !== false &&
      /(https?:\/\/|recherche|google|actualit|nouvelle|prix|date de sortie|qui est|qu'est-ce que|qu'est ce que|c'est quoi|meteo|météo|version|derni[eè]re minute|aujourd'hui|hier|2026)/i.test(
        lastUserText
      );

    const candidateModels = getModelCandidates(profile.responseQuality);
    const { GoogleGenAI, ThinkingLevel } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: key });

    let lastErrorMessage = '';

    // --- VOIE 1 : API Interactions (moderne, streaming SSE) ---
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
          // Pour un premier tour texte seul, une chaîne simple est encore plus légère et universelle
          const isSingleTextTurn = inputSteps.length === 1 && !imageBase64;
          const requestBody: any = {
            model,
            input: isSingleTextTurn ? normalized[0].content : inputSteps,
            system_instruction: systemInstruction,
            store: false,
            stream: true,
            automatic_continuation: false,
            ...(cfg.withThinking
              ? {
                  generation_config: {
                    thinking_level: thinkingLevel,
                  },
                }
              : {}),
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
          const parsed = extractGeminiErrorMessage(err);
          lastErrorMessage = parsed.message;
          console.warn(
            `[Gemini Chat Interactions] Échec ${model} (search=${cfg.withSearch}, thinking=${cfg.withThinking}):`,
            parsed.message
          );
          // Clé API invalide : inutile de tenter les autres modèles
          if (parsed.isAuthError) {
            throw new Error(parsed.message);
          }
        }
      }
    }

    // --- VOIE 2 : Repli automatique transparent vers models.generateContentStream (v1beta) ---
    const betaClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: 'v1beta' },
    });

    const contents = normalized.map((m, idx) => {
      const isLastUser = m.role === 'user' && idx === normalized.length - 1;
      const parts: any[] = [{ text: m.content }];
      if (isLastUser && imageBase64) {
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: imageBase64,
          },
        });
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    const fallbackModels = [...candidateModels, 'gemini-3.8-flash'];

    for (const model of fallbackModels) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const thinkingLevelStr = getThinkingLevelForModel(model, selectedLength);
      const thinkingEnum =
        thinkingLevelStr === 'minimal'
          ? ThinkingLevel.MINIMAL
          : thinkingLevelStr === 'medium'
          ? ThinkingLevel.MEDIUM
          : ThinkingLevel.LOW;

      for (const withThinking of [true, false]) {
        try {
          const stream = await betaClient.models.generateContentStream({
            model,
            contents,
            config: {
              systemInstruction,
              ...(signal ? { abortSignal: signal } : {}),
              ...(withThinking ? { thinkingConfig: { thinkingLevel: thinkingEnum } } : {}),
            },
          });

          let accumulatedText = '';
          let emittedCharOffset = 0;
          let firstTokenFired = false;

          for await (const chunk of stream) {
            if (signal?.aborted) break;
            const deltaText = chunk.text || '';
            if (deltaText) {
              if (!firstTokenFired) {
                firstTokenFired = true;
                onFirstToken?.(Math.round(performance.now() - startTime));
              }
              accumulatedText += deltaText;
              onChunk?.(accumulatedText);

              if (onSentence) {
                const pending = accumulatedText.slice(emittedCharOffset);
                const match = pending.match(/^([\s\S]*?[.!?…])(?:\s+|\n+)/);
                if (match && match[1].trim().length >= 18) {
                  const sentence = match[1].trim();
                  emittedCharOffset += match[0].length;
                  onSentence(sentence);
                }
              }
            }
            if (chunk.usageMetadata) {
              const pTokens = Number(chunk.usageMetadata.promptTokenCount) || 0;
              const cTokens = Number(chunk.usageMetadata.candidatesTokenCount) || 0;
              if (pTokens > 0 || cTokens > 0) {
                try {
                  storage.addTokens(pTokens, cTokens);
                } catch {}
              }
            }
          }

          if (accumulatedText.trim()) {
            const finalized = ensureCompleteSentence(accumulatedText);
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
          const parsed = extractGeminiErrorMessage(err);
          lastErrorMessage = parsed.message;
          console.warn(`[Gemini Chat Fallback] Échec ${model} (thinking=${withThinking}):`, parsed.message);
          if (parsed.isAuthError) {
            throw new Error(parsed.message);
          }
        }
      }
    }

    throw new Error(
      lastErrorMessage || "Impossible de joindre l'API Gemini après plusieurs tentatives."
    );
  },

  /**
   * Synthèse vocale en STREAMING PCM temps réel (audio/l16 24kHz mono) via Interactions API v1beta,
   * avec repli automatique vers generateContentStream audio si nécessaire.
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

    const { GoogleGenAI, Modality } = await import('@google/genai');
    const client = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: 'v1beta' },
    });

    const attempts: Array<{ model: string; voiceId: string; useStyle: boolean }> = [
      { model: 'gemini-3.8-flash-lite-tts', voiceId: resolvedVoiceId, useStyle: Boolean(effectiveStyle) },
      { model: 'gemini-3.8-flash-tts', voiceId: resolvedVoiceId, useStyle: Boolean(effectiveStyle) },
    ];

    if (isCustomVoice) {
      attempts.push({ model: 'gemini-3.8-flash-lite-tts', voiceId: 'Aoede', useStyle: false });
    }

    // 1) Voie principale : Interactions API v1beta streaming PCM audio/l16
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
            automatic_continuation: false,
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
        const parsed = extractGeminiErrorMessage(err);
        console.warn(`[Gemini TTS Stream] Échec ${attempt.model} (${attempt.voiceId}):`, parsed.message);
        if (parsed.isAuthError) {
          throw new Error(parsed.message);
        }
      }
    }

    // 2) Repli transparent : generateContentStream AUDIO (v1beta)
    for (const attempt of attempts) {
      if (signal?.aborted) return false;
      try {
        const isCustom =
          attempt.voiceId.startsWith('voice_') ||
          attempt.voiceId.startsWith('voicekey_') ||
          attempt.voiceId.startsWith('voices/');
        const voiceConfig: any = isCustom
          ? { voice: attempt.voiceId }
          : { prebuiltVoiceConfig: { voiceName: attempt.voiceId } };

        const stream = await client.models.generateContentStream({
          model: attempt.model,
          contents: [{ role: 'user', parts: [{ text: cleanText }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig },
            ...(signal ? { abortSignal: signal } : {}),
          },
        });

        let receivedAnyAudio = false;
        for await (const chunk of stream) {
          if (signal?.aborted) return receivedAnyAudio;
          const parts = chunk.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              receivedAnyAudio = true;
              const mime = part.inlineData.mimeType || '';
              const rateMatch = mime.match(/rate=(\d+)/);
              const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
              onAudioChunk(part.inlineData.data, rate);
            }
          }
        }

        if (receivedAnyAudio) {
          return true;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return false;
        const parsed = extractGeminiErrorMessage(err);
        console.warn(`[Gemini TTS Fallback] Échec ${attempt.model}:`, parsed.message);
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

  /**
   * Transcription audio universelle ultra-rapide via Gemini (repli universel pour PWA installée, Safari & navigateurs sans SpeechRecognition).
   */
  async transcribeAudio(
    apiKey: string,
    audioBase64: string,
    mimeType: string = 'audio/webm'
  ): Promise<string> {
    const key = (apiKey || '').trim();
    if (!key || !audioBase64) return '';

    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: 'v1beta' },
    });

    const models = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-2.5-flash'];
    for (const model of models) {
      try {
        const resp = await client.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: audioBase64,
                  },
                },
                {
                  text: "Transcris exactement en français ce qui est dit dans cet extrait audio. Réponds UNIQUEMENT par le texte transcrit brut, sans guillemets ni commentaire. Si l'audio est silencieux ou inaudible, réponds par une chaîne vide.",
                },
              ],
            },
          ],
        });
        const text = (resp.text || '').trim();
        if (text) return text;
        return '';
      } catch (err) {
        console.warn(`[Gemini Transcribe] Repli depuis ${model}:`, err);
      }
    }
    return '';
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
