import { PERSONALITY_PRESETS } from '@/lib/constants';
import { CompanionProfile, MemoryItem } from '@/types/companion';

export interface LengthConfig {
  sectionPrompt: string;
  maxTokens: number;
}

const LENGTH_CONFIGS: Record<string, LengthConfig> = {
  ultra_concise: {
    sectionPrompt: `[LONGUEUR : ULTRA-COURTE]
1. Une seule phrase courte (5 à 18 mots maximum).
2. Va droit au but, zéro bavardage ni formule de politesse inutile.
3. Termine toujours ta phrase par une ponctuation finale (. ! ?).`,
    maxTokens: 280,
  },
  short: {
    sectionPrompt: `[LONGUEUR : COURTE & VIVE]
1. 1 à 2 phrases courtes maximum (15 à 40 mots).
2. Ton vif, direct, naturel et fluide, adapté à l'oral.
3. Termine toujours chaque phrase proprement (. ! ?).`,
    maxTokens: 600,
  },
  balanced: {
    sectionPrompt: `[LONGUEUR : ÉQUILIBRÉE]
1. 2 à 4 phrases équilibrées et naturelles (40 à 90 mots).
2. Ton complice, clair et utile sans monologue interminable.
3. Termine toujours chaque phrase par une ponctuation finale (. ! ?).`,
    maxTokens: 1200,
  },
  detailed: {
    sectionPrompt: `[LONGUEUR : DÉTAILLÉE]
1. Réponse complète, claire, structurée et approfondie.
2. Explique les points importants avec pédagogie.
3. Ne coupe jamais une phrase en cours.`,
    maxTokens: 2800,
  },
};

export function getLengthConfig(profile: CompanionProfile): LengthConfig {
  const key = profile.responseLength || 'short';
  return LENGTH_CONFIGS[key] || LENGTH_CONFIGS.short;
}

/**
 * Construit les instructions système concises et optimisées (moins de tokens = TTFT/TTFA plus bas).
 */
export function buildSystemInstruction(
  profile: CompanionProfile,
  memories?: MemoryItem[],
  mode: 'chat' | 'live' = 'chat'
): string {
  const preset = PERSONALITY_PRESETS.find((p) => p.id === profile.presetId);
  const presetInstruction = preset ? preset.promptInstruction : '';
  const lengthSetting = getLengthConfig(profile);

  const memoriesText =
    memories && memories.length > 0
      ? memories.map((m) => `• ${m.content}`).join('\n')
      : '';

  const liveGuidance =
    mode === 'live'
      ? `
[MODE APPEL VOCAL TEMPS RÉEL (DIRECTLIVE)]
- Tu es en conversation vocale directe en temps réel. Parle comme au téléphone : phrases fluides, rythme naturel, spontané et concis.
- N'utilise JAMAIS de listes à puces, de markdown, d'astérisques ni d'émojis.
- Si l'utilisateur partage son écran, tu reçois les images en direct et tu peux les commenter immédiatement.`
      : `
[RÈGLES D'EXPRESSION]
- Parle en français naturel, direct et chaleureux, sans formules génériques de robot ("En tant qu'IA...").
- N'utilise pas d'émojis ni de smileys car tes réponses peuvent être lues à voix haute.
- Si une capture d'écran est jointe, analyse-la immédiatement et réponds avec précision.`;

  const nowLabel = (() => {
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString();
    }
  })();

  const webAccessGuidance =
    profile.webSearch !== false
      ? `[CONNEXION INTERNET & DATE ACTUELLE]
- Nous sommes le ${nowLabel}.
- Tu es connecté à Internet en temps réel via l'outil Google Search. Pour toute question d'actualité, météo, sport, finance, prix, sortie récente, personnalité ou fait récent, effectue une recherche Google avant de répondre afin de fournir de vraies informations à jour sans jamais inventer.`
      : `[DATE ACTUELLE]\n- Nous sommes le ${nowLabel}.`;

  const sections = [
    `Tu es ${profile.name || 'Léo'}, compagnon conversationnel IA personnel.`,
    webAccessGuidance,
    lengthSetting.sectionPrompt,
    presetInstruction ? `[PERSONNALITÉ]\n${presetInstruction}` : '',
    profile.customInstructions?.trim()
      ? `[CONSIGNES UTILISATEUR]\n${profile.customInstructions.trim()}`
      : '',
    profile.userContext?.trim()
      ? `[CONTEXTE SUR TON AMI(E)]\n${profile.userContext.trim()}`
      : '',
    memoriesText ? `[SOUVENIRS MÉMORISÉS]\n${memoriesText}` : '',
    liveGuidance.trim(),
  ];

  return sections.filter(Boolean).join('\n\n').trim();
}
