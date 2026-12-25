import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BuiltSceneHandle, SceneBuildContext } from './BlenderCanvas';
import {
  createBottleLabelTexture,
  createCrossGeometry,
  createQrFaceTexture,
  createRxCardTexture,
  createSoftContactShadow,
} from './blenderSceneKit';

function buildPlinth(radius: number, height: number, colorHex = '#EFE3D1'): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius + 0.04, height * 0.35),
    new THREE.Vector2(radius + 0.04, height * 0.78),
    new THREE.Vector2(radius - 0.02, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 64);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildCapsule(
  colorA: string,
  colorB: string,
  length = 0.44,
  radius = 0.145
): THREE.Group {
  const group = new THREE.Group();
  const halfCyl = length * 0.44;
  const matA = new THREE.MeshPhysicalMaterial({
    color: colorA,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  const matB = new THREE.MeshPhysicalMaterial({
    color: colorB,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });

  // Left cap half
  const cylA = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, halfCyl, 32), matA);
  cylA.rotation.z = Math.PI / 2;
  cylA.position.x = -halfCyl * 0.5;
  cylA.castShadow = true;
  group.add(cylA);

  const sphA = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    matA
  );
  sphA.rotation.z = Math.PI / 2;
  sphA.position.x = -halfCyl;
  sphA.castShadow = true;
  group.add(sphA);

  // Right cap half (slightly narrower shoulder seam like real gelatin capsules)
  const rB = radius * 0.96;
  const cylB = new THREE.Mesh(new THREE.CylinderGeometry(rB, rB, halfCyl, 32), matB);
  cylB.rotation.z = Math.PI / 2;
  cylB.position.x = halfCyl * 0.5;
  cylB.castShadow = true;
  group.add(cylB);

  const sphB = new THREE.Mesh(
    new THREE.SphereGeometry(rB, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    matB
  );
  sphB.rotation.z = -Math.PI / 2;
  sphB.position.x = halfCyl;
  sphB.castShadow = true;
  group.add(sphB);

  // Thin brushed collar ring
  const seam = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.985, 0.008, 12, 32),
    new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.42, metalness: 0.1 })
  );
  seam.rotation.y = Math.PI / 2;
  group.add(seam);

  return group;
}

