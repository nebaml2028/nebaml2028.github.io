import * as THREE from 'three';

export interface EstateLandmark {
  id:
    | 'mansion'
    | 'portico'
    | 'glassVeranda'
    | 'receptionTent'
    | 'octagonalGazebo'
    | 'parterreGarden'
    | 'waterfallPond'
    | 'ceremonyLawn';
  label: string;
  anchor: THREE.Vector3;
}

export const ESTATE_LANDMARKS: EstateLandmark[] = [
  { id: 'mansion', label: 'Haley Mansion', anchor: new THREE.Vector3(-1.5, 3.6, -1.2) },
  { id: 'portico', label: 'Grand Portico & Stone Steps', anchor: new THREE.Vector3(-4.5, 1.8, -1.2) },
  { id: 'glassVeranda', label: 'Glass Conservatory Veranda', anchor: new THREE.Vector3(-1.15, 1.5, 2.02) },
  { id: 'receptionTent', label: 'Reception Tent', anchor: new THREE.Vector3(3.1, 2.2, 0.55) },
  { id: 'octagonalGazebo', label: 'Gazebo Pavilion', anchor: new THREE.Vector3(3.1, 1.8, 3.3) },
  { id: 'parterreGarden', label: 'Formal Boxwood Garden', anchor: new THREE.Vector3(3.1, 1.1, -3.05) },
  { id: 'waterfallPond', label: 'Granite Ledge & Koi Pond', anchor: new THREE.Vector3(-1.8, 0.4, 3.9) },
  { id: 'ceremonyLawn', label: 'Ceremony Lawn & Arbor', anchor: new THREE.Vector3(5.6, 0.8, -3.05) },
];

