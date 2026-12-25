import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  canCreateWebGL,
  createSafeRenderer,
  detectSoftwareWebGL,
  disposeObject3D,
  setupStudioLighting,
} from './blenderSceneKit';

export interface SceneBuildContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  anisotropy: number;
}

export interface BuiltSceneHandle {
  /** Root transform rotated smoothly with pointer parallax */
  turntable: THREE.Group;
  /** Called each frame with elapsed time (seconds) and delta (seconds) */
  update?: (elapsed: number, delta: number, preset: string) => void;
  /** Optional preset camera position/target lerp */
  getCameraTarget?: (preset: string) => { pos: [number, number, number]; lookAt: [number, number, number] };
}

interface Props {
  buildScene: (ctx: SceneBuildContext) => BuiltSceneHandle;
  bgHex?: string;
  preset?: string;
  paused?: boolean;
  className?: string;
  ariaLabel: string;
  /** Rebuilds the scene when key changes (e.g. primary brand color or store name) */
  rebuildKey?: string;
  fallback?: React.ReactNode;
}

// Pre-allocated math helpers outside render loop (zero GC churn)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0.55, 0);

export function BlenderCanvas({
  buildScene,
  bgHex = '#F5E9D6',
  preset = 'default',
  paused = false,
  className = '',
  ariaLabel,
  rebuildKey = '',
  fallback,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const presetRef = useRef(preset);
  const pausedRef = useRef(paused);
  const buildRef = useRef(buildScene);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    buildRef.current = buildScene;
  }, [buildScene]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!canCreateWebGL()) {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createSafeRenderer(isSoftwareGl);
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 100);
    const height = Math.max(container.clientHeight, 100);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', ariaLabel);
    renderer.domElement.setAttribute('role', 'img');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    setupStudioLighting(scene, renderer, bgHex, { fogNear: 9, fogFar: 22 });

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 2.25, 5.2);
    camera.lookAt(0, 0.65, 0);

    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const handle = buildRef.current({ scene, camera, renderer, isSoftwareGl, anisotropy });

    if (handle.getCameraTarget) {
      const initCam = handle.getCameraTarget(presetRef.current);
      camera.position.set(initCam.pos[0], initCam.pos[1], initCam.pos[2]);
      _currentLook.set(initCam.lookAt[0], initCam.lookAt[1], initCam.lookAt[2]);
      camera.lookAt(_currentLook);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer hover + gentle drag spin state
    let pointerX = 0;
    let pointerY = 0;
    let isDragging = false;
    let lastDragX = 0;
    let dragYawOffset = 0;
    let currentRotY = 0;
    let currentRotX = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (isDragging) {
        dragYawOffset += (e.clientX - lastDragX) * 0.011;
        lastDragX = e.clientX;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastDragX = e.clientX;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
      isDragging = false;
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 60);
        const h = Math.max(Math.round(entry.contentRect.height), 60);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Pause animation loop cleanly when scrolled offscreen
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 85);
      }
    }

    function tick() {
      if (disposed) return;
      const rawDelta = Math.min(clock.getDelta(), 0.05);
      if (isVisible) {
        if (!pausedRef.current && !prefersReduced) {
          elapsed += rawDelta;
        }
        const targetRotY = dragYawOffset + pointerX * 0.24;
        const targetRotX = THREE.MathUtils.clamp(pointerY * 0.08, -0.14, 0.14);
        currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 5.5, rawDelta);
        currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 5.5, rawDelta);
        handle.turntable.rotation.y = currentRotY;
        handle.turntable.rotation.x = currentRotX;

        if (handle.getCameraTarget) {
          const camTarget = handle.getCameraTarget(presetRef.current);
          _targetPos.set(camTarget.pos[0], camTarget.pos[1], camTarget.pos[2]);
          _targetLook.set(camTarget.lookAt[0], camTarget.lookAt[1], camTarget.lookAt[2]);
          camera.position.lerp(_targetPos, 1 - Math.exp(-5.0 * rawDelta));
          _currentLook.lerp(_targetLook, 1 - Math.exp(-5.0 * rawDelta));
          camera.lookAt(_currentLook);
        }

        handle.update?.(elapsed, rawDelta, presetRef.current);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    // Initial render immediately
    handle.update?.(0, 0.016, presetRef.current);
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      io.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      disposeObject3D(scene);
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [bgHex, ariaLabel, rebuildKey]);

  if (webglUnavailable) {
    return (
      <div className={`flex items-center justify-center bg-[#F5E9D6] ${className}`}>
        {fallback ?? (
          <div className="text-center p-6 text-[#114B38]">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#114B38] flex items-center justify-center">
              <div className="w-8 h-2.5 bg-[#FDF4E7] rounded-sm" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full select-none cursor-grab active:cursor-grabbing ${className}`}
      style={{ touchAction: 'pan-y' }}
    />
  );
}
