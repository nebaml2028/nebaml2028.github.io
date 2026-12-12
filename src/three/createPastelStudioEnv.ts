import * as THREE from 'three';

/**
 * Generates an airy, natural coastal daylight studio environment map.
 * Clean silver-blue sky ambient dome and soft sunlit clouds keep window glass,
 * slate roofs, and water reflections crisp without unexpected magenta/pink tints.
 */
export function createPastelStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Clean coastal sky-blue ambient keeps glass panes and roof tiles bright and neutral
  envScene.background = new THREE.Color('#cbe2f0');

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const panels: Array<{
    color: string;
    intensity: number;
    pos: [number, number, number];
    scale: [number, number];
  }> = [
    // Crisp bright overhead & directional sky clouds
    { color: '#ffffff', intensity: 3.4, pos: [-3, 9, 5.5], scale: [4.2, 2.4] },
    { color: '#ffffff', intensity: 3.2, pos: [4.5, 7.5, 6], scale: [3.6, 2.8] },
    { color: '#ffffff', intensity: 3.0, pos: [-7.5, 4, 4.5], scale: [2.6, 3.2] },
    { color: '#fffbf2', intensity: 2.8, pos: [2, 3, 10], scale: [2.4, 1.8] },
    { color: '#ffffff', intensity: 3.0, pos: [-1.5, 6.5, -7], scale: [3.4, 2.2] },
    { color: '#fffbf2', intensity: 2.6, pos: [7.5, 1.5, 6.5], scale: [2.2, 2.2] },

    // Cool coastal azure & airy sunlit clouds distributed evenly around upper & mid horizon
    { color: '#b5e3ff', intensity: 2.1, pos: [-8, 1.5, 3.5], scale: [3.0, 2.6] },
    { color: '#c4f0f5', intensity: 2.0, pos: [6.5, 0.5, 6], scale: [2.8, 2.4] },
    { color: '#fff4d9', intensity: 2.0, pos: [8.5, 3.5, -1.5], scale: [3.0, 2.6] },
    { color: '#d4efff', intensity: 2.0, pos: [-4.5, 1.5, 7.5], scale: [2.8, 2.4] },
    { color: '#cce8ff', intensity: 2.1, pos: [2.5, 6.5, -5.5], scale: [3.4, 2.6] },
    { color: '#d9f5ea', intensity: 1.9, pos: [-6, 4.5, -5], scale: [3.0, 2.4] },
    { color: '#dff2ff', intensity: 2.0, pos: [5, -1.5, -5], scale: [3.2, 2.6] },
    { color: '#ccecff', intensity: 1.9, pos: [-1, -3.5, 8], scale: [2.6, 2.0] },

    // Soft coastal sand & light sky floor bounce cards
    { color: '#f5f2ea', intensity: 1.5, pos: [-3.5, -8.5, 3.5], scale: [4.5, 4.5] },
    { color: '#e6f4fc', intensity: 1.5, pos: [3.5, -8.5, 3.5], scale: [4.5, 4.5] },
    { color: '#eef6f9', intensity: 1.45, pos: [0, -9, -2.5], scale: [5.0, 4.5] },
  ];

  for (const spec of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color).multiplyScalar(spec.intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...spec.pos);
    mesh.scale.set(spec.scale[0], spec.scale[1], 1);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.002);

  panelGeo.dispose();
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
      obj.material.dispose();
    }
  });
  pmrem.dispose();

  return renderTarget.texture;
}