// ----------------------------------------------------------------------------
// 1. HERO SCENE: Sculpted Apothecary Bottle, Capsules, Blister Tray & Rx Cross
// ----------------------------------------------------------------------------
export function buildHeroPharmacyScene(
  ctx: SceneBuildContext,
  primaryHex: string,
  accentHex: string,
  storeName: string
): BuiltSceneHandle {
  const { scene, isSoftwareGl, anisotropy } = ctx;
  const turntable = new THREE.Group();
  scene.add(turntable);

  // Soft floor contact shadow
  scene.add(createSoftContactShadow(2.8, 2.3, 0.28, '#1B3027'));

  // Ground ceramic plinth
  const plinthH = 0.2;
  const plinth = buildPlinth(2.05, plinthH, '#EFE2CD');
  turntable.add(plinth);

  // Accent recessed brass inlay ring around plinth top
  const plinthRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.94, 0.018, 16, 80),
    new THREE.MeshStandardMaterial({ color: '#D3A659', roughness: 0.26, metalness: 0.85 })
  );
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = plinthH + 0.006;
  turntable.add(plinthRing);

  // --- Primary Apothecary Medicine Bottle (left-back) ---
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-0.55, plinthH, -0.18);
  bottleGroup.rotation.y = 0.28;
  turntable.add(bottleGroup);

  const bottlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.5, 0),
    new THREE.Vector2(0.56, 0.08),
    new THREE.Vector2(0.56, 1.08),
    new THREE.Vector2(0.52, 1.24),
    new THREE.Vector2(0.32, 1.44),
    new THREE.Vector2(0.28, 1.62),
    new THREE.Vector2(0.31, 1.66),
    new THREE.Vector2(0.26, 1.72),
    new THREE.Vector2(0, 1.72),
  ];
  const bottleMat = new THREE.MeshPhysicalMaterial({
    color: '#A55A23',
    roughness: 0.14,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.42,
    thickness: 0.8,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.92 : 1,
  });
  const bottleBody = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 48), bottleMat);
  bottleBody.castShadow = true;
  bottleBody.receiveShadow = true;
  bottleGroup.add(bottleBody);

  // Inner dark liquid core for realistic amber depth
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 0.86, 36),
    new THREE.MeshStandardMaterial({ color: '#4B230B', roughness: 0.18, metalness: 0.05 })
  );
  liquid.position.y = 0.48;
  bottleGroup.add(liquid);

  // Wrapped procedural paper Rx label
  const labelTex = createBottleLabelTexture(storeName, primaryHex, accentHex, anisotropy);
  const labelGeo = new THREE.CylinderGeometry(0.566, 0.566, 0.72, 48, 1, true, -Math.PI * 0.65, Math.PI * 1.3);
  const labelMesh = new THREE.Mesh(
    labelGeo,
    new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  labelMesh.position.y = 0.62;
  labelMesh.rotation.y = Math.PI * 0.18;
  labelMesh.receiveShadow = true;
  bottleGroup.add(labelMesh);

  // Ridged forest-green screw cap
  const capGroup = new THREE.Group();
  capGroup.position.y = 1.66;
  bottleGroup.add(capGroup);

  const capMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.42, metalness: 0.06 });
  const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.28, 36), capMat);
  capBase.position.y = 0.14;
  capBase.castShadow = true;
  capGroup.add(capBase);

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 36), capMat);
  capTop.position.y = 0.3;
  capTop.castShadow = true;
  capGroup.add(capTop);

  // Fluted grip ribs using InstancedMesh
  const ribGeo = new THREE.BoxGeometry(0.022, 0.23, 0.025);
  const ribCount = 24;
  const ribs = new THREE.InstancedMesh(ribGeo, capMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * 0.322, 0.14, Math.sin(angle) * 0.322);
    dummy.rotation.set(0, -angle, 0);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  ribs.computeBoundingSphere();
  capGroup.add(ribs);

  // --- Secondary Matte Ceramic Supplement Jar (right-back) ---
  const jarGroup = new THREE.Group();
  jarGroup.position.set(0.68, plinthH, -0.45);
  turntable.add(jarGroup);

  const jarPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.41, 0.07),
    new THREE.Vector2(0.41, 0.72),
    new THREE.Vector2(0.36, 0.8),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0, 0.84),
  ];
  const jarMesh = new THREE.Mesh(
    new THREE.LatheGeometry(jarPts, 40),
    new THREE.MeshStandardMaterial({ color: '#FAF3E7', roughness: 0.56, metalness: 0.02 })
  );
  jarMesh.castShadow = true;
  jarMesh.receiveShadow = true;
  jarGroup.add(jarMesh);

  // Accent band painted around jar waist
  const jarBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.413, 0.413, 0.22, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.65, metalness: 0.0 })
  );
  jarBand.position.y = 0.42;
  jarGroup.add(jarBand);

  // Brushed brass lid on ceramic jar
  const jarLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.36, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: '#D3A659', roughness: 0.25, metalness: 0.88 })
  );
  jarLid.position.y = 0.89;
  jarLid.castShadow = true;
  jarGroup.add(jarLid);

  // --- Sculpted Upright Medical Cross Emblem (right-front) ---
  const crossStand = new THREE.Group();
  crossStand.position.set(0.84, plinthH, 0.56);
  crossStand.rotation.y = -0.38;
  turntable.add(crossStand);

  const standBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.12, 36),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.58, metalness: 0.05 })
  );
  standBase.position.y = 0.06;
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  crossStand.add(standBase);

  const crossStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: '#D3A659', roughness: 0.24, metalness: 0.86 })
  );
  crossStem.position.y = 0.25;
  crossStand.add(crossStem);

  const crossMesh = new THREE.Mesh(
    createCrossGeometry(0.68, 0.23, 0.14),
    new THREE.MeshPhysicalMaterial({
      color: primaryHex,
      roughness: 0.26,
      metalness: 0.08,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    })
  );
  crossMesh.position.y = 0.72;
  crossMesh.castShadow = true;
  crossStand.add(crossMesh);

  // Subtle brass bevel border ring inside the cross front
  const crossDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: '#F5B841', roughness: 0.22, metalness: 0.85 })
  );
  crossDot.rotation.x = Math.PI / 2;
  crossDot.position.y = 0.72;
  crossStand.add(crossDot);

  // --- Blister Tablet Pack Tray (front-center) ---
  const trayGroup = new THREE.Group();
  trayGroup.position.set(-0.08, plinthH, 0.76);
  trayGroup.rotation.y = 0.22;
  turntable.add(trayGroup);

  const trayBase = new THREE.Mesh(
    new RoundedBoxGeometry(1.12, 0.06, 0.62, 4, 0.02),
    new THREE.MeshStandardMaterial({ color: '#E3E9E6', roughness: 0.36, metalness: 0.62 })
  );
  trayBase.position.y = 0.03;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  trayGroup.add(trayBase);

  const pillMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45, metalness: 0.0 });
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: '#FBFDFC',
    roughness: 0.12,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const px = -0.36 + c * 0.24;
      const pz = -0.14 + r * 0.28;
      const tablet = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 24), pillMat);
      tablet.position.set(px, 0.075, pz);
      tablet.castShadow = true;
      trayGroup.add(tablet);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        domeMat
      );
      dome.scale.set(1, 0.78, 1);
      dome.position.set(px, 0.06, pz);
      dome.renderOrder = 2;
      trayGroup.add(dome);
    }
  }

  // --- Sculpted Floating / Resting Capsules ---
  const cap1 = buildCapsule(primaryHex, '#FAF3E7', 0.48, 0.14);
  cap1.position.set(-1.18, plinthH + 0.145, 0.56);
  cap1.rotation.set(0, 0.62, 0);
  turntable.add(cap1);

  const cap2 = buildCapsule('#F08A5D', '#FFFFFF', 0.42, 0.125);
  cap2.position.set(0.18, plinthH + 0.85, 0.32);
  cap2.rotation.set(0.28, -0.5, 0.42);
  turntable.add(cap2);

  const cap3 = buildCapsule(accentHex, '#FAF3E7', 0.34, 0.105);
  cap3.position.set(-1.15, plinthH + 1.05, 0.08);
  cap3.rotation.set(-0.22, 0.8, -0.55);
  turntable.add(cap3);

  return {
    turntable,
    update(elapsed) {
      // Gentle living float ONLY on the elevated capsules + subtle cross hover
      cap2.position.y = plinthH + 0.86 + Math.sin(elapsed * 1.45) * 0.06;
      cap2.rotation.z = 0.42 + Math.sin(elapsed * 0.9) * 0.08;
      cap3.position.y = plinthH + 1.08 + Math.cos(elapsed * 1.2 + 0.7) * 0.055;
      cap3.rotation.x = -0.22 + Math.sin(elapsed * 0.7) * 0.07;
      crossMesh.rotation.y = Math.sin(elapsed * 0.75) * 0.14;
      crossDot.rotation.z = elapsed * 0.35;
    },
    getCameraTarget(preset) {
      if (preset === 'bottle') {
        return { pos: [-1.4, 1.85, 3.65], lookAt: [-0.45, 1.05, -0.1] };
      }
      if (preset === 'cross') {
        return { pos: [2.15, 1.65, 3.4], lookAt: [0.55, 0.78, 0.35] };
      }
      return { pos: [0.65, 2.25, 5.15], lookAt: [0.0, 0.82, 0.05] };
    },
  };
}

