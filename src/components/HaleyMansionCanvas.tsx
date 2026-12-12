import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X } from 'lucide-react';
import { createPastelStudioEnv } from '../three/createPastelStudioEnv';
import { HaleyMansionScene } from '../three/HaleyMansionScene';
import { WEDDING_TABS } from './Navbar';
import { type CameraViewpoint, ViewpointReadout } from './ViewpointReadout';
import './HaleyMansionCanvas.css';

const DEFAULT_CAMERA_POS: [number, number, number] = [-16.5, 13.8, 17.2];
const DEFAULT_LOOK_TARGET: [number, number, number] = [0.35, 0.75, -0.2];

// Approved scene lighting & sun angle defaults (sun azimuth/elevation ready for time-of-day cycling)
const SCENE_LIGHTING = {
  exposure: 1.06,
  envIntensity: 0.5,
  sunIntensity: 3.4,
  sunAzimuthDeg: 38,
  sunElevationDeg: 40,
  sunColor: '#fff5e6',
  hemiIntensity: 1.14,
  hemiSkyColor: '#d6efff',
  hemiGroundColor: '#ebe0cf',
  bounceIntensity: 1.12,
  bounceAzimuthDeg: -129,
  bounceColor: '#a8dcff',
} as const;

const round2 = (v: number) => Math.round(v * 100) / 100;
const round1 = (v: number) => Math.round(v * 10) / 10;

function readCameraViewpoint(
  camera: THREE.OrthographicCamera,
  controls: OrbitControls,
): CameraViewpoint {
  const azimuthRad = controls.getAzimuthalAngle();
  const polarRad = controls.getPolarAngle();
  const azimuthDeg = (azimuthRad * 180) / Math.PI;
  const polarDeg = (polarRad * 180) / Math.PI;
  return {
    azimuthDeg: round1(azimuthDeg),
    azimuthRad: round2(azimuthRad),
    polarDeg: round1(polarDeg),
    polarRad: round2(polarRad),
    elevationDeg: round1(90 - polarDeg),
    distance: round2(camera.position.distanceTo(controls.target)),
    zoom: round2(camera.zoom),
    cameraPos: [round2(camera.position.x), round2(camera.position.y), round2(camera.position.z)],
    target: [round2(controls.target.x), round2(controls.target.y), round2(controls.target.z)],
  };
}

const INITIAL_VIEWPOINT: CameraViewpoint = (() => {
  const dx = DEFAULT_CAMERA_POS[0] - DEFAULT_LOOK_TARGET[0];
  const dy = DEFAULT_CAMERA_POS[1] - DEFAULT_LOOK_TARGET[1];
  const dz = DEFAULT_CAMERA_POS[2] - DEFAULT_LOOK_TARGET[2];
  const dist = Math.hypot(dx, dy, dz);
  const azimuthRad = Math.atan2(dx, dz);
  const polarRad = Math.acos(Math.max(-1, Math.min(1, dy / dist)));
  const azimuthDeg = (azimuthRad * 180) / Math.PI;
  const polarDeg = (polarRad * 180) / Math.PI;
  return {
    azimuthDeg: round1(azimuthDeg),
    azimuthRad: round2(azimuthRad),
    polarDeg: round1(polarDeg),
    polarRad: round2(polarRad),
    elevationDeg: round1(90 - polarDeg),
    distance: round2(dist),
    zoom: 1,
    cameraPos: [...DEFAULT_CAMERA_POS],
    target: [...DEFAULT_LOOK_TARGET],
  };
})();

interface HaleyMansionCanvasProps {
  /** 0..1 fade & scale progress as disco balls clear the screen */
  revealProgress: number;
  activeTab: string | null;
  onDismissTab: () => void;
}

/**
 * Renders the drag-orbitable 3D isometric Haley Mansion & grounds directly
 * over the off-white/pastel canvas with zero card, border, or text clutter.
 */
