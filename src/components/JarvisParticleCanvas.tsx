'use client';

import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { LiveConnectionState, geminiLiveManager } from '@/lib/geminiLiveClient';
import {
  ParticleMood,
  ParticleThemeId,
  ShapeId,
  generateShapePoints,
  generateEmojiPoints,
  generateTextPoints,
  resolveParticlePalette,
  sampleImageToParticleCloud,
} from '@/lib/particleShapes';

export interface JarvisParticleHandle {
  triggerShape: (shapeId: ShapeId, label?: string) => void;
  triggerEmoji: (emoji: string, label?: string) => void;
  triggerKeyword: (word: string) => void;
  triggerImageCloud: (imageSrc: string, label?: string) => Promise<void>;
}

interface JarvisParticleCanvasProps {
  callState: LiveConnectionState;
  mood: ParticleMood;
  theme?: ParticleThemeId;
  isMuted?: boolean;
  /** Si true (avatar 3D .GLB actif au premier plan), n'affiche que les anneaux HUD, l'aura cosmique et les symboles flottants. */
  auraOnly?: boolean;
  onActiveVisualChange?: (label: string | null) => void;
}

interface DecodedPortraitCloud {
  totalCount: number;
  portraitCount: number;
  auraCount: number;
  positions: Float32Array; // totalCount * 3
  colors: Float32Array;    // totalCount * 3 [0..1]
  params: Float32Array;    // totalCount * 4 (seed, region, brightness, sizeHint)
}

// Cache mémoire global pour un chargement 0 ms après la première ouverture
let cachedPortraitPromise: Promise<DecodedPortraitCloud | null> | null = null;

function resolvePortraitBinUrl(): string {
  if (typeof window === 'undefined') return '/nova-portrait.bin';
  if (window.location.pathname.startsWith('/nova-classic')) {
    return '/nova-classic/nova-portrait.bin';
  }
  return '/nova-portrait.bin';
}

function resolvePortraitOverlayUrl(): string {
  if (typeof window === 'undefined') return '/nova-face-holo.png';
  if (window.location.pathname.startsWith('/nova-classic')) {
    return '/nova-classic/nova-face-holo.png';
  }
  return '/nova-face-holo.png';
}

async function loadPortraitCloud(): Promise<DecodedPortraitCloud | null> {
  if (cachedPortraitPromise) return cachedPortraitPromise;

  cachedPortraitPromise = (async () => {
    try {
      const url = resolvePortraitBinUrl();
      let res = await fetch(url);
      if (!res.ok) {
        res = await fetch('./nova-portrait.bin');
      }
      if (!res.ok) return null;

      const buf = await res.arrayBuffer();
      if (buf.byteLength < 16) return null;

      const view = new DataView(buf);
      const m0 = view.getUint8(0);
      const m1 = view.getUint8(1);
      const m2 = view.getUint8(2);
      const m3 = view.getUint8(3);
      // Magic "NVP1"
      if (m0 !== 78 || m1 !== 86 || m2 !== 80 || m3 !== 49) return null;

      const totalCount = view.getUint32(4, true);
      const portraitCount = view.getUint32(8, true);
      const auraCount = view.getUint32(12, true);
      if (buf.byteLength < 16 + totalCount * 12) return null;

      const positions = new Float32Array(totalCount * 3);
      const colors = new Float32Array(totalCount * 3);
      const params = new Float32Array(totalCount * 4);

      let offset = 16;
      for (let i = 0; i < totalCount; i++) {
        const x = view.getInt16(offset, true) / 16000.0;
        const y = view.getInt16(offset + 2, true) / 16000.0;
        const z = view.getInt16(offset + 4, true) / 16000.0;
        const r = view.getUint8(offset + 6) / 255.0;
        const g = view.getUint8(offset + 7) / 255.0;
        const b = view.getUint8(offset + 8) / 255.0;
        const bright = view.getUint8(offset + 9) / 255.0;
        const region = view.getUint8(offset + 10);
        const sizeHint = (view.getUint8(offset + 11) / 255.0) * 1.5;
        offset += 12;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        colors[i * 3] = r;
        colors[i * 3 + 1] = g;
        colors[i * 3 + 2] = b;

        // Déterministe par index pour éviter toute dépendance au hasard au chargement
        const seed = ((i * 2654435761) >>> 0) / 4294967296;
        params[i * 4] = seed;
        params[i * 4 + 1] = region;
        params[i * 4 + 2] = bright;
        params[i * 4 + 3] = sizeHint;
      }

      return { totalCount, portraitCount, auraCount, positions, colors, params };
    } catch (err) {
      console.warn('[NovaHologram] Impossible de charger nova-portrait.bin:', err);
      return null;
    }
  })();

  return cachedPortraitPromise;
}

/**
 * Construit un sous-ensemble équilibré (portrait haute densité + aura HUD morphable) adapté à l'écran.
 * Sur desktop : tous les 45 000 points. Sur mobile : 26 000 points ultra-fluides à 60 fps.
 */