// ----------------------------------------------------------------------------
// 2. ABOUT SCENE: Ceramic Mortar & Pestle, Rx Card & Botanical Sprig
// ----------------------------------------------------------------------------
export function buildMortarScene(ctx: SceneBuildContext, primaryHex: string, accentHex: string): BuiltSceneHandle {
  const { scene, anisotropy } = ctx;
  const turntable = new THREE.Group();
  scene.add(turntable);

  scene.add(createSoftContactShadow(2.1, 1.9, 0.26, '#1B3027'));

  const plinthH = 0.16;
  turntable.add(buildPlinth(1.68, plinthH, '#EFE3D1'));

  // Ceramic Mortar bowl (hollow LatheGeometry)
  const mortarPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.58, 0.1),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.76, 0.56),
    new THREE.Vector2(0.84, 0.86),
    new THREE.Vector2(0.86, 0.94),
    new THREE.Vector2(0.74, 0.96),
    new THREE.Vector2(0.68, 0.88),
    new THREE.Vector2(0.56, 0.54),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0, 0.25),
  ];
  const mortar = new THREE.Mesh(
    new THREE.LatheGeometry(mortarPts, 52),
    new THREE.MeshStandardMaterial({ color: '#FAF3E7', roughness: 0.54, metalness: 0.02 })
  );
  mortar.position.set(-0.22, plinthH, 0.08);
  mortar.castShadow = true;
  mortar.receiveShadow = true;
  turntable.add(mortar);

  // Subtle forest-green stripe around mortar waist
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.022, 16, 60),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.45, metalness: 0.04 })
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(-0.22, plinthH + 0.58, 0.08);
  turntable.add(stripe);

  // Sculpted Wooden/Ceramic Pestle leaning naturally inside the mortar
  const pestlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.2, 0.2),
    new THREE.Vector2(0.13, 0.48),
    new THREE.Vector2(0.11, 0.92),
    new THREE.Vector2(0.14, 1.38),
    new THREE.Vector2(0.1, 1.54),
    new THREE.Vector2(0, 1.58),
  ];
  const pestle = new THREE.Mesh(
    new THREE.LatheGeometry(pestlePts, 36),
    new THREE.MeshStandardMaterial({ color: '#C6925C', roughness: 0.62, metalness: 0.02 })
  );
  pestle.position.set(-0.14, plinthH + 0.24, 0.14);
  pestle.rotation.z = -0.46;
  pestle.rotation.x = 0.18;
  pestle.castShadow = true;
  turntable.add(pestle);

  // Leaning Rx Prescription Card beside mortar
  const rxTex = createRxCardTexture(primaryHex, anisotropy);
  const rxCard = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.92, 0.04, 3, 0.015),
    new THREE.MeshStandardMaterial({ map: rxTex, roughness: 0.85, metalness: 0.0 })
  );
  rxCard.position.set(0.76, plinthH + 0.45, -0.18);
  rxCard.rotation.set(-0.16, -0.35, 0.08);
  rxCard.castShadow = true;
  turntable.add(rxCard);

  // Tiny botanical leaves (ExtrudeGeometry) sprouting beside base
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.22, 0.16, 0.14, 0.46);
  leafShape.quadraticCurveTo(0, 0.6, 0, 0.66);
  leafShape.quadraticCurveTo(-0.16, 0.44, -0.14, 0.22);
  leafShape.quadraticCurveTo(-0.12, 0.08, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.48, metalness: 0.0 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.5, metalness: 0.02 });

  const leafA = new THREE.Mesh(leafGeo, leafMat1);
  leafA.position.set(0.45, plinthH + 0.02, 0.72);
  leafA.rotation.set(-0.9, 0.6, -0.45);
  leafA.scale.setScalar(0.85);
  leafA.castShadow = true;
  turntable.add(leafA);

  const leafB = new THREE.Mesh(leafGeo, leafMat2);
  leafB.position.set(0.32, plinthH + 0.02, 0.78);
  leafB.rotation.set(-0.65, -0.35, 0.35);
  leafB.scale.setScalar(0.65);
  leafB.castShadow = true;
  turntable.add(leafB);

  const cap = buildCapsule('#F08A5D', '#FAF3E7', 0.38, 0.115);
  cap.position.set(-0.92, plinthH + 0.115, 0.64);
  cap.rotation.y = 0.75;
  turntable.add(cap);

  return {
    turntable,
    update(elapsed) {
      leafA.rotation.z = -0.45 + Math.sin(elapsed * 1.1) * 0.05;
      leafB.rotation.z = 0.35 + Math.cos(elapsed * 0.9) * 0.04;
      turntable.position.y = Math.sin(elapsed * 0.7) * 0.015;
    },
    getCameraTarget() {
      return { pos: [0.45, 2.05, 4.15], lookAt: [0.05, 0.68, 0.08] };
    },
  };
}