export const HaleyMansionCanvas: React.FC<HaleyMansionCanvasProps> = ({
  revealProgress,
  activeTab,
  onDismissTab,
}) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const orbitTargetRef = useRef<HTMLDivElement | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const revealRef = useRef(revealProgress);
  revealRef.current = revealProgress;

  const [hasInteracted, setHasInteracted] = useState(false);
  const [viewpoint, setViewpoint] = useState<CameraViewpoint>(INITIAL_VIEWPOINT);

  useEffect(() => {
    const canvasHost = canvasHostRef.current;
    const orbitHitArea = orbitTargetRef.current;
    if (!canvasHost || !orbitHitArea) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = SCENE_LIGHTING.exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    canvasHost.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTexture = createPastelStudioEnv(renderer);
    scene.environment = envTexture;
    scene.environmentIntensity = SCENE_LIGHTING.envIntensity;

    // Orthographic camera for true isometric architectural proportions
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 120);
    // Classic South-West isometric vantage showing:
    // grand 4-column portico & granite steps, glass conservatory veranda,
    // granite ledge waterfall pond, ceremony arbor, and connected tent + octagonal gazebo!
    camera.position.set(...DEFAULT_CAMERA_POS);

    const lookTarget = new THREE.Vector3(...DEFAULT_LOOK_TARGET);
    camera.lookAt(lookTarget);

    // Warm sunlit directional shadow key + balanced hemisphere & secondary fill lights
    const sunAzRad = (SCENE_LIGHTING.sunAzimuthDeg * Math.PI) / 180;
    const sunElRad = (SCENE_LIGHTING.sunElevationDeg * Math.PI) / 180;
    const sunR = 21.56;
    const sunPlanar = sunR * Math.cos(sunElRad);
    const sunLight = new THREE.DirectionalLight(SCENE_LIGHTING.sunColor, SCENE_LIGHTING.sunIntensity);
    sunLight.position.set(sunPlanar * Math.sin(sunAzRad), sunR * Math.sin(sunElRad), sunPlanar * Math.cos(sunAzRad));
    sunLight.castShadow = true;
    const isNarrow = window.innerWidth < 768;
    sunLight.shadow.mapSize.set(isNarrow ? 1024 : 2048, isNarrow ? 1024 : 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 42;
    sunLight.shadow.camera.left = -12.5;
    sunLight.shadow.camera.right = 12.5;
    sunLight.shadow.camera.top = 12.5;
    sunLight.shadow.camera.bottom = -12.5;
    sunLight.shadow.bias = -0.0005;

    const hemiLight = new THREE.HemisphereLight(
      SCENE_LIGHTING.hemiSkyColor,
      SCENE_LIGHTING.hemiGroundColor,
      SCENE_LIGHTING.hemiIntensity,
    );
    const bounceAzRad = (SCENE_LIGHTING.bounceAzimuthDeg * Math.PI) / 180;
    const bounceLight = new THREE.DirectionalLight(SCENE_LIGHTING.bounceColor, SCENE_LIGHTING.bounceIntensity);
    bounceLight.position.set(14.2 * Math.sin(bounceAzRad), 5, 14.2 * Math.cos(bounceAzRad));
    scene.add(sunLight, hemiLight, bounceLight);

    const estate = new HaleyMansionScene();
    scene.add(estate.root);

    // Constrained 360-degree drag-orbiting bound to the central diorama hit area
    // so vertical page scrolling stays natural above/below the estate.
    const controls = new OrbitControls(camera, orbitHitArea);
    controls.target.copy(lookTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.72;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.43;
    controls.update();

    const onControlsStart = () => setHasInteracted(true);
    let lastSig = '';
    const syncViewpoint = () => {
      const next = readCameraViewpoint(camera, controls);
      const sig = `${next.azimuthDeg}|${next.polarDeg}|${next.cameraPos.join(',')}`;
      if (sig !== lastSig) {
        lastSig = sig;
        setViewpoint(next);
      }
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', syncViewpoint);
    syncViewpoint();

    resetViewRef.current = () => {
      camera.position.set(...DEFAULT_CAMERA_POS);
      controls.target.set(...DEFAULT_LOOK_TARGET);
      controls.update();
      syncViewpoint();
    };

    const handleResize = () => {
      const width = Math.max(1, canvasHost.clientWidth);
      const height = Math.max(1, canvasHost.clientHeight);
      renderer.setSize(width, height, false);

      const aspect = width / height;
      // Fit the entire ~20.8-unit diagonal island cleanly across 360° rotation on both phones & desktops
      let halfH: number;
      let halfW: number;
      if (aspect < 0.9) {
        halfW = 11.4;
        halfH = halfW / Math.max(0.42, aspect);
      } else {
        halfH = 7.7;
        halfW = halfH * aspect;
      }

      camera.left = -halfW;
      camera.right = halfW;
      camera.top = halfH;
      camera.bottom = -halfH;
      camera.updateProjectionMatrix();
    };

    handleResize();
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvasHost);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      if (revealRef.current > 0.005) {
        const elapsed = clock.getElapsedTime();
        estate.update(elapsed);
        controls.update();
        renderer.render(scene, camera);
      }
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      resetViewRef.current = null;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', syncViewpoint);
      controls.dispose();
      estate.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === canvasHost) {
        canvasHost.removeChild(renderer.domElement);
      }
    };
  }, []);

  const scale = 0.86 + 0.14 * revealProgress;
  const isInteractive = revealProgress > 0.65;
  const selectedTab = WEDDING_TABS.find((t) => t.id === activeTab);

  return (
    <>
      <main
        className="haley-stage-layer"
        aria-hidden={!isInteractive}
        style={{
          opacity: revealProgress,
          visibility: revealProgress <= 0.005 ? 'hidden' : 'visible',
        }}
      >
        <div
          ref={canvasHostRef}
          className="haley-canvas-host"
          style={{
            transform: `scale(${scale})`,
          }}
        />

        {/* Central hit zone for drag-orbiting without hijacking outer scroll margins */}
        <div
          ref={orbitTargetRef}
          className={`haley-orbit-hitbox ${isInteractive ? 'is-interactive' : ''}`}
          role="application"
          aria-label="Interactive 3D isometric model of Haley Mansion and grounds. Drag to rotate."
        />

        {isInteractive && !hasInteracted && (
          <p className="haley-orbit-hint" aria-hidden="true">
            drag to rotate
          </p>
        )}
      </main>

      {selectedTab && isInteractive && (
        <div className="tab-preview-toast" role="status">
          <span>
            <em>{selectedTab.label}</em> — coming soon
          </span>
          <button
            type="button"
            className="tab-preview-toast__close"
            onClick={onDismissTab}
            aria-label="Dismiss notice"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <ViewpointReadout
        viewpoint={viewpoint}
        visible={isInteractive}
        onReset={() => resetViewRef.current?.()}
      />
    </>
  );
};
