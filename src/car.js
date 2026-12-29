import * as THREE from 'three';

export class DrivableCar {
  constructor(scene, x, z) {
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);

    this.scaleFactor = 1.24;
    this.group.scale.setScalar(this.scaleFactor);
    this.speed = 0;
    this.heading = -Math.PI / 2; // facing East along the avenue initially
    this.steerAngle = 0;
    this.lightsOn = true;
    this.braking = false;
    this.maxSpeed = 34;
    this.reverseMax = 10;
    this.wheelMeshes = [];
    this.frontWheelPivots = [];
    this.dustTimer = 0;

    this._buildMesh();
    this.group.rotation.y = this.heading;
    scene.add(this.group);
  }

  _buildMesh() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe76f51,
      roughness: 0.24,
      metalness: 0.72
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1b2029,
      roughness: 0.55,
      metalness: 0.45
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x192836,
      roughness: 0.08,
      metalness: 0.85,
      transparent: true,
      opacity: 0.78
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xdce1e7,
      roughness: 0.18,
      metalness: 0.92
    });

    // Lower chassis (faces -Z forward)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.88, 4.9), bodyMat);
    chassis.position.set(0, 0.84, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.group.add(chassis);

    // Racing stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.9, 4.92),
      new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 })
    );
    stripe.position.set(0, 0.85, 0);
    this.group.add(stripe);

    // Upper cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.78, 2.75), glassMat);
    cabin.position.set(0, 1.62, 0.25);
    cabin.castShadow = true;
    this.group.add(cabin);

    // Roof panel
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 2.65), bodyMat);
    roof.position.set(0, 2.02, 0.25);
    roof.castShadow = true;
    this.group.add(roof);

    // Roof rack bars
    [-0.78, 0.78].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 2.2), trimMat);
      rail.position.set(rx, 2.16, 0.25);
      this.group.add(rail);
    });

    // Bumpers & Grille
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.34, 0.3), trimMat);
    frontBumper.position.set(0, 0.56, -2.52);
    this.group.add(frontBumper);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = 2.52;
    this.group.add(rearBumper);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.12), chromeMat);
    grille.position.set(0, 0.88, -2.44);
    this.group.add(grille);

    // Headlights
    this.headlightMats = [];
    [-0.82, 0.82].forEach((hx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xffe49e,
        emissiveIntensity: 2.2
      });
      this.headlightMats.push(mat);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), mat);
      bulb.position.set(hx, 0.92, -2.45);
      this.group.add(bulb);
    });

    // Actual dynamic SpotLight beam for driving at golden hour
    this.spotLight = new THREE.SpotLight(0xffe8b0, 40, 36, Math.PI / 5, 0.55, 1.3);
    this.spotLight.position.set(0, 1.1, -2.5);
    const target = new THREE.Object3D();
    target.position.set(0, 0.1, -18);
    this.group.add(target);
    this.spotLight.target = target;
    this.group.add(this.spotLight);

    // Taillights (glow brighter when braking)
    this.tailMat = new THREE.MeshStandardMaterial({
      color: 0xff3b3b,
      emissive: 0xcc1111,
      emissiveIntensity: 0.9
    });
    [-0.84, 0.84].forEach((tx) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.12), this.tailMat);
      tail.position.set(tx, 0.92, 2.45);
      this.group.add(tail);
    });

    // 4 Wheels
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8d0da, metalness: 0.85, roughness: 0.2 });
    const positions = [
      [-1.18, 0.44, -1.55, true],
      [1.18, 0.44, -1.55, true],
      [-1.18, 0.44, 1.55, false],
      [1.18, 0.44, 1.55, false]
    ];
    positions.forEach(([wx, wy, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.34, 14), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheel.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      pivot.add(wheel);
      this.group.add(pivot);
      this.wheelMeshes.push(wheel);
      if (isFront) this.frontWheelPivots.push(pivot);
    });
  }

  toggleLights() {
    this.lightsOn = !this.lightsOn;
    this.spotLight.visible = this.lightsOn;
    this.headlightMats.forEach((m) => {
      m.emissiveIntensity = this.lightsOn ? 2.2 : 0.0;
    });
    return this.lightsOn;
  }

  update(dt, input, resolveCollision, spawnDust) {
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    this.braking = !!input.brake;

    // Acceleration & Braking
    if (throttle > 0) {
      this.speed += 18.5 * dt;
    } else if (throttle < 0) {
      this.speed -= (this.speed > 0 ? 28 : 14) * dt;
    } else {
      // Rolling drag
      this.speed *= Math.max(0, 1 - 2.6 * dt);
      if (Math.abs(this.speed) < 0.15) this.speed = 0;
    }

    if (this.braking) {
      this.speed *= Math.max(0, 1 - 6.0 * dt);
      this.braking = true;
    }

    this.speed = THREE.MathUtils.clamp(this.speed, -this.reverseMax, this.maxSpeed);

    // Steering response
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, steerInput * 0.52, dt * 8);
    this.frontWheelPivots.forEach((p) => { p.rotation.y = this.steerAngle; });

    if (Math.abs(this.speed) > 0.2) {
      const dir = this.speed >= 0 ? 1 : -1;
      const driftBoost = this.braking ? 1.45 : 1.0;
      const turnRate = steerInput * 1.95 * driftBoost * Math.min(1, Math.abs(this.speed) / 6.5);
      this.heading += turnRate * dir * dt;
    }

    // Move along forward (-Z)
    const fx = -Math.sin(this.heading);
    const fz = -Math.cos(this.heading);
    const nextX = this.group.position.x + fx * this.speed * dt;
    const nextZ = this.group.position.z + fz * this.speed * dt;

    const resolved = resolveCollision(nextX, nextZ, 1.55 * this.scaleFactor);
    if (Math.abs(resolved.x - nextX) > 0.05 || Math.abs(resolved.z - nextZ) > 0.05) {
      this.speed *= 0.45;
    }
    this.group.position.x = resolved.x;
    this.group.position.z = resolved.z;
    this.group.rotation.y = this.heading;

    // Spin wheels
    const spin = (this.speed * dt) / 0.44;
    this.wheelMeshes.forEach((w) => { w.rotation.x -= spin; });

    // Brake light intensity
    this.tailMat.emissiveIntensity = (this.braking || throttle < 0) ? 3.2 : 0.85;

    // Tire dust puffs when accelerating hard or drifting
    this.dustTimer -= dt;
    if (spawnDust && this.dustTimer <= 0 && (Math.abs(this.speed) > 10 || (this.braking && Math.abs(this.speed) > 4))) {
      this.dustTimer = 0.065;
      const backX = this.group.position.x - fx * 2.1 * this.scaleFactor;
      const backZ = this.group.position.z - fz * 2.1 * this.scaleFactor;
      spawnDust(backX + (Math.random() - 0.5) * 1.6, 0.25, backZ + (Math.random() - 0.5) * 1.6);
    }
  }

  getExitPoint() {
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);
    return new THREE.Vector3(
      this.group.position.x - rightX * 2.75 * this.scaleFactor,
      0,
      this.group.position.z - rightZ * 2.75 * this.scaleFactor
    );
  }
}
