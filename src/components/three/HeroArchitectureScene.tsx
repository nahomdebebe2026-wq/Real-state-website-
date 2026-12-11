import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildArchitecturalModel, detectSoftwareWebGL } from './threeUtils';
import { SafeImage } from '../common/SafeImage';

interface HeroArchitectureSceneProps {
  enabled: boolean;
  fallbackImageUrl: string;
}

export function HeroArchitectureScene({ enabled, fallbackImageUrl }: HeroArchitectureSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isLowPowerMobile =
    typeof window !== 'undefined' && window.innerWidth < 768;

  const shouldRender3D = enabled && !prefersReducedMotion && !isLowPowerMobile && !webglFailed;

  useEffect(() => {
    const container = mountRef.current;
    if (!shouldRender3D || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftwareGl = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x081c15, 0.03);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        120
      );
      camera.position.set(11.5, 4.4, 13.5);
      camera.lookAt(0.5, 2.0, 0);

      const hemi = new THREE.HemisphereLight(0xc2dfc8, 0x14241c, 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.9);
      keyLight.position.set(10, 14, 9);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8bc9ad, 0.7);
      rimLight.position.set(-10, 6, -9);
      scene.add(rimLight);

      const built = buildArchitecturalModel('villa', isSoftwareGl, renderer.capabilities.getMaxAnisotropy());
      built.group.position.set(2.8, -0.4, -0.5);
      built.group.rotation.y = -0.48;
      scene.add(built.group);

      const ringGeo = new THREE.TorusGeometry(6.8, 0.018, 12, 96);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xc89d46,
        metalness: 0.9,
        roughness: 0.25,
        transparent: true,
        opacity: 0.44,
      });
      const ringOuter = new THREE.Mesh(ringGeo, ringMat);
      ringOuter.rotation.x = Math.PI / 2.25;
      ringOuter.position.set(2.8, 1.8, -0.5);
      scene.add(ringOuter);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglFailed(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const targetOffset = new THREE.Vector2();
      const currentOffset = new THREE.Vector2();

      const handlePointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        targetOffset.set(nx * 0.65, ny * 0.35);
      };
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      let frameId = 0;
      let disposed = false;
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

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.getElapsedTime();

        currentOffset.x = THREE.MathUtils.damp(currentOffset.x, targetOffset.x, 3.5, dt);
        currentOffset.y = THREE.MathUtils.damp(currentOffset.y, targetOffset.y, 3.5, dt);

        camera.position.x = 11.5 + currentOffset.x + Math.sin(elapsed * 0.18) * 0.35;
        camera.position.y = 4.4 - currentOffset.y + Math.cos(elapsed * 0.15) * 0.12;
        camera.lookAt(0.5, 1.9, 0);

        ringOuter.rotation.z = elapsed * 0.04;

        renderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        built.disposables.geometries.forEach((g) => g.dispose());
        built.disposables.materials.forEach((m) => m.dispose());
        built.disposables.textures.forEach((t) => t.dispose());
        ringGeo.dispose();
        ringMat.dispose();
        envTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglFailed(true);
    }
  }, [shouldRender3D]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#081C15]">
      <SafeImage
        src={fallbackImageUrl}
        alt="Ethiopian-inspired architectural courtyard villa demonstration concept at golden hour"
        eager
        className={`w-full h-full object-cover transition-opacity duration-700 ${
          shouldRender3D ? 'opacity-50' : 'opacity-85'
        }`}
        fallbackTitle="ESTATELY Ethiopia Demo"
      />
      {shouldRender3D && (
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#081C15]/92 via-[#0D2B22]/68 to-[#0D2B22]/32"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#081C15]/88 via-transparent to-[#081C15]/48"
        aria-hidden="true"
      />
    </div>
  );
}
