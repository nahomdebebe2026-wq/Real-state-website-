import * as THREE from 'three';
import { ModelPreset } from '../../types';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createLimestoneTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#EAE4D7';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural stone courses and organic travertine flecks
  for (let i = 0; i < 600; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const w = 4 + (i % 14);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 174, 152, 0.16)' : 'rgba(255, 252, 245, 0.25)';
    ctx.fillRect(px, py, w, 1.5);
  }

  ctx.strokeStyle = 'rgba(140, 128, 108, 0.24)';
  ctx.lineWidth = 1;
  for (let y = 32; y < size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  bctx.strokeStyle = '#505050';
  bctx.lineWidth = 1.5;
  for (let y = 32; y < size; y += 32) {
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(size, y);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7B583B';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(55, 36, 22, 0.14)' : 'rgba(155, 118, 84, 0.12)';
    ctx.fillRect(0, i * 4, size, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 10, 22, 0.55)');
  grad.addColorStop(0.55, 'rgba(6, 10, 22, 0.22)');
  grad.addColorStop(1, 'rgba(6, 10, 22, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface BuiltArchitecture {
  group: THREE.Group;
  roofGroup: THREE.Group;
  waterMesh?: THREE.Mesh;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function buildArchitecturalModel(
  preset: ModelPreset,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): BuiltArchitecture {
  const group = new THREE.Group();
  const roofGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const stoneTex = createLimestoneTexture(maxAnisotropy);
  const woodTex = createWoodTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  textures.push(stoneTex.map, stoneTex.bumpMap, woodTex, shadowTex);

  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.025,
      color: 0xf4ede0,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2622,
      roughness: 0.65,
      metalness: 0.16,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc89d46,
      metalness: 0.92,
      roughness: 0.18,
      anisotropy: isSoftwareGl ? 0 : 0.8,
      clearcoat: 0.35,
    })
  );

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.54,
      metalness: 0.05,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd5e8df,
      metalness: 0.05,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.95,
      ior: 1.52,
      thickness: 0.6,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );

  const warmInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7e6c4,
      emissive: 0xffb85c,
      emissiveIntensity: 0.68,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x264b36,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x164a41,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })
  );

  // Soft radial contact shadow plane at y = 0.01
  const contactGeo = trackGeo(new THREE.PlaneGeometry(18, 18));
  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  const contactPlane = new THREE.Mesh(contactGeo, contactMat);
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.01;
  group.add(contactPlane);

  // Base terrain plinth (flush at y = 0)
  const plinthGeo = trackGeo(new THREE.BoxGeometry(12.6, 0.35, 9.6));
  const plinth = new THREE.Mesh(plinthGeo, darkSlateMat);
  plinth.position.set(0, 0.175, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  let waterMesh: THREE.Mesh | undefined;

  const addTreeCluster = (positions: [number, number, number][]) => {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.55, 8));
    const canopyGeo = trackGeo(new THREE.ConeGeometry(0.32, 1.35, 10));
    positions.forEach(([x, y, z], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, woodMat);
      trunk.position.y = 0.275;
      trunk.castShadow = true;
      const canopy = new THREE.Mesh(canopyGeo, foliageMat);
      canopy.position.y = 1.05;
      canopy.castShadow = true;
      tree.add(trunk, canopy);
      const scale = 0.85 + (idx % 3) * 0.15;
      tree.scale.setScalar(scale);
      tree.position.set(x, y, z);
      group.add(tree);
    });
  };

  if (preset === 'villa') {
    // 1. Stone Retaining Base
    const baseMass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 1.4, 5.2)), stoneMat);
    baseMass.position.set(-0.6, 1.05, -0.4);
    baseMass.castShadow = true;
    baseMass.receiveShadow = true;
    group.add(baseMass);

    // 2. Infinity Pool Basin & Water
    const poolRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.26, 2.8)), stoneMat);
    poolRim.position.set(1.8, 0.48, 2.4);
    poolRim.receiveShadow = true;
    group.add(poolRim);

    waterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.2, 2.4)), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(1.8, 0.62, 2.4);
    group.add(waterMesh);

    // 3. Cantilevered Main Floor Slab
    const cantileverSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.28, 4.4)), stoneMat);
    cantileverSlab.position.set(0.8, 1.88, 0.2);
    cantileverSlab.castShadow = true;
    cantileverSlab.receiveShadow = true;
    group.add(cantileverSlab);

    // 4. Warm Interior Core (visible through glass)
    const interiorCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 1.45, 3.2)), warmInteriorMat);
    interiorCore.position.set(0.4, 2.75, 0.1);
    group.add(interiorCore);

    // 5. Glass Curtain Wall Enclosure
    const glassBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 1.55, 3.8)), glassMat);
    glassBox.position.set(0.7, 2.8, 0.2);
    glassBox.renderOrder = 2;
    group.add(glassBox);

    // 6. Champagne-Brass Mullion Frame Accents
    [-2.4, -0.8, 0.8, 2.4, 3.8].forEach((mx) => {
      const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.6, 0.08)), brassMat);
      mullion.position.set(mx, 2.8, 2.1);
      mullion.castShadow = true;
      group.add(mullion);
    });

    // 7. Wood Soffit & Roof Pavilion (Cutaway movable group)
    const soffit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.12, 4.8)), woodMat);
    soffit.position.set(0.8, 3.65, 0.2);
    const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 0.24, 5.1)), darkSlateMat);
    roofCap.position.set(0.8, 3.82, 0.2);
    roofCap.castShadow = true;

    // Upper Penthouse Studio on Roof
    const upperStudio = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.15, 2.8)), stoneMat);
    upperStudio.position.set(-1.3, 4.5, -0.6);
    upperStudio.castShadow = true;
    const upperRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.16, 3.3)), brassMat);
    upperRoof.position.set(-1.3, 5.15, -0.6);
    roofGroup.add(soffit, roofCap, upperStudio, upperRoof);
    group.add(roofGroup);

    // 8. Architectural Trees
    addTreeCluster([
      [-4.8, 0.35, 2.2],
      [-5.2, 0.35, -2.5],
      [4.9, 0.35, -2.2],
    ]);
  } else if (preset === 'penthouse') {
    // 1. Podium Tower Base
    const towerLower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 2.2, 5.8)), stoneMat);
    towerLower.position.set(0, 1.45, 0);
    towerLower.castShadow = true;
    towerLower.receiveShadow = true;
    group.add(towerLower);

    // 2. Double-Height Crown Living Core
    const crownInterior = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.1, 4.6)), warmInteriorMat);
    crownInterior.position.set(0, 3.65, 0);
    group.add(crownInterior);

    // 3. Fluted Travertine Chimney Spine
    const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 3.6, 1.0)), stoneMat);
    chimney.position.set(-1.9, 4.3, -1.3);
    chimney.castShadow = true;
    group.add(chimney);

    // 4. Bronze-Framed Curtain Wall
    const glassCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 2.2, 5.2)), glassMat);
    glassCrown.position.set(0, 3.68, 0);
    glassCrown.renderOrder = 2;
    group.add(glassCrown);

    [-2.8, -1.4, 0, 1.4, 2.8].forEach((mx) => {
      const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 2.25, 0.08)), brassMat);
      mullion.position.set(mx, 3.68, 2.61);
      group.add(mullion);
    });

    // 5. Sky Loggia Terrace & Plunge Pool
    const terrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.22, 2.2)), woodMat);
    terrace.position.set(0, 2.62, 3.0);
    group.add(terrace);

    waterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 1.2)), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(1.8, 2.75, 3.05);
    group.add(waterMesh);

    // 6. Roof Crown Pergola (Cutaway group)
    const roofSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.9, 0.25, 5.8)), darkSlateMat);
    roofSlab.position.set(0, 4.9, 0);
    roofSlab.castShadow = true;
    const crownTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.1, 0.1, 6.0)), brassMat);
    crownTrim.position.set(0, 5.08, 0);
    roofGroup.add(roofSlab, crownTrim);
    group.add(roofGroup);

    addTreeCluster([
      [-3.8, 2.73, 3.2],
      [4.2, 0.35, -3.1],
    ]);
  } else if (preset === 'estate') {
    // 1. Main Limestone Villa Wing
    const mainWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 2.2, 4.2)), stoneMat);
    mainWing.position.set(-1.6, 1.45, -1.2);
    mainWing.castShadow = true;
    mainWing.receiveShadow = true;
    group.add(mainWing);

    // 2. Warm Interior Windows
    const glowStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 1.5, 4.3)), warmInteriorMat);
    glowStrip.position.set(-1.6, 1.45, -1.2);
    group.add(glowStrip);

    // 3. Stone Colonnade Pergola Wing
    const pergolaBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.24, 2.6)), stoneMat);
    pergolaBeam.position.set(2.8, 2.35, -1.2);
    pergolaBeam.castShadow = true;
    group.add(pergolaBeam);

    [0.8, 2.2, 3.6, 5.0].forEach((cx) => {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.0, 0.24)), stoneMat);
      col.position.set(cx, 1.35, -0.1);
      col.castShadow = true;
      group.add(col);
    });

    // 4. 25m Lap Pool
    const poolDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.18, 3.2)), stoneMat);
    poolDeck.position.set(0.6, 0.44, 2.2);
    group.add(poolDeck);
    waterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 2.1)), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0.6, 0.54, 2.2);
    group.add(waterMesh);

    // 5. Roof Pavilion (Cutaway group)
    const hipBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.22, 4.6)), woodMat);
    hipBase.position.set(-1.6, 2.65, -1.2);
    const upperCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.2, 4.8)), darkSlateMat);
    upperCap.position.set(-1.6, 2.86, -1.2);
    roofGroup.add(hipBase, upperCap);
    group.add(roofGroup);

    addTreeCluster([
      [-5.1, 0.35, 1.4],
      [-5.0, 0.35, -2.8],
      [4.9, 0.35, 2.1],
      [5.1, 0.35, -2.5],
    ]);
  } else {
    // Commercial Pavilion
    // 1. Twin Limestone Structural Piers
    const leftPier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 3.8, 4.8)), stoneMat);
    leftPier.position.set(-2.8, 2.25, 0);
    leftPier.castShadow = true;
    const rightPier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 3.8, 4.8)), stoneMat);
    rightPier.position.set(2.8, 2.25, 0);
    rightPier.castShadow = true;
    group.add(leftPier, rightPier);

    // 2. Central Daylight Atrium Core & Skybridge
    const atriumGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 3.4, 3.8)), warmInteriorMat);
    atriumGlow.position.set(0, 2.05, 0);
    group.add(atriumGlow);

    const skybridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.2, 1.2)), brassMat);
    skybridge.position.set(0, 2.4, 0.2);
    group.add(skybridge);

    // 3. Glass Curtain Wall Facade
    const atriumGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 3.7, 4.9)), glassMat);
    atriumGlass.position.set(0, 2.22, 0);
    atriumGlass.renderOrder = 2;
    group.add(atriumGlass);

    // 4. Sculptural Travertine Reception Plinth
    const plaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.22, 2.2)), stoneMat);
    plaza.position.set(0, 0.46, 3.2);
    group.add(plaza);

    // 5. Skylight Roof Truss (Cutaway group)
    const skylightFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.24, 5.4)), darkSlateMat);
    skylightFrame.position.set(0, 4.25, 0);
    const brassCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.35, 3.4)), brassMat);
    brassCrown.position.set(0, 4.5, 0);
    roofGroup.add(skylightFrame, brassCrown);
    group.add(roofGroup);

    addTreeCluster([
      [-4.9, 0.35, 2.8],
      [4.9, 0.35, 2.8],
    ]);
  }

  return {
    group,
    roofGroup,
    waterMesh,
    disposables: { geometries, materials, textures },
  };
}
