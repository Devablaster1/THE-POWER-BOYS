import * as THREE from 'three';
import {
  TOWN_SIZE,
  HALF_TOWN,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
  EW_STREETS,
  NS_STREETS,
  HOUSE_SPECS,
  ARMORY_SPEC,
  COMPOUND_SPEC
} from './data.js';
import {
  createGrassTexture,
  createAsphaltTexture,
  createSidewalkTexture,
  createStuccoTexture,
  createRoofTileTexture,
  createWoodDoorTexture,
  createFloorTileTexture,
  createContainerTexture,
  createSignTexture
} from './textures.js';
import { buildGunMesh } from './character.js';

function createBoxCollider(x, z, w, d, minY = 0, maxY = 5, tag = 'solid') {
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    minY,
    maxY,
    active: true,
    tag
  };
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(480, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1f3a6d) },
      midColor: { value: new THREE.Color(0x8d5b6d) },
      horizonColor: { value: new THREE.Color(0xff9f59) },
      sunDir: { value: new THREE.Vector3(0.65, 0.24, -0.72).normalize() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.82, h));
        float sunDot = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.72, 0.35) * pow(sunDot, 16.0) * 0.55;
        col += vec3(1.0, 0.94, 0.78) * pow(sunDot, 320.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

function buildTree(x, z, type = 'palm') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  if (type === 'palm') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6e34, roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.02, 0.29 - i * 0.02, 1.25, 6), trunkMat);
      seg.position.set(Math.sin(i * 0.25) * 0.16, 0.6 + i * 1.15, i * 0.08);
      seg.rotation.z = -0.05;
      seg.castShadow = true;
      g.add(seg);
    }
    const crownY = 7.2;
    const crownX = Math.sin(5 * 0.25) * 0.16;
    const crownZ = 5 * 0.08;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 3.6), leafMat);
      frond.position.set(
        crownX + Math.sin(angle) * 1.4,
        crownY - 0.15,
        crownZ + Math.cos(angle) * 1.4
      );
      frond.rotation.y = angle;
      frond.rotation.x = 0.42;
      frond.castShadow = true;
      g.add(frond);
    }
  } else {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.42, 3.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 })
    );
    trunk.position.y = 1.6;
    trunk.castShadow = true;
    g.add(trunk);
    const leafColors = [0x356b2e, 0x3f7d34, 0x2d5b28];
    const offsets = [[0, 4.1, 0, 2.2], [-1.1, 3.5, 0.7, 1.5], [1.1, 3.6, -0.6, 1.6], [0.2, 4.9, 0.5, 1.4]];
    offsets.forEach(([ox, oy, oz, r], idx) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        new THREE.MeshStandardMaterial({ color: leafColors[idx % leafColors.length], roughness: 0.85 })
      );
      puff.position.set(ox, oy, oz);
      puff.castShadow = true;
      g.add(puff);
    });
  }
  return g;
}

function buildStreetLamp(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8), poleMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.6), poleMat);
  arm.position.set(0, 6.1, -0.65);
  g.add(arm);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.16, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb347, emissiveIntensity: 2.2 })
  );
  bulb.position.set(0, 5.95, -1.25);
  g.add(bulb);
  return g;
}