function slicePortraitBuffers(
  cloud: DecodedPortraitCloud,
  maxPortrait: number,
  maxAura: number
): {
  count: number;
  portraitCount: number;
  auraCount: number;
  basePos: Float32Array;
  baseColor: Float32Array;
  targetPos: Float32Array;
  params: Float32Array;
} {
  const pCount = Math.min(cloud.portraitCount, maxPortrait);
  const aCount = Math.min(cloud.auraCount, maxAura);
  const count = pCount + aCount;

  const basePos = new Float32Array(count * 3);
  const baseColor = new Float32Array(count * 3);
  const targetPos = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);

  // 1. Copier les points du portrait (déjà mélangés uniformément dans le fichier binaire)
  basePos.set(cloud.positions.subarray(0, pCount * 3), 0);
  baseColor.set(cloud.colors.subarray(0, pCount * 3), 0);
  targetPos.set(cloud.positions.subarray(0, pCount * 3), 0);
  params.set(cloud.params.subarray(0, pCount * 4), 0);

  // 2. Copier les points de l'aura / HUD (ce sont eux qui forment aussi les symboles holographiques)
  const auraSrcOffset = cloud.portraitCount;
  basePos.set(
    cloud.positions.subarray(auraSrcOffset * 3, (auraSrcOffset + aCount) * 3),
    pCount * 3
  );
  baseColor.set(
    cloud.colors.subarray(auraSrcOffset * 3, (auraSrcOffset + aCount) * 3),
    pCount * 3
  );
  targetPos.set(
    cloud.positions.subarray(auraSrcOffset * 3, (auraSrcOffset + aCount) * 3),
    pCount * 3
  );
  params.set(
    cloud.params.subarray(auraSrcOffset * 4, (auraSrcOffset + aCount) * 4),
    pCount * 4
  );

  return { count, portraitCount: pCount, auraCount: aCount, basePos, baseColor, targetPos, params };
}

/**
 * Repli sphère énergétique si le binaire n'est pas encore chargé (quelques millisecondes).
 */
function buildFallbackBuffers(count: number) {
  const basePos = new Float32Array(count * 3);
  const baseColor = new Float32Array(count * 3);
  const targetPos = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 0.45 + Math.random() * 0.45;
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);

    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;
    targetPos[i * 3] = x;
    targetPos[i * 3 + 1] = y;
    targetPos[i * 3 + 2] = z;

    baseColor[i * 3] = 0.25;
    baseColor[i * 3 + 1] = 0.72;
    baseColor[i * 3 + 2] = 1.0;

    params[i * 4] = Math.random();
    params[i * 4 + 1] = i < count * 0.7 ? 0 : 5;
    params[i * 4 + 2] = 0.7;
    params[i * 4 + 3] = 1.0;
  }

  return {
    count,
    portraitCount: Math.floor(count * 0.7),
    auraCount: count - Math.floor(count * 0.7),
    basePos,
    baseColor,
    targetPos,
    params,
  };
}

