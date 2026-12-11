import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Compass, Layers, Sun } from 'lucide-react';
import { ModelPreset } from '../../types';
import { buildArchitecturalModel, detectSoftwareWebGL } from './threeUtils';

interface Property3DViewerProps {
  preset: ModelPreset;
  propertyTitle: string;
}

type CameraPresetKey = 'exterior' | 'aerial' | 'terrace' | 'cutaway';
type LightingMood = 'golden' | 'twilight' | 'daylight';

const CAMERA_PRESETS: Record<CameraPresetKey, { pos: [number, number, number]; target: [number, number, number] }> = {
  exterior: { pos: [10.5, 4.8, 11.2], target: [0, 1.8, 0] },
  aerial: { pos: [0.5, 13.5, 10.5], target: [0, 1.0, 0] },
  terrace: { pos: [5.5, 2.4, 8.2], target: [0.5, 1.4, 0.8] },
  cutaway: { pos: [8.4, 6.2, 8.4], target: [0, 2.0, 0] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

export function Property3DViewer({ preset, propertyTitle }: Property3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('exterior');
  const [lightingMood, setLightingMood] = useState<LightingMood>('golden');
  const [roofLift, setRoofLift] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controlsStateRef = useRef<{
    cameraPreset: CameraPresetKey;
    lightingMood: LightingMood;
    roofLift: number;
    transitionActive: boolean;
    triggerRender?: () => void;
  }>({
    cameraPreset: 'exterior',
    lightingMood: 'golden',
    roofLift: 0,
    transitionActive: true,
  });

  useEffect(() => {
    controlsStateRef.current.cameraPreset = cameraPreset;
    controlsStateRef.current.transitionActive = true;
    controlsStateRef.current.triggerRender?.();
  }, [cameraPreset]);

  useEffect(() => {
    controlsStateRef.current.lightingMood = lightingMood;
    controlsStateRef.current.triggerRender?.();
  }, [lightingMood]);

  useEffect(() => {
    controlsStateRef.current.roofLift = roofLift;
    controlsStateRef.current.triggerRender?.();
  }, [roofLift]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0d2b22);
      scene.fog = new THREE.FogExp2(0x0d2b22, 0.022);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        42,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        150
      );
      camera.position.set(...CAMERA_PRESETS.exterior.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 5;
      controls.maxDistance = 26;
      controls.maxPolarAngle = Math.PI / 2 - 0.04;
      controls.target.set(...CAMERA_PRESETS.exterior.target);

      const hemiLight = new THREE.HemisphereLight(0xa3c2f0, 0x2c2924, 0.7);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffe1b5, 2.0);
      keyLight.position.set(11, 14, 9);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.6);
      rimLight.position.set(-10, 7, -10);
      scene.add(rimLight);

      const built = buildArchitecturalModel(preset, isSoftwareGl, renderer.capabilities.getMaxAnisotropy());
      scene.add(built.group);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let disposed = false;
      let currentLift = 0;
      const clock = new THREE.Clock();

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const applyLightingMood = (mood: LightingMood) => {
        if (mood === 'golden') {
          scene.background = new THREE.Color(0x0d2b22);
          if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x0d2b22);
          keyLight.color.setHex(0xffd79e);
          keyLight.intensity = 2.1;
          keyLight.position.set(12, 10, 9);
          hemiLight.intensity = 0.75;
        } else if (mood === 'twilight') {
          scene.background = new THREE.Color(0x081c15);
          if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0x081c15);
          keyLight.color.setHex(0xb4dfc8);
          keyLight.intensity = 1.25;
          keyLight.position.set(-8, 12, 10);
          hemiLight.intensity = 0.58;
        } else {
          scene.background = new THREE.Color(0xe7e0d3);
          if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(0xe7e0d3);
          keyLight.color.setHex(0xfff7ea);
          keyLight.intensity = 2.3;
          keyLight.position.set(10, 16, 11);
          hemiLight.intensity = 0.95;
        }
      };

      const requestRender = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const dt = Math.min(clock.getDelta(), 0.1);
          const state = controlsStateRef.current;

          applyLightingMood(state.lightingMood);

          // Smooth roof cutaway damping
          const targetLift = (state.roofLift / 100) * 3.2;
          currentLift = isSoftwareGl
            ? targetLift
            : THREE.MathUtils.damp(currentLift, targetLift, 6.5, dt);
          built.roofGroup.position.y = currentLift;
          const liftSettled = Math.abs(currentLift - targetLift) < 0.01;

          // Smooth camera preset damping (cancelled immediately on user drag)
          let camSettled = true;
          if (state.transitionActive) {
            const presetCfg = CAMERA_PRESETS[state.cameraPreset];
            _goalPos.set(...presetCfg.pos);
            _goalTarget.set(...presetCfg.target);

            if (isSoftwareGl) {
              camera.position.copy(_goalPos);
              controls.target.copy(_goalTarget);
              state.transitionActive = false;
            } else {
              const alpha = 1 - Math.exp(-5.5 * dt);
              camera.position.lerp(_goalPos, alpha);
              controls.target.lerp(_goalTarget, alpha);
              if (
                camera.position.distanceTo(_goalPos) < 0.03 &&
                controls.target.distanceTo(_goalTarget) < 0.03
              ) {
                camera.position.copy(_goalPos);
                controls.target.copy(_goalTarget);
                state.transitionActive = false;
              } else {
                camSettled = false;
              }
            }
          }

          const needsMore = controls.update() || !liftSettled || !camSettled;
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || needsMore) {
              requestRender();
            }
          };

          if (isSoftwareGl) {
            afterDraw(done);
          } else {
            done();
          }
        });
      };

      controlsStateRef.current.triggerRender = requestRender;

      const onControlsStart = () => {
        controlsStateRef.current.transitionActive = false;
      };
      const onControlsChange = () => {
        requestRender();
      };
      controls.addEventListener('start', onControlsStart);
      controls.addEventListener('change', onControlsChange);

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      window.addEventListener('resize', handleResize);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglUnavailable(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      requestRender();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        controls.removeEventListener('start', onControlsStart);
        controls.removeEventListener('change', onControlsChange);
        controls.dispose();
        window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        built.disposables.geometries.forEach((g) => g.dispose());
        built.disposables.materials.forEach((m) => m.dispose());
        built.disposables.textures.forEach((t) => t.dispose());
        envTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglUnavailable(true);
    }
  }, [preset]);

  if (webglUnavailable) {
    return (
      <div className="w-full h-[460px] rounded-2xl bg-[#0D2B22] text-[#F8F5EE] flex flex-col items-center justify-center p-8 border border-[#DDD4C4]">
        <Compass className="w-10 h-10 text-[#C89D46] mb-3" />
        <p className="font-display text-2xl mb-1">{propertyTitle}</p>
        <p className="text-sm text-[#F8F5EE]/75 text-center max-w-md">
          Interactive 3D architectural view requires WebGL acceleration. Use the Gallery or Interactive Floor Plan tabs above to inspect the residence.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl bg-[#0D2B22] overflow-hidden border border-[#DDD4C4]">
      <div ref={mountRef} className="w-full h-full" />

      <div className="absolute top-4 left-4 pointer-events-none rounded-xl bg-[#081C15]/90 text-[#F8F5EE] px-4 py-2 border border-white/15">
        <p className="text-[11px] tracking-wider uppercase text-[#C89D46]">3D Massing Study</p>
        <p className="font-display text-base leading-tight truncate max-w-[260px]">{propertyTitle}</p>
      </div>

      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(780px,94%)] transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#081C15]/95 text-[#F8F5EE] text-xs font-medium border border-b-0 border-white/15 cursor-pointer hover:text-[#C89D46]"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}</span>
          </button>
        </div>

        <div className="rounded-xl bg-[#081C15]/95 text-[#F8F5EE] border border-white/15 px-4 py-3 flex flex-wrap items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#C89D46] shrink-0 mr-1" />
            {(['exterior', 'aerial', 'terrace', 'cutaway'] as CameraPresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setCameraPreset(key);
                  if (key === 'cutaway' && roofLift === 0) setRoofLift(65);
                  if (key !== 'cutaway' && roofLift > 0) setRoofLift(0);
                }}
                className={`px-2.5 py-1 rounded-md text-xs capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraPreset === key
                    ? 'bg-[#C89D46] text-[#081C15] font-semibold'
                    : 'text-[#F8F5EE]/80 hover:text-white bg-white/5'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#F8F5EE]/85">
            <Layers className="w-3.5 h-3.5 text-[#C89D46]" />
            <span className="whitespace-nowrap">Roof Cutaway</span>
            <input
              type="range"
              min={0}
              max={100}
              value={roofLift}
              onChange={(e) => setRoofLift(Number(e.target.value))}
              className="w-24 accent-[#C89D46] cursor-pointer"
            />
          </label>

          <div className="flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-[#C89D46] shrink-0 mr-1" />
            {(['golden', 'twilight', 'daylight'] as LightingMood[]).map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => setLightingMood(mood)}
                className={`px-2.5 py-1 rounded-md text-xs capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lightingMood === mood
                    ? 'bg-white text-[#081C15] font-semibold'
                    : 'text-[#F8F5EE]/80 hover:text-white bg-white/5'
                }`}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