function buildHollowBuilding({
  id,
  label,
  x,
  z,
  w,
  d,
  h,
  facing = 'north',
  wallColor,
  trimColor = 0xf4efe6,
  roofColor = 0x4f3524,
  doorColor = 0x6f4518,
  floorColor = 0xd8c3a5,
  isArmory = false
}, colliders, doors) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Local forward doorway is along -Z; rotate to match street facing
  const rotY =
    facing === 'south'
      ? Math.PI
      : facing === 'east'
        ? -Math.PI / 2
        : facing === 'west'
          ? Math.PI / 2
          : 0;
  const isEW = Math.abs(Math.sin(rotY)) > 0.5;
  group.rotation.y = rotY;

  const wallMat = new THREE.MeshStandardMaterial({
    map: createStuccoTexture(wallColor),
    roughness: 0.82
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createRoofTileTexture(roofColor),
    roughness: 0.72,
    transparent: true,
    opacity: 1
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(floorColor),
    roughness: 0.55
  });

  const t = 0.42; // wall thickness
  const doorW = 2.2;
  const doorH = 3.1;

  // Floor slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), floorMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  // Porch step
  const porch = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.8, 0.14, 1.5), trimMat);
  porch.position.set(0, 0.07, -d / 2 - 0.7);
  porch.receiveShadow = true;
  group.add(porch);

  // Helper to convert local box center to world collider
  const addLocalCollider = (lx, lz, lw, ld, tag = 'wall') => {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const wx = x + lx * cos + lz * sin;
    const wz = z - lx * sin + lz * cos;
    const c = createBoxCollider(wx, wz, isEW ? ld : lw, isEW ? lw : ld, 0, h, tag);
    colliders.push(c);
    return c;
  };

  // Back wall (+Z)
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), wallMat);
  back.position.set(0, h / 2, d / 2 - t / 2);
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);
  addLocalCollider(0, d / 2 - t / 2, w, t);

  // Left wall (-X)
  const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), wallMat);
  left.position.set(-w / 2 + t / 2, h / 2, 0);
  left.castShadow = true;
  left.receiveShadow = true;
  group.add(left);
  addLocalCollider(-w / 2 + t / 2, 0, t, d);

  // Right wall (+X)
  const right = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), wallMat);
  right.position.set(w / 2 - t / 2, h / 2, 0);
  right.castShadow = true;
  right.receiveShadow = true;
  group.add(right);
  addLocalCollider(w / 2 - t / 2, 0, t, d);

  // Front wall split for doorway (-Z)
  const sideW = (w - doorW) / 2;
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, t), wallMat);
  frontL.position.set(-doorW / 2 - sideW / 2, h / 2, -d / 2 + t / 2);
  frontL.castShadow = true;
  frontL.receiveShadow = true;
  group.add(frontL);
  addLocalCollider(-doorW / 2 - sideW / 2, -d / 2 + t / 2, sideW, t);

  const frontR = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, t), wallMat);
  frontR.position.set(doorW / 2 + sideW / 2, h / 2, -d / 2 + t / 2);
  frontR.castShadow = true;
  frontR.receiveShadow = true;
  group.add(frontR);
  addLocalCollider(doorW / 2 + sideW / 2, -d / 2 + t / 2, sideW, t);

  // Lintel above door
  const lintelH = h - doorH;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, t), wallMat);
  lintel.position.set(0, doorH + lintelH / 2, -d / 2 + t / 2);
  lintel.castShadow = true;
  group.add(lintel);

  // Door frame trim
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, doorH + 0.16, t + 0.12), trimMat);
  frameL.position.set(-doorW / 2 - 0.05, doorH / 2, -d / 2 + t / 2);
  group.add(frameL);
  const frameR = frameL.clone();
  frameR.position.x = doorW / 2 + 0.05;
  group.add(frameR);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.36, 0.2, t + 0.12), trimMat);
  frameTop.position.set(0, doorH + 0.08, -d / 2 + t / 2);
  group.add(frameTop);

  // Windows on front wall sides (emissive warm glow)
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: isArmory ? 0xffaa33 : 0xffc670,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2
  });
  [-doorW / 2 - sideW / 2, doorW / 2 + sideW / 2].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, t + 0.06), winMat);
    win.position.set(wx, 2.25, -d / 2 + t / 2);
    group.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, t + 0.24), trimMat);
    sill.position.set(wx, 1.54, -d / 2 + t / 2);
    group.add(sill);
  });

  // Nameplate sign above door
  const signTex = createSignTexture(
    isArmory ? 'KATTA GODOWN' : label.toUpperCase(),
    isArmory ? 'FREE SQUAD WEAPONS • PRESS E' : 'PRESS [E] AT DOOR',
    isArmory ? '#1b140d' : '#18202c',
    isArmory ? '#ff9f43' : '#ffd166'
  );
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isArmory ? 6.4 : 4.2, isArmory ? 1.4 : 0.95, 0.14),
    [trimMat, trimMat, trimMat, trimMat, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, emissive: 0x22160a, emissiveIntensity: 0.4 }), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, emissive: 0x22160a, emissiveIntensity: 0.4 })]
  );
  signMesh.position.set(0, doorH + 0.88, -d / 2 - 0.18);
  group.add(signMesh);

  // Hinged Door Pivot (pivots inward around left edge)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-doorW / 2, 0.12, -d / 2 + t / 2);
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(doorW - 0.06, doorH - 0.08, 0.16),
    new THREE.MeshStandardMaterial({
      map: createWoodDoorTexture(doorColor),
      roughness: 0.62,
      metalness: isArmory ? 0.45 : 0.05
    })
  );
  doorPanel.position.set((doorW - 0.06) / 2, (doorH - 0.08) / 2, 0);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);

  // Brass doorknob
  const knobMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.2 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), knobMat);
  knob.position.set(doorW - 0.36, 1.35, -0.14);
  doorPivot.add(knob);
  const knobIn = knob.clone();
  knobIn.position.z = 0.14;
  doorPivot.add(knobIn);
  group.add(doorPivot);

  // Dynamic collider for the closed door
  const doorCollider = addLocalCollider(0, -d / 2 + t / 2, doorW, 0.35, 'door');

  // Door world position for interaction prompt
  const doorWorldPos = new THREE.Vector3(
    x + 0 * Math.cos(rotY) + (-d / 2) * Math.sin(rotY),
    1.5,
    z - 0 * Math.sin(rotY) + (-d / 2) * Math.cos(rotY)
  );

  const doorObj = {
    id,
    houseLabel: label,
    pivot: doorPivot,
    worldPos: doorWorldPos,
    open: false,
    angle: 0,
    targetAngle: 0,
    collider: doorCollider,
    toggle() {
      this.open = !this.open;
      this.targetAngle = this.open ? -Math.PI * 0.58 : 0;
      this.collider.active = !this.open;
      return this.open;
    }
  };
  doors.push(doorObj);

  // Sloped Roof (fades out when player enters!)
  const roofGroup = new THREE.Group();
  const roofW = w + 1.4;
  const roofD = d + 1.4;
  if (isArmory) {
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.45, roofD), roofMat);
    flatRoof.position.y = h + 0.22;
    flatRoof.castShadow = true;
    roofGroup.add(flatRoof);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.65, 0.35), trimMat);
    parapet.position.set(0, h + 0.65, -roofD / 2 + 0.18);
    roofGroup.add(parapet);
  } else {
    const slopeGeo = new THREE.ConeGeometry(Math.max(roofW, roofD) * 0.72, 2.5, 4);
    const roof = new THREE.Mesh(slopeGeo, roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(roofW / roofD, 1, 1);
    roof.position.y = h + 1.2;
    roof.castShadow = true;
    roofGroup.add(roof);
  }
  group.add(roofGroup);

  // Warm Interior Lighting (one point light inside each house)
  const intLight = new THREE.PointLight(isArmory ? 0xffcc77 : 0xffd59e, isArmory ? 22 : 14, 15, 1.6);
  intLight.position.set(0, h - 0.7, 0);
  group.add(intLight);

  // Interior Furniture
  if (isArmory) {
    // Weapon rack along back wall with 5 gleaming rifles
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 2.4, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x2b2d34, metalness: 0.6, roughness: 0.5 })
    );
    rack.position.set(0, 1.3, d / 2 - 1.1);
    group.add(rack);
    for (let i = 0; i < 5; i++) {
      const gun = buildGunMesh(i === 2 ? 'shotgun' : i === 1 ? 'smg' : 'rifle', false);
      gun.position.set(-3.0 + i * 1.5, 1.65, d / 2 - 1.48);
      gun.rotation.y = Math.PI / 2;
      gun.scale.setScalar(1.15);
      group.add(gun);
    }
    // Ammo crates
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x4b5d3b, roughness: 0.75 });
    [[-4.2, -1.0], [-4.2, 0.6], [4.2, -0.4], [4.2, 1.2]].forEach(([cx, cz]) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), crateMat);
      crate.position.set(cx, 0.52, cz);
      crate.castShadow = true;
      group.add(crate);
    });
    // Glowing pickup ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.2, 1.0);
    group.add(ring);
  } else {
    // Rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.04, 2.6),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.95 })
    );
    rug.position.set(0, 0.18, 0.5);
    group.add(rug);
    // Bed
    const bedFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 3.1),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 })
    );
    bedFrame.position.set(-w / 2 + 2.0, 0.42, d / 2 - 2.3);
    group.add(bedFrame);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.28, 2.9),
      new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.85 })
    );
    mattress.position.set(-w / 2 + 2.0, 0.78, d / 2 - 2.3);
    group.add(mattress);
    // Table
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.14, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x774936, roughness: 0.6 })
    );
    table.position.set(w / 2 - 2.3, 1.0, d / 2 - 2.0);
    group.add(table);
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.85, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x4f301e })
    );
    leg.position.set(w / 2 - 2.3, 0.55, d / 2 - 2.0);
    group.add(leg);
    // Lamp shade
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe0a3, emissive: 0xffb347, emissiveIntensity: 0.8 })
    );
    shade.position.set(w / 2 - 2.3, 1.38, d / 2 - 2.0);
    group.add(shade);
  }

  const halfX = (isEW ? d : w) / 2 + 0.5;
  const halfZ = (isEW ? w : d) / 2 + 0.5;
  return {
    id,
    group,
    roofGroup,
    roofMat,
    bounds: {
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ
    },
    interiorCenter: new THREE.Vector3(
      x + Math.sin(rotY) * 1.2,
      0,
      z + Math.cos(rotY) * 1.2
    ),
    door: doorObj
  };
}

