import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

export function canCreateWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function createSafeRenderer(isSoftwareGl: boolean): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function setupStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  bgHex: string,
  options?: { fogNear?: number; fogFar?: number }
): void {
  const bg = new THREE.Color(bgHex);
  scene.background = bg;
  if (options?.fogNear && options?.fogFar) {
    scene.fog = new THREE.Fog(bgHex, options.fogNear, options.fogFar);
  }

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;
  pmrem.dispose();

  // Cool sky / warm cream bounce fill
  const hemi = new THREE.HemisphereLight('#F4F8FA', '#E5D3BC', 0.9);
  hemi.position.set(0, 10, 0);
  scene.add(hemi);

  // Warm key directional light
  const key = new THREE.DirectionalLight('#FFF3E0', 1.9);
  key.position.set(4.8, 7.2, 5.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 22;
  const d = 4.2;
  key.shadow.camera.left = -d;
  key.shadow.camera.right = d;
  key.shadow.camera.top = d;
  key.shadow.camera.bottom = -d;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 3.5;
  scene.add(key);

  // Subtle cool rim/backlight for sculpted Blender silhouette separation
  const rim = new THREE.DirectionalLight('#DCEEE7', 0.85);
  rim.position.set(-5.2, 4.0, -4.5);
  scene.add(rim);

  // Gentle front fill so forest green doesn't crush into black
  const fill = new THREE.DirectionalLight('#FDF6EC', 0.45);
  fill.position.set(-3.0, 2.0, 4.5);
  scene.add(fill);
}

export function createSoftContactShadow(
  radiusX: number,
  radiusZ: number,
  opacity = 0.34,
  colorHex = '#23332B'
): THREE.Mesh {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.5);
  const c = new THREE.Color(colorHex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  grad.addColorStop(0, `rgba(${r},${g},${b},${opacity})`);
  grad.addColorStop(0.5, `rgba(${r},${g},${b},${opacity * 0.42})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.004;
  return mesh;
}

export function createCrossGeometry(size = 0.56, thickness = 0.19, depth = 0.14): THREE.ExtrudeGeometry {
  const s = size / 2;
  const t = thickness / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-t, s);
  shape.lineTo(t, s);
  shape.lineTo(t, t);
  shape.lineTo(s, t);
  shape.lineTo(s, -t);
  shape.lineTo(t, -t);
  shape.lineTo(t, -s);
  shape.lineTo(-t, -s);
  shape.lineTo(-t, -t);
  shape.lineTo(-s, -t);
  shape.lineTo(-s, t);
  shape.lineTo(-t, t);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export function createBottleLabelTexture(
  storeName: string,
  primaryHex: string,
  accentHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm matte paper cream base
  ctx.fillStyle = '#FBF5EC';
  ctx.fillRect(0, 0, w, h);

  // Subtle top/bottom hairline accent bands
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, h - 18, w, 18);

  // Center emblem on front wrap area
  const cx = w * 0.5;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(cx - 28, 70, 56, 18);
  ctx.fillRect(cx - 9, 51, 18, 56);

  ctx.textAlign = 'center';
  ctx.fillStyle = primaryHex;
  ctx.font = '700 54px "Baloo 2", system-ui, sans-serif';
  const shortName = storeName.split(' ').slice(0, 2).join(' ').slice(0, 18);
  ctx.fillText(shortName, cx, 186);

  ctx.fillStyle = '#71808A';
  ctx.font = '600 24px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('NEIGHBOURHOOD PHARMACY', cx, 232);

  // Tiny crisp line markers mimicking clinical label typography
  ctx.strokeStyle = 'rgba(17, 75, 56, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 170, 266);
  ctx.lineTo(cx + 170, 266);
  ctx.stroke();

  ctx.fillStyle = '#6B7D75';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('RX  ·  QUALITY ASSURED  ·  UP', cx, 308);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy, 8);
  return tex;
}

export function createQrFaceTexture(
  storeName: string,
  primaryHex: string,
  accentHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, w, h);

  // Top forest band
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Baloo 2", system-ui, sans-serif';
  ctx.fillText(storeName.split(' ')[0] || 'OurPharma', w / 2, 56);

  // Clean QR matrix (deterministic 17x17 modules)
  const cells = 17;
  const qrSize = 320;
  const startX = (w - qrSize) / 2;
  const startY = 148;
  const mod = qrSize / cells;

  // Frame border
  ctx.strokeStyle = 'rgba(17, 75, 56, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(startX - 20, startY - 20, qrSize + 40, qrSize + 40);

  const drawFinder = (gx: number, gy: number) => {
    ctx.fillStyle = primaryHex;
    ctx.fillRect(startX + gx * mod, startY + gy * mod, 5 * mod, 5 * mod);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(startX + (gx + 1) * mod, startY + (gy + 1) * mod, 3 * mod, 3 * mod);
    ctx.fillStyle = primaryHex;
    ctx.fillRect(startX + (gx + 1.8) * mod, startY + (gy + 1.8) * mod, 1.4 * mod, 1.4 * mod);
  };

  drawFinder(0, 0);
  drawFinder(cells - 5, 0);
  drawFinder(0, cells - 5);

  ctx.fillStyle = primaryHex;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const inTL = x < 6 && y < 6;
      const inTR = x >= cells - 6 && y < 6;
      const inBL = x < 6 && y >= cells - 6;
      if (inTL || inTR || inBL) continue;
      // Deterministic decorative data pattern
      const hash = ((x * 37 + y * 53 + x * y * 13) ^ 0x5a) & 7;
      if (hash < 4) {
        ctx.fillRect(startX + x * mod + 1, startY + y * mod + 1, mod - 2, mod - 2);
      }
    }
  }

  ctx.fillStyle = primaryHex;
  ctx.font = '700 26px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('Scan for Demo Stock', w / 2, 558);

  ctx.fillStyle = '#71808A';
  ctx.font = '500 18px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('Hours · Details · Availability', w / 2, 594);

  ctx.fillStyle = accentHex;
  ctx.fillRect(w / 2 - 48, 628, 96, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy, 8);
  return tex;
}

export function createRxCardTexture(primaryHex: string, anisotropy: number): THREE.CanvasTexture {
  const w = 384;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FCF8F0';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, 24);

  ctx.fillStyle = primaryHex;
  ctx.font = '700 72px "Baloo 2", system-ui, sans-serif';
  ctx.fillText('Rx', 40, 128);

  ctx.strokeStyle = 'rgba(17, 75, 56, 0.25)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const y = 188 + i * 44;
    const endX = i === 5 ? 230 : 340 - (i % 2) * 32;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#F5B841';
  ctx.fillRect(40, 448, 120, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy, 8);
  return tex;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const m of list) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        m.dispose();
      }
    }
  });
}
