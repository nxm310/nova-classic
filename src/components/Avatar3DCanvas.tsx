'use client';

import React, { useEffect, useRef } from 'react';
import { LiveConnectionState, geminiLiveManager } from '@/lib/geminiLiveClient';
import {
  ParticleMood,
  ParticleThemeId,
  resolveParticlePalette,
} from '@/lib/particleShapes';

export interface Avatar3DModelInfo {
  blendshapeCount: number;
  hasLipSync: boolean;
  hasBlink: boolean;
  hasHeadBone: boolean;
}

interface Avatar3DCanvasProps {
  glbBuffer: ArrayBuffer;
  callState: LiveConnectionState;
  mood: ParticleMood;
  theme: ParticleThemeId;
  isMuted?: boolean;
  onModelInfo?: (info: Avatar3DModelInfo) => void;
  onLoadError?: (message: string) => void;
}

interface MorphMeshEntry {
  influences: number[];
  dict: Record<string, number>;
}

/**
 * Moteur de rendu 3D cinématique Three.js pour avatars .GLB (Avaturn, KeenTools FaceBuilder, Ready Player Me...).
 * - Éclairage studio 3 points + rim light dynamique calée sur le thème/humeur JARVIS
 * - Cadrage portrait automatique (corps complet Avaturn ou tête seule FaceBuilder)
 * - Animation temps réel des 52 blendshapes ARKit + visèmes Oculus (lip-sync FFT 60 fps, clignement, regard, émotions)
 */
