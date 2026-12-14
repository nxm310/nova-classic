export type VoiceProvider = 'gemini';

export type PersonalityPresetId =
  | 'robot_feminin'
  | 'bienveillant'
  | 'complice'
  | 'coach'
  | 'philosophe'
  | 'personnalise';

export interface PersonalityPreset {
  id: PersonalityPresetId;
  name: string;
  emoji: string;
  description: string;
  promptInstruction: string;
}

export type ResponseLength = 'ultra_concise' | 'short' | 'balanced' | 'detailed';

// Modèles actuels (v2.0) + alias legacy conservés pour compatibilité des profils localStorage existants
export type ResponseQuality =
  | '4-hydrogen'
  | '3.5-flash-lite'
  | '4-neon'
  | '3.8-flash-tts'
  | '3.8-live'
  | '3.8-flash'
  | 'high'
  | 'fast';

export interface CompanionProfile {
  name: string;
  avatar: string; // Emoji ou identifiant d'avatar
  presetId: PersonalityPresetId;
  customInstructions: string;
  userContext: string; // Ce que l'ami sait de toi
  voiceProvider: VoiceProvider;
  geminiVoice: string; // 'Aoede' | 'Charon' | 'Kore' | 'Fenrir' | 'Puck' ou voix préconstruite Gemini
  customGeminiVoice?: string; // Nom ou ID exact de la voix créée dans Google AI Studio
  speechRate?: number; // Déprécié (vitesse native 1.0x désormais utilisée)
  autoPlayVoice: boolean;
  robotEffect?: boolean; // Effet robotique facultatif
  antiEcho?: boolean; // Mode anti-écho (pause micro pendant la parole sur haut-parleur)
  pitch?: string; // Déprécié
  webSearch?: boolean; // Recherche Google en temps réel (Grounding)
  responseLength?: ResponseLength;
  responseQuality?: ResponseQuality;
}

export interface MemoryItem {
  id: string;
  content: string;
  timestamp: number;
}

export interface AttachedDocumentMeta {
  name: string;
  size: number;
  type: 'pdf' | 'epub' | 'text';
  pageCount?: number;
  charCount: number;
}

export interface MessageLatency {
  ttftMs?: number; // Time to First Text Token (Chat)
  ttfaMs?: number; // Time to First Audio (Live ou Chat vocal streamé)
  mode?: 'live' | 'chat';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  audioUrl?: string;
  attachedDocument?: AttachedDocumentMeta;
  latency?: MessageLatency;
}

export interface ChatApiRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile: CompanionProfile;
  apiKey?: string;
  memories?: MemoryItem[];
}