// ----------------------------------------------------------------------------
// 3. HOSPITAL SCENE: Medical Supply Case & Clinical Glass Vials
// ----------------------------------------------------------------------------
export function buildHospitalKitScene(ctx: SceneBuildContext, primaryHex: string, accentHex: string): BuiltSceneHandle {
  const { scene, isSoftwareGl } = ctx;
  const turntable = new THREE.Group();
  scene.add(turntable);

  scene.add(createSoftContactShadow(2.2, 1.9, 0.25, '#1B3027'));

  const plinthH = 0.14;
  turntable.add(buildPlinth(1.78, plinthH, '#E7EDE9'));

  // Sculpted Medical Supply Case
  const caseGroup = new THREE.Group();
  caseGroup.position.set(-0.34, plinthH, -0.05);
  caseGroup.rotation.y = 0.26;
  turntable.add(caseGroup);

  const caseBody = new THREE.Mesh(
    new RoundedBoxGeometry(1.56, 1.02, 0.64, 5, 0.09),
    new THREE.MeshPhysicalMaterial({
      color: '#FAF6EE',
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.3,
      clearcoatRoughness: 0.25,
    })
  );
  caseBody.position.y = 0.51;
  caseBody.castShadow = true;
  caseBody.receiveShadow = true;
  caseGroup.add(caseBody);

  // Seam band around case perimeter
  const seamBand = new THREE.Mesh(
    new RoundedBoxGeometry(1.585, 0.06, 0.665, 3, 0.02),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.45, metalness: 0.1 })
  );
  seamBand.position.y = 0.56;
  caseGroup.add(seamBand);

  // Bent Handle (TubeGeometry)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 1.0, 0),
    new THREE.Vector3(-0.28, 1.24, 0),
    new THREE.Vector3(0, 1.28, 0),
    new THREE.Vector3(0.28, 1.24, 0),
    new THREE.Vector3(0.32, 1.0, 0),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 28, 0.048, 16, false),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.42, metalness: 0.12 })
  );
  handle.castShadow = true;
  caseGroup.add(handle);

  // Brushed brass latches
  const latchMat = new THREE.MeshStandardMaterial({ color: '#D3A659', roughness: 0.24, metalness: 0.88 });
  for (const lx of [-0.46, 0.46]) {
    const latch = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 0.06, 2, 0.012), latchMat);
    latch.position.set(lx, 0.58, 0.33);
    latch.castShadow = true;
    caseGroup.add(latch);
  }

  // Sculpted cross emblem badge on front of case
  const badgeCross = new THREE.Mesh(
    createCrossGeometry(0.36, 0.12, 0.04),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.34, metalness: 0.06 })
  );
  badgeCross.position.set(0, 0.3, 0.34);
  badgeCross.castShadow = true;
  caseGroup.add(badgeCross);

  // Two clinical glass vials standing to the right
  const vialMat = new THREE.MeshPhysicalMaterial({
    color: '#EAF4F0',
    roughness: 0.08,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.72,
    thickness: 0.3,
    ior: 1.48,
    clearcoat: 1.0,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.52 : 1,
  });

  const makeVial = (x: number, z: number, h: number, bandColor: string) => {
    const g = new THREE.Group();
    g.position.set(x, plinthH, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, h, 32), vialMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.renderOrder = 2;
    g.add(body);

    const fluid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.142, h * 0.62, 28),
      new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.32, metalness: 0.0 })
    );
    fluid.position.y = h * 0.34;
    g.add(fluid);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.13, 0.12, 28),
      new THREE.MeshStandardMaterial({ color: '#CBD5D0', roughness: 0.22, metalness: 0.88 })
    );
    collar.position.y = h + 0.06;
    g.add(collar);

    const stopper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.125, 0.065, 28),
      new THREE.MeshStandardMaterial({ color: '#F08A5D', roughness: 0.58, metalness: 0.0 })
    );
    stopper.position.y = h + 0.135;
    g.add(stopper);
    return g;
  };

  turntable.add(makeVial(0.84, 0.28, 0.72, accentHex));
  turntable.add(makeVial(1.16, -0.18, 0.54, '#D3A659'));

  return {
    turntable,
    update(elapsed) {
      caseGroup.rotation.y = 0.26 + Math.sin(elapsed * 0.6) * 0.04;
    },
    getCameraTarget() {
      return { pos: [0.55, 2.05, 4.35], lookAt: [0.05, 0.62, 0.05] };
    },
  };
}