export const Avatar3DCanvas: React.FC<Avatar3DCanvasProps> = ({
  glbBuffer,
  callState,
  mood,
  theme,
  isMuted = false,
  onModelInfo,
  onLoadError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const callStateRef = useRef(callState);
  const moodRef = useRef(mood);
  const themeRef = useRef(theme);
  const isMutedRef = useRef(isMuted);
  const onModelInfoRef = useRef(onModelInfo);
  const onLoadErrorRef = useRef(onLoadError);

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
    onModelInfoRef.current = onModelInfo;
  }, [onModelInfo]);

  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !glbBuffer || glbBuffer.byteLength === 0) return;

    let disposed = false;
    let rafId = 0;
    let renderer: any = null;
    let resizeObserver: ResizeObserver | null = null;
    let dracoLoader: any = null;

    const init = async () => {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js');

        if (disposed) return;

        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);

        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(22, width / height, 0.05, 100);
        camera.position.set(0, 0, 2.08);

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';

        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // === ÉCLAIRAGE STUDIO PORTRAIT 85MM DOUX & NATUREL ===
        const hemiLight = new THREE.HemisphereLight(0xf2f6ff, 0x262838, 1.45);
        scene.add(hemiLight);

        // Key light douce frontale (respecte les traits naturels sans ombre dure sous le nez)
        const keyLight = new THREE.DirectionalLight(0xfff7ee, 1.35);
        keyLight.position.set(0.9, 1.1, 3.2);
        scene.add(keyLight);

        // Fill light douce opposée
        const fillLight = new THREE.DirectionalLight(0xdceeff, 0.75);
        fillLight.position.set(-1.6, 0.5, 2.4);
        scene.add(fillLight);

        // Rim light arrière subtile teintée par le thème/humeur JARVIS
        const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
        rimLight.position.set(-1.4, 1.2, -2.4);
        scene.add(rimLight);

        const rimLightRight = new THREE.DirectionalLight(0x818cf8, 0.95);
        rimLightRight.position.set(1.8, 0.8, -2.0);
        scene.add(rimLightRight);

        // === CHARGEMENT DU .GLB ===
        const loader = new GLTFLoader();
        dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
        loader.setDRACOLoader(dracoLoader);

        // Copier le buffer car parse() peut transférer le buffer en interne
        const copyBuffer = glbBuffer.slice(0);
        const gltf: any = await new Promise((resolve, reject) => {
          loader.parse(copyBuffer, '', resolve, reject);
        });

        if (disposed) return;

        const root = gltf.scene;
        const avatarGroup = new THREE.Group();
        avatarGroup.add(root);
        scene.add(avatarGroup);

        // Inventaire des meshes, blendshapes ARKit et os de tête/cou
        const morphMeshes: MorphMeshEntry[] = [];
        const uniqueMorphNames = new Set<string>();
        let headBone: any = null;
        let neckBone: any = null;
        let spineBone: any = null;
        let headMesh: any = null;

        root.traverse((obj: any) => {
          if (obj.isMesh) {
            obj.frustumCulled = false;
            const objName = String(obj.name || '');
            if (/mouthcavity/i.test(objName)) {
              obj.renderOrder = 1;
            } else if (/novaface/i.test(objName)) {
              obj.renderOrder = 2;
            }
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const mat of mats) {
                if ('envMapIntensity' in mat) mat.envMapIntensity = 0.85;
                if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
              }
            }
            if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
              morphMeshes.push({
                dict: obj.morphTargetDictionary,
                influences: obj.morphTargetInfluences,
              });
              Object.keys(obj.morphTargetDictionary).forEach((k) => uniqueMorphNames.add(k));
              if (!headMesh || /head|face/i.test(obj.name || '')) {
                headMesh = obj;
              }
            }
          }
          if (obj.isBone || obj.type === 'Bone') {
            const n = String(obj.name || '');
            if (!headBone && /^(mixamorig\d*:?)?(wolf3d_)?head$/i.test(n)) {
              headBone = obj;
            } else if (!headBone && /head/i.test(n) && !/top|end|eye|hair/i.test(n)) {
              headBone = obj;
            }
            if (!neckBone && /^(mixamorig\d*:?)?neck$/i.test(n)) {
              neckBone = obj;
            }
            if (!spineBone && /spine2|chest|upperchest/i.test(n)) {
              spineBone = obj;
            }
          }
        });

        // Vérifier les capacités d'animation disponibles
        const hasLipSync =
          uniqueMorphNames.has('jawOpen') ||
          uniqueMorphNames.has('mouthOpen') ||
          uniqueMorphNames.has('viseme_aa') ||
          uniqueMorphNames.has('viseme_O');
        const hasBlink =
          uniqueMorphNames.has('eyeBlinkLeft') ||
          uniqueMorphNames.has('eyeBlinkRight') ||
          uniqueMorphNames.has('eyesClosed');

        onModelInfoRef.current?.({
          blendshapeCount: uniqueMorphNames.size,
          hasLipSync,
          hasBlink,
          hasHeadBone: Boolean(headBone),
        });

        // === CADRAGE AUTOMATIQUE PORTRAIT (CORPS COMPLET AVATURN OU TÊTE SEULE FACEBUILDER) ===
        root.updateMatrixWorld(true);
        const fullBox = new THREE.Box3().setFromObject(root);
        const fullSize = new THREE.Vector3();
        const fullCenter = new THREE.Vector3();
        fullBox.getSize(fullSize);
        fullBox.getCenter(fullCenter);

        const isFullBody = fullSize.y > Math.max(fullSize.x, fullSize.z) * 1.9 && fullSize.y > 0.8;

        if (isFullBody && headBone) {
          // Avatar corps complet (ex: Avaturn T2 / Ready Player Me) -> cadrage portrait cinéma tête + haut des épaules
          const headWorld = new THREE.Vector3();
          headBone.getWorldPosition(headWorld);
          const targetHeight = Math.max(0.28, fullSize.y * 0.24);
          const scale = 0.62 / targetHeight;
          root.scale.setScalar(scale);
          root.updateMatrixWorld(true);

          headBone.getWorldPosition(headWorld);
          root.position.x -= headWorld.x;
          root.position.y -= headWorld.y - 0.04;
          root.position.z -= headWorld.z;
        } else {
          // Tête seule / Buste (ex: KeenTools FaceBuilder, Avatar SDK)
          const maxDim = Math.max(fullSize.x, fullSize.y, fullSize.z, 0.001);
          const scale = 0.72 / maxDim;
          root.scale.setScalar(scale);
          root.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(root);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          root.position.sub(scaledCenter);
          root.position.y -= 0.02;
        }

        // Sauvegarder la rotation de repos des os pour y ajouter des mouvements subtils
        const baseHeadRot = headBone
          ? { x: headBone.rotation.x, y: headBone.rotation.y, z: headBone.rotation.z }
          : null;
        const baseNeckRot = neckBone
          ? { x: neckBone.rotation.x, y: neckBone.rotation.y, z: neckBone.rotation.z }
          : null;

        // Helper pour appliquer un poids de blendshape en douceur sur tous les meshes compatibles
        const morphCurrent: Record<string, number> = {};
        const setMorph = (name: string, target: number, lerpFactor: number) => {
          const prev = morphCurrent[name] ?? 0;
          const next = prev + (target - prev) * lerpFactor;
          morphCurrent[name] = next;
          for (let i = 0; i < morphMeshes.length; i++) {
            const idx = morphMeshes[i].dict[name];
            if (idx !== undefined) {
              morphMeshes[i].influences[idx] = next;
            }
          }
        };

        // Gestion du redimensionnement
        const handleResize = () => {
          if (!renderer || !container || disposed) return;
          const w = Math.max(1, container.clientWidth);
          const h = Math.max(1, container.clientHeight);
          camera.aspect = w / h;
          // Objectif portrait 85mm (zéro déformation grand-angle)
          camera.position.z = w / h < 0.85 ? 2.48 : 2.08;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        handleResize();
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);

        // === BOUCLE D'ANIMATION 60 FPS ===
        const smooth = {
          voiceOut: 0,
          voiceIn: 0,
          bass: 0,
          mid: 0,
          treble: 0,
          thinking: 0,
        };

        let nextBlinkAt = performance.now() + 2400;
        let nextSaccadeAt = performance.now() + 1800;
        let targetGazeX = 0;
        let targetGazeY = 0;
        let gazeX = 0;
        let gazeY = 0;

        const rimColorTarget = new THREE.Color();
        const rimColor2Target = new THREE.Color();

        let lastTime = performance.now();
        const startTime = lastTime;

        const animate = (now: number) => {
          if (disposed) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;
          const t = (now - startTime) / 1000;

          // 1. Métriques audio temps réel (zéro re-render React)
          const metrics = geminiLiveManager.getLiveAudioMetrics();
          const state = callStateRef.current;

          const targetOut =
            state === 'speaking' ? Math.max(metrics.output.level, 0.24) : metrics.output.level;
          const targetIn = isMutedRef.current ? 0 : metrics.input.level;
          const targetBass = metrics.output.bass;
          const targetMid = metrics.output.mid;
          const targetTreble = metrics.output.treble;
          const targetThinking =
            state === 'thinking' || state === 'connecting' || state === 'reconnecting' ? 1 : 0;

          const atk = Math.min(1, dt * 18);
          const rel = Math.min(1, dt * 8);

          smooth.voiceOut += (targetOut - smooth.voiceOut) * (targetOut > smooth.voiceOut ? atk : rel);
          smooth.voiceIn += (targetIn - smooth.voiceIn) * (targetIn > smooth.voiceIn ? atk : rel);
          smooth.bass += (targetBass - smooth.bass) * (targetBass > smooth.bass ? atk : rel);
          smooth.mid += (targetMid - smooth.mid) * (targetMid > smooth.mid ? atk : rel);
          smooth.treble += (targetTreble - smooth.treble) * (targetTreble > smooth.treble ? atk : rel);
          smooth.thinking += (targetThinking - smooth.thinking) * Math.min(1, dt * 3.5);

          // 2. Couleur dynamique des Rim Lights selon Thème / Humeur
          const pal = resolveParticlePalette(themeRef.current, moodRef.current);
          rimColorTarget.setRGB(pal.primary[0], pal.primary[1], pal.primary[2]);
          rimColor2Target.setRGB(pal.secondary[0], pal.secondary[1], pal.secondary[2]);
          rimLight.color.lerp(rimColorTarget, Math.min(1, dt * 2.5));
          rimLightRight.color.lerp(rimColor2Target, Math.min(1, dt * 2.5));
          rimLight.intensity = 2.1 + smooth.voiceOut * 1.1 + smooth.thinking * 0.6;

          // 3. Clignement naturel des paupières (toutes les 3.2 à 5.4s)
          let blinkVal = 0;
          const dtBlink = now - nextBlinkAt;
          if (dtBlink >= 0) {
            const dur = 165;
            if (dtBlink <= dur) {
              blinkVal = Math.sin((dtBlink / dur) * Math.PI);
            } else {
              nextBlinkAt = now + 3100 + Math.random() * 2600;
            }
          }

          // 4. Micro-saccades naturelles du regard
          if (now >= nextSaccadeAt) {
            nextSaccadeAt = now + 1800 + Math.random() * 2800;
            targetGazeX = (Math.random() - 0.5) * 0.26;
            targetGazeY = (Math.random() - 0.5) * 0.16;
          }
          gazeX += (targetGazeX - gazeX) * Math.min(1, dt * 5.0);
          gazeY += (targetGazeY - gazeY) * Math.min(1, dt * 5.0);

          // 5. Animation des 52 Blendshapes ARKit + Visèmes Oculus
          if (morphMeshes.length > 0) {
            const fastLerp = Math.min(1, dt * 20);
            const medLerp = Math.min(1, dt * 7);
            const slowLerp = Math.min(1, dt * 3.5);

            // Clignement
            setMorph('eyeBlinkLeft', blinkVal, Math.min(1, dt * 35));
            setMorph('eyeBlinkRight', blinkVal, Math.min(1, dt * 35));
            setMorph('eyesClosed', blinkVal, Math.min(1, dt * 35));

            // Regard vivant
            setMorph('eyeLookOutLeft', Math.max(0, gazeX), medLerp);
            setMorph('eyeLookInRight', Math.max(0, gazeX), medLerp);
            setMorph('eyeLookInLeft', Math.max(0, -gazeX), medLerp);
            setMorph('eyeLookOutRight', Math.max(0, -gazeX), medLerp);
            setMorph('eyeLookUpLeft', Math.max(0, gazeY), medLerp);
            setMorph('eyeLookUpRight', Math.max(0, gazeY), medLerp);
            setMorph('eyeLookDownLeft', Math.max(0, -gazeY), medLerp);
            setMorph('eyeLookDownRight', Math.max(0, -gazeY), medLerp);

            // Lip-Sync multi-bandes FFT (voyelles graves -> jawOpen/viseme_O, médiums -> aa/E, aigus -> stretch/SS)
            const syll = 0.62 + 0.38 * Math.sin(t * 19.5) * Math.cos(t * 7.3);
            const jawTarget = Math.min(0.68, (smooth.voiceOut * 0.55 + smooth.bass * 0.45 + smooth.mid * 0.35) * syll);
            const funnelTarget = Math.min(0.45, smooth.bass * 0.55 * (0.5 + 0.5 * Math.sin(t * 11.0)));
            const stretchTarget = Math.min(0.38, smooth.treble * 0.55 + smooth.mid * 0.22);

            setMorph('jawOpen', jawTarget, fastLerp);
            setMorph('mouthOpen', jawTarget, fastLerp);
            setMorph('viseme_aa', jawTarget * 0.92, fastLerp);
            setMorph('viseme_O', funnelTarget * 0.95, fastLerp);
            setMorph('viseme_E', Math.min(0.42, smooth.mid * 0.52), fastLerp);
            setMorph('viseme_SS', Math.min(0.35, smooth.treble * 0.5), fastLerp);
            setMorph('mouthFunnel', funnelTarget * 0.65, fastLerp);
            setMorph('mouthPucker', funnelTarget * 0.35, fastLerp);
            setMorph('mouthStretchLeft', stretchTarget * 0.5, fastLerp);
            setMorph('mouthStretchRight', stretchTarget * 0.5, fastLerp);
            setMorph('mouthLowerDownLeft', jawTarget * 0.32, fastLerp);
            setMorph('mouthLowerDownRight', jawTarget * 0.32, fastLerp);

            // Expressions d'humeur naturelles
            const activeMood = moodRef.current;
            const smile =
              activeMood === 'joy'
                ? 0.48
                : activeMood === 'affection'
                ? 0.36
                : activeMood === 'jarvis'
                ? 0.16
                : activeMood === 'calm'
                ? 0.18
                : 0.06;
            const browUp =
              activeMood === 'joy'
                ? 0.22
                : smooth.voiceOut * 0.18 + smooth.voiceIn * 0.15 + smooth.thinking * 0.14;
            const browDown = activeMood === 'intense' ? 0.28 : 0.0;
            const squint = activeMood === 'joy' ? 0.24 : activeMood === 'affection' ? 0.14 : 0.04;

            setMorph('mouthSmileLeft', smile, slowLerp);
            setMorph('mouthSmileRight', smile, slowLerp);
            setMorph('mouthSmile', smile, slowLerp);
            setMorph('cheekSquintLeft', squint, slowLerp);
            setMorph('cheekSquintRight', squint, slowLerp);
            setMorph('browInnerUp', Math.min(0.45, browUp), medLerp);
            setMorph('browOuterUpLeft', Math.min(0.35, browUp * 0.65), medLerp);
            setMorph('browOuterUpRight', Math.min(0.35, browUp * 0.65), medLerp);
            setMorph('browDownLeft', browDown, slowLerp);
            setMorph('browDownRight', browDown, slowLerp);
          }

          // 6. Respiration naturelle & mouvements doux de la tête (os ou groupe entier)
          const breathY = Math.sin(t * 1.25) * 0.008;
          avatarGroup.position.y = breathY;

          const yaw =
            Math.sin(t * 0.45) * 0.085 +
            Math.sin(t * 1.35) * (smooth.voiceOut * 0.035);
          const pitch =
            Math.cos(t * 0.35) * 0.035 +
            Math.sin(t * 2.1) * (smooth.voiceIn * 0.03 + smooth.voiceOut * 0.025);
          const roll =
            Math.sin(t * 0.32) * 0.028 +
            (moodRef.current === 'affection' ? 0.045 : 0);

          if (headBone && baseHeadRot) {
            headBone.rotation.y = baseHeadRot.y + yaw;
            headBone.rotation.x = baseHeadRot.x + pitch;
            headBone.rotation.z = baseHeadRot.z + roll;
            if (neckBone && baseNeckRot) {
              neckBone.rotation.y = baseNeckRot.y + yaw * 0.35;
              neckBone.rotation.x = baseNeckRot.x + pitch * 0.35;
            }
          } else {
            avatarGroup.rotation.y = yaw;
            avatarGroup.rotation.x = pitch;
            avatarGroup.rotation.z = roll * 0.6;
          }

          renderer.render(scene, camera);
          rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);
      } catch (err: any) {
        if (disposed) return;
        console.error('[Avatar3DCanvas] Erreur chargement .GLB:', err);
        onLoadErrorRef.current?.(
          err?.message || 'Impossible de charger ce fichier 3D (.GLB). Vérifie le format.'
        );
      }
    };

    void init();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      try {
        dracoLoader?.dispose();
      } catch {}
      try {
        renderer?.dispose();
      } catch {}
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [glbBuffer]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-[5] pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};