function buildDecoHouse({ x, z, w = 10, d = 8.5, h = 4.6, facing = 'north', wallColor, roofColor, trimColor = 0xf4efe6, doorColor = 0x5c3716 }, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const rotY =
    facing === 'south'
      ? Math.PI
      : facing === 'east'
        ? -Math.PI / 2
        : facing === 'west'
          ? Math.PI / 2
          : 0;
  const isEW = Math.abs(Math.sin(rotY)) > 0.5;
  g.rotation.y = rotY;

  const wallMat = new THREE.MeshStandardMaterial({ map: createStuccoTexture(wallColor), roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ map: createRoofTileTexture(roofColor), roughness: 0.74 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: 0xffc670,
    emissiveIntensity: 0.4,
    roughness: 0.25
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Porch & Door facing street (-Z local)
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.3), trimMat);
  porch.position.set(0, 0.07, -d / 2 - 0.6);
  g.add(porch);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.6, 0.16),
    new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.7 })
  );
  door.position.set(0, 1.3, -d / 2 - 0.04);
  g.add(door);

  // Front windows
  [-w / 2 + 2.0, w / 2 - 2.0].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 0.12), winMat);
    win.position.set(wx, h * 0.52, -d / 2 - 0.03);
    g.add(win);
  });

  // Roof
  const roofW = w + 1.2;
  const roofD = d + 1.2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(roofW, roofD) * 0.72, 2.4, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(roofW / roofD, 1, 1);
  roof.position.y = h + 1.15;
  roof.castShadow = true;
  g.add(roof);

  colliders.push(createBoxCollider(x, z, isEW ? d + 0.3 : w + 0.3, isEW ? w + 0.3 : d + 0.3, 0, h, 'house'));
  return g;
}