// ----------------------------------------------------------------------------
// 4. CONTACT SCENE: Sculpted Acrylic & Oak QR Billing Counter Standee
// ----------------------------------------------------------------------------
export function buildQrStandeeScene(
  ctx: SceneBuildContext,
  primaryHex: string,
  accentHex: string,
  storeName: string
): BuiltSceneHandle {
  const { scene, anisotropy } = ctx;
  const turntable = new THREE.Group();
  scene.add(turntable);

  scene.add(createSoftContactShadow(1.85, 1.45, 0.24, '#1B3027'));

  // Oak wooden slotted base
  const baseBlock = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.22, 0.54, 4, 0.04),
    new THREE.MeshStandardMaterial({ color: '#C79660', roughness: 0.64, metalness: 0.02 })
  );
  baseBlock.position.set(-0.18, 0.11, 0);
  baseBlock.castShadow = true;
  baseBlock.receiveShadow = true;
  turntable.add(baseBlock);

  // Upright tilted Acrylic/Ceramic QR Card Plate
  const plateGroup = new THREE.Group();
  plateGroup.position.set(-0.18, 0.2, 0);
  plateGroup.rotation.x = -0.14;
  turntable.add(plateGroup);

  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(1.24, 1.62, 0.075, 4, 0.04),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.34, metalness: 0.08 })
  );
  plate.position.y = 0.8;
  plate.castShadow = true;
  plateGroup.add(plate);

  const qrTex = createQrFaceTexture(storeName, primaryHex, accentHex, anisotropy);
  const qrFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.42),
    new THREE.MeshStandardMaterial({
      map: qrTex,
      roughness: 0.72,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  qrFace.position.set(0, 0.8, 0.04);
  plateGroup.add(qrFace);

  // Ceramic counter bell / puck beside standee
  const bellBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.08, 32),
    new THREE.MeshStandardMaterial({ color: '#172B24', roughness: 0.55, metalness: 0.12 })
  );
  bellBase.position.set(0.82, 0.04, 0.18);
  bellBase.castShadow = true;
  turntable.add(bellBase);

  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#D3A659', roughness: 0.2, metalness: 0.9 })
  );
  bellDome.position.set(0.82, 0.08, 0.18);
  bellDome.castShadow = true;
  turntable.add(bellDome);

  const bellPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.4, metalness: 0.05 })
  );
  bellPin.position.set(0.82, 0.36, 0.18);
  turntable.add(bellPin);

  return {
    turntable,
    update(elapsed) {
      plateGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.06;
    },
    getCameraTarget() {
      return { pos: [0.35, 1.55, 3.65], lookAt: [-0.05, 0.86, 0.0] };
    },
  };
}

