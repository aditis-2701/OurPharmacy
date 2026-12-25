import React, { useEffect, useRef, useState } from 'react';
import type { SceneBuildContext, BuiltSceneHandle } from './BlenderCanvas';

export type PharmacySceneKind = 'hero' | 'mortar' | 'hospital' | 'qr' | 'login';

interface LazyBlenderStageProps {
  scene: PharmacySceneKind;
  primary: string;
  accent: string;
  storeName?: string;
  bgHex?: string;
  preset?: string;
  paused?: boolean;
  ariaLabel: string;
  /** If true, mounts WebGL immediately. Below-the-fold scenes wait until near viewport. */
  eager?: boolean;
  className?: string;
}

interface LoadedModules {
  BlenderCanvas: React.ComponentType<{
    buildScene: (ctx: SceneBuildContext) => BuiltSceneHandle;
    bgHex?: string;
    preset?: string;
    paused?: boolean;
    className?: string;
    ariaLabel: string;
    rebuildKey?: string;
    fallback?: React.ReactNode;
  }>;
  buildFn: (ctx: SceneBuildContext) => BuiltSceneHandle;
}

function StagePlaceholder({ bgHex, label }: { bgHex: string; label?: string }) {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-3 select-none"
      style={{ backgroundColor: bgHex }}
      aria-label={label || 'Loading 3D pharmacy illustration'}
    >
      <div className="relative w-14 h-14 flex items-center justify-center">
        <div className="absolute w-14 h-4.5 rounded-md bg-[#114B38]/14 animate-pulse" />
        <div className="absolute h-14 w-4.5 rounded-md bg-[#114B38]/14 animate-pulse" />
      </div>
      <span className="text-xs font-semibold text-[#114B38]/55">Preparing 3D view…</span>
    </div>
  );
}

export function LazyBlenderStage({
  scene,
  primary,
  accent,
  storeName = 'OurPharma',
  bgHex = '#F5E8D4',
  preset = 'counter',
  paused = false,
  ariaLabel,
  eager = false,
  className = '',
}: LazyBlenderStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldMount, setShouldMount] = useState(eager);
  const [loaded, setLoaded] = useState<LoadedModules | null>(null);

  useEffect(() => {
    if (eager || shouldMount) return;
    const node = hostRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, shouldMount]);

  useEffect(() => {
    if (!shouldMount) return;
    let active = true;

    Promise.all([import('./BlenderCanvas'), import('./pharmacyScenes')])
      .then(([canvasMod, sceneMod]) => {
        if (!active) return;
        const buildFn = (ctx: SceneBuildContext): BuiltSceneHandle => {
          switch (scene) {
            case 'hero':
              return sceneMod.buildHeroPharmacyScene(ctx, primary, accent, storeName);
            case 'mortar':
              return sceneMod.buildMortarScene(ctx, primary, accent);
            case 'hospital':
              return sceneMod.buildHospitalKitScene(ctx, primary, accent);
            case 'qr':
              return sceneMod.buildQrStandeeScene(ctx, primary, accent, storeName);
            case 'login':
              return sceneMod.buildLoginCrossScene(ctx, primary, accent);
          }
        };
        setLoaded({ BlenderCanvas: canvasMod.BlenderCanvas, buildFn });
      })
      .catch(() => {
        // Keep clean fallback placeholder if chunk fails to load offline
      });

    return () => {
      active = false;
    };
  }, [shouldMount, scene, primary, accent, storeName]);

  const rebuildKey = `${scene}-${primary}-${accent}-${storeName}`;

  return (
    <div ref={hostRef} className={`w-full h-full ${className}`}>
      {loaded ? (
        <loaded.BlenderCanvas
          buildScene={loaded.buildFn}
          bgHex={bgHex}
          preset={preset}
          paused={paused}
          rebuildKey={rebuildKey}
          ariaLabel={ariaLabel}
          fallback={<StagePlaceholder bgHex={bgHex} label={ariaLabel} />}
        />
      ) : (
        <StagePlaceholder bgHex={bgHex} label={ariaLabel} />
      )}
    </div>
  );
}