const VERTEX_SHADER_SRC = `
precision highp float;

attribute vec3 aBasePos;
attribute vec3 aBaseColor;
attribute vec3 aTargetPos;
attribute vec4 aParams; // x: seed [0..1], y: region (0 face, 1 eyes, 2 mouth, 3 hair, 4 neck/shoulders, 5 HUD/aura), z: brightness, w: sizeHint

uniform float uTime;
uniform float uAspect;
uniform float uDpr;
uniform float uMorph;          // [0..1] apparition d'un symbole holographique dans l'aura (Nova reste 100% intacte !)
uniform float uVoiceOut;       // [0..1] énergie voix IA (lip-sync + rayonnement)
uniform float uVoiceIn;        // [0..1] énergie voix utilisateur (attention + halo)
uniform float uBass;           // [0..1] graves FFT
uniform float uMid;            // [0..1] médiums FFT
uniform float uTreble;         // [0..1] aigus FFT
uniform float uThinking;       // [0..1] onde énergétique en réflexion
uniform float uBlink;          // [0..1] clignement naturel des paupières
uniform float uThemeMix;       // 0.28 en mode Auto/JARVIS (couleurs authentiques cyan+or), 0.78 sur thèmes personnalisés
uniform float uAuraOnly;       // 1.0 quand un vrai avatar 3D .GLB occupe le premier plan
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorCore;

varying vec3 vColor;
varying float vAlpha;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float seed = aParams.x;
  float region = aParams.y;
  float bright = aParams.z;
  float sizeHint = aParams.w;

  vec3 pos = aBasePos;
  float isAura = step(4.5, region);
  float isPortrait = 1.0 - isAura;

  // Quand un vrai avatar 3D .GLB est affiché devant, on masque le nuage portrait pour laisser une aura JARVIS pure
  if (uAuraOnly > 0.5 && isPortrait > 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    vAlpha = 0.0;
    return;
  }

  // --- 1. ANIMATION VIVANTE DU PORTRAIT DE NOVA (priorité absolue, toujours visible) ---
  if (isPortrait > 0.5) {
    // Respiration organique douce (épaules/cou montent légèrement plus)
    float breath = sin(uTime * 1.15) * 0.011;
    if (region > 3.5 && region < 4.5) {
      // Cou & épaules : respiration + légère vibration vocale sur les graves
      pos.y += breath * 1.65 + uBass * 0.008;
    } else {
      pos.y += breath * 0.65;
    }

    // CLIGNEMENT NATUREL DES YEUX (region == 1, ligne des yeux de face autour de y ≈ 0.197)
    if (region > 0.5 && region < 1.5) {
      float eyeMidY = 0.197;
      float dy = pos.y - eyeMidY;
      // Ferme doucement les paupières vers la ligne centrale lors du clignement
      pos.y = eyeMidY + dy * (1.0 - uBlink * 0.78);
      // Légère lueur attentive vers l'avant quand elle t'écoute
      pos.z += uVoiceIn * 0.015;
    }

    // LIP-SYNC & ARTICULATION VOCALE TEMPS RÉEL (region == 2, bouche de face autour de y ≈ -0.311)
    if (region > 1.5 && region < 2.5) {
      float mouthMidY = -0.311;
      float speakEnv = clamp(uVoiceOut * 0.85 + uMid * 0.55 + uBass * 0.35, 0.0, 1.0);
      // Modulation syllabique rapide
      float syllable = 0.68 + 0.32 * sin(uTime * 21.0 + seed * 3.14);
      float openAmt = speakEnv * syllable;
      if (pos.y < mouthMidY) {
        // Lèvre inférieure & menton descendent et avancent subtilement
        float lowerWeight = clamp((mouthMidY - pos.y) / 0.09, 0.25, 1.0);
        pos.y -= openAmt * 0.048 * lowerWeight;
        pos.z += openAmt * 0.018 * lowerWeight;
      } else {
        // Lèvre supérieure se soulève très légèrement
        pos.y += openAmt * 0.012;
      }
    }

    // CHEVEUX FLOTTANTS HOLOGRAPHIQUES (region == 3)
    if (region > 2.5 && region < 3.5) {
      float waveX = sin(uTime * 1.45 + pos.y * 4.8 + seed * 6.2831) * (0.012 + uTreble * 0.022 + uVoiceOut * 0.014);
      float waveY = cos(uTime * 1.15 + pos.x * 4.2 + seed * 5.0) * (0.008 + uMid * 0.012);
      pos.x += waveX;
      pos.y += waveY;
      pos.z += sin(uTime * 1.8 + seed * 6.28) * 0.014;
    }

    // MICRO-VIBRATION HOLOGRAPHIQUE ORGANIQUE SUR LE VISAGE & CIRCUITS
    float holoShimmer = sin(uTime * 2.4 + pos.y * 9.0 + seed * 12.0) * (0.0022 + uVoiceOut * 0.0045 + uThinking * 0.004);
    pos.x += holoShimmer;
    pos.z += cos(uTime * 1.9 + pos.x * 7.0 + seed * 9.0) * (0.003 + uBass * 0.008);

    // Rotation douce 3D de la tête (parallaxe vivante, regard tourné vers l'utilisateur)
    float headYaw = sin(uTime * 0.42) * 0.12 + uVoiceIn * 0.03 * sin(uTime * 1.2);
    float headPitch = cos(uTime * 0.31) * 0.045 - uVoiceIn * 0.025;
    // Pivoter autour du centre du buste/visage (y ≈ 0.05)
    pos.y -= 0.05;
    pos.xz = rot2(headYaw) * pos.xz;
    pos.yz = rot2(headPitch) * pos.yz;
    pos.y += 0.05;

    // Légère mise en avant quand elle parle ou t'écoute
    pos.z += uVoiceOut * 0.045 + uVoiceIn * 0.025;
  } else {
    // --- 2. ANNEAUX HUD JARVIS & POUSSIÈRE HOLOGRAPHIQUE (region == 5) ---
    // Rotation orbitale douce autour du portrait + pulsation audio
    float hudAngle = uTime * (0.075 + uThinking * 0.28) * (seed > 0.5 ? 1.0 : -0.75);
    pos.xy = rot2(hudAngle) * pos.xy;
    float rDist = length(pos.xy) + 0.001;
    vec2 rDir = pos.xy / rDist;
    float eqPulse = sin(rDist * 10.0 - uTime * 5.0) * (uBass * 0.04 + uVoiceOut * 0.03);
    pos.xy += rDir * eqPulse;

    // --- 3. SYMBOLES SUBREPTICES GLISSÉS DE TEMPS EN TEMPS (sans jamais effacer Nova !) ---
    if (uMorph > 0.001) {
      vec3 sym = aTargetPos;
      // Légère oscillation 3D du symbole holographique
      sym.xz = rot2(sin(uTime * 1.1) * 0.24) * sym.xz;

      // Placement intelligent : à droite de Nova sur écran large (style HUD Iron Man),
      // ou flottant élégamment dans le halo supérieur droit sur smartphone portrait
      if (uAspect >= 1.15) {
        sym *= (0.40 + uBass * 0.03);
        sym.x += 0.96;
        sym.y += 0.14 + sin(uTime * 1.5) * 0.025;
        sym.z += 0.22;
      } else {
        sym *= (0.31 + uBass * 0.025);
        sym.x += 0.28;
        sym.y += 0.72 + sin(uTime * 1.5) * 0.02;
        sym.z += 0.22;
      }

      float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
      pos = mix(pos, sym, m);
    }
  }

  // --- 4. PROJECTION PERSPECTIVE 3D ---
  float cameraZ = 2.78;
  float zDepth = cameraZ - pos.z;
  float perspective = 1.84 / max(0.7, zDepth);

  vec2 projected = vec2(pos.x, pos.y - 0.035) * perspective;
  if (uAspect > 1.0) {
    projected.x /= uAspect;
  } else {
    // Sur mobile portrait, garder le portrait bien cadré en largeur
    projected.y *= uAspect * 1.12;
    projected.x *= 1.12;
  }

  gl_Position = vec4(projected, clamp(pos.z * 0.15, -0.95, 0.95), 1.0);

  // --- 5. COULEURS AUTHENTIQUES CYAN + OR DU PORTRAIT + THÈMES & ONDE ÉNERGÉTIQUE ---
  float lum = dot(aBaseColor, vec3(0.299, 0.587, 0.114));
  // Détection des circuits dorés authentiques du portrait
  float goldAccent = clamp((aBaseColor.r - aBaseColor.b) * 2.5, 0.0, 1.0);

  // Onde d'énergie qui parcourt ses circuits quand elle parle ou réfléchit
  float scanWave = exp(-pow(fract(pos.y * 0.45 - uTime * (0.28 + uThinking * 0.55)) - 0.5, 2.0) * 24.0);
  float energyBoost = scanWave * (0.26 + uVoiceOut * 0.48 + uThinking * 0.55);

  vec3 themeTint = mix(uColorPrimary, uColorSecondary, clamp(pos.y * 0.5 + 0.5 + goldAccent * 0.5, 0.0, 1.0));
  vec3 themedColor = mix(themeTint * (0.55 + lum * 1.55), uColorCore, clamp(lum * 0.72 + goldAccent * 0.4, 0.0, 1.0));

  // En mode Auto/JARVIS : 76 % couleurs fidèles cyan+or du portrait + 24 % humeur ; sur un thème custom : 78 % thème
  vec3 finalRgb = mix(aBaseColor * 1.62, themedColor, uThemeMix);

  // Sublimer les yeux, les lèvres en parole, et les circuits dorés
  if (region > 0.5 && region < 1.5) {
    finalRgb = mix(finalRgb, uColorCore, 0.32 + uVoiceIn * 0.25);
  } else if (region > 1.5 && region < 2.5) {
    finalRgb += uColorCore * (0.12 + uVoiceOut * 0.28);
  }
  if (isAura > 0.5 && uMorph > 0.05) {
    // Le symbole holographique brille intensément dans la teinte du thème actif
    finalRgb = mix(finalRgb, mix(uColorPrimary, uColorCore, 0.58), uMorph * 0.90);
  }

  vColor = finalRgb + uColorCore * (energyBoost * 0.40);

  // Scintillement organique délicat sur le visage (pour laisser le portrait net briller) + éclat fort sur l'aura HUD & symboles
  float twinkle = 0.86 + 0.14 * sin(uTime * (2.0 + seed * 3.8) + seed * 35.0);
  float baseAlpha = isPortrait > 0.5
    ? (0.12 + bright * 0.24 + energyBoost * 0.20 + uVoiceOut * 0.10)
    : (0.28 + bright * 0.46 + uMorph * 0.58);

  // Légère atténuation des yeux pendant le pic du clignement
  if (region > 0.5 && region < 1.5) {
    baseAlpha *= (1.0 - uBlink * 0.35);
  }

  vAlpha = clamp(baseAlpha * twinkle, 0.08, 1.0);

  // Taille des points fine et lumineuse pour allier définition photographique et éclat holographique
  float basePx = isPortrait > 0.5
    ? ((region > 0.5 && region < 2.5 ? 3.15 : 3.55) * sizeHint)
    : ((3.1 + uMorph * 1.55) * sizeHint);
  basePx *= (1.0 + uBass * 0.14 + energyBoost * 0.16);
  gl_PointSize = clamp(basePx * perspective * 0.76 * uDpr, 1.8 * uDpr, 11.0 * uDpr);
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);
  if (d2 > 0.25) discard;

  // Point holographique fin au cœur net + léger halo lumineux (additif pur ONE, ONE)
  float coreGlow = exp(-d2 * 28.0);
  float haloGlow = exp(-d2 * 7.5) * 0.38;
  float intensity = (coreGlow * 0.78 + haloGlow) * vAlpha;

  vec3 finalColor = vColor + vec3(coreGlow * 0.22);
  gl_FragColor = vec4(finalColor * intensity, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[NovaHologram] Erreur compilation shader:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const JarvisParticleCanvas = forwardRef<JarvisParticleHandle, JarvisParticleCanvasProps>(
  function JarvisParticleCanvas(
    { callState, mood, theme = 'auto', isMuted = false, auraOnly = false, onActiveVisualChange },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const portraitLayerRef = useRef<HTMLImageElement | null>(null);
    const callStateRef = useRef<LiveConnectionState>(callState);
    const moodRef = useRef<ParticleMood>(mood);
    const themeRef = useRef<ParticleThemeId>(theme);
    const isMutedRef = useRef<boolean>(isMuted);
    const auraOnlyRef = useRef<boolean>(auraOnly);
    const onVisualChangeRef = useRef(onActiveVisualChange);

    // État mutable du moteur GPU/2D (aucun re-render React pendant l'animation 60fps)
    const engineRef = useRef<{
      totalCount: number;
      portraitCount: number;
      auraCount: number;
      auraTargets: Float32Array;
      uploadAuraTargets: ((auraPts: Float32Array) => void) | null;
      morphStartAt: number;
      morphDurationMs: number;
      activeLabel: string | null;
    }>({
      totalCount: 0,
      portraitCount: 0,
      auraCount: 0,
      auraTargets: new Float32Array(0),
      uploadAuraTargets: null,
      morphStartAt: -999999,
      morphDurationMs: 4200,
      activeLabel: null,
    });

    useEffect(() => {
      callStateRef.current = callState;
    }, [callState]);

    useEffect(() => {
      moodRef.current = mood;
    }, [mood]);

    useEffect(() => {
      themeRef.current = theme;
    }, [theme]);

    useEffect(() => {
      isMutedRef.current = isMuted;
    }, [isMuted]);

    useEffect(() => {
      auraOnlyRef.current = auraOnly;
    }, [auraOnly]);

    useEffect(() => {
      onVisualChangeRef.current = onActiveVisualChange;
    }, [onActiveVisualChange]);

    useImperativeHandle(
      ref,
      () => ({
        triggerShape(shapeId: ShapeId, label?: string) {
          const eng = engineRef.current;
          if (eng.auraCount <= 0) return;
          const pts = generateShapePoints(shapeId, eng.auraCount);
          eng.auraTargets = pts;
          eng.uploadAuraTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4300;
          eng.activeLabel = label || shapeId;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerEmoji(emoji: string, label?: string) {
          const eng = engineRef.current;
          if (eng.auraCount <= 0 || !emoji) return;
          const pts = generateEmojiPoints(emoji, eng.auraCount);
          eng.auraTargets = pts;
          eng.uploadAuraTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4500;
          eng.activeLabel = label || emoji;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerKeyword(word: string) {
          const eng = engineRef.current;
          const clean = (word || '').trim();
          if (eng.auraCount <= 0 || !clean) return;
          const pts = generateTextPoints(clean, eng.auraCount);
          eng.auraTargets = pts;
          eng.uploadAuraTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4300;
          eng.activeLabel = `« ${clean} »`;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        async triggerImageCloud(imageSrc: string, label?: string) {
          const eng = engineRef.current;
          if (eng.auraCount <= 0) return;
          const pts = await sampleImageToParticleCloud(imageSrc, eng.auraCount);
          if (!pts) return;
          eng.auraTargets = pts;
          eng.uploadAuraTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 5200;
          eng.activeLabel = label || 'Hologramme';
          onVisualChangeRef.current?.(eng.activeLabel);
        },
      }),
      []
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      let rafId = 0;
      let disposed = false;
      let cleanupRenderer: (() => void) | null = null;

      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const maxPortrait = isMobile ? 20000 : 38000;
      const maxAura = isMobile ? 5500 : 7000;

      const initWithBuffers = (data: {
        count: number;
        portraitCount: number;
        auraCount: number;
        basePos: Float32Array;
        baseColor: Float32Array;
        targetPos: Float32Array;
        params: Float32Array;
      }) => {
        if (disposed) return;

        engineRef.current.totalCount = data.count;
        engineRef.current.portraitCount = data.portraitCount;
        engineRef.current.auraCount = data.auraCount;

        const gl = canvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });

        const initialPalette = resolveParticlePalette(themeRef.current, moodRef.current);
        const smooth = {
          voiceOut: 0,
          voiceIn: 0,
          bass: 0,
          mid: 0,
          treble: 0,
          thinking: 0,
          themeMix: themeRef.current === 'auto' || themeRef.current === 'jarvis' ? 0.28 : 0.78,
          primary: [...initialPalette.primary] as [number, number, number],
          secondary: [...initialPalette.secondary] as [number, number, number],
          core: [...initialPalette.core] as [number, number, number],
        };

        // Clignement naturel des yeux (toutes les ~3.8 à 5.2 secondes)
        let nextBlinkAt = performance.now() + 2600;
        const computeBlink = (nowMs: number): number => {
          const dtBlink = nowMs - nextBlinkAt;
          if (dtBlink < 0) return 0;
          const duration = 175;
          if (dtBlink > duration) {
            nextBlinkAt = nowMs + 3400 + Math.random() * 2400;
            return 0;
          }
          // Courbe douce fermeture -> ouverture
          return Math.sin((dtBlink / duration) * Math.PI);
        };

        const computeMorphEnvelope = (nowMs: number): number => {
          const eng = engineRef.current;
          const elapsed = nowMs - eng.morphStartAt;
          if (elapsed < 0 || elapsed >= eng.morphDurationMs) {
            if (eng.activeLabel !== null) {
              eng.activeLabel = null;
              onVisualChangeRef.current?.(null);
            }
            return 0;
          }
          const riseMs = 800;
          const fallMs = 1150;
          const holdEnd = eng.morphDurationMs - fallMs;
          if (elapsed < riseMs) return elapsed / riseMs;
          if (elapsed < holdEnd) return 1.0;
          return Math.max(0, 1 - (elapsed - holdEnd) / fallMs);
        };

        const stepAudioAndMood = (dt: number) => {
          const metrics = geminiLiveManager.getLiveAudioMetrics();
          const state = callStateRef.current;

          const targetVoiceOut =
            state === 'speaking' ? Math.max(metrics.output.level, 0.26) : metrics.output.level;
          const targetVoiceIn = isMutedRef.current ? 0 : metrics.input.level;
          const targetBass = Math.max(
            metrics.output.bass,
            isMutedRef.current ? 0 : metrics.input.bass * 0.65
          );
          const targetMid = Math.max(
            metrics.output.mid,
            isMutedRef.current ? 0 : metrics.input.mid * 0.65
          );
          const targetTreble = Math.max(
            metrics.output.treble,
            isMutedRef.current ? 0 : metrics.input.treble * 0.6
          );
          const targetThinking =
            state === 'thinking' || state === 'connecting' || state === 'reconnecting' ? 1.0 : 0.0;

          const attack = Math.min(1, dt * 15.0);
          const release = Math.min(1, dt * 6.0);

          smooth.voiceOut +=
            (targetVoiceOut - smooth.voiceOut) * (targetVoiceOut > smooth.voiceOut ? attack : release);
          smooth.voiceIn +=
            (targetVoiceIn - smooth.voiceIn) * (targetVoiceIn > smooth.voiceIn ? attack : release);
          smooth.bass += (targetBass - smooth.bass) * (targetBass > smooth.bass ? attack : release);
          smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? attack : release);
          smooth.treble +=
            (targetTreble - smooth.treble) * (targetTreble > smooth.treble ? attack : release);
          smooth.thinking += (targetThinking - smooth.thinking) * Math.min(1, dt * 3.5);

          const isAuthentic =
            themeRef.current === 'jarvis' ||
            (themeRef.current === 'auto' && moodRef.current === 'jarvis');
          const targetThemeMix = isAuthentic
            ? 0.24
            : themeRef.current === 'auto'
            ? 0.56
            : 0.78;
          smooth.themeMix += (targetThemeMix - smooth.themeMix) * Math.min(1, dt * 2.4);

          const pal = resolveParticlePalette(themeRef.current, moodRef.current);
          const colorRate = Math.min(1, dt * 2.2);
          for (let c = 0; c < 3; c++) {
            smooth.primary[c] += (pal.primary[c] - smooth.primary[c]) * colorRate;
            smooth.secondary[c] += (pal.secondary[c] - smooth.secondary[c]) * colorRate;
            smooth.core[c] += (pal.core[c] - smooth.core[c]) * colorRate;
          }
        };

        // === MODE 1 : WEBGL GLSL HAUTE DENSITÉ (45 000 POINTS) ===
        if (gl) {
          const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
          const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
          const program = vs && fs ? gl.createProgram() : null;

          if (vs && fs && program) {
            gl.attachShader(program, vs);
            gl.attachShader(program, fs);
            gl.linkProgram(program);

            if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
              gl.useProgram(program);

              const baseBuf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, baseBuf);
              gl.bufferData(gl.ARRAY_BUFFER, data.basePos, gl.STATIC_DRAW);
              const locBase = gl.getAttribLocation(program, 'aBasePos');
              gl.enableVertexAttribArray(locBase);
              gl.vertexAttribPointer(locBase, 3, gl.FLOAT, false, 0, 0);

              const colorBuf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, colorBuf);
              gl.bufferData(gl.ARRAY_BUFFER, data.baseColor, gl.STATIC_DRAW);
              const locColor = gl.getAttribLocation(program, 'aBaseColor');
              gl.enableVertexAttribArray(locColor);
              gl.vertexAttribPointer(locColor, 3, gl.FLOAT, false, 0, 0);

              const targetBuf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
              gl.bufferData(gl.ARRAY_BUFFER, data.targetPos, gl.DYNAMIC_DRAW);
              const locTarget = gl.getAttribLocation(program, 'aTargetPos');
              gl.enableVertexAttribArray(locTarget);
              gl.vertexAttribPointer(locTarget, 3, gl.FLOAT, false, 0, 0);

              const paramBuf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, paramBuf);
              gl.bufferData(gl.ARRAY_BUFFER, data.params, gl.STATIC_DRAW);
              const locParams = gl.getAttribLocation(program, 'aParams');
              gl.enableVertexAttribArray(locParams);
              gl.vertexAttribPointer(locParams, 4, gl.FLOAT, false, 0, 0);

              // Seule la tranche auraCount (à partir de portraitCount) est mise à jour pour les symboles !
              engineRef.current.uploadAuraTargets = (auraPts: Float32Array) => {
                if (disposed) return;
                gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
                gl.bufferSubData(gl.ARRAY_BUFFER, data.portraitCount * 3 * 4, auraPts);
              };

              const uTime = gl.getUniformLocation(program, 'uTime');
              const uAspect = gl.getUniformLocation(program, 'uAspect');
              const uDpr = gl.getUniformLocation(program, 'uDpr');
              const uMorph = gl.getUniformLocation(program, 'uMorph');
              const uVoiceOut = gl.getUniformLocation(program, 'uVoiceOut');
              const uVoiceIn = gl.getUniformLocation(program, 'uVoiceIn');
              const uBass = gl.getUniformLocation(program, 'uBass');
              const uMid = gl.getUniformLocation(program, 'uMid');
              const uTreble = gl.getUniformLocation(program, 'uTreble');
              const uThinking = gl.getUniformLocation(program, 'uThinking');
              const uBlink = gl.getUniformLocation(program, 'uBlink');
              const uThemeMix = gl.getUniformLocation(program, 'uThemeMix');
              const uAuraOnly = gl.getUniformLocation(program, 'uAuraOnly');
              const uColorPrimary = gl.getUniformLocation(program, 'uColorPrimary');
              const uColorSecondary = gl.getUniformLocation(program, 'uColorSecondary');
              const uColorCore = gl.getUniformLocation(program, 'uColorCore');

              gl.enable(gl.BLEND);
              gl.blendFunc(gl.ONE, gl.ONE);
              gl.clearColor(0.0, 0.0, 0.0, 1.0);

              const handleResize = () => {
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
                const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
                if (canvas.width !== w || canvas.height !== h) {
                  canvas.width = w;
                  canvas.height = h;
                }
                gl.viewport(0, 0, canvas.width, canvas.height);
              };

              handleResize();
              window.addEventListener('resize', handleResize);

              let lastTime = performance.now();
              const startTime = lastTime;

              const render = (now: number) => {
                if (disposed) return;
                const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
                lastTime = now;

                handleResize();
                stepAudioAndMood(dt);

                const tSec = (now - startTime) / 1000;
                const morphVal = computeMorphEnvelope(now);
                const blinkVal = computeBlink(now);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const aspect = canvas.width / Math.max(1, canvas.height);

                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.uniform1f(uTime, tSec);
                gl.uniform1f(uAspect, aspect);
                gl.uniform1f(uDpr, dpr);
                gl.uniform1f(uMorph, morphVal);
                gl.uniform1f(uVoiceOut, smooth.voiceOut);
                gl.uniform1f(uVoiceIn, smooth.voiceIn);
                gl.uniform1f(uBass, smooth.bass);
                gl.uniform1f(uMid, smooth.mid);
                gl.uniform1f(uTreble, smooth.treble);
                gl.uniform1f(uThinking, smooth.thinking);
                gl.uniform1f(uBlink, blinkVal);
                gl.uniform1f(uThemeMix, smooth.themeMix);
                gl.uniform1f(uAuraOnly, auraOnlyRef.current ? 1.0 : 0.0);
                gl.uniform3fv(uColorPrimary, smooth.primary);
                gl.uniform3fv(uColorSecondary, smooth.secondary);
                gl.uniform3fv(uColorCore, smooth.core);

                gl.drawArrays(gl.POINTS, 0, data.count);

                // Animer subtilement le calque portrait semi-opaque (respiration + éclat vocal, 0 re-render)
                const pImg = portraitLayerRef.current;
                if (pImg && !auraOnlyRef.current) {
                  const breathScale = 1.0 + Math.sin(tSec * 1.15) * 0.008 + smooth.voiceOut * 0.022;
                  const driftX = Math.sin(tSec * 0.42) * 3.5;
                  const driftY = Math.cos(tSec * 0.31) * 2.0 + Math.sin(tSec * 1.15) * 2.5;
                  const glowBright = 0.94 + smooth.voiceOut * 0.20 + smooth.voiceIn * 0.08;
                  pImg.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${breathScale.toFixed(4)})`;
                  pImg.style.filter = `brightness(${glowBright.toFixed(3)}) contrast(1.06) saturate(0.92)`;
                }

                rafId = requestAnimationFrame(render);
              };

              rafId = requestAnimationFrame(render);

              cleanupRenderer = () => {
                cancelAnimationFrame(rafId);
                window.removeEventListener('resize', handleResize);
                engineRef.current.uploadAuraTargets = null;
                try {
                  gl.deleteBuffer(baseBuf);
                  gl.deleteBuffer(colorBuf);
                  gl.deleteBuffer(targetBuf);
                  gl.deleteBuffer(paramBuf);
                  gl.deleteProgram(program);
                  gl.deleteShader(vs);
                  gl.deleteShader(fs);
                } catch {}
              };
              return;
            }
          }
        }

        // === MODE 2 : REPLI CANVAS 2D SI WEBGL INDISPONIBLE ===
        const ctx2d = canvas.getContext('2d');
        if (!ctx2d) return;

        const stride = Math.max(1, Math.floor(data.portraitCount / 4500));
        const handleResize2d = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
          canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        };
        handleResize2d();
        window.addEventListener('resize', handleResize2d);

        let lastTime = performance.now();
        const startTime = lastTime;

        const render2d = (now: number) => {
          if (disposed) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          stepAudioAndMood(dt);
          const t = (now - startTime) / 1000;
          const w = canvas.width;
          const h = canvas.height;
          const cx = w / 2;
          const cy = h / 2;
          const scale = Math.min(w, h) * 0.42;

          ctx2d.globalCompositeOperation = 'source-over';
          ctx2d.fillStyle = '#000000';
          ctx2d.fillRect(0, 0, w, h);
          ctx2d.globalCompositeOperation = 'lighter';

          const yaw = Math.sin(t * 0.42) * 0.1;
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);

          for (let i = 0; i < data.portraitCount; i += stride) {
            const i3 = i * 3;
            const x0 = data.basePos[i3];
            const y0 = data.basePos[i3 + 1];
            const z0 = data.basePos[i3 + 2];

            const rx = x0 * cosY - z0 * sinY;
            const rz = x0 * sinY + z0 * cosY;
            const persp = 2.5 / Math.max(0.8, 2.7 - rz);
            const sx = cx + rx * scale * persp;
            const sy = cy - y0 * scale * persp;

            const rC = Math.round(data.baseColor[i3] * 255);
            const gC = Math.round(data.baseColor[i3 + 1] * 255);
            const bC = Math.round(data.baseColor[i3 + 2] * 255);

            ctx2d.fillStyle = `rgba(${rC},${gC},${bC},0.55)`;
            ctx2d.fillRect(sx, sy, 1.8, 1.8);
          }

          rafId = requestAnimationFrame(render2d);
        };

        rafId = requestAnimationFrame(render2d);
        cleanupRenderer = () => {
          cancelAnimationFrame(rafId);
          window.removeEventListener('resize', handleResize2d);
        };
      };

      // Charger le nuage 3D haute densité (45 000 points) du portrait de Nova
      loadPortraitCloud().then((cloud) => {
        if (disposed) return;
        if (cloud) {
          initWithBuffers(slicePortraitBuffers(cloud, maxPortrait, maxAura));
        } else {
          initWithBuffers(buildFallbackBuffers(isMobile ? 4000 : 6500));
        }
      });

      return () => {
        disposed = true;
        cleanupRenderer?.();
      };
    }, []);

    const activePalette = resolveParticlePalette(theme, mood);
    const portraitSrc = resolvePortraitOverlayUrl();

    return (
      <div className="absolute inset-0 bg-black overflow-hidden pointer-events-none select-none">
        {/* Calque portrait détouré semi-opaque (visage parfaitement net et reconnaissable sous les 45 000 particules) */}
        {!auraOnly && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <img
              ref={portraitLayerRef}
              src={portraitSrc}
              alt=""
              aria-hidden="true"
              className="w-[70vmin] h-[70vmin] max-w-[540px] max-h-[540px] object-contain opacity-[0.74] transition-opacity duration-500 will-change-transform translate-y-[2%]"
            />
          </div>
        )}

        {/* Surcouche WebGL 45 000 particules lumineuses en mode Screen (noir = transparent, particules + HUD + symboles brillent par-dessus) */}
        <canvas
          ref={canvasRef}
          className="relative z-[1] w-full h-full block mix-blend-screen"
          aria-hidden="true"
        />

        {/* Halo atmosphérique additif subtil autour du portrait */}
        <div
          className="absolute inset-0 z-[2] transition-all duration-700 mix-blend-screen pointer-events-none opacity-75"
          style={{
            background:
              activePalette.glowCss ||
              'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(36, 142, 255, 0.24) 0%, rgba(62, 88, 250, 0.11) 44%, rgba(0, 0, 0, 0) 74%)',
          }}
        />
      </div>
    );
  }
);