// ----------------------------------------------------------------------------
// 5. LOGIN MINI BADGE: Floating Sculpted 3D Medical Cross Emblem
// ----------------------------------------------------------------------------
export function buildLoginCrossScene(ctx: SceneBuildContext, primaryHex: string, accentHex: string): BuiltSceneHandle {
  const { scene } = ctx;
  const turntable = new THREE.Group();
  scene.add(turntable);

  scene.add(createSoftContactShadow(1.25, 1.1, 0.24, '#1B3027'));

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.98, 0.14, 48),
    new THREE.MeshStandardMaterial({ color: '#EFE2CD', roughness: 0.72, metalness: 0.02 })
  );
  disc.position.y = 0.07;
  disc.receiveShadow = true;
  turntable.add(disc);

  const cross = new THREE.Mesh(
    createCrossGeometry(0.96, 0.33, 0.2),
    new THREE.MeshPhysicalMaterial({
      color: primaryHex,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    })
  );
  cross.position.y = 0.92;
  cross.castShadow = true;
  turntable.add(cross);

  const orbitCap = buildCapsule('#F08A5D', '#FFFFFF', 0.34, 0.1);
  orbitCap.position.set(0.68, 0.42, 0.22);
  orbitCap.rotation.set(0.3, -0.4, 0.45);
  turntable.add(orbitCap);

  const accentBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 24, 24),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.32, metalness: 0.05 })
  );
  accentBead.position.set(-0.62, 1.28, -0.15);
  accentBead.castShadow = true;
  turntable.add(accentBead);

  return {
    turntable,
    update(elapsed) {
      cross.rotation.y = elapsed * 0.42;
      cross.position.y = 0.92 + Math.sin(elapsed * 1.4) * 0.05;
      orbitCap.position.y = 0.42 + Math.cos(elapsed * 1.1) * 0.04;
      accentBead.position.y = 1.28 + Math.sin(elapsed * 1.6 + 1.0) * 0.045;
    },
    getCameraTarget() {
      return { pos: [0, 1.5, 3.2], lookAt: [0, 0.78, 0] };
    },
  };
}
