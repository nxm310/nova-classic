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
  auraOnly?: boolean;
  onActiveVisualChange?: (label: string | null) => void;
}

/**
 * Génère instantanément (< 1 ms, 0 Ko réseau) 7 500 particules d'anneaux HUD JARVIS,
 * graduations audio et poussière cosmique autour de l'avatar 3D, capables de former
 * subrepticement des symboles/emojis/mots-clés sur le côté.
 */
function buildProceduralHudAura(count: number) {
  const basePos = new Float32Array(count * 3);
  const targetPos = new Float32Array(count * 3);
  const params = new Float32Array(count * 4); // seed, layer, bright, sizeHint

  for (let i = 0; i < count; i++) {
    const mode = i % 10;
    let nx = 0;
    let ny = 0;
    let nz = -0.34;
    let bright = 0.65;

    if (mode < 4) {
      // Anneau HUD principal autour de l'avatar
      const a = Math.random() * Math.PI * 2.0;
      const r = 0.88 + (Math.random() - 0.5) * 0.018;
      nx = Math.cos(a) * r;
      ny = Math.sin(a) * r + 0.03;
      nz = -0.34 + (Math.random() - 0.5) * 0.04;
      bright = 0.62 + Math.random() * 0.38;
    } else if (mode < 6) {
      // Anneaux secondaires concentriques à arcs
      const a = Math.random() * Math.PI * 2.0;
      const r =
        Math.sin(a * 5.0) < -0.15
          ? 1.0 + (Math.random() - 0.5) * 0.014
          : 0.76 + (Math.random() - 0.5) * 0.014;
      nx = Math.cos(a) * r;
      ny = Math.sin(a) * r + 0.03;
      nz = -0.36 + (Math.random() - 0.5) * 0.04;
      bright = 0.52 + Math.random() * 0.36;
    } else if (mode < 8) {
      // Graduations radiales & ondes spectre latérales
      if (i % 2 === 0) {
        const tick = Math.floor(Math.random() * 72);
        const a = (tick / 72.0) * Math.PI * 2.0;
        const r = 0.84 + Math.random() * 0.09;
        nx = Math.cos(a) * r;
        ny = Math.sin(a) * r + 0.03;
      } else {
        const side = Math.random() < 0.5 ? -1.0 : 1.0;
        nx = side * (0.78 + Math.random() * 0.38);
        const amp = 0.075 * Math.exp(-Math.pow(Math.abs(nx) - 0.94, 2) * 35.0);
        ny = 0.03 + (Math.random() * 2.0 - 1.0) * (amp + 0.012);
      }
      nz = -0.32 + (Math.random() - 0.5) * 0.05;
      bright = 0.58 + Math.random() * 0.42;
    } else {
      // Poussière stellaire périphérique en profondeur
      const a = Math.random() * Math.PI * 2.0;
      const r = 0.65 + Math.random() * 0.85;
      nx = Math.cos(a) * r * 1.25;
      ny = Math.sin(a) * r;
      nz = -0.42 + (Math.random() - 0.5) * 0.45;
      bright = 0.32 + Math.random() * 0.48;
    }

    basePos[i * 3] = nx;
    basePos[i * 3 + 1] = ny;
    basePos[i * 3 + 2] = nz;
    targetPos[i * 3] = nx;
    targetPos[i * 3 + 1] = ny;
    targetPos[i * 3 + 2] = nz;

    params[i * 4] = Math.random();
    params[i * 4 + 1] = mode >= 8 ? 1.0 : 0.0;
    params[i * 4 + 2] = bright;
    params[i * 4 + 3] = 0.65 + bright * 0.55;
  }

  return { count, basePos, targetPos, params };
}

