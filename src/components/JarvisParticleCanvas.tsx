'use client';

import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { LiveConnectionState, geminiLiveManager } from '@/lib/geminiLiveClient';
import {
  ParticleMood,
  ParticleThemeId,
  ShapeId,
  generateShapePoints,
  generateEmojiCloud,
  generateTextPoints,
  resolveParticlePalette,
  sampleImageToParticleCloud,
} from '@/lib/particleShapes';
import {
  ParticleObjectEntry,
  generateSvgPathPoints,
} from '@/lib/particleObjectDb';

export interface JarvisParticleHandle {
  triggerShape: (shapeId: ShapeId, label?: string) => void;
  triggerSvg: (svgKey: string, label?: string) => void;
  triggerEmoji: (emoji: string, label?: string) => void;
  triggerKeyword: (word: string) => void;
  triggerImageCloud: (imageSrc: string, label?: string) => Promise<void>;
  triggerObject: (entry: ParticleObjectEntry) => void;
}

interface JarvisParticleCanvasProps {
  callState: LiveConnectionState;
  mood: ParticleMood;
  theme?: ParticleThemeId;
  isMuted?: boolean;
  onActiveVisualChange?: (label: string | null) => void;
}

const VERTEX_SHADER_SRC = `
precision highp float;

attribute vec3 aBasePos;
attribute vec3 aTargetPos;
attribute vec3 aTargetColor;
attribute vec4 aParams; // x: seed [0..1], y: layer (0 core, 1 nebula, 2 outer), z: morphRole [0..1], w: sizeScale

uniform float uTime;
uniform float uAspect;
uniform float uDpr;
uniform float uMorph;        // [0..1] intensité du mirage holographique
uniform float uColorMix;     // [0..1] proportion de couleur RGB réelle (emojis & images)
uniform float uRainbow;      // [0..1] mode Prisme arc-en-ciel spectral
uniform float uVoiceOut;     // [0..1] énergie voix IA (rayonnement)
uniform float uVoiceIn;      // [0..1] énergie voix utilisateur (attraction)
uniform float uBass;         // [0..1] graves FFT
uniform float uMid;          // [0..1] médiums FFT
uniform float uTreble;       // [0..1] aigus FFT
uniform float uThinking;     // [0..1] accélération vortex en réflexion
uniform vec3 uColorPrimary;
uniform vec3 uColorSecondary;
uniform vec3 uColorCore;

varying vec3 vColor;
varying float vAlpha;

vec3 hueToRgb(float h) {
  vec3 rgb = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return rgb * rgb * (3.0 - 2.0 * rgb);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float seed = aParams.x;
  float layer = aParams.y;
  float morphRole = aParams.z;
  float sizeScale = aParams.w;

  // --- 1. Position organique JARVIS (nuage elliptique 3D + noyau plasma mouvant) ---
  vec3 pos = aBasePos;

  // Vitesse orbitale différentielle (le noyau tourne plus vite, surtout en réflexion)
  float spinSpeed = (0.18 + uThinking * 0.65 + uMid * 0.25) * (1.28 - layer * 0.34);
  float angleY = uTime * spinSpeed + seed * 6.2831;
  float angleZ = sin(uTime * 0.22 + seed * 4.1) * 0.14;

  // Turbulence fluide 3D façon filaments cosmiques
  float t = uTime * (0.65 + uMid * 0.75 + uThinking * 0.5);
  vec3 curl = vec3(
    sin(pos.y * 3.1 + t + seed * 6.28) * cos(pos.z * 2.4 - t * 0.7),
    cos(pos.x * 2.9 - t * 0.8 + seed * 5.1) * sin(pos.z * 2.8 + t * 0.5),
    sin(pos.x * 2.5 + pos.y * 2.6 + t * 0.6)
  );

  float turbAmp = (layer < 0.5 ? 0.085 : (layer < 1.5 ? 0.14 : 0.18)) + uMid * 0.15;
  pos += curl * turbAmp;

  // Rotation 3D autour de l'axe Y + inclinaison galactique diagonale (style vidéo JARVIS)
  pos.xz = rot2(angleY * 0.55) * pos.xz;
  pos.xy = rot2(-0.32 + angleZ) * pos.xy;

  // Interaction VOIX :
  // - Voix de Nova (uVoiceOut / uBass) : expansion rayonnante du noyau + vagues radiales
  // - Ta voix (uVoiceIn) : attraction magnétique douce vers le cœur
  float dist = length(pos) + 0.0001;
  vec3 dir = pos / dist;

  float radialWave = sin(dist * 7.5 - uTime * 7.0) * (uVoiceOut * 0.12 + uBass * 0.14);
  float corePulse = (layer < 0.5 ? 1.0 : 0.45) * (uBass * 0.28 + uVoiceOut * 0.18);
  float micPull = -uVoiceIn * (layer < 0.5 ? 0.10 : 0.20) * smoothstep(0.15, 1.5, dist);

  pos += dir * (radialWave + corePulse + micPull);

  // Scintillement haute fréquence sur les particules externes
  if (layer > 1.5) {
    pos += curl * (uTreble * 0.16);
  }

  // --- 2. Morphing subreptice vers la silhouette mot-clé, emoji, texte ou image (~74 % des particules) ---
  float participates = 1.0 - smoothstep(0.68, 0.78, morphRole);
  float localMorph = uMorph * participates;

  if (localMorph > 0.001) {
    vec3 target = aTargetPos;
    // Légère oscillation holographique 3D de face (±8°) pour garder le relief sans flouter les détails
    float sway = sin(uTime * 0.85) * 0.14;
    target.xz = rot2(sway) * target.xz;
    // Respiration subtile + léger tremblement vocal sur la silhouette
    target *= (0.96 + uBass * 0.07 + uVoiceOut * 0.04);
    target += curl * (0.006 + (1.0 - localMorph) * 0.065);

    // Courbe douce de convergence (ease-in-out)
    float m = localMorph * localMorph * (3.0 - 2.0 * localMorph);
    pos = mix(pos, target, m);
  }

  // --- 3. Projection perspective 3D ---
  float cameraZ = 2.75;
  float zDepth = cameraZ - pos.z;
  float perspective = 1.65 / max(0.6, zDepth);

  vec2 projected = pos.xy * perspective;
  if (uAspect > 1.0) {
    projected.x /= uAspect;
  } else {
    projected.y *= uAspect;
  }

  gl_Position = vec4(projected, clamp(pos.z * 0.15, -0.95, 0.95), 1.0);

  // --- 4. Taille & couleur lumineuse (humeur + gradient spatial façon vidéo JARVIS) ---
  float coreFactor = exp(-dist * dist * 1.9);
  float spatialGrad = clamp(pos.x * 0.55 + 0.5 + sin(uTime * 0.35 + seed * 3.14) * 0.18, 0.0, 1.0);

  vec3 baseCol = mix(uColorPrimary, uColorSecondary, spatialGrad);
  if (uRainbow > 0.01) {
    float hue = fract(pos.x * 0.28 + pos.y * 0.22 + uTime * 0.09 + seed * 0.35);
    baseCol = mix(baseCol, hueToRgb(hue), uRainbow);
  }
  // Le noyau et les particules en mirage brillent davantage vers la teinte cœur blanc-lumineux
  float hotness = clamp(coreFactor * (0.65 + uBass * 0.55) + localMorph * 0.35 + uTreble * 0.25 * seed, 0.0, 1.0);
  vec3 themeCol = mix(baseCol, uColorCore, hotness);
  // Pour les emojis & images, fusionner leurs vraies couleurs RGB avec le halo du thème
  vColor = mix(themeCol, aTargetColor, localMorph * uColorMix);

  // Scintillement organique individuel
  float twinkle = 0.72 + 0.28 * sin(uTime * (2.2 + seed * 4.5) + seed * 40.0);
  float depthFade = smoothstep(4.6, 1.4, zDepth);

  float baseAlpha = layer < 0.5 ? 0.50 : (layer < 1.5 ? 0.34 : 0.22);
  vAlpha = clamp((baseAlpha + uVoiceOut * 0.22 + uVoiceIn * 0.14 + localMorph * 0.34) * twinkle * depthFade, 0.06, 1.0);

  float pointSize = (layer < 0.5 ? 6.2 : (layer < 1.5 ? 4.8 : 3.4)) * sizeScale;
  pointSize *= (1.0 + uBass * 0.36);
  // Points plus fins lors des mirages pour des emojis et visuels ultra-nets
  pointSize = mix(pointSize, pointSize * 0.76, localMorph);
  gl_PointSize = clamp(pointSize * perspective * uDpr, 1.6, 20.0 * uDpr);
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

  // Point brillant net au centre + halo lumineux doux (additif pur ONE, ONE sans double atténuation)
  float coreGlow = exp(-d2 * 26.0);
  float haloGlow = exp(-d2 * 6.5) * 0.48;
  float intensity = (coreGlow * 0.85 + haloGlow) * vAlpha;

  vec3 finalColor = vColor + vec3(coreGlow * 0.38);
  gl_FragColor = vec4(finalColor * intensity, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[JarvisWebGL] Erreur compilation shader:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Génère le nuage de particules initial (3 couches : noyau plasma sphérique + nuage elliptique galactique + poussière cosmique)
 */
function buildInitialNebulaBuffers(count: number): {
  basePos: Float32Array;
  targetPos: Float32Array;
  params: Float32Array;
} {
  const basePos = new Float32Array(count * 3);
  const targetPos = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);

  const coreLimit = Math.floor(count * 0.24);
  const nebulaLimit = Math.floor(count * 0.68);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let layer = 0;
    let sizeScale = 1.0;

    if (i < coreLimit) {
      // Couche 0 : Sphère énergétique centrale (anneau/coquille dense façon JARVIS)
      layer = 0;
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      // Concentration autour d'une coquille r ≈ 0.36 + cœur lumineux interne
      const isShell = Math.random() < 0.72;
      const r = isShell ? 0.34 + (Math.random() - 0.5) * 0.12 : Math.pow(Math.random(), 0.7) * 0.30;
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi);
      z = r * Math.sin(phi) * Math.sin(theta);
      sizeScale = 0.75 + Math.random() * 0.75;
    } else if (i < nebulaLimit) {
      // Couche 1 : Nuage nébulaire elliptique en filaments tourbillonnants
      layer = 1;
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.32 + Math.pow(Math.random(), 0.85) * 1.12;
      const filamentTwist = Math.sin(angle * 3.0 + radius * 4.5) * 0.16;
      x = Math.cos(angle) * radius * 1.38 + (Math.random() - 0.5) * 0.22;
      y = Math.sin(angle) * radius * 0.72 + filamentTwist + (Math.random() - 0.5) * 0.22;
      z = (Math.random() - 0.5) * (0.78 * Math.exp(-radius * 0.45) + 0.18);
      sizeScale = 0.65 + Math.random() * 0.85;
    } else {
      // Couche 2 : Poussière stellaire périphérique en profondeur
      layer = 2;
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.75 + Math.random() * 1.45;
      x = Math.cos(angle) * radius * 1.35 + (Math.random() - 0.5) * 0.45;
      y = Math.sin(angle) * radius * 0.88 + (Math.random() - 0.5) * 0.45;
      z = (Math.random() - 0.5) * 1.45;
      sizeScale = 0.5 + Math.random() * 0.75;
    }

    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;

    targetPos[i * 3] = x;
    targetPos[i * 3 + 1] = y;
    targetPos[i * 3 + 2] = z;

    params[i * 4] = Math.random(); // seed
    params[i * 4 + 1] = layer;
    params[i * 4 + 2] = Math.random(); // morphRole (les < 0.56 participent aux mirages)
    params[i * 4 + 3] = sizeScale;
  }

  return { basePos, targetPos, params };
}

export const JarvisParticleCanvas = forwardRef<JarvisParticleHandle, JarvisParticleCanvasProps>(
  function JarvisParticleCanvas({ callState, mood, theme = 'auto', isMuted = false, onActiveVisualChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const callStateRef = useRef<LiveConnectionState>(callState);
    const moodRef = useRef<ParticleMood>(mood);
    const themeRef = useRef<ParticleThemeId>(theme);
    const isMutedRef = useRef<boolean>(isMuted);
    const onVisualChangeRef = useRef(onActiveVisualChange);

    // État mutable du moteur GPU/2D (aucun re-render React pendant l'animation 60fps)
    const engineRef = useRef<{
      particleCount: number;
      targetPositions: Float32Array;
      uploadTargetBuffer: ((pts: Float32Array, cols?: Float32Array | null) => void) | null;
      colorMix: number;
      morphStartAt: number;
      morphDurationMs: number;
      activeLabel: string | null;
    }>({
      particleCount: 5200,
      targetPositions: new Float32Array(0),
      uploadTargetBuffer: null,
      colorMix: 0,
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
      onVisualChangeRef.current = onActiveVisualChange;
    }, [onActiveVisualChange]);

    useImperativeHandle(
      ref,
      () => ({
        triggerShape(shapeId: ShapeId, label?: string) {
          const eng = engineRef.current;
          if (eng.particleCount <= 0) return;
          const pts = generateShapePoints(shapeId, eng.particleCount);
          eng.targetPositions = pts;
          eng.colorMix = 0;
          eng.uploadTargetBuffer?.(pts, null);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4100; // Mirage holographique subtil 3-4s
          eng.activeLabel = label || shapeId;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerSvg(svgKey: string, label?: string) {
          const eng = engineRef.current;
          if (eng.particleCount <= 0 || !svgKey) return;
          const pts = generateSvgPathPoints(svgKey, eng.particleCount);
          eng.targetPositions = pts;
          eng.colorMix = 0;
          eng.uploadTargetBuffer?.(pts, null);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4300;
          eng.activeLabel = label || svgKey;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerEmoji(emoji: string, label?: string) {
          const eng = engineRef.current;
          if (eng.particleCount <= 0 || !emoji) return;
          const cloud = generateEmojiCloud(emoji, eng.particleCount);
          eng.targetPositions = cloud.positions;
          eng.colorMix = cloud.colors ? 0.78 : 0;
          eng.uploadTargetBuffer?.(cloud.positions, cloud.colors || null);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4400;
          eng.activeLabel = label || emoji;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerKeyword(word: string) {
          const eng = engineRef.current;
          const clean = (word || '').trim();
          if (eng.particleCount <= 0 || !clean) return;
          const pts = generateTextPoints(clean, eng.particleCount);
          eng.targetPositions = pts;
          eng.colorMix = 0;
          eng.uploadTargetBuffer?.(pts, null);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4200;
          eng.activeLabel = `« ${clean} »`;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        async triggerImageCloud(imageSrc: string, label?: string) {
          const eng = engineRef.current;
          if (eng.particleCount <= 0) return;
          const cloud = await sampleImageToParticleCloud(imageSrc, eng.particleCount);
          if (!cloud) return;
          eng.targetPositions = cloud.positions;
          eng.colorMix = cloud.colors ? 0.72 : 0;
          eng.uploadTargetBuffer?.(cloud.positions, cloud.colors || null);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4800; // Un peu plus long pour apprécier la silhouette de l'image
          eng.activeLabel = label || 'Hologramme';
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerObject(entry: ParticleObjectEntry) {
          const eng = engineRef.current;
          if (eng.particleCount <= 0 || !entry) return;
          if (entry.kind === 'shape3d') {
            const pts = generateShapePoints(entry.payload as ShapeId, eng.particleCount);
            eng.targetPositions = pts;
            eng.colorMix = 0;
            eng.uploadTargetBuffer?.(pts, null);
            eng.morphStartAt = performance.now();
            eng.morphDurationMs = 4200;
            eng.activeLabel = `${entry.previewEmoji} ${entry.label}`;
            onVisualChangeRef.current?.(eng.activeLabel);
          } else if (entry.kind === 'svg') {
            const pts = generateSvgPathPoints(entry.payload, eng.particleCount);
            eng.targetPositions = pts;
            eng.colorMix = 0;
            eng.uploadTargetBuffer?.(pts, null);
            eng.morphStartAt = performance.now();
            eng.morphDurationMs = 4400;
            eng.activeLabel = `${entry.previewEmoji} ${entry.label}`;
            onVisualChangeRef.current?.(eng.activeLabel);
          } else if (entry.kind === 'emoji') {
            const cloud = generateEmojiCloud(entry.payload, eng.particleCount);
            eng.targetPositions = cloud.positions;
            eng.colorMix = cloud.colors ? 0.78 : 0;
            eng.uploadTargetBuffer?.(cloud.positions, cloud.colors || null);
            eng.morphStartAt = performance.now();
            eng.morphDurationMs = 4400;
            eng.activeLabel = `${entry.previewEmoji} ${entry.label}`;
            onVisualChangeRef.current?.(eng.activeLabel);
          } else if (entry.kind === 'image') {
            void sampleImageToParticleCloud(entry.payload, eng.particleCount).then((cloud) => {
              if (!cloud) return;
              eng.targetPositions = cloud.positions;
              eng.colorMix = cloud.colors ? 0.72 : 0;
              eng.uploadTargetBuffer?.(cloud.positions, cloud.colors || null);
              eng.morphStartAt = performance.now();
              eng.morphDurationMs = 4800;
              eng.activeLabel = `${entry.previewEmoji} ${entry.label}`;
              onVisualChangeRef.current?.(eng.activeLabel);
            });
          }
        },
      }),
      []
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const particleCount = isMobile ? 7600 : 11600;
      const { basePos, targetPos, params } = buildInitialNebulaBuffers(particleCount);

      engineRef.current.particleCount = particleCount;
      engineRef.current.targetPositions = targetPos;

      // Tentative d'initialisation WebGL (avec repli automatique Canvas 2D)
      const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });

      let rafId = 0;
      let disposed = false;

      const initialPalette = resolveParticlePalette(themeRef.current, moodRef.current);

      // État lissé pour des transitions organiques sans saccades
      const smooth = {
        voiceOut: 0,
        voiceIn: 0,
        bass: 0,
        mid: 0,
        treble: 0,
        thinking: 0,
        rainbow: initialPalette.isRainbow ? 1 : 0,
        primary: [...initialPalette.primary] as [number, number, number],
        secondary: [...initialPalette.secondary] as [number, number, number],
        core: [...initialPalette.core] as [number, number, number],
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
        const riseMs = 850;
        const fallMs = 1200;
        const holdEnd = eng.morphDurationMs - fallMs;
        if (elapsed < riseMs) {
          return elapsed / riseMs;
        }
        if (elapsed < holdEnd) {
          return 1.0;
        }
        return Math.max(0, 1 - (elapsed - holdEnd) / fallMs);
      };

      const stepAudioAndMood = (dt: number) => {
        const metrics = geminiLiveManager.getLiveAudioMetrics();
        const state = callStateRef.current;

        // Légère respiration synthétique quand en état speaking/connecting même entre deux syllabes
        const targetVoiceOut =
          state === 'speaking'
            ? Math.max(metrics.output.level, 0.22)
            : metrics.output.level;
        // Ne pas faire réagir/bouger les particules quand l'utilisateur parle au micro
        const targetVoiceIn = 0;
        const targetBass = metrics.output.bass;
        const targetMid = metrics.output.mid;
        const targetTreble = metrics.output.treble;
        const targetThinking =
          state === 'thinking' || state === 'connecting' || state === 'reconnecting' ? 1.0 : 0.0;

        const attack = Math.min(1, dt * 13.0);
        const release = Math.min(1, dt * 5.2);

        smooth.voiceOut += (targetVoiceOut - smooth.voiceOut) * (targetVoiceOut > smooth.voiceOut ? attack : release);
        smooth.voiceIn += (targetVoiceIn - smooth.voiceIn) * (targetVoiceIn > smooth.voiceIn ? attack : release);
        smooth.bass += (targetBass - smooth.bass) * (targetBass > smooth.bass ? attack : release);
        smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? attack : release);
        smooth.treble += (targetTreble - smooth.treble) * (targetTreble > smooth.treble ? attack : release);
        smooth.thinking += (targetThinking - smooth.thinking) * Math.min(1, dt * 3.5);

        const pal = resolveParticlePalette(themeRef.current, moodRef.current);
        const colorRate = Math.min(1, dt * 2.1);
        const targetRainbow = pal.isRainbow ? 1.0 : 0.0;
        smooth.rainbow += (targetRainbow - smooth.rainbow) * colorRate;
        for (let c = 0; c < 3; c++) {
          smooth.primary[c] += (pal.primary[c] - smooth.primary[c]) * colorRate;
          smooth.secondary[c] += (pal.secondary[c] - smooth.secondary[c]) * colorRate;
          smooth.core[c] += (pal.core[c] - smooth.core[c]) * colorRate;
        }
      };

      // === MODE 1 : WEBGL GLSL NATIF HAUTE PERFORMANCE ===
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
            gl.bufferData(gl.ARRAY_BUFFER, basePos, gl.STATIC_DRAW);
            const locBase = gl.getAttribLocation(program, 'aBasePos');
            gl.enableVertexAttribArray(locBase);
            gl.vertexAttribPointer(locBase, 3, gl.FLOAT, false, 0, 0);

            const targetBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
            gl.bufferData(gl.ARRAY_BUFFER, targetPos, gl.DYNAMIC_DRAW);
            const locTarget = gl.getAttribLocation(program, 'aTargetPos');
            gl.enableVertexAttribArray(locTarget);
            gl.vertexAttribPointer(locTarget, 3, gl.FLOAT, false, 0, 0);

            const defaultColors = new Float32Array(particleCount * 3);
            defaultColors.fill(1.0);
            const targetColorBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, targetColorBuf);
            gl.bufferData(gl.ARRAY_BUFFER, defaultColors, gl.DYNAMIC_DRAW);
            const locTargetColor = gl.getAttribLocation(program, 'aTargetColor');
            gl.enableVertexAttribArray(locTargetColor);
            gl.vertexAttribPointer(locTargetColor, 3, gl.FLOAT, false, 0, 0);

            const paramBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, paramBuf);
            gl.bufferData(gl.ARRAY_BUFFER, params, gl.STATIC_DRAW);
            const locParams = gl.getAttribLocation(program, 'aParams');
            gl.enableVertexAttribArray(locParams);
            gl.vertexAttribPointer(locParams, 4, gl.FLOAT, false, 0, 0);

            engineRef.current.uploadTargetBuffer = (pts: Float32Array, cols?: Float32Array | null) => {
              if (disposed) return;
              gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
              gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts);
              if (cols && cols.length === particleCount * 3) {
                gl.bindBuffer(gl.ARRAY_BUFFER, targetColorBuf);
                gl.bufferSubData(gl.ARRAY_BUFFER, 0, cols);
              }
            };

            const uTime = gl.getUniformLocation(program, 'uTime');
            const uAspect = gl.getUniformLocation(program, 'uAspect');
            const uDpr = gl.getUniformLocation(program, 'uDpr');
            const uMorph = gl.getUniformLocation(program, 'uMorph');
            const uColorMix = gl.getUniformLocation(program, 'uColorMix');
            const uRainbow = gl.getUniformLocation(program, 'uRainbow');
            const uVoiceOut = gl.getUniformLocation(program, 'uVoiceOut');
            const uVoiceIn = gl.getUniformLocation(program, 'uVoiceIn');
            const uBass = gl.getUniformLocation(program, 'uBass');
            const uMid = gl.getUniformLocation(program, 'uMid');
            const uTreble = gl.getUniformLocation(program, 'uTreble');
            const uThinking = gl.getUniformLocation(program, 'uThinking');
            const uColorPrimary = gl.getUniformLocation(program, 'uColorPrimary');
            const uColorSecondary = gl.getUniformLocation(program, 'uColorSecondary');
            const uColorCore = gl.getUniformLocation(program, 'uColorCore');

            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE); // Blending additif pur (évite la double multiplication par alpha)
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
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const aspect = canvas.width / Math.max(1, canvas.height);

              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.uniform1f(uTime, tSec);
              gl.uniform1f(uAspect, aspect);
              gl.uniform1f(uDpr, dpr);
              gl.uniform1f(uMorph, morphVal);
              gl.uniform1f(uColorMix, engineRef.current.colorMix);
              gl.uniform1f(uRainbow, smooth.rainbow);
              gl.uniform1f(uVoiceOut, smooth.voiceOut);
              gl.uniform1f(uVoiceIn, smooth.voiceIn);
              gl.uniform1f(uBass, smooth.bass);
              gl.uniform1f(uMid, smooth.mid);
              gl.uniform1f(uTreble, smooth.treble);
              gl.uniform1f(uThinking, smooth.thinking);
              gl.uniform3fv(uColorPrimary, smooth.primary);
              gl.uniform3fv(uColorSecondary, smooth.secondary);
              gl.uniform3fv(uColorCore, smooth.core);

              gl.drawArrays(gl.POINTS, 0, particleCount);
              rafId = requestAnimationFrame(render);
            };

            rafId = requestAnimationFrame(render);

            return () => {
              disposed = true;
              cancelAnimationFrame(rafId);
              window.removeEventListener('resize', handleResize);
              engineRef.current.uploadTargetBuffer = null;
              try {
                gl.deleteBuffer(baseBuf);
                gl.deleteBuffer(targetBuf);
                gl.deleteBuffer(targetColorBuf);
                gl.deleteBuffer(paramBuf);
                gl.deleteProgram(program);
                gl.deleteShader(vs);
                gl.deleteShader(fs);
              } catch {}
            };
          }
        }
      }

      // === MODE 2 : REPLI AUTOMATIQUE CANVAS 2D ADDITIF ===
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;

      const fallbackCount = Math.min(950, particleCount);
      engineRef.current.uploadTargetBuffer = null;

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
        const morphVal = computeMorphEnvelope(now);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) * 0.36;

        ctx2d.globalCompositeOperation = 'source-over';
        ctx2d.fillStyle = '#000000';
        ctx2d.fillRect(0, 0, w, h);

        ctx2d.globalCompositeOperation = 'lighter';
        const rC = Math.round(smooth.primary[0] * 255);
        const gC = Math.round(smooth.primary[1] * 255);
        const bC = Math.round(smooth.primary[2] * 255);

        const targetPts = engineRef.current.targetPositions;
        const spin = t * (0.25 + smooth.thinking * 0.7);
        const cosS = Math.cos(spin);
        const sinS = Math.sin(spin);

        for (let i = 0; i < fallbackCount; i++) {
          const i3 = i * 3;
          let x = basePos[i3];
          let y = basePos[i3 + 1];
          let z = basePos[i3 + 2];

          const rx = x * cosS - z * sinS;
          const rz = x * sinS + z * cosS;
          x = rx * (1 + smooth.bass * 0.25);
          y = y * (1 + smooth.bass * 0.25);
          z = rz;

          const participates = params[i * 4 + 2] < 0.74;
          if (participates && morphVal > 0.01 && targetPts.length >= (i + 1) * 3) {
            const m = morphVal * morphVal * (3 - 2 * morphVal);
            x = x + (targetPts[i3] - x) * m;
            y = y + (targetPts[i3 + 1] - y) * m;
            z = z + (targetPts[i3 + 2] - z) * m;
          }

          const persp = 2.6 / Math.max(0.8, 3.2 - z);
          const sx = cx + x * scale * persp;
          const sy = cy - y * scale * persp;
          const rad = Math.max(1.1, (1.6 + smooth.voiceOut * 1.4) * persp);

          ctx2d.fillStyle = `rgba(${rC},${gC},${bC},${0.45 + smooth.voiceOut * 0.3})`;
          ctx2d.beginPath();
          ctx2d.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx2d.fill();
        }

        rafId = requestAnimationFrame(render2d);
      };

      rafId = requestAnimationFrame(render2d);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize2d);
      };
    }, []);

    const activePalette = resolveParticlePalette(theme, mood);

    return (
      <div className="absolute inset-0 bg-black overflow-hidden pointer-events-none select-none">
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          aria-hidden="true"
        />
        {/* Halo atmosphérique additif par-dessus le canvas WebGL pour l'effet bloom nébulaire JARVIS */}
        <div
          className="absolute inset-0 transition-all duration-700 mix-blend-screen pointer-events-none"
          style={{
            background:
              activePalette.glowCss ||
              'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(36, 142, 255, 0.26) 0%, rgba(62, 88, 250, 0.12) 44%, rgba(0, 0, 0, 0) 74%)',
          }}
        />
      </div>
    );
  }
);
