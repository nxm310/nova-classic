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

        // === ÉCLAIRAGE STUDIO PORTRAIT 85MM NATUREL (SANS FUITE LUMINEUSE ARRIÈRE DANS LA BOUCHE) ===
        const hemiLight = new THREE.HemisphereLight(0xf6f8ff, 0x2a2433, 1.35);
        scene.add(hemiLight);

        // Key light principale douce chaude (avant-gauche)
        const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.65);
        keyLight.position.set(1.3, 1.4, 2.8);
        scene.add(keyLight);

        // Fill light douce (avant-droite)
        const fillLight = new THREE.DirectionalLight(0xdceeff, 0.85);
        fillLight.position.set(-1.7, 0.5, 2.2);
        scene.add(fillLight);

        // Rim / Accent lights latérales (z légèrement positif pour souligner cheveux & pommettes sans traverser la nuque !)
        const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
        rimLight.position.set(-2.1, 1.1, 0.55);
        scene.add(rimLight);

        const rimLightRight = new THREE.DirectionalLight(0x818cf8, 1.05);
        rimLightRight.position.set(2.1, 0.9, 0.55);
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
        let leftArmBone: any = null;
        let rightArmBone: any = null;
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
              if (!headMesh || /head_mesh|wolf3d_head|avatarhead|^head$|^face$/i.test(objName)) {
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
            if (!leftArmBone && /^(mixamorig\d*:?)?leftarm$/i.test(n)) {
              leftArmBone = obj;
            }
            if (!rightArmBone && /^(mixamorig\d*:?)?rightarm$/i.test(n)) {
              rightArmBone = obj;
            }
          }
        });

        // Vérifier précisément la famille de morph targets disponible pour ne JAMAIS cumuler jawOpen + mouthOpen + viseme_aa !
        const hasOculusVisemes =
          uniqueMorphNames.has('viseme_aa') && uniqueMorphNames.has('viseme_O');
        const hasArkitJaw = uniqueMorphNames.has('jawOpen');
        const hasArkitBlink =
          uniqueMorphNames.has('eyeBlinkLeft') && uniqueMorphNames.has('eyeBlinkRight');
        const hasArkitSmile =
          uniqueMorphNames.has('mouthSmileLeft') && uniqueMorphNames.has('mouthSmileRight');

        const hasLipSync =
          hasOculusVisemes || hasArkitJaw || uniqueMorphNames.has('mouthOpen');
        const hasBlink = hasArkitBlink || uniqueMorphNames.has('eyesClosed');

        onModelInfoRef.current?.({
          blendshapeCount: uniqueMorphNames.size,
          hasLipSync,
          hasBlink,
          hasHeadBone: Boolean(headBone),
        });

        // === CADRAGE AUTOMATIQUE PORTRAIT (CORPS COMPLET T-POSE / A-POSE AVATURN OU TÊTE SEULE FACEBUILDER) ===
        root.updateMatrixWorld(true);
        const fullBox = new THREE.Box3().setFromObject(root);
        const fullSize = new THREE.Vector3();
        fullBox.getSize(fullSize);

        // Si l'avatar est en T-pose (bras tendus à l'horizontale), calculer la rotation exacte en espace monde
        // pour ramener naturellement les deux bras le long du corps (~74° vers le bas), quel que soit le rig !
        const relaxArmFromTPose = (armBone: any) => {
          if (!armBone || !armBone.children || armBone.children.length === 0) return;
          root.updateMatrixWorld(true);
          const p0 = new THREE.Vector3();
          const p1 = new THREE.Vector3();
          armBone.getWorldPosition(p0);
          armBone.children[0].getWorldPosition(p1);
          const armDir = p1.sub(p0);
          if (armDir.lengthSq() < 1e-6) return;
          armDir.normalize();
          if (Math.abs(armDir.y) < 0.45 && Math.abs(armDir.x) > 0.6) {
            const side = Math.sign(armDir.x);
            const targetDir = new THREE.Vector3(side * 0.26, -0.96, 0.06).normalize();
            const worldDeltaQ = new THREE.Quaternion().setFromUnitVectors(armDir, targetDir);
            const parentWorldQ = new THREE.Quaternion();
            if (armBone.parent) {
              armBone.parent.getWorldQuaternion(parentWorldQ);
            }
            const localDeltaQ = parentWorldQ
              .clone()
              .invert()
              .multiply(worldDeltaQ)
              .multiply(parentWorldQ);
            armBone.quaternion.premultiply(localDeltaQ);
            root.updateMatrixWorld(true);
          }
        };

        relaxArmFromTPose(leftArmBone);
        relaxArmFromTPose(rightArmBone);

        const isFullBody = Boolean(headBone) && fullSize.y > 0.9;

        if (isFullBody && headBone) {
          // Normaliser la taille humaine (~1.70m -> tête ~0.24m) puis centrer exactement sur le visage (yeux/nez) !
          const scale = 1.72 / Math.max(1.2, fullSize.y);
          root.scale.setScalar(scale);
          root.updateMatrixWorld(true);

          const headWorld = new THREE.Vector3();
          headBone.getWorldPosition(headWorld);
          // L'os Head est à la base du crâne/haut du cou : le centre du visage est ~7 cm plus haut
          root.position.x -= headWorld.x;
          root.position.y -= headWorld.y + 0.065;
          root.position.z -= headWorld.z;
        } else {
          // Tête seule / Buste (ex: KeenTools FaceBuilder, Avatar SDK head)
          const maxDim = Math.max(fullSize.x, fullSize.y, fullSize.z, 0.001);
          const scale = 0.42 / maxDim;
          root.scale.setScalar(scale);
          root.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(root);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          root.position.sub(scaledCenter);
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
          // Objectif portrait 85mm (fov 22°) : distance 0.98m cadre parfaitement visage + cheveux + col !
          camera.position.z = w / h < 0.85 ? 1.22 : 0.98;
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

          // 5. Animation des 52 Blendshapes ARKit + Visèmes Oculus (SANS double/triple cumul !)
          if (morphMeshes.length > 0) {
            const fastLerp = Math.min(1, dt * 20);
            const medLerp = Math.min(1, dt * 7);
            const slowLerp = Math.min(1, dt * 3.5);

            // Clignement (légère détente naturelle des paupières au repos = 0.08 façon TalkingHead/Avaturn)
            const lidTarget = Math.min(1.0, 0.08 + blinkVal * 0.92);
            if (hasArkitBlink) {
              setMorph('eyeBlinkLeft', lidTarget, Math.min(1, dt * 35));
              setMorph('eyeBlinkRight', lidTarget, Math.min(1, dt * 35));
            } else {
              setMorph('eyesClosed', blinkVal, Math.min(1, dt * 35));
            }

            // Regard vivant
            setMorph('eyeLookOutLeft', Math.max(0, gazeX), medLerp);
            setMorph('eyeLookInRight', Math.max(0, gazeX), medLerp);
            setMorph('eyeLookInLeft', Math.max(0, -gazeX), medLerp);
            setMorph('eyeLookOutRight', Math.max(0, -gazeX), medLerp);
            setMorph('eyeLookUpLeft', Math.max(0, gazeY), medLerp);
            setMorph('eyeLookUpRight', Math.max(0, gazeY), medLerp);
            setMorph('eyeLookDownLeft', Math.max(0, -gazeY), medLerp);
            setMorph('eyeLookDownRight', Math.max(0, -gazeY), medLerp);

            // Lip-Sync réaliste multi-bandes FFT (dents & langue suivent parfaitement sans sur-ouverture !)
            const syllA = 0.5 + 0.5 * Math.sin(t * 17.0);
            const syllO = 0.5 + 0.5 * Math.cos(t * 11.5);
            const syllE = 0.5 + 0.5 * Math.sin(t * 23.0 + 1.4);
            const speechEnergy = Math.min(
              1.0,
              smooth.voiceOut * 0.72 + smooth.mid * 0.35 + smooth.bass * 0.25
            );

            if (hasOculusVisemes) {
              // Piloter exclusivement les visèmes Oculus normalisés (présents sur Head_Mesh, Teeth_Mesh & Tongue_Mesh)
              let wAA = speechEnergy * (0.35 + smooth.mid * 0.45) * syllA;
              let wO = speechEnergy * (0.25 + smooth.bass * 0.55) * syllO;
              let wE = speechEnergy * (0.20 + smooth.mid * 0.40) * syllE;
              let wSS = speechEnergy * (smooth.treble * 0.55);
              let wPP = speechEnergy > 0.05 && syllA < 0.16 ? speechEnergy * 0.35 : 0;

              // Normaliser la somme des visèmes à <= 0.62 max pour une ouverture de bouche ultra-naturelle
              const sumV = wAA + wO + wE + wSS + wPP;
              const maxOpen = 0.58;
              if (sumV > maxOpen) {
                const k = maxOpen / sumV;
                wAA *= k;
                wO *= k;
                wE *= k;
                wSS *= k;
                wPP *= k;
              }

              setMorph('viseme_aa', wAA, fastLerp);
              setMorph('viseme_O', wO, fastLerp);
              setMorph('viseme_E', wE, fastLerp);
              setMorph('viseme_SS', wSS, fastLerp);
              setMorph('viseme_PP', wPP, fastLerp);
              setMorph('jawOpen', 0, fastLerp);
              setMorph('mouthOpen', 0, fastLerp);
            } else if (hasArkitJaw) {
              const jawTarget = Math.min(0.48, speechEnergy * (0.45 + 0.35 * syllA));
              const funnelTarget = Math.min(0.32, smooth.bass * 0.45 * syllO);
              setMorph('jawOpen', jawTarget, fastLerp);
              setMorph('mouthFunnel', funnelTarget, fastLerp);
            } else {
              const openTarget = Math.min(0.48, speechEnergy * (0.45 + 0.35 * syllA));
              setMorph('mouthOpen', openTarget, fastLerp);
            }

            // Expressions d'humeur naturelles (sans cumuler mouthSmile + mouthSmileLeft/Right)
            const activeMood = moodRef.current;
            const smile =
              activeMood === 'joy'
                ? 0.44
                : activeMood === 'affection'
                ? 0.34
                : activeMood === 'jarvis'
                ? 0.16
                : activeMood === 'calm'
                ? 0.18
                : 0.06;
            const browUp =
              activeMood === 'joy'
                ? 0.22
                : smooth.voiceOut * 0.16 + smooth.voiceIn * 0.14 + smooth.thinking * 0.12;
            const browDown = activeMood === 'intense' ? 0.26 : 0.0;
            const squint = activeMood === 'joy' ? 0.22 : activeMood === 'affection' ? 0.14 : 0.04;

            if (hasArkitSmile) {
              setMorph('mouthSmileLeft', smile, slowLerp);
              setMorph('mouthSmileRight', smile, slowLerp);
            } else {
              setMorph('mouthSmile', smile, slowLerp);
            }
            setMorph('cheekSquintLeft', squint, slowLerp);
            setMorph('cheekSquintRight', squint, slowLerp);
            setMorph('browInnerUp', Math.min(0.42, browUp), medLerp);
            setMorph('browOuterUpLeft', Math.min(0.32, browUp * 0.65), medLerp);
            setMorph('browOuterUpRight', Math.min(0.32, browUp * 0.65), medLerp);
            setMorph('browDownLeft', browDown, slowLerp);
            setMorph('browDownRight', browDown, slowLerp);
          }

          // 6. Respiration naturelle & mouvements doux de la tête (os ou groupe entier)
          const breathY = Math.sin(t * 1.25) * 0.008;
          avatarGroup.position.y = breathY;

          const yaw =
            Math.sin(t * 0.45) * 0.075 +
            Math.sin(t * 1.35) * (smooth.voiceOut * 0.035);
          const pitch =
            -0.045 +
            Math.cos(t * 0.35) * 0.03 +
            Math.sin(t * 2.1) * (smooth.voiceIn * 0.03 + smooth.voiceOut * 0.022);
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
