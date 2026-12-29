import * as THREE from 'three';
import { createFaceTexture } from './textures.js';

export function buildGunMesh(type = 'rifle', isBoss = false) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: isBoss ? 0x1b1d24 : 0x2a2f38,
    roughness: 0.32,
    metalness: 0.82
  });
  const wood = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xb5892a : 0x6e421e,
    roughness: 0.65,
    metalness: 0.1
  });
  const accent = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xff2e4c : 0x444b57,
    emissive: isBoss ? 0x550010 : 0x000000,
    roughness: 0.35,
    metalness: 0.7
  });

  if (type === 'shotgun') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.95), metal);
    body.position.set(0, 0, -0.35);
    group.add(body);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.28), wood);
    pump.position.set(0, -0.04, -0.5);
    group.add(pump);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.36), wood);
    stock.position.set(0, -0.04, 0.2);
    group.add(stock);
  } else if (type === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.62), metal);
    body.position.set(0, 0, -0.22);
    group.add(body);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.1), accent);
    mag.position.set(0, -0.18, -0.24);
    group.add(mag);
  } else {
    // Assault Rifle / Heavy Boss SMG
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.85), metal);
    body.position.set(0, 0, -0.28);
    group.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.45, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.82);
    group.add(barrel);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.12), accent);
    mag.position.set(0, -0.18, -0.28);
    mag.rotation.x = 0.22;
    group.add(mag);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.3), wood);
    stock.position.set(0, -0.03, 0.24);
    group.add(stock);
  }

  // Grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.1), wood);
  grip.position.set(0, -0.14, 0.02);
  grip.rotation.x = 0.2;
  group.add(grip);

  // Muzzle tip marker for tracers/flash
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.03, type === 'smg' ? -0.6 : -1.05);
  group.add(muzzle);

  // Muzzle flash mesh
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0
  });
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), flashMat);
  flash.position.copy(muzzle.position);
  group.add(flash);

  group.traverse((obj) => {
    if (obj.isMesh && obj !== flash) {
      obj.castShadow = true;
    }
  });

  group.userData = { muzzle, flash, flashMat };
  return group;
}