export function buildWorld(scene) {
  const colliders = [];
  const doors = [];
  const buildings = [];

  // Sky dome
  const sky = createSkyDome();
  scene.add(sky);

  // Ground (Grass)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(640, 640),
    new THREE.MeshStandardMaterial({ map: createGrassTexture(), roughness: 0.96 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  // Main Roads (3x3 Town Street Grid)
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.68,
    metalness: 0.08
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: createSidewalkTexture(),
    roughness: 0.84
  });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf6d365 });

  const roadSpan = 316;
  const streetIntersections = (val) => NS_STREETS.some((s) => Math.abs(val - s) < 12);

  // Horizontal East-West avenues (North, Central, South)
  EW_STREETS.forEach((sz) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(roadSpan, 0.12, SIDEWALK_WIDTH), sidewalkMat);
    sw.position.set(0, 0.06, sz);
    sw.receiveShadow = true;
    scene.add(sw);

    const rd = new THREE.Mesh(new THREE.BoxGeometry(roadSpan, 0.15, ROAD_WIDTH), asphaltMat);
    rd.position.set(0, 0.075, sz);
    rd.receiveShadow = true;
    scene.add(rd);

    for (let i = -148; i <= 148; i += 10) {
      if (streetIntersections(i)) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.28), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(i, 0.16, sz);
      scene.add(dash);
    }
  });

  // Vertical North-South streets (West, Central, East)
  NS_STREETS.forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(SIDEWALK_WIDTH, 0.12, roadSpan), sidewalkMat);
    sw.position.set(sx, 0.06, 0);
    sw.receiveShadow = true;
    scene.add(sw);

    const rd = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, 0.15, roadSpan), asphaltMat);
    rd.position.set(sx, 0.075, 0);
    rd.receiveShadow = true;
    scene.add(rd);

    for (let i = -148; i <= 148; i += 10) {
      if (streetIntersections(i)) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 4.2), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(sx, 0.16, i);
      scene.add(dash);
    }
  });

  // Connector road from North Avenue (z = -84) straight to Iron Yard gate (x = 124, z = -108)
  const compRoad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.145, 28), asphaltMat);
  compRoad.position.set(124, 0.072, -96);
  compRoad.receiveShadow = true;
  scene.add(compRoad);

  // Central Town Roundabout Fountain (landmark!)
  const fountainBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 4.5, 0.65, 18),
    new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.72 })
  );
  fountainBase.position.set(0, 0.35, 0);
  fountainBase.castShadow = true;
  fountainBase.receiveShadow = true;
  scene.add(fountainBase);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 0.1, 18),
    new THREE.MeshStandardMaterial({ color: 0x3aa6c4, roughness: 0.12, metalness: 0.45 })
  );
  water.position.set(0, 0.66, 0);
  scene.add(water);
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.85, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.55 })
  );
  pillar.position.set(0, 1.5, 0);
  pillar.castShadow = true;
  scene.add(pillar);
  const globe = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 0),
    new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xff9f1c, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 })
  );
  globe.position.set(0, 3.1, 0);
  scene.add(globe);
  colliders.push(createBoxCollider(0, 0, 7.6, 7.6, 0, 3, 'fountain'));

  // Build all 5 Openable Houses (each on a different street!)
  for (const spec of HOUSE_SPECS) {
    const b = buildHollowBuilding(spec, colliders, doors);
    scene.add(b.group);
    buildings.push(b);
  }

  // Neighborhood Houses lining all streets so the big town feels lively!
  const decoHouseSpecs = [
    // Main Central Avenue (z = 0)
    { x: -56, z: 19, w: 10.5, d: 8.5, h: 4.4, facing: 'north', wallColor: 0xe3b574, roofColor: 0x6f3b26 },
    { x: -56, z: -19, w: 10.5, d: 8.5, h: 5.0, facing: 'south', wallColor: 0xb87d68, roofColor: 0x522a27 },
    { x: -28, z: -19, w: 10, d: 8.5, h: 4.3, facing: 'south', wallColor: 0x7ea1b2, roofColor: 0x2c4251 },
    { x: 30, z: 19, w: 10.5, d: 8.5, h: 4.8, facing: 'north', wallColor: 0xc98474, roofColor: 0x5c2f29 },
    { x: 56, z: 19, w: 10, d: 8.5, h: 4.2, facing: 'north', wallColor: 0xd9c282, roofColor: 0x6e4f23 },
    { x: 56, z: -19, w: 11, d: 8.5, h: 5.2, facing: 'south', wallColor: 0x6b8f71, roofColor: 0x2b4230 },
    { x: 118, z: 19, w: 10.5, d: 8.5, h: 4.6, facing: 'north', wallColor: 0xc97b63, roofColor: 0x5c2c20 },
    { x: -118, z: 19, w: 10.5, d: 8.5, h: 4.6, facing: 'north', wallColor: 0x5f85a6, roofColor: 0x263c52 },
    { x: -118, z: -19, w: 10, d: 8.5, h: 4.4, facing: 'south', wallColor: 0xd69f4f, roofColor: 0x6b421c },
    { x: 118, z: -19, w: 10.5, d: 8.5, h: 4.8, facing: 'south', wallColor: 0xa86f7c, roofColor: 0x4d2530 },

    // North Avenue (z = -84)
    { x: -118, z: -102, w: 10.5, d: 8.5, h: 4.5, facing: 'south', wallColor: 0x6c9a8b, roofColor: 0x2d4a40 },
    { x: -118, z: -66, w: 10, d: 8.5, h: 4.3, facing: 'north', wallColor: 0xd9a773, roofColor: 0x6b4322 },
    { x: -24, z: -66, w: 10.5, d: 8.5, h: 4.8, facing: 'north', wallColor: 0xc96e5d, roofColor: 0x5e2820 },
    { x: 30, z: -102, w: 11, d: 8.5, h: 5.0, facing: 'south', wallColor: 0x5d7ca6, roofColor: 0x263854 },
    { x: 56, z: -102, w: 10, d: 8.5, h: 4.4, facing: 'south', wallColor: 0xbfa36b, roofColor: 0x5c4720 },
    { x: 46, z: -66, w: 10.5, d: 8.5, h: 4.5, facing: 'north', wallColor: 0x8d6e8f, roofColor: 0x3f2a42 },

    // South Avenue (z = 84)
    { x: -118, z: 102, w: 10.5, d: 8.5, h: 4.6, facing: 'north', wallColor: 0xc77d5f, roofColor: 0x5c2e1f },
    { x: -24, z: 66, w: 10.5, d: 8.5, h: 4.4, facing: 'south', wallColor: 0x7b9e6c, roofColor: 0x354d2b },
    { x: 30, z: 102, w: 11, d: 8.5, h: 4.9, facing: 'north', wallColor: 0xd4a45e, roofColor: 0x66461b },
    { x: 56, z: 102, w: 10, d: 8.5, h: 4.3, facing: 'north', wallColor: 0x6c88a8, roofColor: 0x2c3c52 },
    { x: 42, z: 66, w: 10.5, d: 8.5, h: 4.7, facing: 'south', wallColor: 0xb86d7a, roofColor: 0x522530 },
    { x: 118, z: 102, w: 10.5, d: 8.5, h: 4.5, facing: 'north', wallColor: 0x8aa378, roofColor: 0x3c4d30 },

    // West Street (x = -84)
    { x: -102, z: -42, w: 10.5, d: 8.5, h: 4.6, facing: 'east', wallColor: 0xc98a5f, roofColor: 0x5c361c },
    { x: -66, z: 42, w: 10, d: 8.5, h: 4.3, facing: 'west', wallColor: 0x6a8ea6, roofColor: 0x2b4052 },
    { x: -66, z: -42, w: 10.5, d: 8.5, h: 4.7, facing: 'west', wallColor: 0xd4b06a, roofColor: 0x634b1e },

    // East Street (x = 84)
    { x: 102, z: -42, w: 10.5, d: 8.5, h: 4.8, facing: 'west', wallColor: 0x9c726b, roofColor: 0x4a2f2a },
    { x: 66, z: -42, w: 10, d: 8.5, h: 4.4, facing: 'east', wallColor: 0x6d9986, roofColor: 0x2c473b },
    { x: 66, z: 42, w: 10.5, d: 8.5, h: 4.5, facing: 'east', wallColor: 0xd68c74, roofColor: 0x633627 },

    // Central Street (x = 0)
    { x: -20, z: 44, w: 10, d: 8.5, h: 4.5, facing: 'east', wallColor: 0x7a96a8, roofColor: 0x31424f },
    { x: 20, z: 44, w: 10, d: 8.5, h: 4.6, facing: 'west', wallColor: 0xc9965f, roofColor: 0x5c3e1e },
    { x: -20, z: -44, w: 10, d: 8.5, h: 4.5, facing: 'east', wallColor: 0x9c6d80, roofColor: 0x472834 }
  ];
  decoHouseSpecs.forEach((ds) => scene.add(buildDecoHouse(ds, colliders)));

  // Build Kattai Armory
  const armory = buildHollowBuilding({
    ...ARMORY_SPEC,
    wallColor: 0x3b3e46,
    trimColor: 0xffb347,
    roofColor: 0x22252b,
    doorColor: 0x454d59,
    floorColor: 0x5c6066,
    isArmory: true
  }, colliders, doors);
  scene.add(armory.group);
  buildings.push(armory);

  // Build Final Thug Gang Compound ("IRON YARD")
  const cSpec = COMPOUND_SPEC;
  const wallMat = new THREE.MeshStandardMaterial({
    map: createStuccoTexture(0x4a4542),
    roughness: 0.9
  });
  const groundPad = new THREE.Mesh(
    new THREE.BoxGeometry(cSpec.w, 0.14, cSpec.d),
    new THREE.MeshStandardMaterial({ color: 0x3c3a3a, roughness: 0.92 })
  );
  groundPad.position.set(cSpec.x, 0.07, cSpec.z);
  groundPad.receiveShadow = true;
  scene.add(groundPad);

  const wallH = 4.0;
  const addCompWall = (wx, wz, ww, wd) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), wallMat);
    mesh.position.set(wx, wallH / 2, wz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    colliders.push(createBoxCollider(wx, wz, ww, wd, 0, wallH, 'compound'));
  };

  // North, West, East perimeter walls
  addCompWall(cSpec.x, cSpec.z - cSpec.d / 2, cSpec.w, 0.8);
  addCompWall(cSpec.x - cSpec.w / 2, cSpec.z, 0.8, cSpec.d);
  addCompWall(cSpec.x + cSpec.w / 2, cSpec.z, 0.8, cSpec.d);
  // South wall with wide gate opening in the middle (12m wide)
  const gateW = 12;
  const segW = (cSpec.w - gateW) / 2;
  addCompWall(cSpec.x - gateW / 2 - segW / 2, cSpec.z + cSpec.d / 2, segW, 0.8);
  addCompWall(cSpec.x + gateW / 2 + segW / 2, cSpec.z + cSpec.d / 2, segW, 0.8);

  // Overhead Gang Sign at Compound Gate
  const gangSignTex = createSignTexture('IRON YARD', 'KAALI GANG HIDEOUT', '#1d0d10', '#ff4757');
  const gateBeam = new THREE.Mesh(
    new THREE.BoxGeometry(gateW + 1.2, 2.2, 0.45),
    new THREE.MeshStandardMaterial({ map: gangSignTex, emissive: 0x3b0c12, emissiveIntensity: 0.65 })
  );
  gateBeam.position.set(cSpec.x, 5.1, cSpec.z + cSpec.d / 2);
  scene.add(gateBeam);

  // Shipping containers inside compound for cover & atmosphere
  const addContainer = (cx, cz, rot, color) => {
    const mat = new THREE.MeshStandardMaterial({
      map: createContainerTexture(color),
      roughness: 0.68,
      metalness: 0.35
    });
    const cw = rot ? 2.8 : 7.5;
    const cd = rot ? 7.5 : 2.8;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(cw, 2.9, cd), mat);
    mesh.position.set(cx, 1.45, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    colliders.push(createBoxCollider(cx, cz, cw, cd, 0, 3, 'container'));
  };
  addContainer(114, -120, false, 0x8d3b2b);
  addContainer(134, -121, false, 0x2c4a66);
  addContainer(124, -137, false, 0x6b4b2a);

  // Floodlight towers inside compound
  [[109, -112], [139, -112], [109, -136], [139, -136]].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 8.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x22252b, metalness: 0.7 })
    );
    pole.position.set(lx, 4.25, lz);
    scene.add(pole);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.45, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xffd1b3, emissive: 0xff5e3a, emissiveIntensity: 2.0 })
    );
    bulb.position.set(lx, 8.4, lz);
    scene.add(bulb);
  });
  const compLight = new THREE.PointLight(0xff8855, 28, 42, 1.3);
  compLight.position.set(cSpec.x, 9.5, cSpec.z);
  scene.add(compLight);

  // Trees scattered across all town blocks & avenues
  const treeCoords = [
    // Central block edges
    [-42, 16, 'palm'], [16, 16, 'palm'], [-42, -16, 'shade'], [42, -16, 'palm'],
    [-16, 30, 'shade'], [16, 30, 'palm'], [-16, -30, 'palm'], [16, -54, 'shade'],
    // Mid blocks
    [-42, 42, 'shade'], [42, 42, 'palm'], [-42, -42, 'palm'], [42, -42, 'shade'],
    [-124, 42, 'palm'], [124, 42, 'shade'], [-124, -42, 'shade'], [124, -42, 'palm'],
    // Outer avenue trees
    [-70, 16, 'palm'], [70, 16, 'palm'], [-70, -16, 'shade'], [70, -16, 'palm'],
    [-70, 68, 'palm'], [70, 68, 'shade'], [-70, -68, 'shade'], [70, -68, 'palm'],
    [-136, 16, 'palm'], [136, 16, 'palm'], [-136, -16, 'shade'], [136, -16, 'palm'],
    [-136, 102, 'shade'], [136, 102, 'palm'], [-136, -102, 'palm'], [74, -124, 'shade'],
    // Southern & Northern park fringes
    [-42, 128, 'palm'], [0, 128, 'shade'], [42, 128, 'palm'],
    [-42, -128, 'shade'], [0, -128, 'palm'], [42, -128, 'shade']
  ];
  treeCoords.forEach(([tx, tz, type]) => scene.add(buildTree(tx, tz, type)));

  // Streetlamps along all 3x3 avenues
  EW_STREETS.forEach((sz) => {
    for (let x = -132; x <= 132; x += 44) {
      if (NS_STREETS.some((ns) => Math.abs(x - ns) < 14)) continue;
      scene.add(buildStreetLamp(x, sz + 8.6, 0));
      scene.add(buildStreetLamp(x, sz - 8.6, Math.PI));
    }
  });
  NS_STREETS.forEach((sx) => {
    for (let z = -132; z <= 132; z += 44) {
      if (EW_STREETS.some((ew) => Math.abs(z - ew) < 14)) continue;
      scene.add(buildStreetLamp(sx + 8.6, z, -Math.PI / 2));
      scene.add(buildStreetLamp(sx - 8.6, z, Math.PI / 2));
    }
  });

  // Distant rolling golden-hour hills around expanded perimeter
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b4838, roughness: 1 });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const dist = 210 + (i % 3) * 24;
    const r = 24 + (i % 4) * 10;
    const h = 14 + (i % 3) * 9;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hillMat);
    hill.position.set(Math.cos(angle) * dist, h / 2 - 1.5, Math.sin(angle) * dist);
    scene.add(hill);
  }

  // Town boundary colliders
  const bound = HALF_TOWN - 4;
  colliders.push(createBoxCollider(0, -bound, TOWN_SIZE, 2));
  colliders.push(createBoxCollider(0, bound, TOWN_SIZE, 2));
  colliders.push(createBoxCollider(-bound, 0, 2, TOWN_SIZE));
  colliders.push(createBoxCollider(bound, 0, 2, TOWN_SIZE));

  // Objective Beacon (vertical glowing beam + spinning diamond)
  const beacon = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.9, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beam.position.y = 13;
  beacon.add(beam);
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  diamond.position.y = 5.4;
  beacon.add(diamond);
  scene.add(beacon);

  const armoryPickupPos = armory.interiorCenter.clone();
  armoryPickupPos.y = 0.5;

  return {
    colliders,
    doors,
    buildings,
    armory,
    armoryPickupPos,
    beacon,
    beaconDiamond: diamond,
    beaconBeamMat: beam.material,
    fountainGlobe: globe
  };
}