function createDioramaFloorShadow(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.49);
    grad.addColorStop(0, 'rgba(38, 60, 74, 0.22)');
    grad.addColorStop(0.55, 'rgba(54, 96, 114, 0.10)');
    grad.addColorStop(1, 'rgba(54, 96, 114, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWaterRippleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8080ff';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 28; i++) {
      const cx = (Math.sin(i * 41.2) * 0.5 + 0.5) * size;
      const cy = (Math.cos(i * 73.7) * 0.5 + 0.5) * size;
      const rx = 26 + (i % 4) * 10;
      const ry = 12 + (i % 3) * 6;
      // Draw across periodic 3x3 neighbor offsets so RepeatWrapping scrolling has zero seams
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const x = cx + ox;
          const y = cy + oy;
          if (x + rx < 0 || x - rx > size || y + ry < 0 || y - ry > size) continue;
          const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
          grad.addColorStop(0, 'rgba(138, 138, 255, 0.28)');
          grad.addColorStop(0.55, 'rgba(118, 122, 255, 0.16)');
          grad.addColorStop(1, 'rgba(128, 128, 255, 0)');
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(1, ry / rx);
          ctx.translate(-x, -y);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function deterministic(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Builds an exact axis-aligned rectangular hipped roof frustum (90-degree corners,
 * zero diagonal shear) from bottom (bottomW x bottomD) at y=0 to top (topW x topD) at y=height.
 */
function createHippedRoofGeometry(
  bottomW: number,
  bottomD: number,
  topW: number,
  topD: number,
  height: number,
): THREE.BufferGeometry {
  const bw = bottomW / 2;
  const bd = bottomD / 2;
  const tw = topW / 2;
  const td = topD / 2;

  // Bottom corners (y = 0) & Top corners (y = height), ordered FL, FR, BR, BL
  const b0: [number, number, number] = [-bw, 0, bd];
  const b1: [number, number, number] = [bw, 0, bd];
  const b2: [number, number, number] = [bw, 0, -bd];
  const b3: [number, number, number] = [-bw, 0, -bd];

  const t0: [number, number, number] = [-tw, height, td];
  const t1: [number, number, number] = [tw, height, td];
  const t2: [number, number, number] = [tw, height, -td];
  const t3: [number, number, number] = [-tw, height, -td];

  const pos: number[] = [];
  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
  ) => {
    pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  };

  // 4 sloped trapezoidal sides (CCW outward)
  pushQuad(b0, b1, t1, t0); // South (+Z)
  pushQuad(b1, b2, t2, t1); // East (+X)
  pushQuad(b2, b3, t3, t2); // North (-Z)
  pushQuad(b3, b0, t0, t3); // West (-X)
  // Top deck & Bottom seal
  pushQuad(t0, t1, t2, t3);
  pushQuad(b3, b2, b1, b0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Faithful 3D isometric diorama of Haley Mansion at the Inn at Mystic (Mystic, CT),
 * modeled directly from site photography & 3D aerial views:
 * - Upper estate plateau with curved driveway & North porte-cochère (X-lattice balcony)
 * - 1904 Colonial Revival mansion: West 4-column pedimented portico (sky-blue ceiling),
 *   light silver-gray slate hipped roof, 4-sided dormers, X-lattice widow's walk,
 *   South 3-dormer facade with bull's-eye window, & East octagonal bay
 * - South-East glass conservatory veranda + rounded glass bay + breezeway
 * - Connected pitched white Reception Tent with attached Octagonal Gazebo pavilion
 * - East 4-square boxwood parterre garden
 * - Fieldstone retaining walls, granite steps, exposed coastal bedrock ledge,
 *   cascading rock waterfall & pond, ceremony lawn & arbor, and coastal cove water
 */
export class HaleyMansionScene {
  public readonly root = new THREE.Group();

  private readonly waterNormalTex: THREE.CanvasTexture;
  private readonly shadowTex: THREE.CanvasTexture;
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mats: THREE.Material[] = [];
  private readonly tentGlowMeshes: THREE.Mesh[] = [];
  private readonly waterfallStrands: THREE.Mesh[] = [];

  constructor() {
    this.waterNormalTex = createWaterRippleTexture();
    this.shadowTex = createDioramaFloorShadow();

    // Materials tailored to the Mystic CT estate + contemporary Frutiger Aero gloss
    const matClapboard = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f2ede3', roughness: 0.52, metalness: 0.02 }),
    );
    const matTrim = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28, metalness: 0.04 }),
    );
    const matPorticoCeiling = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#97c6e4', roughness: 0.52 }),
    );
    const matRoofLightSlate = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#9ba4ad',
        roughness: 0.38,
        metalness: 0.1,
        clearcoat: 0.34,
        clearcoatRoughness: 0.34,
      }),
    );
    const matDarkTrim = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#394740', roughness: 0.45 }),
    );
    const matPorchDeck = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#848e96', roughness: 0.58 }),
    );
    const matWindowGlass = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#7ac7f2',
        emissive: '#4ea7d9',
        emissiveIntensity: 0.14,
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 0.72,
        reflectivity: 0.7,
        envMapIntensity: 0.55,
      }),
    );
    const matVerandaGlass = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#bfe8ff',
        emissive: '#ffd59c',
        emissiveIntensity: 0.22,
        roughness: 0.05,
        metalness: 0.1,
        transmission: 0.36,
        transparent: true,
        opacity: 0.84,
        clearcoat: 1.0,
      }),
    );
    const matStainedGlass = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#91d7ff',
        emissive: '#ff9fb8',
        emissiveIntensity: 0.3,
        roughness: 0.06,
        clearcoat: 1.0,
      }),
    );
    const matGrassTop = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#7db974', roughness: 0.7 }),
    );
    const matGrassSlope = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#6fa969', roughness: 0.74 }),
    );
    const matGraniteWall = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#8f8981', roughness: 0.78 }),
    );
    const matBedrock = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#9c968d', roughness: 0.82, flatShading: true }),
    );
    const matBedrockDark = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#7d776f', roughness: 0.84, flatShading: true }),
    );
    const matAsphaltDrive = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#767b80', roughness: 0.8 }),
    );
    const matGravelPath = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#dfd6c7', roughness: 0.78 }),
    );
    const matEarthBase = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#c8beae', roughness: 0.82 }),
    );
    const matTentFabric = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#fcfbf7',
        roughness: 0.36,
        clearcoat: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    const matTentGlow = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#ffdf9e', transparent: true, opacity: 0.65 }),
    );
    const matPondWater = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#438a8e',
        emissive: '#1e4f54',
        emissiveIntensity: 0.2,
        roughness: 0.18,
        clearcoat: 0.36,
        normalMap: this.waterNormalTex,
        normalScale: new THREE.Vector2(0.05, 0.05),
      }),
    );
    const matCoveWater = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#58c0da',
        emissive: '#1c8396',
        emissiveIntensity: 0.14,
        roughness: 0.08,
        clearcoat: 1.0,
        normalMap: this.waterNormalTex,
        normalScale: new THREE.Vector2(0.18, 0.18),
        transparent: true,
        opacity: 0.84,
      }),
    );
    const matCascadeFoam = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: 0.78 }),
    );
    const matTrunk = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#735c4a', roughness: 0.82 }),
    );

    // Soft ambient shadow beneath the floating diorama island
    const floorShadow = this.makeMesh(
      new THREE.PlaneGeometry(23, 18),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          map: this.shadowTex,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        }),
      ),
    );
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.position.set(0.72, -0.78, -0.6);
    this.root.add(floorShadow);

    // 1. Terraced Terrain, Granite Retaining Walls, Bedrock Ledge, Pond & East River
    const { terrainGroup, sampleSlopeY } = this.buildTerrainAndGrounds(
      matEarthBase,
      matGrassTop,
      matGrassSlope,
      matGraniteWall,
      matBedrock,
      matBedrockDark,
      matAsphaltDrive,
      matGravelPath,
      matPondWater,
      matCoveWater,
      matCascadeFoam,
    );
    this.root.add(terrainGroup);

    // 2. Haley Mansion (Mystic, CT) centered on the elevated hilltop terrace
    const mansion = this.buildHaleyMansion(
      matClapboard,
      matTrim,
      matPorticoCeiling,
      matRoofLightSlate,
      matDarkTrim,
      matPorchDeck,
      matWindowGlass,
      matStainedGlass,
      matGraniteWall,
    );
    // Centered on the hilltop terrace; -X is front grand portico, +Z faces South bedrock/pond
    mansion.position.set(-1.5, 0.72, -1.2);
    this.root.add(mansion);

    // 3. Glass Conservatory Veranda + Curved Glass Bay + Breezeway + Reception Tent + Octagonal Gazebo
    this.root.add(
      this.buildVerandaAndTentComplex(
        matTrim,
        matRoofLightSlate,
        matVerandaGlass,
        matPorchDeck,
        matGraniteWall,
        matTentFabric,
        matTentGlow,
      ),
    );

    // 4. Formal East 4-Square Boxwood Parterre Garden, Floral Ceremony Frame & Ceremony Seating
    this.root.add(this.buildParterreGarden(matGravelPath, matTrim));
    this.root.add(this.buildEastCeremonyFrame(matTrim));
    this.root.add(this.buildCeremonyChairs(matTrim, sampleSlopeY));

    // 5. Ceremony Lawn Arbor overlooking Pequotsepos Brook / Cove
    this.root.add(this.buildCeremonyArbor(matTrim));

    // 6. New England Coastal Trees, Hydrangeas & Wildflower Clusters
    this.root.add(this.buildFlora(matTrunk));
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geos.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.mats.push(mat);
    return mat;
  }

  private makeMesh(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    castShadow = false,
    receiveShadow = false,
  ): THREE.Mesh {
    this.trackGeo(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  }

  /**
   * Builds a classic white X-lattice railing / balustrade segment used across
   * the porte-cochère, second-story roofs, and widow's walk.
   */
  private buildLatticeBalustrade(
    length: number,
    height: number,
    matTrim: THREE.Material,
  ): THREE.Group {
    const g = new THREE.Group();
    const topRail = this.makeMesh(new THREE.BoxGeometry(length, 0.06, 0.07), matTrim, true);
    topRail.position.y = height;
    const botRail = this.makeMesh(new THREE.BoxGeometry(length, 0.05, 0.07), matTrim, true);
    botRail.position.y = 0.03;
    g.add(topRail, botRail);

    const panels = Math.max(2, Math.round(length / 0.45));
    const step = length / panels;
    const diagLen = Math.hypot(step * 0.72, height * 0.82);
    const diagAngle = Math.atan2(height * 0.82, step * 0.72);
    const barGeo = this.trackGeo(new THREE.BoxGeometry(diagLen, 0.025, 0.03));
    const postGeo = this.trackGeo(new THREE.BoxGeometry(0.065, height + 0.06, 0.075));

    for (let i = 0; i <= panels; i++) {
      const px = -length / 2 + i * step;
      if (i === 0 || i === panels || i % 2 === 0) {
        const post = new THREE.Mesh(postGeo, matTrim);
        post.position.set(px, height / 2 + 0.02, 0);
        post.castShadow = true;
        g.add(post);
      }
      if (i < panels) {
        const cx = px + step / 2;
        const b1 = new THREE.Mesh(barGeo, matTrim);
        b1.position.set(cx, height / 2, 0);
        b1.rotation.z = diagAngle;
        const b2 = new THREE.Mesh(barGeo, matTrim);
        b2.position.set(cx, height / 2, 0);
        b2.rotation.z = -diagAngle;
        g.add(b1, b2);
      }
    }
    return g;
  }

  private buildTerrainAndGrounds(
    matEarth: THREE.Material,
    matGrassTop: THREE.Material,
    matGrassSlope: THREE.Material,
    matGraniteWall: THREE.Material,
    matBedrock: THREE.Material,
    matBedrockDark: THREE.Material,
    matDrive: THREE.Material,
    matPath: THREE.Material,
    matPond: THREE.Material,
    matCove: THREE.Material,
    matFoam: THREE.Material,
  ): { terrainGroup: THREE.Group; sampleSlopeY: (x: number, z: number) => number } {
    const group = new THREE.Group();

    // Full-footprint coastal earth/sand plinth underneath both land terrace & East submerged brook floor
    const earthBase = this.makeMesh(new THREE.BoxGeometry(17.05, 0.24, 12.5), matEarth, false, true);
    earthBase.position.set(0.725, -0.48, -0.6);
    group.add(earthBase);

    // Coastal earth side wall supporting terrestrial lawn strictly West of East river shoreline (X <= 7.45)
    const landFoundation = this.makeMesh(new THREE.BoxGeometry(15.25, 0.3, 12.5), matEarth, false, true);
    landFoundation.position.set(-0.175, -0.208, -0.6);
    group.add(landFoundation);

    // Lower hillside lawn tier (supports lower South lawn, East clearing, ceremony seating & pond basin)
    const lowerLawn = this.makeMesh(new THREE.BoxGeometry(15.05, 0.5, 12.0), matGrassSlope, true, true);
    lowerLawn.position.set(-0.075, 0.194, -0.6);
    group.add(lowerLawn);

    // Pequotsepos Brook river channel flowing past the East (+X) ceremony clearing edge (non-coplanar)
    const coveWater = this.makeMesh(new THREE.BoxGeometry(1.798, 0.336, 12.5), matCove, false, true);
    coveWater.position.set(8.351, -0.19, -0.6);
    group.add(coveWater);

    // Smoothly contoured North-East & East grassy hillside slope replacing the hard cliff drop-off
    const { mesh: eastSlopeMesh, topRimPoints, sampleSlopeY } = this.buildEastGrassySlope(matGrassTop);
    group.add(eastSlopeMesh);

    // Elevated Mansion & Garden hilltop plateau sculpted via ExtrudeGeometry so the
    // front portico steps sit completely on solid terrace lawn inside the granite retaining wall
    const plateauShape = new THREE.Shape();
    plateauShape.moveTo(-6.25, -5.8);
    plateauShape.lineTo(-1.5, -5.8);
    for (const [rx, rz] of topRimPoints) {
      plateauShape.lineTo(rx, rz);
    }
    plateauShape.lineTo(1.85, 4.55);
    plateauShape.lineTo(1.45, 2.4);
    plateauShape.lineTo(0.55, 1.6);
    plateauShape.lineTo(-1.8, 1.75);
    plateauShape.lineTo(-4.2, 1.25);
    plateauShape.lineTo(-5.68, 0.45);
    plateauShape.lineTo(-6.18, -0.52);
    plateauShape.lineTo(-6.16, -1.26);
    plateauShape.lineTo(-5.48, -2.34);
    plateauShape.lineTo(-6.25, -3.35);
    plateauShape.closePath();

    const plateauGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(plateauShape, { depth: 0.56, bevelEnabled: false }),
    );
    // ExtrudeGeometry builds in XY plane along +Z; rotate so XY -> XZ (Y stays up)
    plateauGeo.rotateX(Math.PI / 2);
    const upperPlateau = new THREE.Mesh(plateauGeo, matGrassTop);
    upperPlateau.position.set(0, 0.87, 0);
    upperPlateau.castShadow = true;
    upperPlateau.receiveShadow = true;
    group.add(upperPlateau);

    // Driveway & porte-cochère asphalt court curving on North-West side (-Z / -X, clear of front steps)
    const driveMain = this.makeMesh(new THREE.BoxGeometry(5.2, 0.05, 2.45), matDrive, false, true);
    driveMain.position.set(-3.4, 0.88, -4.55);
    group.add(driveMain);

    const driveSweptLoop = this.makeMesh(
      new THREE.CylinderGeometry(1.9, 1.9, 0.05, 28),
      matDrive,
      false,
      true,
    );
    driveSweptLoop.scale.set(1.25, 1, 0.72);
    driveSweptLoop.position.set(-3.0, 0.88, -4.25);
    group.add(driveSweptLoop);

    // Signature Curved Granite Fieldstone Retaining Wall hugging every segment of the outer plateau
    const wallSegments: Array<[[number, number], [number, number]]> = [
      // Recessed left retaining wall segment leading to left staircase pier
      [[-6.25, -3.35], [-5.48, -2.34]],
      // Right staircase pier sweeping around outside the front portico terrace to South lawn
      [[-6.16, -1.26], [-6.18, -0.52]],
      [[-6.18, -0.52], [-5.68, 0.45]],
      [[-5.68, 0.45], [-4.2, 1.25]],
      [[-4.2, 1.25], [-1.8, 1.75]],
    ];
    for (const [[ax, az], [bx, bz]] of wallSegments) {
      const dx = bx - ax;
      const dz = bz - az;
      const segLen = Math.hypot(dx, dz) + 0.08;
      const seg = this.makeMesh(new THREE.BoxGeometry(segLen, 0.74, 0.28), matGraniteWall, true, true);
      seg.position.set((ax + bx) / 2, 0.58, (az + bz) / 2);
      seg.rotation.y = -Math.atan2(dz, dx);
      group.add(seg);
    }

    // Stone Gate Piers with Lanterns flanking the LEFT-angled Granite Steps & curved stone terrace
    const pierGeo = this.trackGeo(new THREE.BoxGeometry(0.36, 0.94, 0.36));
    const lanternGeo = this.trackGeo(new THREE.SphereGeometry(0.08, 8, 8));
    const lanternMat = this.trackMat(new THREE.MeshBasicMaterial({ color: '#fff3ba' }));
    for (const [px, pz] of [
      [-5.48, -2.34],
      [-6.16, -1.26],
      [-4.2, 1.25],
      [-1.8, 1.75],
    ]) {
      const pier = new THREE.Mesh(pierGeo, matGraniteWall);
      pier.position.set(px, 0.62, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      const lamp = new THREE.Mesh(lanternGeo, lanternMat);
      lamp.position.set(px, 1.14, pz);
      group.add(pier, lamp);
    }

    // Iconic Granite Staircase breaking through the front-left terrace wall leading up toward the portico
    const stairsGroup = new THREE.Group();
    stairsGroup.position.set(-5.82, 0, -1.8);
    stairsGroup.rotation.y = Math.atan2(1.08, 0.68);
    const stepGeo = this.trackGeo(new THREE.BoxGeometry(0.96, 0.11, 0.24));
    for (let s = 0; s < 6; s++) {
      const st = new THREE.Mesh(stepGeo, matGraniteWall);
      st.position.set(0, 0.835 - s * 0.072, -0.06 - s * 0.17);
      st.castShadow = true;
      st.receiveShadow = true;
      stairsGroup.add(st);
    }
    const cheekGeo = this.trackGeo(new THREE.BoxGeometry(0.2, 0.34, 1.14));
    for (const sx of [-0.54, 0.54]) {
      const cheek = new THREE.Mesh(cheekGeo, matGraniteWall);
      cheek.position.set(sx, 0.67, -0.48);
      cheek.rotation.x = -0.4;
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      stairsGroup.add(cheek);
    }
    // Level top stone landing threshold cleanly behind step s=0 (prevents walkway clipping through top tread)
    const thresholdPad = this.makeMesh(new THREE.BoxGeometry(0.94, 0.04, 0.28), matPath, false, true);
    thresholdPad.position.set(0, 0.858, 0.18);
    stairsGroup.add(thresholdPad);
    group.add(stairsGroup);

    // Continuous curved stone walkways (upper portico-to-stairs landing + lower lawn sweep)
    const upperPathGeo = this.trackGeo(new THREE.CylinderGeometry(0.25, 0.27, 0.04, 16));
    const pathGeo = this.trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 16));
    const upperCurve = new THREE.SplineCurve([
      new THREE.Vector2(-5.24, -1.2),
      new THREE.Vector2(-5.4, -1.38),
      new THREE.Vector2(-5.5, -1.56),
    ]);
    for (const pt of upperCurve.getSpacedPoints(6)) {
      const uNode = new THREE.Mesh(upperPathGeo, matPath);
      uNode.position.set(pt.x, 0.858, pt.y);
      uNode.receiveShadow = true;
      group.add(uNode);
    }

    const lowerCurve = new THREE.SplineCurve([
      new THREE.Vector2(-6.68, -2.35),
      new THREE.Vector2(-6.92, -1.45),
      new THREE.Vector2(-6.86, -0.2),
      new THREE.Vector2(-6.4, 1.0),
      new THREE.Vector2(-5.05, 2.12),
    ]);
    for (const pt of lowerCurve.getSpacedPoints(26)) {
      const pNode = new THREE.Mesh(pathGeo, matPath);
      pNode.position.set(pt.x, 0.45, pt.y);
      pNode.receiveShadow = true;
      group.add(pNode);
    }

    // Sculpted Exposed Gray Granite Bedrock Outcrop (between Glass Veranda, Gazebo & Pond!)
    const rockSpecs: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      ry: number;
      dark?: boolean;
    }> = [
      { x: 0.45, y: 0.55, z: 2.85, sx: 2.1, sy: 0.85, sz: 1.65, ry: 0.32 },
      { x: -0.55, y: 0.48, z: 2.35, sx: 1.5, sy: 0.72, sz: 1.25, ry: -0.4, dark: true },
      { x: 1.15, y: 0.5, z: 3.65, sx: 1.45, sy: 0.65, sz: 1.35, ry: 0.7 },
      { x: -0.65, y: 0.42, z: 4.05, sx: 1.3, sy: 0.42, sz: 0.95, ry: 0.15 },
      { x: -2.8, y: 0.36, z: 2.1, sx: 1.1, sy: 0.48, sz: 0.9, ry: -0.2, dark: true },
      // Lower sweeping coastal outcrop toward South-West lawn
      { x: -4.2, y: 0.34, z: 1.85, sx: 1.35, sy: 0.35, sz: 1.0, ry: 0.45 },
    ];
    const rockGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.75, 1));
    for (const rs of rockSpecs) {
      const rock = new THREE.Mesh(rockGeo, rs.dark ? matBedrockDark : matBedrock);
      rock.position.set(rs.x, rs.y, rs.z);
      rock.scale.set(rs.sx, rs.sy, rs.sz);
      rock.rotation.set(0.12, rs.ry, -0.08);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }

    // Cascading Waterfall & Organic Stone Garden Pond (seen in images-2.jpeg & 462b1895...webp)
    const pondGeo = this.trackGeo(new THREE.CylinderGeometry(1.45, 1.32, 0.14, 24));
    // Planar XZ UV mapping prevents radial cap UV pinching & ripple distortion across pond surface
    const pondPos = pondGeo.attributes.position;
    const pondUv = pondGeo.attributes.uv;
    for (let i = 0; i < pondPos.count; i++) {
      pondUv.setXY(i, pondPos.getX(i) * 0.34 + 0.5, pondPos.getZ(i) * 0.34 + 0.5);
    }
    pondUv.needsUpdate = true;

    const pondBasin = new THREE.Mesh(pondGeo, matPond);
    pondBasin.castShadow = false;
    pondBasin.receiveShadow = true;
    pondBasin.scale.set(1.28, 1, 0.86);
    pondBasin.rotation.y = -0.25;
    pondBasin.position.set(-2.1, 0.44, 3.35);
    group.add(pondBasin);

    // Fieldstone boulders edging the pond perimeter
    const boulderGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.18, 0));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const b = new THREE.Mesh(boulderGeo, matGraniteWall);
      b.position.set(
        -2.1 + Math.cos(a) * 1.78,
        0.49,
        3.35 + Math.sin(a) * 1.18,
      );
      b.scale.set(1.2, 0.72, 1.0);
      b.rotation.y = a;
      b.castShadow = true;
      group.add(b);
    }

    // Waterfall cascading ribbons landing smoothly atop the pond edge (no mesh clipping)
    const wfGeo = this.trackGeo(new THREE.PlaneGeometry(0.28, 0.44));
    for (let w = 0; w < 3; w++) {
      const strandMat = this.trackMat(matFoam.clone());
      const strand = new THREE.Mesh(wfGeo, strandMat);
      strand.position.set(-0.98 + w * 0.14, 0.69, 2.75 + w * 0.08);
      strand.rotation.set(-0.65, -0.75, 0);
      group.add(strand);
      this.waterfallStrands.push(strand);
    }

    return { terrainGroup: group, sampleSlopeY };
  }

  private buildHaleyMansion(
    matClapboard: THREE.Material,
    matTrim: THREE.Material,
    matPorticoCeiling: THREE.Material,
    matRoofSlate: THREE.Material,
    matDarkTrim: THREE.Material,
    matPorchDeck: THREE.Material,
    matGlass: THREE.Material,
    matStainedGlass: THREE.Material,
    matStone: THREE.Material,
  ): THREE.Group {
    const m = new THREE.Group();

    // Stone foundation plinth (wider Z = 4.65 so 2 columns of windows flank both sides of the 4-column portico)
    const plinth = this.makeMesh(new THREE.BoxGeometry(4.4, 0.28, 4.78), matStone, true, true);
    plinth.position.set(0.1, 0.14, 0);
    m.add(plinth);

    // Main 2-story white clapboard Colonial Revival body (West front at -X, South lawn at +Z)
    const body = this.makeMesh(new THREE.BoxGeometry(4.2, 2.02, 4.56), matClapboard, true, true);
    body.position.set(0.1, 1.28, 0);
    m.add(body);

    // East octagonal/projecting dining bay (visible in rear 3D map screenshots 9.37.55 - 9.38.04)
    const eastBay = this.makeMesh(new THREE.CylinderGeometry(0.95, 0.95, 1.98, 6), matClapboard, true, true);
    eastBay.position.set(2.2, 1.26, -0.55);
    m.add(eastBay);

    // Dentil cornice & eaves frieze
    const cornice = this.makeMesh(new THREE.BoxGeometry(4.52, 0.14, 4.88), matTrim, true, true);
    cornice.position.set(0.1, 2.34, 0);
    m.add(cornice);

    // Iconic Light Silver-Gray Slate Rectangular Hipped Roof + X-lattice Widow's Walk
    const roof = this.makeMesh(
      createHippedRoofGeometry(4.68, 5.04, 2.02, 2.24, 1.15),
      matRoofSlate,
      true,
      true,
    );
    roof.position.set(0.1, 2.41, 0);
    m.add(roof);

    // Widow's walk flat deck + X-lattice balustrade around roof crown!
    const walkDeck = this.makeMesh(new THREE.BoxGeometry(1.98, 0.08, 2.2), matTrim, true, true);
    walkDeck.position.set(0.1, 3.55, 0);
    m.add(walkDeck);

    const wwFront = this.buildLatticeBalustrade(1.98, 0.3, matTrim);
    wwFront.position.set(0.1, 3.58, 1.08);
    const wwBack = this.buildLatticeBalustrade(1.98, 0.3, matTrim);
    wwBack.position.set(0.1, 3.58, -1.08);
    const wwLeft = this.buildLatticeBalustrade(2.2, 0.3, matTrim);
    wwLeft.rotation.y = Math.PI / 2;
    wwLeft.position.set(-0.88, 3.58, 0);
    const wwRight = this.buildLatticeBalustrade(2.2, 0.3, matTrim);
    wwRight.rotation.y = Math.PI / 2;
    wwRight.position.set(1.08, 3.58, 0);
    m.add(wwFront, wwBack, wwLeft, wwRight);

    // Two classic white-brick chimneys with dark caps
    for (const [cx, cz] of [
      [-0.45, -0.95],
      [0.85, 0.85],
    ]) {
      const chim = this.makeMesh(new THREE.BoxGeometry(0.32, 0.82, 0.32), matClapboard, true, true);
      chim.position.set(cx, 3.55, cz);
      const cap = this.makeMesh(new THREE.BoxGeometry(0.38, 0.07, 0.38), matDarkTrim, true, false);
      cap.position.set(cx, 3.98, cz);
      m.add(chim, cap);
    }

    // =========================================================================
    // WEST FRONT GRAND PORTICO (-X face): 4 monumental columns, blue ceiling,
    // triangular pediment gable, wide gray steps & white front porch balustrade
    // =========================================================================
    const porticoDeck = this.makeMesh(new THREE.BoxGeometry(1.25, 0.16, 4.74), matPorchDeck, true, true);
    porticoDeck.position.set(-2.55, 0.24, 0);
    m.add(porticoDeck);

    // Wrap-around porch balustrades on BOTH left (-Z) & right (+Z) flanking terraces
    const porchRailL = this.buildLatticeBalustrade(1.3, 0.34, matTrim);
    porchRailL.rotation.y = Math.PI / 2;
    porchRailL.position.set(-3.12, 0.32, -1.68);
    const porchRailR = this.buildLatticeBalustrade(1.3, 0.34, matTrim);
    porchRailR.rotation.y = Math.PI / 2;
    porchRailR.position.set(-3.12, 0.32, 1.68);
    const porchRailEndN = this.buildLatticeBalustrade(1.18, 0.34, matTrim);
    porchRailEndN.position.set(-2.55, 0.32, -2.33);
    const porchRailEndS = this.buildLatticeBalustrade(1.18, 0.34, matTrim);
    porchRailEndS.position.set(-2.55, 0.32, 2.33);
    m.add(porchRailL, porchRailR, porchRailEndN, porchRailEndS);

    // Wide gray front portico steps descending West (-X) squarely onto upper terrace
    const pStepGeo = this.trackGeo(new THREE.BoxGeometry(0.24, 0.065, 1.45));
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(pStepGeo, matPorchDeck);
      step.position.set(-3.26 - s * 0.21, 0.265 - s * 0.05, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      m.add(step);
    }

    // Four monumental white Corinthian columns on West (-X) portico
    const colGeo = this.trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 2.02, 16));
    const capGeo = this.trackGeo(new THREE.BoxGeometry(0.25, 0.11, 0.25));
    for (const cz of [-0.94, -0.32, 0.32, 0.94]) {
      const col = new THREE.Mesh(colGeo, matTrim);
      col.position.set(-2.98, 1.32, cz);
      col.castShadow = true;
      col.receiveShadow = true;

      const cap = new THREE.Mesh(capGeo, matTrim);
      cap.position.set(-2.98, 2.31, cz);
      m.add(col, cap);
    }

    // Sky-blue portico soffit ceiling & white entablature
    const entablature = this.makeMesh(new THREE.BoxGeometry(1.28, 0.22, 2.22), matTrim, true, true);
    entablature.position.set(-2.56, 2.44, 0);
    const blueCeiling = this.makeMesh(new THREE.BoxGeometry(1.12, 0.04, 2.04), matPorticoCeiling);
    blueCeiling.position.set(-2.56, 2.32, 0);
    m.add(entablature, blueCeiling);

    // Triangular Portico Pediment Gable facing West (-X)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.12, 0);
    gableShape.lineTo(1.12, 0);
    gableShape.lineTo(0, 0.64);
    gableShape.closePath();
    const gableGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(gableShape, { depth: 1.28, bevelEnabled: false }),
    );
    gableGeo.rotateY(Math.PI / 2);
    const gable = new THREE.Mesh(gableGeo, matTrim);
    gable.position.set(-3.2, 2.54, 0);
    gable.castShadow = true;
    gable.receiveShadow = true;
    m.add(gable);

    const pedRoofGeo = this.trackGeo(new THREE.BoxGeometry(1.42, 0.07, 1.34));
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(pedRoofGeo, matRoofSlate);
      slope.position.set(-2.54, 2.88, side * 0.58);
      slope.rotation.x = side * 0.52;
      slope.castShadow = true;
      m.add(slope);
    }

    // Grand Arched Front Entry Door + Pastel Stained-Glass Fanlight under Portico (-X face)
    const doorFrame = this.makeMesh(new THREE.BoxGeometry(0.08, 1.05, 0.86), matTrim);
    doorFrame.position.set(-2.01, 0.84, 0);
    const doorFanlight = this.makeMesh(new THREE.CircleGeometry(0.38, 16, 0, Math.PI), matStainedGlass);
    doorFanlight.rotation.y = -Math.PI / 2;
    doorFanlight.position.set(-2.06, 1.24, 0);
    const doorLeaf = this.makeMesh(new THREE.PlaneGeometry(0.56, 0.78), matTrim);
    doorLeaf.rotation.y = -Math.PI / 2;
    doorLeaf.position.set(-2.06, 0.76, 0);
    m.add(doorFrame, doorFanlight, doorLeaf);

    // =========================================================================
    // NORTH PORTE-COCHÈRE (-Z side): Covered carriage porch with X-lattice balcony
    // =========================================================================
    const porteRoof = this.makeMesh(new THREE.BoxGeometry(1.85, 0.16, 1.55), matTrim, true, true);
    porteRoof.position.set(-1.15, 1.48, -3.02);
    const porteDeck = this.makeMesh(new THREE.BoxGeometry(1.75, 0.05, 1.45), matPorchDeck, false, true);
    porteDeck.position.set(-1.15, 1.58, -3.02);
    m.add(porteRoof, porteDeck);

    // Blue ceiling under porte-cochère & 2 columns on stone piers
    const porteBlue = this.makeMesh(new THREE.BoxGeometry(1.65, 0.04, 1.35), matPorticoCeiling);
    porteBlue.position.set(-1.15, 1.39, -3.02);
    m.add(porteBlue);

    for (const px of [-1.92, -0.38]) {
      const pier = this.makeMesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), matStone, true, true);
      pier.position.set(px, 0.17, -3.65);
      const col = this.makeMesh(new THREE.CylinderGeometry(0.08, 0.095, 1.12, 12), matTrim, true, true);
      col.position.set(px, 0.9, -3.65);
      m.add(pier, col);
    }

    // X-lattice rooftop balustrade on porte-cochère!
    const pRailN = this.buildLatticeBalustrade(1.78, 0.32, matTrim);
    pRailN.position.set(-1.15, 1.58, -3.74);
    const pRailW = this.buildLatticeBalustrade(1.48, 0.32, matTrim);
    pRailW.rotation.y = Math.PI / 2;
    pRailW.position.set(-2.02, 1.58, -3.02);
    const pRailE = this.buildLatticeBalustrade(1.48, 0.32, matTrim);
    pRailE.rotation.y = Math.PI / 2;
    pRailE.position.set(-0.28, 1.58, -3.02);
    m.add(pRailN, pRailW, pRailE);

    // =========================================================================
    // DORMER WINDOWS (4 sides) & MULTI-PANED WINDOWS + SOUTH BULL'S-EYE WINDOW
    // =========================================================================
    const buildDormer = (x: number, y: number, z: number, rotY: number) => {
      const dg = new THREE.Group();
      const box = this.makeMesh(new THREE.BoxGeometry(0.48, 0.44, 0.56), matClapboard, true);
      const cap = this.makeMesh(new THREE.ConeGeometry(0.4, 0.26, 4), matRoofSlate, true);
      cap.rotation.y = Math.PI / 4;
      cap.position.y = 0.34;
      const pane = this.makeMesh(new THREE.PlaneGeometry(0.28, 0.3), matGlass);
      pane.position.z = 0.29;
      dg.add(box, cap, pane);
      dg.position.set(x, y, z);
      dg.rotation.y = rotY;
      m.add(dg);
    };

    // South lawn side (+Z): 3 iconic dormers
    for (const dx of [-1.15, 0.1, 1.35]) {
      buildDormer(dx, 2.94, 1.72, 0);
    }
    // North driveway side (-Z): 2 dormers
    for (const dx of [-0.75, 0.95]) {
      buildDormer(dx, 2.94, -1.72, Math.PI);
    }
    // West portico side (-X): 2 dormers flanking pediment
    for (const dz of [-1.45, 1.45]) {
      buildDormer(-1.54, 2.94, dz, -Math.PI / 2);
    }
    // East garden side (+X): 2 dormers
    for (const dz of [-1.15, 1.15]) {
      buildDormer(1.74, 2.94, dz, Math.PI / 2);
    }

    // Window frames & glossy multi-paned glass on all elevations
    const wfGeo = this.trackGeo(new THREE.BoxGeometry(0.4, 0.54, 0.05));
    const wgGeo = this.trackGeo(new THREE.PlaneGeometry(0.3, 0.44));
    const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
      const nX = Math.sin(rotY);
      const nZ = Math.cos(rotY);
      const wf = new THREE.Mesh(wfGeo, matTrim);
      wf.rotation.y = rotY;
      wf.position.set(wx + nX * 0.01, wy, wz + nZ * 0.01);
      const wg = new THREE.Mesh(wgGeo, matGlass);
      wg.rotation.y = rotY;
      wg.position.set(wx + nX * 0.038, wy, wz + nZ * 0.038);
      m.add(wf, wg);
    };

    // South side (+Z): second floor windows + central signature oval bull's-eye window!
    for (const wx of [-1.35, -0.68, 0.78, 1.48]) {
      addWindow(wx, 1.88, 2.28, 0);
    }
    const bullseyeRing = this.makeMesh(new THREE.TorusGeometry(0.18, 0.035, 8, 18), matTrim);
    bullseyeRing.position.set(0.06, 1.88, 2.3);
    const bullseyeGlass = this.makeMesh(new THREE.CircleGeometry(0.17, 16), matStainedGlass);
    bullseyeGlass.position.set(0.06, 1.88, 2.32);
    m.add(bullseyeRing, bullseyeGlass);

    // West front (-X): TWO columns of windows flanking BOTH left (-Z) & right (+Z) of the 4-column portico!
    for (const wz of [-1.92, -1.36, 1.36, 1.92]) {
      for (const wy of [0.88, 1.82]) {
        addWindow(-2.01, wy, wz, -Math.PI / 2);
      }
    }
    // Second-floor windows tucked directly behind the 4 columns above the arched entry
    for (const wz of [-0.42, 0.42]) {
      addWindow(-2.01, 1.82, wz, -Math.PI / 2);
    }

    // North side (-Z) windows
    for (const wx of [-1.35, 0.25, 1.35]) {
      for (const wy of [0.88, 1.82]) {
        addWindow(wx, wy, -2.28, Math.PI);
      }
    }

    // East garden facade (+X): stacked sash windows + projecting hexagonal bay windows facing clearing
    for (const wy of [0.88, 1.82]) {
      addWindow(2.2, wy, -1.82, Math.PI / 2);
      addWindow(2.612, wy, -1.263, (5 * Math.PI) / 6);
    }
    addWindow(3.023, 1.82, -0.55, Math.PI / 2);

    return m;
  }

  private buildVerandaAndTentComplex(
    matTrim: THREE.Material,
    matRoofSlate: THREE.Material,
    matVerandaGlass: THREE.Material,
    matPorchDeck: THREE.Material,
    matStone: THREE.Material,
    matTentFabric: THREE.Material,
    matTentGlow: THREE.Material,
  ): THREE.Group {
    const complex = new THREE.Group();

    // 1. South Glass Conservatory Veranda perched over stone foundation (+Z of mansion)
    const vStone = this.makeMesh(new THREE.BoxGeometry(3.5, 0.42, 1.95), matStone, true, true);
    vStone.position.set(-1.15, 0.72, 2.02);
    complex.add(vStone);

    const vDeck = this.makeMesh(new THREE.BoxGeometry(3.6, 0.1, 2.02), matPorchDeck, true, true);
    vDeck.position.set(-1.15, 0.96, 2.02);
    complex.add(vDeck);

    // Glass veranda walls + crisp dark veranda mullions (matching real Mystic veranda photos)
    const vGlassBox = this.makeMesh(new THREE.BoxGeometry(3.46, 0.86, 1.92), matVerandaGlass, false, true);
    vGlassBox.position.set(-1.15, 1.42, 2.02);
    complex.add(vGlassBox);

    const matMullion = this.trackMat(new THREE.MeshStandardMaterial({ color: '#4c575e', roughness: 0.45 }));
    const mPostGeo = this.trackGeo(new THREE.BoxGeometry(0.055, 0.88, 0.055));
    for (const mx of [-2.85, -2.0, -1.15, -0.3, 0.55]) {
      for (const mz of [1.08, 2.96]) {
        const mp = new THREE.Mesh(mPostGeo, matMullion);
        mp.position.set(mx, 1.42, mz);
        complex.add(mp);
      }
    }
    const vRailF = this.makeMesh(new THREE.BoxGeometry(3.5, 0.05, 0.06), matMullion);
    vRailF.position.set(-1.15, 1.32, 2.98);
    const vRailS = this.makeMesh(new THREE.BoxGeometry(0.06, 0.05, 1.96), matMullion);
    vRailS.position.set(-2.88, 1.32, 2.02);
    complex.add(vRailF, vRailS);

    const vRoof = this.makeMesh(new THREE.BoxGeometry(3.7, 0.1, 2.12), matTentFabric, true, true);
    vRoof.position.set(-1.15, 1.9, 2.02);
    complex.add(vRoof);

    // White X-lattice balcony railing along top of veranda above south wall
    const topBal = this.buildLatticeBalustrade(3.5, 0.28, matTrim);
    topBal.position.set(-1.15, 2.22, 1.12);
    complex.add(topBal);

    // Rounded glass conservatory sunroom bay in the South-East inner corner
    const bayBase = this.makeMesh(new THREE.CylinderGeometry(0.88, 0.92, 0.85, 14), matVerandaGlass, true);
    bayBase.position.set(0.95, 1.38, 0.85);
    const bayRoof = this.makeMesh(new THREE.ConeGeometry(0.98, 0.45, 14), matRoofSlate, true);
    bayRoof.position.set(0.95, 2.02, 0.85);
    complex.add(bayBase, bayRoof);

    // Covered white colonnade breezeway connecting mansion east side directly to reception tent
    const breezeRoof = this.makeMesh(new THREE.BoxGeometry(1.4, 0.16, 1.1), matTentFabric, true, true);
    breezeRoof.position.set(1.25, 1.72, -0.35);
    complex.add(breezeRoof);

    const bPostGeo = this.trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.84, 8));
    for (const bx of [0.8, 1.55]) {
      for (const bz of [-0.75, 0.05]) {
        const post = new THREE.Mesh(bPostGeo, matTrim);
        post.position.set(bx, 1.28, bz);
        post.castShadow = true;
        complex.add(post);
      }
    }

    // 2. Large Pitched White Reception Tent SQUARE WITH MANSION (rotation.y = 0, running North-South +Z
    // so the attached Octagonal Gazebo at its +Z end faces the same direction as the glass veranda)
    const tentGroup = new THREE.Group();
    tentGroup.position.set(3.1, 0.85, 0.55);
    tentGroup.rotation.y = 0;

    const tentBase = this.makeMesh(new THREE.BoxGeometry(2.75, 0.26, 4.45), matStone, true, true);
    tentBase.position.y = 0.08;
    tentGroup.add(tentBase);

    // Warm interior hardwood floor & 6 draped round reception tables visible through transparent sides
    const matTentFloor = this.trackMat(new THREE.MeshStandardMaterial({ color: '#af8b67', roughness: 0.7 }));
    const tentFloor = this.makeMesh(new THREE.BoxGeometry(2.6, 0.04, 4.28), matTentFloor, false, true);
    tentFloor.position.y = 0.22;
    tentGroup.add(tentFloor);

    const matTableCloth = this.trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42 }));
    const matTableBloom = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#ffcf86' }),
    );
    const tableGeo = this.trackGeo(new THREE.CylinderGeometry(0.32, 0.3, 0.26, 14));
    const centerGeo = this.trackGeo(new THREE.SphereGeometry(0.065, 8, 8));
    for (const tx of [-0.58, 0.58]) {
      for (const tz of [-1.35, 0, 1.35]) {
        const tbl = new THREE.Mesh(tableGeo, matTableCloth);
        tbl.position.set(tx, 0.37, tz);
        tbl.castShadow = true;
        tbl.receiveShadow = true;
        const centerpiece = new THREE.Mesh(centerGeo, matTableBloom);
        centerpiece.position.set(tx, 0.53, tz);
        tentGroup.add(tbl, centerpiece);
      }
    }

    // Hollow white canvas tent frame: North parterre gable + glass doors, low knee curb, valance & mullions
    const tentNorthL = this.makeMesh(new THREE.BoxGeometry(0.84, 1.02, 0.06), matTentFabric, true, true);
    tentNorthL.position.set(-0.92, 0.72, -2.14);
    const tentNorthR = this.makeMesh(new THREE.BoxGeometry(0.84, 1.02, 0.06), matTentFabric, true, true);
    tentNorthR.position.set(0.92, 0.72, -2.14);
    const tentNorthTop = this.makeMesh(new THREE.BoxGeometry(1.0, 0.2, 0.06), matTentFabric, true, true);
    tentNorthTop.position.set(0, 1.13, -2.14);
    tentGroup.add(tentNorthL, tentNorthR, tentNorthTop);

    const tentNorthDoor = this.makeMesh(new THREE.BoxGeometry(0.96, 0.82, 0.04), matVerandaGlass);
    tentNorthDoor.position.set(0, 0.62, -2.14);
    tentGroup.add(tentNorthDoor);

    const sideSkirtGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.12, 4.35));
    const sideHeaderGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.14, 4.35));
    const sideGlassGeo = this.trackGeo(new THREE.BoxGeometry(0.03, 0.78, 4.24));
    const mullionGeo = this.trackGeo(new THREE.BoxGeometry(0.065, 1.02, 0.07));

    for (const sx of [-1.32, 1.32]) {
      const skirt = new THREE.Mesh(sideSkirtGeo, matTentFabric);
      skirt.position.set(sx, 0.27, 0);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      const header = new THREE.Mesh(sideHeaderGeo, matTentFabric);
      header.position.set(sx, 1.16, 0);
      header.castShadow = true;

      const pane = new THREE.Mesh(sideGlassGeo, matVerandaGlass);
      pane.position.set(sx, 0.7, 0);
      tentGroup.add(skirt, header, pane);

      for (const mz of [-2.14, -1.07, 0, 1.07, 2.14]) {
        const mullion = new THREE.Mesh(mullionGeo, matTrim);
        mullion.position.set(sx, 0.72, mz);
        mullion.castShadow = true;
        tentGroup.add(mullion);
      }
    }

    // Flanking screened-porch glass panels enclosing the South (+Z) corners between tent & gazebo
    const southCornerGlassGeo = this.trackGeo(new THREE.BoxGeometry(0.56, 0.78, 0.03));
    const southCornerTrimGeo = this.trackGeo(new THREE.BoxGeometry(0.58, 0.12, 0.06));
    const southCornerHeaderGeo = this.trackGeo(new THREE.BoxGeometry(0.58, 0.14, 0.06));
    for (const side of [-1, 1]) {
      const cx = side * 1.04;
      const pane = new THREE.Mesh(southCornerGlassGeo, matVerandaGlass);
      pane.position.set(cx, 0.7, 2.14);
      const curb = new THREE.Mesh(southCornerTrimGeo, matTentFabric);
      curb.position.set(cx, 0.27, 2.14);
      curb.castShadow = true;
      const header = new THREE.Mesh(southCornerHeaderGeo, matTentFabric);
      header.position.set(cx, 1.16, 2.14);
      header.castShadow = true;
      tentGroup.add(pane, curb, header);
    }

    // Pitched white gable canopy running North-South (+Z), square with the mansion
    const ridgeShape = new THREE.Shape();
    ridgeShape.moveTo(-1.4, 0);
    ridgeShape.lineTo(1.4, 0);
    ridgeShape.lineTo(0, 0.76);
    ridgeShape.closePath();
    const ridgeGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(ridgeShape, { depth: 4.5, bevelEnabled: false }),
    );
    const tentCanopy = new THREE.Mesh(ridgeGeo, matTentFabric);
    tentCanopy.position.set(0, 1.22, -2.25);
    tentCanopy.castShadow = true;
    tentCanopy.receiveShadow = true;
    tentGroup.add(tentCanopy);

    // Structural tent ridge & cross-ribs running parallel to Z
    const ribMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#e6e1d7', roughness: 0.45 }));
    const ridgeBeam = this.makeMesh(new THREE.BoxGeometry(0.08, 0.07, 4.52), ribMat);
    ridgeBeam.position.set(0, 1.98, 0);
    tentGroup.add(ridgeBeam);
    const eaveRibGeo = this.trackGeo(new THREE.BoxGeometry(2.84, 0.06, 0.06));
    for (const rz of [-1.5, -0.5, 0.5, 1.5]) {
      const eave = new THREE.Mesh(eaveRibGeo, ribMat);
      eave.position.set(0, 1.24, rz);
      tentGroup.add(eave);
    }

    // Warm interior reception chandelier glow spheres along Z axis
    const glowGeo = this.trackGeo(new THREE.SphereGeometry(0.16, 10, 10));
    for (const gz of [-1.25, 0, 1.25]) {
      const g = new THREE.Mesh(glowGeo, matTentGlow);
      g.position.set(0, 0.96, gz);
      tentGroup.add(g);
      this.tentGlowMeshes.push(g);
    }

    // 3. Signature Attached Octagonal Gazebo Pavilion at South (+Z) end of Reception Tent,
    // facing the EXACT same +Z direction as the glass screened porch!
    const gazebo = new THREE.Group();
    gazebo.position.set(0, 0.04, 2.75);

    const gazStone = this.makeMesh(new THREE.CylinderGeometry(1.18, 1.22, 0.34, 8), matStone, true, true);
    gazStone.position.y = 0.14;
    const gazGlass = this.makeMesh(new THREE.CylinderGeometry(1.06, 1.06, 0.86, 8), matVerandaGlass, true);
    gazGlass.position.y = 0.74;
    const gazRail = this.makeMesh(new THREE.CylinderGeometry(1.12, 1.12, 0.32, 8), matTrim, true);
    gazRail.position.y = 0.44;
    const gazRoof = this.makeMesh(new THREE.ConeGeometry(1.36, 0.72, 8), matRoofSlate, true, true);
    gazRoof.position.y = 1.52;
    const gazFinial = this.makeMesh(new THREE.SphereGeometry(0.06, 8, 8), matTrim);
    gazFinial.position.y = 1.9;
    gazebo.add(gazStone, gazGlass, gazRail, gazRoof, gazFinial);

    tentGroup.add(gazebo);
    complex.add(tentGroup);

    return complex;
  }

  private buildParterreGarden(matGravel: THREE.Material, matTrim: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    // East formal boxwood parterre aligned square (0°) at North end of tent beside mansion
    g.position.set(3.1, 0.88, -3.05);
    g.rotation.y = 0;

    const gravelPad = this.makeMesh(new THREE.BoxGeometry(2.15, 0.05, 2.25), matGravel, false, true);
    g.add(gravelPad);

    const hedgeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#588c56', roughness: 0.74 }));
    const boxGeo = this.trackGeo(new THREE.BoxGeometry(0.68, 0.2, 0.72));
    for (const qx of [-0.52, 0.52]) {
      for (const qz of [-0.55, 0.55]) {
        const quad = new THREE.Mesh(boxGeo, hedgeMat);
        quad.position.set(qx, 0.12, qz);
        quad.castShadow = true;
        g.add(quad);
      }
    }

    // Decorative garden frame moved to the +X side of the 4-square facing the open East ceremony clearing
    const parterreFrame = this.buildGardenFrame(matTrim, 0.7, 0.6);
    parterreFrame.position.set(1.08, 0, 0);
    g.add(parterreFrame);

    return g;
  }

  /** Creates a crisp two-post white decorative arbor frame aligned along Z for East-facing openings. */
  private buildGardenFrame(matTrim: THREE.Material, postHeight: number, span: number): THREE.Group {
    const frame = new THREE.Group();
    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, postHeight, 8));
    for (const az of [-span / 2, span / 2]) {
      const p = new THREE.Mesh(postGeo, matTrim);
      p.position.set(0, postHeight / 2 + 0.01, az);
      p.castShadow = true;
      frame.add(p);
    }
    const beam = this.makeMesh(new THREE.BoxGeometry(0.16, 0.065, span + 0.18), matTrim, true);
    beam.position.set(0, postHeight + 0.02, 0);
    frame.add(beam);
    return frame;
  }

  /** Smoothly rolling grassy hillside slope from the upper East/North-East plateau down to lower lawn. */
  private buildEastGrassySlope(matGrass: THREE.Material): {
    mesh: THREE.Mesh;
    topRimPoints: Array<[number, number]>;
    sampleSlopeY: (x: number, z: number) => number;
  } {
    const topSpline = new THREE.SplineCurve([
      new THREE.Vector2(-1.5, -5.8),
      new THREE.Vector2(0.0, -5.78),
      new THREE.Vector2(2.0, -5.65),
      new THREE.Vector2(3.55, -5.08),
      new THREE.Vector2(4.28, -4.2),
      new THREE.Vector2(4.28, -3.05),
      new THREE.Vector2(4.56, -1.72),
      new THREE.Vector2(4.6, 0.55),
      new THREE.Vector2(4.52, 2.85),
      new THREE.Vector2(4.3, 4.32),
      new THREE.Vector2(2.6, 4.52),
      new THREE.Vector2(1.85, 4.55),
    ]);
    const toeSpline = new THREE.SplineCurve([
      new THREE.Vector2(-1.5, -5.81),
      new THREE.Vector2(0.0, -6.45),
      new THREE.Vector2(2.3, -6.45),
      new THREE.Vector2(4.55, -6.32),
      new THREE.Vector2(6.35, -5.35),
      new THREE.Vector2(6.58, -3.05),
      new THREE.Vector2(6.65, -1.5),
      new THREE.Vector2(6.62, 0.55),
      new THREE.Vector2(6.42, 2.95),
      new THREE.Vector2(5.72, 4.62),
      new THREE.Vector2(2.8, 4.72),
      new THREE.Vector2(1.85, 4.56),
    ]);

    const lenSegments = 30;
    const crossSegments = 8;
    const topPts = topSpline.getSpacedPoints(lenSegments);
    const toePts = toeSpline.getSpacedPoints(lenSegments);

    const pos: number[] = [];
    const yTop = 0.87;
    const yBottom = 0.436;

    // Build cross-sectional S-curve vertices [j][k] cleanly along the plateau rim
    const grid: Array<Array<[number, number, number]>> = [];
    for (let j = 0; j <= lenSegments; j++) {
      const tp = topPts[j];
      const op = toePts[j];
      const col: Array<[number, number, number]> = [];
      for (let k = 0; k <= crossSegments; k++) {
        const u = k / crossSegments;
        const x = tp.x + (op.x - tp.x) * u;
        const z = tp.y + (op.y - tp.y) * u;
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
        const y = yTop - (yTop - yBottom) * ease;
        col.push([x, y, z]);
      }
      grid.push(col);
    }

    const rowCount = grid[0].length;
    for (let j = 0; j < lenSegments; j++) {
      for (let k = 0; k < rowCount - 1; k++) {
        const a = grid[j][k];
        const b = grid[j + 1][k];
        const c = grid[j + 1][k + 1];
        const d = grid[j][k + 1];
        pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }

    const slopeGeo = this.trackGeo(new THREE.BufferGeometry());
    slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    slopeGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(slopeGeo, matGrass);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const sampleSlopeY = (x: number, z: number): number => {
      for (let j = 0; j < lenSegments; j++) {
        const z0 = topPts[j].y;
        const z1 = topPts[j + 1].y;
        if (z >= Math.min(z0, z1) && z <= Math.max(z0, z1) && Math.abs(z1 - z0) > 1e-4) {
          const f = (z - z0) / (z1 - z0);
          const xTop = topPts[j].x + (topPts[j + 1].x - topPts[j].x) * f;
          const xToe = toePts[j].x + (toePts[j + 1].x - toePts[j].x) * f;
          const u = Math.max(0, Math.min(1, (x - xTop) / Math.max(0.05, xToe - xTop)));
          return yTop - (yTop - yBottom) * (0.5 - 0.5 * Math.cos(Math.PI * u));
        }
      }
      return 0.44;
    };

    return {
      mesh,
      topRimPoints: topPts.map((p) => [p.x, p.y]),
      sampleSlopeY,
    };
  }

  /** Attaches pastel & ivory floral garland spheres across an arbor crossbeam. */
  private addArborFloralGarland(
    target: THREE.Group,
    axis: 'x' | 'z',
    baseY: number,
    sideOffset: number,
  ): void {
    const flowerColors = ['#ffffff', '#94c5ff', '#ff9db2', '#ffe082'];
    const flGeo = this.trackGeo(new THREE.SphereGeometry(0.07, 7, 7));
    for (let i = 0; i < 4; i++) {
      const fm = this.trackMat(new THREE.MeshStandardMaterial({ color: flowerColors[i], roughness: 0.45 }));
      const fl = new THREE.Mesh(flGeo, fm);
      const along = -0.28 + i * 0.18;
      const y = baseY + (i % 2) * 0.05;
      fl.position.set(axis === 'x' ? along : sideOffset, y, axis === 'z' ? along : sideOffset);
      target.add(fl);
    }
  }

  /** Matching white decorative ceremony frame with pastel floral garland overlooking Pequotsepos Brook. */
  private buildEastCeremonyFrame(matTrim: THREE.Material): THREE.Group {
    const frame = this.buildGardenFrame(matTrim, 0.74, 0.64);
    frame.position.set(6.95, 0.44, -3.05);
    this.addArborFloralGarland(frame, 'z', 0.75, -0.05);
    return frame;
  }

  /** Outdoor white folding chairs arranged in two gentle wedding arcs down the East ceremony lawn. */
  private buildCeremonyChairs(
    matChair: THREE.Material,
    sampleSlopeY: (x: number, z: number) => number,
  ): THREE.Group {
    const chairsGroup = new THREE.Group();
    const seatGeo = this.trackGeo(new THREE.BoxGeometry(0.15, 0.025, 0.14));
    const backGeo = this.trackGeo(new THREE.BoxGeometry(0.025, 0.14, 0.14));
    const legGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.125, 0.022));

    const rowXs = [5.02, 5.56, 6.1];
    const aisleOffsets = [0.34, 0.56, 0.78, 1.0];
    const centerZ = -3.05;
    const altarX = 6.95;

    for (const cx of rowXs) {
      for (const side of [-1, 1]) {
        for (const offset of aisleOffsets) {
          const cz = centerZ + side * offset;
          const groundY = sampleSlopeY(cx, cz);

          const chair = new THREE.Group();
          const seat = new THREE.Mesh(seatGeo, matChair);
          seat.position.set(0, 0.115, 0);
          seat.castShadow = true;
          seat.receiveShadow = true;

          const back = new THREE.Mesh(backGeo, matChair);
          back.position.set(-0.062, 0.185, 0);
          back.castShadow = true;

          chair.add(seat, back);
          for (const lz of [-0.058, 0.058]) {
            const leg = new THREE.Mesh(legGeo, matChair);
            leg.position.set(0, 0.052, lz);
            leg.castShadow = true;
            chair.add(leg);
          }

          chair.position.set(cx, groundY - 0.014, cz);
          // Angle chairs gently inward toward the East ceremony arbor along the center aisle
          chair.rotation.y = Math.atan2(cz - centerZ, altarX - cx) * 0.45;
          chairsGroup.add(chair);
        }
      }
    }

    return chairsGroup;
  }

  private buildCeremonyArbor(matTrim: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    // Placed on the sweeping lower South green lawn by the pond
    g.position.set(-4.65, 0.45, 4.15);
    g.rotation.y = 0.22;

    const postGeo = this.trackGeo(new THREE.BoxGeometry(0.06, 0.78, 0.06));
    for (const ax of [-0.28, 0.28]) {
      const post = new THREE.Mesh(postGeo, matTrim);
      post.position.set(ax, 0.38, 0);
      post.castShadow = true;
      g.add(post);
    }
    const beam = this.makeMesh(new THREE.BoxGeometry(0.76, 0.07, 0.16), matTrim, true);
    beam.position.set(0, 0.78, 0);
    g.add(beam);

    this.addArborFloralGarland(g, 'x', 0.76, 0.06);

    return g;
  }

  private buildFlora(matTrunk: THREE.Material): THREE.Group {
    const flora = new THREE.Group();

    const foliagePalette = ['#639b5e', '#72ab68', '#548b54', '#7fb671'];
    const foliageMats = foliagePalette.map((c) =>
      this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })),
    );

    // Mature coastal trees framing East woods, North drive & lawn perimeter (East clearing open for ceremony)
    const treeSpecs: Array<{ x: number; y: number; z: number; s: number }> = [
      { x: 5.85, y: 0.5, z: 2.85, s: 1.15 },
      { x: 3.1, y: 0.83, z: -5.35, s: 1.04 },
      { x: 0.7, y: 0.85, z: -5.2, s: 1.05 },
      { x: -7.05, y: 0.44, z: 1.95, s: 1.05 },
      { x: -6.4, y: 0.44, z: 3.15, s: 1.2 },
      { x: -6.9, y: 0.44, z: -4.2, s: 1.05 },
      { x: 4.95, y: 0.72, z: 3.85, s: 0.95 },
    ];

    const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 0.72, 8));
    const crownGeo = this.trackGeo(new THREE.IcosahedronGeometry(0.62, 1));

    treeSpecs.forEach((ts, idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, matTrunk);
      trunk.position.y = 0.36;
      trunk.castShadow = true;
      tree.add(trunk);

      const c1 = new THREE.Mesh(crownGeo, foliageMats[idx % foliageMats.length]);
      c1.position.y = 0.95;
      c1.scale.set(1.06, 0.94, 1.0);
      c1.castShadow = true;
      c1.receiveShadow = true;

      const c2 = new THREE.Mesh(crownGeo, foliageMats[(idx + 1) % foliageMats.length]);
      c2.position.set(0.28, 0.78, 0.22);
      c2.scale.setScalar(0.68);
      c2.castShadow = true;

      tree.add(c1, c2);
      tree.position.set(ts.x, ts.y, ts.z);
      tree.scale.setScalar(ts.s);
      tree.rotation.y = deterministic(idx + 5) * Math.PI * 2;
      flora.add(tree);
    });

    // Hydrangea & wildflower shrubs tucked along stone walls, portico & pond
    const hydrangeaPalette = ['#89c3ff', '#a89eff', '#ff99b0', '#ffbe7d', '#fff0a8'];
    const shrubGeo = this.trackGeo(new THREE.SphereGeometry(0.24, 9, 9));
    const leafMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#5c9359', roughness: 0.66 }));

    const shrubSpots: Array<[number, number, number, number]> = [
      [-4.95, 0.88, -2.55, 1.1], // lush bush to the left of the granite steps
      [-5.15, 0.88, -0.15, 1.2], // signature large hydrangea bush right beside front steps on upper terrace
      [-3.95, 0.88, 0.85, 1.05],
      [-6.18, 0.44, 0.15, 0.95],
      [-3.3, 0.44, 2.35, 0.9],
      [-1.3, 0.44, 4.35, 0.85],
      [1.2, 0.44, 2.4, 0.95],
      [1.6, 0.88, -3.7, 0.9],
    ];

    shrubSpots.forEach(([x, y, z, s], idx) => {
      const leaf = new THREE.Mesh(shrubGeo, leafMat);
      leaf.scale.set(1.25 * s, 0.82 * s, 1.25 * s);
      leaf.position.set(x, y + 0.1, z);
      leaf.castShadow = true;
      flora.add(leaf);

      const bMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: hydrangeaPalette[idx % hydrangeaPalette.length],
          roughness: 0.45,
        }),
      );
      for (let k = 0; k < 3; k++) {
        const dot = new THREE.Mesh(shrubGeo, bMat);
        dot.scale.setScalar(0.38 * s);
        dot.position.set(
          x + (deterministic(idx * 9 + k) - 0.5) * 0.34 * s,
          y + 0.22 * s,
          z + (deterministic(k * 13 + idx) - 0.5) * 0.34 * s,
        );
        flora.add(dot);
      }
    });

    return flora;
  }

  public update(elapsedSeconds: number): void {
    this.waterNormalTex.offset.x = (elapsedSeconds * 0.012) % 1;
    this.waterNormalTex.offset.y = (elapsedSeconds * 0.008) % 1;

    const pulse = 0.62 + Math.sin(elapsedSeconds * 1.9) * 0.08;
    for (const m of this.tentGlowMeshes) {
      if (m.material instanceof THREE.MeshBasicMaterial) {
        m.material.opacity = pulse;
      }
    }

    for (let i = 0; i < this.waterfallStrands.length; i++) {
      const s = this.waterfallStrands[i];
      if (s.material instanceof THREE.MeshBasicMaterial) {
        s.material.opacity = 0.72 + Math.sin(elapsedSeconds * 1.4 + i * 1.4) * 0.07;
      }
    }
  }

  public dispose(): void {
    this.waterNormalTex.dispose();
    this.shadowTex.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