export function createRobloxCharacter(spec, options = {}) {
  const {
    scale = 1,
    villain = false,
    boss = false,
    showHealthBar = false,
    maxHp = 100
  } = options;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skin || '#d9a074', roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirt || '#2b5f8c', roughness: 0.58 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pants || '#222831', roughness: 0.72 });

  const faceTex = createFaceTexture({
    skin: spec.skin || '#d9a074',
    sunglasses: !!spec.sunglasses,
    villain,
    boss
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });

  // Body pivot for walk bob
  const body = new THREE.Group();
  root.add(body);

  // Legs (Roblox R6 proportions: bottom at y = 0)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.23, 0.92, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.44), pantsMat);
  leftLeg.position.y = -0.46;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);
  body.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.23, 0.92, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.44), pantsMat);
  rightLeg.position.y = -0.46;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);
  body.add(rightLegPivot);

  // Shoes strip
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.6 });
  [leftLeg, rightLeg].forEach((leg) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.16, 0.5), shoeMat);
    shoe.position.set(0, -0.39, -0.04);
    leg.add(shoe);
  });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.98, 0.48), shirtMat);
  torso.position.y = 1.41;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Boss armor & gold chain
  if (boss) {
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.35, metalness: 0.72 });
    const lPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.3, 0.62), armorMat);
    lPad.position.set(-0.66, 1.82, 0);
    lPad.castShadow = true;
    body.add(lPad);
    const rPad = lPad.clone();
    rPad.position.x = 0.66;
    body.add(rPad);
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.04, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.9, roughness: 0.2 })
    );
    chain.position.set(0, 1.78, -0.25);
    chain.rotation.x = 0.35;
    body.add(chain);
  } else if (villain) {
    // Red bandana/stripe for thug readability
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.16, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.55 })
    );
    band.position.y = 1.1;
    body.add(band);
  } else {
    // Subtle belt / jacket trim
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.11, 0.51),
      new THREE.MeshStandardMaterial({ color: 0x191c22, roughness: 0.5 })
    );
    belt.position.y = 0.98;
    body.add(belt);
  }

  // Head (cube with face on -Z since character faces -Z forward)
  const headMats = [skinMat, skinMat, skinMat, skinMat, skinMat, faceMat];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.76), headMats);
  head.position.y = 2.28;
  head.castShadow = true;
  body.add(head);

  // Hair or Cap
  if (spec.hatColor) {
    const hatMat = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.55 });
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 0.8), hatMat);
    crown.position.y = 2.66;
    crown.castShadow = true;
    body.add(crown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.38), hatMat);
    brim.position.set(0, 2.54, -0.44);
    body.add(brim);
  } else {
    const hairMat = new THREE.MeshStandardMaterial({ color: spec.hair || (villain ? 0x111111 : 0x1c1714), roughness: 0.8 });
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.26, 0.81), hairMat);
    hairTop.position.y = 2.66;
    hairTop.castShadow = true;
    body.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.42, 0.2), hairMat);
    hairBack.position.set(0, 2.4, 0.34);
    body.add(hairBack);
  }

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.68, 1.82, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.9, 0.4), shirtMat);
  leftArm.position.y = -0.38;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.36), skinMat);
  leftHand.position.y = -0.82;
  leftArmPivot.add(leftHand);
  body.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.68, 1.82, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.9, 0.4), shirtMat);
  rightArm.position.y = -0.38;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.36), skinMat);
  rightHand.position.y = -0.82;
  rightArmPivot.add(rightHand);
  body.add(rightArmPivot);

  // Gun slot on right hand
  const gunSlot = new THREE.Group();
  gunSlot.position.set(0, -0.78, -0.18);
  rightArmPivot.add(gunSlot);

  // Floating Health Bar (for enemies / boss)
  let hpBar = null;
  let hpFill = null;
  if (showHealthBar) {
    hpBar = new THREE.Group();
    hpBar.position.y = boss ? 3.35 : 3.05;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(boss ? 1.8 : 1.05, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x111115, side: THREE.DoubleSide })
    );
    hpBar.add(bg);
    const fillGeo = new THREE.PlaneGeometry(boss ? 1.72 : 0.98, 0.09);
    fillGeo.translate((boss ? 1.72 : 0.98) / 2, 0, 0);
    hpFill = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({ color: boss ? 0xff2e4c : 0xff6b6b, side: THREE.DoubleSide })
    );
    hpFill.position.set(-(boss ? 1.72 : 0.98) / 2, 0, 0.01);
    hpBar.add(hpFill);
    root.add(hpBar);
  }

  let gunMesh = null;
  let flashTimer = 0;

  const setArmed = (armed, type = spec.weaponType || 'rifle') => {
    if (gunMesh) {
      gunSlot.remove(gunMesh);
      gunMesh = null;
    }
    if (armed) {
      gunMesh = buildGunMesh(type, boss);
      gunSlot.add(gunMesh);
    }
  };

  const triggerMuzzleFlash = () => {
    if (!gunMesh) return;
    flashTimer = 0.07;
    gunMesh.userData.flashMat.opacity = 1;
    gunMesh.userData.flash.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    gunMesh.userData.flash.scale.setScalar(0.8 + Math.random() * 0.7);
  };

  const getMuzzleWorldPos = (target = new THREE.Vector3()) => {
    if (gunMesh && gunMesh.userData.muzzle) {
      gunMesh.userData.muzzle.getWorldPosition(target);
    } else {
      root.getWorldPosition(target);
      target.y += 1.45 * scale;
    }
    return target;
  };

  const setHitFlash = (active) => {
    shirtMat.emissive.setHex(active ? 0xff3b3b : 0x000000);
    shirtMat.emissiveIntensity = active ? 0.85 : 0;
  };

  const updateHpBar = (hp, camera) => {
    if (!hpBar || !hpFill) return;
    const ratio = Math.max(0, Math.min(1, hp / maxHp));
    hpFill.scale.x = Math.max(0.001, ratio);
    if (camera) hpBar.lookAt(camera.position);
  };

  const animate = (dt, state) => {
    const { speed = 0, armed = false, time = 0, dead = false } = state;

    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0 && gunMesh) {
        gunMesh.userData.flashMat.opacity = 0;
      }
    }

    if (dead) {
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, Math.PI / 2, dt * 8);
      body.position.y = THREE.MathUtils.lerp(body.position.y, 0.25, dt * 8);
      if (hpBar) hpBar.visible = false;
      return;
    }

    const moving = speed > 0.35;
    const freq = speed > 8 ? 13 : 9;
    const amp = moving ? Math.min(0.85, speed * 0.085) : 0;
    const swing = Math.sin(time * freq) * amp;

    leftLegPivot.rotation.x = swing;
    rightLegPivot.rotation.x = -swing;

    if (armed) {
      // Aim posture! Right arm raised forward holding gun
      rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, Math.PI / 2 - 0.08, dt * 14);
      leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftArmPivot.rotation.x, Math.PI / 2 - 0.28, dt * 14);
      leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, 0.28, dt * 14);
      gunSlot.rotation.x = -Math.PI / 2;
    } else {
      rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, -swing * 0.85, dt * 12);
      leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftArmPivot.rotation.x, swing * 0.85, dt * 12);
      leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, 0, dt * 12);
    }

    body.position.y = moving ? Math.abs(Math.sin(time * freq)) * 0.08 : Math.sin(time * 2.4) * 0.02;
  };

  return {
    root,
    body,
    setArmed,
    triggerMuzzleFlash,
    getMuzzleWorldPos,
    setHitFlash,
    updateHpBar,
    animate,
    hasGun: () => !!gunMesh
  };
}