const VERTEX_SHADER_SRC = `
precision highp float;

attribute vec3 aBasePos;
attribute vec3 aTargetPos;
attribute vec4 aParams; // x: seed, y: isOuterDust, z: bright, w: sizeHint

uniform float uTime;
uniform float uAspect;
uniform float uDpr;
uniform float uMorph;
uniform float uVoiceOut;
uniform float uVoiceIn;
uniform float uBass;
uniform float uMid;
uniform float uTreble;
uniform float uThinking;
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
  float isOuter = aParams.y;
  float bright = aParams.z;
  float sizeHint = aParams.w;

  vec3 pos = aBasePos;

  // Rotation orbitale douce des anneaux HUD JARVIS + pulsation audio
  float hudAngle = uTime * (0.075 + uThinking * 0.26) * (seed > 0.5 ? 1.0 : -0.72);
  pos.xy = rot2(hudAngle) * pos.xy;

  float rDist = length(pos.xy) + 0.001;
  vec2 rDir = pos.xy / rDist;
  float eqPulse = sin(rDist * 10.0 - uTime * 5.5) * (uBass * 0.045 + uVoiceOut * 0.035 + uVoiceIn * 0.03);
  pos.xy += rDir * eqPulse;

  // Morphing occasionnel d'une partie de l'aura (~78 %) vers un symbole holographique latéral
  float participates = 1.0 - smoothstep(0.74, 0.82, seed);
  float localMorph = uMorph * participates;

  if (localMorph > 0.001) {
    vec3 sym = aTargetPos;
    sym.xz = rot2(sin(uTime * 1.1) * 0.24) * sym.xz;

    if (uAspect >= 1.15) {
      sym *= (0.38 + uBass * 0.03);
      sym.x += 0.96;
      sym.y += 0.14 + sin(uTime * 1.5) * 0.025;
      sym.z += 0.20;
    } else {
      sym *= (0.30 + uBass * 0.025);
      sym.x += 0.28;
      sym.y += 0.72 + sin(uTime * 1.5) * 0.02;
      sym.z += 0.20;
    }

    float m = localMorph * localMorph * (3.0 - 2.0 * localMorph);
    pos = mix(pos, sym, m);
  }

  float cameraZ = 2.78;
  float zDepth = cameraZ - pos.z;
  float perspective = 1.84 / max(0.7, zDepth);

  vec2 projected = pos.xy * perspective;
  if (uAspect > 1.0) {
    projected.x /= uAspect;
  } else {
    projected.y *= uAspect * 1.12;
    projected.x *= 1.12;
  }

  gl_Position = vec4(projected, clamp(pos.z * 0.15, -0.95, 0.95), 1.0);

  float grad = clamp(pos.x * 0.5 + 0.5 + sin(uTime * 0.35 + seed * 3.14) * 0.18, 0.0, 1.0);
  vec3 baseCol = mix(uColorPrimary, uColorSecondary, grad);
  vColor = mix(baseCol, uColorCore, clamp(bright * 0.45 + localMorph * 0.5 + uTreble * 0.2, 0.0, 1.0));

  float twinkle = 0.82 + 0.18 * sin(uTime * (2.1 + seed * 3.8) + seed * 35.0);
  float baseAlpha = (isOuter > 0.5 ? 0.18 : 0.26) + bright * 0.38 + localMorph * 0.52 + uVoiceOut * 0.12 + uVoiceIn * 0.12;
  vAlpha = clamp(baseAlpha * twinkle, 0.06, 0.95);

  float basePx = (2.8 + localMorph * 1.5) * sizeHint * (1.0 + uBass * 0.16);
  gl_PointSize = clamp(basePx * perspective * 0.75 * uDpr, 1.6 * uDpr, 10.0 * uDpr);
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
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const JarvisParticleCanvas = forwardRef<JarvisParticleHandle, JarvisParticleCanvasProps>(
  function JarvisParticleCanvas(
    { callState, mood, theme = 'auto', isMuted = false, onActiveVisualChange },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const callStateRef = useRef<LiveConnectionState>(callState);
    const moodRef = useRef<ParticleMood>(mood);
    const themeRef = useRef<ParticleThemeId>(theme);
    const isMutedRef = useRef<boolean>(isMuted);
    const onVisualChangeRef = useRef(onActiveVisualChange);

    const engineRef = useRef<{
      count: number;
      uploadTargets: ((pts: Float32Array) => void) | null;
      morphStartAt: number;
      morphDurationMs: number;
      activeLabel: string | null;
    }>({
      count: 0,
      uploadTargets: null,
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
          if (eng.count <= 0) return;
          const pts = generateShapePoints(shapeId, eng.count);
          eng.uploadTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4300;
          eng.activeLabel = label || shapeId;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerEmoji(emoji: string, label?: string) {
          const eng = engineRef.current;
          if (eng.count <= 0 || !emoji) return;
          const pts = generateEmojiPoints(emoji, eng.count);
          eng.uploadTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4500;
          eng.activeLabel = label || emoji;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        triggerKeyword(word: string) {
          const eng = engineRef.current;
          const clean = (word || '').trim();
          if (eng.count <= 0 || !clean) return;
          const pts = generateTextPoints(clean, eng.count);
          eng.uploadTargets?.(pts);
          eng.morphStartAt = performance.now();
          eng.morphDurationMs = 4300;
          eng.activeLabel = `« ${clean} »`;
          onVisualChangeRef.current?.(eng.activeLabel);
        },
        async triggerImageCloud(imageSrc: string, label?: string) {
          const eng = engineRef.current;
          if (eng.count <= 0) return;
          const pts = await sampleImageToParticleCloud(imageSrc, eng.count);
          if (!pts) return;
          eng.uploadTargets?.(pts);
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

      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const data = buildProceduralHudAura(isMobile ? 5500 : 7500);
      engineRef.current.count = data.count;

      const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: 'high-performance',
      });
      if (!gl) return;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      const program = vs && fs ? gl.createProgram() : null;
      if (!vs || !fs || !program) return;

      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);

      const baseBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, baseBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.basePos, gl.STATIC_DRAW);
      const locBase = gl.getAttribLocation(program, 'aBasePos');
      gl.enableVertexAttribArray(locBase);
      gl.vertexAttribPointer(locBase, 3, gl.FLOAT, false, 0, 0);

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

      let disposed = false;
      engineRef.current.uploadTargets = (pts: Float32Array) => {
        if (disposed) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts);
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

      const initialPalette = resolveParticlePalette(themeRef.current, moodRef.current);
      const smooth = {
        voiceOut: 0,
        voiceIn: 0,
        bass: 0,
        mid: 0,
        treble: 0,
        thinking: 0,
        primary: [...initialPalette.primary] as [number, number, number],
        secondary: [...initialPalette.secondary] as [number, number, number],
        core: [...initialPalette.core] as [number, number, number],
      };

      let rafId = 0;
      let lastTime = performance.now();
      const startTime = lastTime;

      const render = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        handleResize();
        const metrics = geminiLiveManager.getLiveAudioMetrics();
        const state = callStateRef.current;

        const targetOut = state === 'speaking' ? Math.max(metrics.output.level, 0.24) : metrics.output.level;
        const targetIn = isMutedRef.current ? 0 : metrics.input.level;
        const targetBass = Math.max(metrics.output.bass, isMutedRef.current ? 0 : metrics.input.bass * 0.7);
        const targetMid = Math.max(metrics.output.mid, isMutedRef.current ? 0 : metrics.input.mid * 0.7);
        const targetTreble = Math.max(metrics.output.treble, isMutedRef.current ? 0 : metrics.input.treble * 0.65);
        const targetThinking =
          state === 'thinking' || state === 'connecting' || state === 'reconnecting' ? 1 : 0;

        const atk = Math.min(1, dt * 15);
        const rel = Math.min(1, dt * 6);
        smooth.voiceOut += (targetOut - smooth.voiceOut) * (targetOut > smooth.voiceOut ? atk : rel);
        smooth.voiceIn += (targetIn - smooth.voiceIn) * (targetIn > smooth.voiceIn ? atk : rel);
        smooth.bass += (targetBass - smooth.bass) * (targetBass > smooth.bass ? atk : rel);
        smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? atk : rel);
        smooth.treble += (targetTreble - smooth.treble) * (targetTreble > smooth.treble ? atk : rel);
        smooth.thinking += (targetThinking - smooth.thinking) * Math.min(1, dt * 3.5);

        const pal = resolveParticlePalette(themeRef.current, moodRef.current);
        const cr = Math.min(1, dt * 2.2);
        for (let c = 0; c < 3; c++) {
          smooth.primary[c] += (pal.primary[c] - smooth.primary[c]) * cr;
          smooth.secondary[c] += (pal.secondary[c] - smooth.secondary[c]) * cr;
          smooth.core[c] += (pal.core[c] - smooth.core[c]) * cr;
        }

        const eng = engineRef.current;
        const elapsed = now - eng.morphStartAt;
        let morphVal = 0;
        if (elapsed >= 0 && elapsed < eng.morphDurationMs) {
          const rise = 800;
          const fall = 1150;
          const holdEnd = eng.morphDurationMs - fall;
          morphVal =
            elapsed < rise
              ? elapsed / rise
              : elapsed < holdEnd
              ? 1.0
              : Math.max(0, 1 - (elapsed - holdEnd) / fall);
        } else if (eng.activeLabel !== null) {
          eng.activeLabel = null;
          onVisualChangeRef.current?.(null);
        }

        const tSec = (now - startTime) / 1000;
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
        gl.uniform3fv(uColorPrimary, smooth.primary);
        gl.uniform3fv(uColorSecondary, smooth.secondary);
        gl.uniform3fv(uColorCore, smooth.core);

        gl.drawArrays(gl.POINTS, 0, data.count);
        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        engineRef.current.uploadTargets = null;
        try {
          gl.deleteBuffer(baseBuf);
          gl.deleteBuffer(targetBuf);
          gl.deleteBuffer(paramBuf);
          gl.deleteProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        } catch {}
      };
    }, []);

    const activePalette = resolveParticlePalette(theme, mood);

    return (
      <div className="absolute inset-0 bg-black overflow-hidden pointer-events-none select-none">
        <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />
        <div
          className="absolute inset-0 transition-all duration-700 mix-blend-screen pointer-events-none opacity-75"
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
