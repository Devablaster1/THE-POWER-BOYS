import * as THREE from 'three';
import {
  HERO_SPEC,
  FRIEND_SPECS,
  HOUSE_SPECS,
  ARMORY_SPEC,
  COMPOUND_SPEC,
  EW_STREETS,
  NS_STREETS,
  ROAD_WIDTH,
  DIALOGUES,
  THUG_SPAWNS,
  BOSS_SPAWN,
  HALF_TOWN
} from './data.js';
import { SoundEngine } from './audio.js';
import { createRobloxCharacter } from './character.js';
import { buildWorld } from './world.js';
import { DrivableCar } from './car.js';

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas.getContext('2d');

const ui = {
  titleScreen: document.getElementById('title-screen'),
  playBtn: document.getElementById('play-btn'),
  endScreen: document.getElementById('end-screen'),
  endBadge: document.getElementById('end-badge'),
  endTitle: document.getElementById('end-title'),
  endDesc: document.getElementById('end-desc'),
  endStats: document.getElementById('end-stats'),
  restartBtn: document.getElementById('restart-btn'),
  crosshair: document.getElementById('crosshair'),
  damageFlash: document.getElementById('damage-flash'),
  objectiveBar: document.getElementById('objective-bar'),
  objectiveText: document.getElementById('objective-text'),
  objectiveSub: document.getElementById('objective-sub'),
  bossHud: document.getElementById('boss-hud'),
  bossFill: document.getElementById('boss-fill'),
  gangRemaining: document.getElementById('gang-remaining'),
  squadPanel: document.getElementById('squad-panel'),
  squadList: document.getElementById('squad-list'),
  minimapWrap: document.getElementById('minimap-wrap'),
  playerHud: document.getElementById('player-hud'),
  carBadge: document.getElementById('car-badge'),
  speedVal: document.getElementById('speed-val'),
  carSquad: document.getElementById('car-squad'),
  playerHpFill: document.getElementById('player-hp-fill'),
  playerHpNum: document.getElementById('player-hp-num'),
  weaponName: document.getElementById('weapon-name'),
  ammoDisplay: document.getElementById('ammo-display'),
  controlsHint: document.getElementById('controls-hint'),
  interactPrompt: document.getElementById('interact-prompt'),
  interactText: document.getElementById('interact-text'),
  toast: document.getElementById('toast'),
  lockHint: document.getElementById('lock-hint'),
  dialogueBox: document.getElementById('dialogue-box'),
  dlgPortrait: document.getElementById('dlg-portrait'),
  dlgSpeaker: document.getElementById('dlg-speaker'),
  dlgText: document.getElementById('dlg-text'),
  dlgProgress: document.getElementById('dlg-progress'),
  dlgNextBtn: document.getElementById('dlg-next-btn'),
  mobileControls: document.getElementById('mobile-controls'),
  touchLookZone: document.getElementById('touch-look-zone'),
  touchJoystick: document.getElementById('touch-joystick'),
  touchStick: document.getElementById('touch-stick'),
  btnShoot: document.getElementById('btn-shoot'),
  btnJump: document.getElementById('btn-jump'),
  btnInteract: document.getElementById('btn-interact'),
  btnReload: document.getElementById('btn-reload'),
  btnHorn: document.getElementById('btn-horn'),
  btnLights: document.getElementById('btn-lights'),
  btnCam: document.getElementById('btn-cam'),
  modePcBtn: document.getElementById('mode-pc-btn'),
  modeMobileBtn: document.getElementById('mode-mobile-btn')
};

// --- Renderer & Scene ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc48b70, 0.0032);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 650);

// --- Lighting (Golden-Hour High-Contrast Cinematic) ---
const hemi = new THREE.HemisphereLight(0xffdfb0, 0x3f4c3d, 0.92);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffcfa0, 2.35);
sun.position.set(60, 48, -56);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 190;
sun.shadow.camera.left = -52;
sun.shadow.camera.right = 52;
sun.shadow.camera.top = 52;
sun.shadow.camera.bottom = -52;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

const sound = new SoundEngine();
const world = buildWorld(scene);
const car = new DrivableCar(scene, -17, 3.5);

// Track extra point lights so MOBILE MODE can turn them off for smooth FPS
const extraPointLights = [];
scene.traverse((obj) => {
  if (obj.isPointLight) extraPointLights.push(obj);
});

// --- Collision Resolver (circle vs active AABBs) ---
function resolveCollision(x, z, radius = 0.6) {
  let rx = THREE.MathUtils.clamp(x, -HALF_TOWN + 5, HALF_TOWN - 5);
  let rz = THREE.MathUtils.clamp(z, -HALF_TOWN + 5, HALF_TOWN - 5);

  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (!c.active) continue;
    const cx = Math.max(c.minX, Math.min(rx, c.maxX));
    const cz = Math.max(c.minZ, Math.min(rz, c.maxZ));
    const dx = rx - cx;
    const dz = rz - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Push out along shortest axis
        const penL = Math.abs(rx - c.minX);
        const penR = Math.abs(c.maxX - rx);
        const penT = Math.abs(rz - c.minZ);
        const penB = Math.abs(c.maxZ - rz);
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) rx = c.minX - radius;
        else if (m === penR) rx = c.maxX + radius;
        else if (m === penT) rz = c.minZ - radius;
        else rz = c.maxZ + radius;
      }
    }
  }
  return { x: rx, z: rz };
}

// --- Entities ---
const hero = {
  char: createRobloxCharacter(HERO_SPEC, { scale: 1.0 }),
  hp: 100,
  maxHp: 100,
  vy: 0,
  onGround: true,
  armed: false,
  ammo: HERO_SPEC.magSize,
  reserve: 180,
  reloading: 0,
  fireCooldown: 0,
  hitFlash: 0,
  inCar: false
};
hero.char.root.position.set(-28, 0, 10.5);
hero.char.root.rotation.y = Math.PI;
scene.add(hero.char.root);

const friends = [];
const enemies = [];
const tracers = [];
const particles = [];

function spawnFriends() {
  friends.forEach((f) => scene.remove(f.char.root));
  friends.length = 0;

  FRIEND_SPECS.forEach((spec, idx) => {
    const house = world.buildings.find((b) => b.id === spec.houseId);
    const char = createRobloxCharacter(spec, { scale: 1.0 });
    const spawnPos = house ? house.interiorCenter.clone() : new THREE.Vector3(0, 0, 0);
    char.root.position.copy(spawnPos);
    const houseSpec = HOUSE_SPECS.find((h) => h.id === spec.houseId);
    const rotByFacing = { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 };
    char.root.rotation.y = houseSpec ? (rotByFacing[houseSpec.facing] ?? 0) : 0;
    scene.add(char.root);

    friends.push({
      spec,
      index: idx,
      char,
      house,
      joined: false,
      armed: false,
      hp: spec.hp,
      maxHp: spec.hp,
      dead: false,
      fireCooldown: 0.4 + Math.random() * 0.4,
      hitFlash: 0,
      inCar: false
    });
  });
}

function spawnEnemies() {
  enemies.forEach((e) => scene.remove(e.char.root));
  enemies.length = 0;

  // 10 Regular Thug Gang Members
  THUG_SPAWNS.forEach((sp, i) => {
    const spec = {
      name: sp.name,
      skin: i % 2 === 0 ? '#c48d65' : '#a9744f',
      shirt: i % 3 === 0 ? '#2b1f22' : '#1f232b',
      pants: '#15161a',
      hair: '#101010',
      weaponType: i % 3 === 0 ? 'smg' : 'rifle'
    };
    const char = createRobloxCharacter(spec, {
      scale: 1.0,
      villain: true,
      showHealthBar: true,
      maxHp: 90
    });
    char.setArmed(true, spec.weaponType);
    char.root.position.set(sp.x, 0, sp.z);
    scene.add(char.root);

    enemies.push({
      name: sp.name,
      isBoss: false,
      char,
      hp: 90,
      maxHp: 90,
      dead: false,
      homeX: sp.x,
      homeZ: sp.z,
      fireCooldown: 0.8 + Math.random() * 1.1,
      strafeDir: i % 2 === 0 ? 1 : -1,
      strafeTimer: 1.5 + Math.random() * 2,
      hitFlash: 0,
      aggro: false
    });
  });

  // 1 Main Thug Boss ("KAALI")
  const bossSpec = {
    name: BOSS_SPAWN.name,
    skin: '#9e6843',
    shirt: '#211316',
    pants: '#121216',
    hair: '#0e0e10',
    weaponType: 'rifle'
  };
  const bossChar = createRobloxCharacter(bossSpec, {
    scale: 1.38,
    villain: true,
    boss: true,
    showHealthBar: true,
    maxHp: 420
  });
  bossChar.setArmed(true, 'rifle');
  bossChar.root.position.set(BOSS_SPAWN.x, 0, BOSS_SPAWN.z);
  scene.add(bossChar.root);

  enemies.push({
    name: BOSS_SPAWN.name,
    isBoss: true,
    char: bossChar,
    hp: 420,
    maxHp: 420,
    dead: false,
    homeX: BOSS_SPAWN.x,
    homeZ: BOSS_SPAWN.z,
    fireCooldown: 0.7,
    strafeDir: 1,
    strafeTimer: 2,
    hitFlash: 0,
    aggro: false
  });
}

// --- Game State ---
let gameState = 'TITLE'; // TITLE | PLAYING | DIALOGUE | VICTORY | GAMEOVER
let squadArmed = false;
let bossIntroPlayed = false;
let elapsed = 0;
let kills = 0;
let damageFlash = 0;
let toastTimer = 0;
let camYaw = Math.PI; // looking south->north? Wait: facing +yaw direction
let camPitch = 0.24;
let camDistMode = 0;
const camDistances = [7.8, 5.2, 11.5];
let activeDialogue = null; // { lines, idx, onComplete }
let currentInteract = null;
let pointerLocked = false;
let lastTime = performance.now();

const keys = {};

// --- Platform Mode State (PC by default; Mobile ONLY when user taps MOBILE MODE) ---
let selectedMode = 'pc'; // 'pc' | 'mobile'
const touchMove = { x: 0, y: 0 }; // x: right (+1) / left (-1), y: forward (+1) / back (-1)
let touchShooting = false;
let touchJump = false;
let touchBrake = false;

function applyPlatformMode(mode) {
  selectedMode = mode === 'mobile' ? 'mobile' : 'pc';
  const isMob = selectedMode === 'mobile';

  document.body.classList.toggle('mobile-mode', isMob);
  ui.modePcBtn?.classList.toggle('active', !isMob);
  ui.modeMobileBtn?.classList.toggle('active', isMob);

  if (isMob) {
    // Low-lag Mobile graphics (keeps PC mode untouched)
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    sun.castShadow = false;
    car.spotLight.visible = false;
    extraPointLights.forEach((l) => { l.visible = false; });
    camera.far = 360;
    scene.fog.density = 0.0048;
  } else {
    // Exact original PC graphics
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    sun.castShadow = true;
    car.spotLight.visible = car.lightsOn;
    extraPointLights.forEach((l) => { l.visible = true; });
    camera.far = 650;
    scene.fog.density = 0.0032;
    touchMove.x = 0;
    touchMove.y = 0;
    touchShooting = false;
    touchJump = false;
    touchBrake = false;
  }

  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateHUD();
}

ui.modePcBtn?.addEventListener('click', () => applyPlatformMode('pc'));
ui.modeMobileBtn?.addEventListener('click', () => applyPlatformMode('mobile'));

// --- Visual Effects (Tracers & Particles) ---
function spawnTracer(from, to, color = 0xffe066) {
  const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  tracers.push({ line, mat, life: 0.085 });
}

function spawnSparks(pos, color = 0xffb347, count = 5) {
  const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    scene.add(m);
    particles.push({
      mesh: m,
      mat,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 4,
        (Math.random() - 0.5) * 6
      ),
      life: 0.32 + Math.random() * 0.2,
      maxLife: 0.5,
      gravity: 12
    });
  }
}

function spawnDust(x, y, z) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xd9c3a5, transparent: true, opacity: 0.5 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), mat);
  m.position.set(x, y, z);
  scene.add(m);
  particles.push({
    mesh: m,
    mat,
    vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.0 + Math.random(), (Math.random() - 0.5) * 1.4),
    life: 0.45,
    maxLife: 0.45,
    gravity: -0.5
  });
}

// --- Toast & Dialogue ---
function showToast(msg, duration = 2.6) {
  ui.toast.textContent = msg;
  ui.toast.classList.remove('hidden');
  toastTimer = duration;
}

function startDialogue(lines, onComplete = null) {
  activeDialogue = { lines, idx: 0, onComplete };
  gameState = 'DIALOGUE';
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  ui.interactPrompt.classList.add('hidden');
  ui.dialogueBox.classList.remove('hidden');
  renderDialogueLine();
}

function renderDialogueLine() {
  if (!activeDialogue) return;
  const line = activeDialogue.lines[activeDialogue.idx];
  ui.dlgSpeaker.textContent = line.speaker;
  ui.dlgText.textContent = line.text;
  ui.dlgPortrait.textContent = line.badge;
  ui.dlgPortrait.style.background = `linear-gradient(135deg, ${line.color}, #1c2433)`;
  ui.dlgProgress.textContent = `${activeDialogue.idx + 1} / ${activeDialogue.lines.length}`;
  sound.playDialogueBlip();
}

function advanceDialogue() {
  if (!activeDialogue) return;
  activeDialogue.idx += 1;
  if (activeDialogue.idx >= activeDialogue.lines.length) {
    const cb = activeDialogue.onComplete;
    activeDialogue = null;
    ui.dialogueBox.classList.add('hidden');
    gameState = 'PLAYING';
    if (cb) cb();
  } else {
    renderDialogueLine();
  }
}

ui.dlgNextBtn.addEventListener('click', advanceDialogue);

// --- Squad UI ---
function updateSquadUI() {
  const joinedCount = friends.filter((f) => f.joined).length;
  const rows = [
    { name: 'DEVA (You)', color: HERO_SPEC.color, state: hero.hp <= 0 ? 'DOWN' : HERO_SPEC.role, cls: hero.hp <= 0 ? 'down' : squadArmed ? 'armed' : 'joined' }
  ];
  friends.forEach((f) => {
    let state = f.spec.role;
    let cls = '';
    if (f.dead) { state = 'DOWN'; cls = 'down'; }
    else if (f.armed) { cls = 'armed'; }
    else if (f.joined) { cls = 'joined'; }
    rows.push({ name: f.spec.name, color: f.spec.color, state, cls });
  });

  ui.squadList.innerHTML = rows.map((r) => `
    <div class="squad-row">
      <span class="squad-dot" style="background:${r.color}"></span>
      <span class="squad-name">${r.name}</span>
      <span class="squad-state ${r.cls}">${r.state}</span>
    </div>
  `).join('');

  // Objective Banner & 3D Beacon Target
  const aliveEnemies = enemies.filter((e) => !e.dead);
  const aliveRegulars = aliveEnemies.filter((e) => !e.isBoss).length;
  const boss = enemies.find((e) => e.isBoss);

  if (joinedCount < 4) {
    const nextFriend = friends.find((f) => !f.joined);
    const houseSpec = HOUSE_SPECS.find((h) => h.id === nextFriend.spec.houseId);
    ui.objectiveText.textContent = `Go to ${houseSpec.label} — Recruit ${nextFriend.spec.name}`;
    ui.objectiveSub.textContent = `${joinedCount}/4 Friends`;
    world.beacon.visible = true;
    world.beacon.position.set(houseSpec.x, 0, houseSpec.z);
    world.beaconBeamMat.color.setHex(0x4ecdc4);
    world.beaconDiamond.material.color.setHex(0x4ecdc4);
  } else if (!squadArmed) {
    ui.objectiveText.textContent = 'Go to Katta Godown — Equip Guns for all 5';
    ui.objectiveSub.textContent = '0/5 Armed';
    world.beacon.visible = true;
    world.beacon.position.set(ARMORY_SPEC.x, 0, ARMORY_SPEC.z);
    world.beaconBeamMat.color.setHex(0xffd166);
    world.beaconDiamond.material.color.setHex(0xffd166);
  } else if (aliveEnemies.length > 0) {
    ui.objectiveText.textContent = 'Eliminate Kaali Gang at Iron Yard';
    ui.objectiveSub.textContent = `${aliveEnemies.length}/11 Left`;
    world.beacon.visible = !bossIntroPlayed;
    world.beacon.position.set(COMPOUND_SPEC.x, 0, COMPOUND_SPEC.z);
    world.beaconBeamMat.color.setHex(0xff4757);
    world.beaconDiamond.material.color.setHex(0xff4757);
  } else {
    world.beacon.visible = false;
  }

  // Boss HUD
  if (bossIntroPlayed && boss && !boss.dead) {
    ui.bossHud.classList.remove('hidden');
    ui.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    ui.gangRemaining.textContent = `${aliveRegulars} Thug${aliveRegulars === 1 ? '' : 's'} + Boss`;
  } else if (bossIntroPlayed && aliveEnemies.length > 0) {
    ui.bossHud.classList.remove('hidden');
    ui.bossFill.style.width = '0%';
    ui.gangRemaining.textContent = `${aliveRegulars} Thug${aliveRegulars === 1 ? '' : 's'} Left`;
  } else {
    ui.bossHud.classList.add('hidden');
  }
}

function updateHUD() {
  const hpPct = Math.max(0, (hero.hp / hero.maxHp) * 100);
  ui.playerHpFill.style.width = `${hpPct}%`;
  ui.playerHpNum.textContent = Math.max(0, Math.ceil(hero.hp));
  ui.playerHpFill.style.background = hpPct > 45
    ? 'linear-gradient(90deg, #2ecc71, #38e58b)'
    : hpPct > 22
      ? 'linear-gradient(90deg, #f39c12, #f1c40f)'
      : 'linear-gradient(90deg, #e74c3c, #ff6b6b)';

  if (hero.armed) {
    ui.weaponName.textContent = hero.reloading > 0 ? 'RELOADING...' : HERO_SPEC.weaponName;
    ui.ammoDisplay.textContent = `${hero.ammo} / ${hero.reserve}`;
  } else {
    ui.weaponName.textContent = 'UNARMED';
    ui.ammoDisplay.textContent = '— / —';
  }

  if (hero.inCar) {
    ui.carBadge.classList.remove('hidden');
    ui.speedVal.textContent = Math.round(Math.abs(car.speed) * 3.4);
    const inCarCount = 1 + friends.filter((f) => f.inCar).length;
    ui.carSquad.textContent = `${inCarCount}/5`;
    ui.controlsHint.textContent = 'WASD Drive • Space Drift • H Horn • L Lights • E Exit Car';
  } else {
    ui.carBadge.classList.add('hidden');
    ui.controlsHint.textContent = hero.armed
      ? 'WASD Move • Space Shoot • R Reload • E Interact • V Cam'
      : 'WASD Move • Mouse Look • E Door / Talk / Car • Shift Sprint';
  }

  const isMob = selectedMode === 'mobile';
  ui.lockHint.classList.toggle('hidden', gameState !== 'PLAYING' || pointerLocked || hero.inCar || isMob);
  ui.crosshair.classList.toggle('hidden', gameState !== 'PLAYING' || hero.inCar || !hero.armed);

  if (ui.mobileControls) {
    const showMobile = isMob && gameState === 'PLAYING';
    ui.mobileControls.classList.toggle('hidden', !showMobile);
    if (showMobile) {
      ui.btnShoot.classList.toggle('hidden', hero.inCar || !hero.armed);
      ui.btnReload.classList.toggle('hidden', hero.inCar || !hero.armed);
      ui.btnHorn.classList.toggle('hidden', !hero.inCar);
      ui.btnLights.classList.toggle('hidden', !hero.inCar);
      ui.btnJump.textContent = hero.inCar ? 'DRIFT' : 'JUMP';
      ui.btnInteract.classList.toggle('hidden', !currentInteract);
    }
  }
}

// --- Equip All 5 Heroes ---
function equipSquadGuns() {
  if (squadArmed) return;
  squadArmed = true;
  hero.armed = true;
  hero.char.setArmed(true, 'rifle');
  friends.forEach((f) => {
    f.armed = true;
    f.char.setArmed(true, f.spec.weaponType);
  });
  sound.playPickup();
  updateSquadUI();
  startDialogue(DIALOGUES.armory, () => {
    showToast('All 5 squad members armed! Head to Iron Yard (North-East)!');
  });
}

// --- Interaction System ---
function findNearestInteraction() {
  if (hero.inCar) {
    return {
      text: 'Exit Car',
      action: () => {
        hero.inCar = false;
        const exit = car.getExitPoint();
        const safe = resolveCollision(exit.x, exit.z, 0.7);
        hero.char.root.position.set(safe.x, 0, safe.z);
        hero.char.root.visible = true;
        // Squad steps out beside car
        friends.forEach((f, idx) => {
          if (f.inCar) {
            f.inCar = false;
            const angle = car.heading + (idx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2);
            const dist = 2.6 + Math.floor(idx / 2) * 1.6;
            const p = resolveCollision(
              car.group.position.x + Math.sin(angle) * dist,
              car.group.position.z + Math.cos(angle) * dist,
              0.65
            );
            f.char.root.position.set(p.x, 0, p.z);
            f.char.root.visible = true;
          }
        });
        sound.setEngine(false, 0);
        showToast('Exited Ooru Cruiser');
      }
    };
  }

  const px = hero.char.root.position.x;
  const pz = hero.char.root.position.z;

  // 1. Check Friends to Talk/Recruit
  for (const f of friends) {
    if (f.joined) continue;
    const dist = Math.hypot(px - f.char.root.position.x, pz - f.char.root.position.z);
    if (dist < 3.6) {
      return {
        text: `Talk to ${f.spec.name}`,
        action: () => {
          startDialogue(DIALOGUES[f.spec.id], () => {
            f.joined = true;
            sound.playPickup();
            updateSquadUI();
            const joinedCount = friends.filter((fr) => fr.joined).length;
            if (joinedCount === 4) {
              showToast('All 4 friends recruited! Go to Katta Godown for guns!');
            } else {
              showToast(`${f.spec.name} joined your squad! (${joinedCount}/4)`);
            }
          });
        }
      };
    }
  }

  // 2. Check Armory Pickup Rack
  if (!squadArmed && Math.hypot(px - world.armoryPickupPos.x, pz - world.armoryPickupPos.z) < 4.8) {
    const joinedCount = friends.filter((f) => f.joined).length;
    return {
      text: joinedCount < 4 ? 'Katta Godown (Recruit all 4 friends first)' : 'Equip Guns for All 5 Squad!',
      action: () => {
        if (joinedCount < 4) {
          showToast(`First call your remaining ${4 - joinedCount} friend(s)!`);
          return;
        }
        equipSquadGuns();
      }
    };
  }

  // 3. Check Openable House/Armory Doors
  for (const d of world.doors) {
    const dist = Math.hypot(px - d.worldPos.x, pz - d.worldPos.z);
    if (dist < 3.6) {
      return {
        text: d.open ? `Close ${d.houseLabel} Door` : `Open ${d.houseLabel} Door`,
        action: () => {
          const isOpen = d.toggle();
          sound.playDoor(isOpen);
        }
      };
    }
  }

  // 4. Check Car Entry
  const carDist = Math.hypot(px - car.group.position.x, pz - car.group.position.z);
  if (carDist < 4.4) {
    return {
      text: 'Drive Ooru Cruiser',
      action: () => {
        hero.inCar = true;
        hero.char.root.visible = false;
        friends.forEach((f) => {
          if (f.joined && !f.dead) {
            f.inCar = true;
            f.char.root.visible = false;
          }
        });
        showToast('Driving! WASD drive • Space drift • H horn • E exit');
      }
    };
  }

  return null;
}

// --- Combat Helpers ---
function playerShoot() {
  if (!hero.armed || hero.inCar || hero.reloading > 0 || hero.fireCooldown > 0) return;
  if (hero.ammo <= 0) {
    startReload();
    return;
  }

  hero.ammo -= 1;
  hero.fireCooldown = HERO_SPEC.fireRate;
  hero.char.triggerMuzzleFlash();
  sound.playShot(0.24, 1.0);

  // Aim ray straight from camera center
  const rayOrigin = camera.position.clone();
  const rayDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const maxDist = 110;
  let endPoint = rayOrigin.clone().addScaledVector(rayDir, maxDist);

  let hitEnemy = null;
  let bestDist = maxDist;

  for (const e of enemies) {
    if (e.dead) continue;
    const center = e.char.root.position.clone();
    center.y += e.isBoss ? 1.85 : 1.4;
    const hitRadius = e.isBoss ? 1.45 : 1.05;
    const toE = center.clone().sub(rayOrigin);
    const proj = toE.dot(rayDir);
    if (proj < 0 || proj > bestDist) continue;
    const perpSq = toE.lengthSq() - proj * proj;
    if (perpSq <= hitRadius * hitRadius) {
      bestDist = proj;
      hitEnemy = e;
      endPoint = rayOrigin.clone().addScaledVector(rayDir, proj);
    }
  }

  const muzzlePos = hero.char.getMuzzleWorldPos();
  spawnTracer(muzzlePos, endPoint, 0xffe066);

  if (hitEnemy) {
    damageEnemy(hitEnemy, HERO_SPEC.damage, endPoint);
  } else {
    spawnSparks(endPoint, 0xffe8a0, 3);
  }

  if (hero.ammo === 0 && hero.reserve > 0) startReload();
}

function startReload() {
  if (!hero.armed || hero.reloading > 0 || hero.ammo === HERO_SPEC.magSize || hero.reserve <= 0) return;
  hero.reloading = 1.15;
  sound.playReload();
}

function damageEnemy(e, dmg, hitPos) {
  if (e.dead) return;
  e.hp -= dmg;
  e.aggro = true;
  e.hitFlash = 0.1;
  e.char.setHitFlash(true);
  spawnSparks(hitPos, e.isBoss ? 0xff4757 : 0xff9f43, 6);

  if (e.hp <= 0) {
    e.hp = 0;
    e.dead = true;
    kills += 1;
    spawnSparks(e.char.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xff6b6b, 12);
    showToast(e.isBoss ? '👑 KAALI DEFEATED!' : `${e.name} eliminated! (${kills}/11)`);
    updateSquadUI();

    if (enemies.every((en) => en.dead)) {
      triggerEndScreen(true);
    }
  }
}

function damagePlayer(dmg) {
  if (gameState !== 'PLAYING' || hero.hp <= 0) return;
  hero.hp -= dmg;
  damageFlash = 0.45;
  hero.hitFlash = 0.12;
  hero.char.setHitFlash(true);
  if (hero.hp <= 0) {
    hero.hp = 0;
    triggerEndScreen(false);
  }
}

function triggerEndScreen(victory) {
  gameState = victory ? 'VICTORY' : 'GAMEOVER';
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  sound.setEngine(false, 0);
  if (victory) sound.playVictory();

  ui.endScreen.classList.remove('hidden');
  ui.endBadge.textContent = victory ? 'MISSION COMPLETE' : 'MISSION FAILED';
  ui.endBadge.style.color = victory ? '#38e58b' : '#ff6b6b';
  ui.endTitle.textContent = victory ? 'OORU KAAPATHA PATTADHU!' : 'DEVA DOWN!';
  ui.endDesc.textContent = victory
    ? 'Kaali and his 10 thugs are defeated. All 5 heroes of Ooru Squad saved the town!'
    : 'Kaali gang overpowered the squad. Regroup and try again!';

  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60).toString().padStart(2, '0');
  const aliveSquad = 1 + friends.filter((f) => !f.dead).length;
  ui.endStats.innerHTML = `
    <div class="stat-pill"><b>${kills}/11</b><span>Eliminated</span></div>
    <div class="stat-pill"><b>${aliveSquad}/5</b><span>Squad Alive</span></div>
    <div class="stat-pill"><b>${mins}:${secs}</b><span>Time</span></div>
  `;
}

// --- Input Events ---
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && gameState === 'PLAYING') e.preventDefault();
  keys[e.code] = true;

  if (gameState === 'DIALOGUE') {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      advanceDialogue();
    }
    return;
  }

  if (gameState !== 'PLAYING') return;

  if (e.code === 'KeyE' && currentInteract) {
    currentInteract.action();
  }
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyV') {
    camDistMode = (camDistMode + 1) % camDistances.length;
    showToast(`Camera: ${['Normal', 'Close', 'Wide'][camDistMode]}`, 1.2);
  }
  if (e.code === 'KeyH' && hero.inCar) {
    sound.playHorn();
    // Scare/aggro nearby enemies slightly
    enemies.forEach((en) => {
      if (en.char.root.position.distanceTo(car.group.position) < 28) en.aggro = true;
    });
  }
  if (e.code === 'KeyL' && hero.inCar) {
    const on = car.toggleLights();
    showToast(on ? 'Headlights ON' : 'Headlights OFF', 1.2);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (gameState !== 'PLAYING') return;
  sound.unlock();
  if (selectedMode !== 'mobile' && e.button === 0 && !hero.inCar && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
  }
});

// Tapping interact prompt works directly on mobile & desktop
ui.interactPrompt.addEventListener('click', () => {
  sound.unlock();
  if (gameState === 'PLAYING' && currentInteract) currentInteract.action();
});

// --- Mobile Touch Controls Wiring ---
if (ui.touchJoystick && ui.touchStick) {
  let joyId = null;
  const maxR = 40;

  const updateJoy = (clientX, clientY) => {
    const rect = ui.touchJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    ui.touchStick.style.transform = `translate(${dx}px, ${dy}px)`;
    touchMove.x = dx / maxR;
    touchMove.y = -dy / maxR; // up on screen -> forward (+1)
  };

  const resetJoy = () => {
    joyId = null;
    touchMove.x = 0;
    touchMove.y = 0;
    ui.touchStick.style.transform = 'translate(0px, 0px)';
  };

  ui.touchJoystick.addEventListener('touchstart', (e) => {
    sound.unlock();
    if (joyId !== null) return;
    const t = e.changedTouches[0];
    joyId = t.identifier;
    updateJoy(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  ui.touchJoystick.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        updateJoy(t.clientX, t.clientY);
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });

  ui.touchJoystick.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) resetJoy();
    }
  });
  ui.touchJoystick.addEventListener('touchcancel', resetJoy);
}

if (ui.touchLookZone) {
  let lookId = null;
  let lastX = 0;
  let lastY = 0;

  ui.touchLookZone.addEventListener('touchstart', (e) => {
    sound.unlock();
    if (lookId !== null || hero.inCar) return;
    const t = e.changedTouches[0];
    lookId = t.identifier;
    lastX = t.clientX;
    lastY = t.clientY;
    e.preventDefault();
  }, { passive: false });

  ui.touchLookZone.addEventListener('touchmove', (e) => {
    if (gameState !== 'PLAYING' || hero.inCar) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) {
        const dx = t.clientX - lastX;
        const dy = t.clientY - lastY;
        lastX = t.clientX;
        lastY = t.clientY;
        camYaw -= dx * 0.0055;
        camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0042, -0.18, 0.72);
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });

  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) lookId = null;
    }
  };
  ui.touchLookZone.addEventListener('touchend', endLook);
  ui.touchLookZone.addEventListener('touchcancel', endLook);
}

const bindHoldBtn = (el, onChange) => {
  if (!el) return;
  const start = (e) => {
    sound.unlock();
    el.classList.add('active');
    onChange(true);
    e.preventDefault();
  };
  const end = () => {
    el.classList.remove('active');
    onChange(false);
  };
  el.addEventListener('touchstart', start, { passive: false });
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
  el.addEventListener('mousedown', start);
  el.addEventListener('mouseup', end);
  el.addEventListener('mouseleave', end);
};

bindHoldBtn(ui.btnShoot, (v) => { touchShooting = v; });
bindHoldBtn(ui.btnJump, (v) => {
  touchJump = v;
  touchBrake = v;
});

ui.btnInteract?.addEventListener('touchstart', (e) => {
  sound.unlock();
  if (gameState === 'PLAYING' && currentInteract) currentInteract.action();
  e.preventDefault();
}, { passive: false });
ui.btnInteract?.addEventListener('click', () => {
  if (gameState === 'PLAYING' && currentInteract) currentInteract.action();
});

ui.btnReload?.addEventListener('touchstart', (e) => {
  sound.unlock();
  startReload();
  e.preventDefault();
}, { passive: false });
ui.btnReload?.addEventListener('click', () => startReload());

ui.btnHorn?.addEventListener('touchstart', (e) => {
  sound.unlock();
  if (hero.inCar) {
    sound.playHorn();
    enemies.forEach((en) => {
      if (en.char.root.position.distanceTo(car.group.position) < 28) en.aggro = true;
    });
  }
  e.preventDefault();
}, { passive: false });
ui.btnLights?.addEventListener('touchstart', (e) => {
  sound.unlock();
  if (hero.inCar) {
    const on = car.toggleLights();
    showToast(on ? 'Headlights ON' : 'Headlights OFF', 1.2);
  }
  e.preventDefault();
}, { passive: false });
ui.btnCam?.addEventListener('touchstart', (e) => {
  sound.unlock();
  camDistMode = (camDistMode + 1) % camDistances.length;
  showToast(`Camera: ${['Normal', 'Close', 'Wide'][camDistMode]}`, 1.2);
  e.preventDefault();
}, { passive: false });

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
});

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'PLAYING' || !pointerLocked || hero.inCar) return;
  camYaw -= e.movementX * 0.0028;
  camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * 0.0022, -0.18, 0.72);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Minimap ---
function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 0.62; // world meters -> pixels (zoomed out to show multiple streets)

  mmCtx.fillStyle = '#1b2620';
  mmCtx.fillRect(0, 0, w, h);

  const px = hero.inCar ? car.group.position.x : hero.char.root.position.x;
  const pz = hero.inCar ? car.group.position.z : hero.char.root.position.z;

  const toMap = (wx, wz) => [cx + (wx - px) * scale, cy + (wz - pz) * scale];

  // Roads (3x3 street grid)
  mmCtx.fillStyle = '#3c424c';
  EW_STREETS.forEach((sz) => {
    const [rx, ry] = toMap(-158, sz - ROAD_WIDTH / 2);
    mmCtx.fillRect(rx, ry, 316 * scale, ROAD_WIDTH * scale);
  });
  NS_STREETS.forEach((sx) => {
    const [rx, ry] = toMap(sx - ROAD_WIDTH / 2, -158);
    mmCtx.fillRect(rx, ry, ROAD_WIDTH * scale, 316 * scale);
  });
  // Connector road to Iron Yard gate
  const [crx, cry] = toMap(118, -110);
  mmCtx.fillRect(crx, cry, 12 * scale, 28 * scale);

  // Houses
  HOUSE_SPECS.forEach((hs) => {
    const [mx, my] = toMap(hs.x - hs.w / 2, hs.z - hs.d / 2);
    mmCtx.fillStyle = '#' + hs.wallColor.toString(16).padStart(6, '0');
    mmCtx.fillRect(mx, my, hs.w * scale, hs.d * scale);
  });

  // Armory
  const [ax, ay] = toMap(ARMORY_SPEC.x - 7, ARMORY_SPEC.z - 5);
  mmCtx.fillStyle = '#ffd166';
  mmCtx.fillRect(ax, ay, 14 * scale, 10 * scale);

  // Thug Compound
  const [kx, ky] = toMap(COMPOUND_SPEC.x - COMPOUND_SPEC.w / 2, COMPOUND_SPEC.z - COMPOUND_SPEC.d / 2);
  mmCtx.strokeStyle = '#ff4757';
  mmCtx.lineWidth = 2;
  mmCtx.strokeRect(kx, ky, COMPOUND_SPEC.w * scale, COMPOUND_SPEC.d * scale);

  // Car
  const [cxm, cym] = toMap(car.group.position.x, car.group.position.z);
  mmCtx.fillStyle = '#e76f51';
  mmCtx.fillRect(cxm - 3, cym - 3, 6, 6);

  // Friends
  friends.forEach((f) => {
    if (f.dead || f.inCar) return;
    const [fx, fy] = toMap(f.char.root.position.x, f.char.root.position.z);
    mmCtx.fillStyle = f.joined ? '#38e58b' : '#ffffff';
    mmCtx.beginPath();
    mmCtx.arc(fx, fy, 3.5, 0, Math.PI * 2);
    mmCtx.fill();
  });

  // Enemies
  enemies.forEach((e) => {
    if (e.dead) return;
    const [ex, ey] = toMap(e.char.root.position.x, e.char.root.position.z);
    mmCtx.fillStyle = e.isBoss ? '#ffbe0b' : '#ff4757';
    mmCtx.beginPath();
    mmCtx.arc(ex, ey, e.isBoss ? 5 : 3, 0, Math.PI * 2);
    mmCtx.fill();
  });

  // Hero arrow at center
  mmCtx.save();
  mmCtx.translate(cx, cy);
  mmCtx.rotate(-(hero.inCar ? car.heading : hero.char.root.rotation.y));
  mmCtx.fillStyle = '#4ecdc4';
  mmCtx.beginPath();
  mmCtx.moveTo(0, -6);
  mmCtx.lineTo(4.5, 5);
  mmCtx.lineTo(-4.5, 5);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.restore();
}

// --- Start / Reset Game ---
function resetGame() {
  hero.hp = hero.maxHp;
  hero.ammo = HERO_SPEC.magSize;
  hero.reserve = 180;
  hero.armed = false;
  hero.inCar = false;
  hero.reloading = 0;
  hero.vy = 0;
  hero.onGround = true;
  hero.char.setArmed(false);
  hero.char.root.position.set(-28, 0, 10.5);
  hero.char.root.rotation.y = Math.PI;
  hero.char.root.visible = true;

  car.group.position.set(-17, 0, 3.5);
  car.heading = -Math.PI / 2;
  car.speed = 0;
  car.group.rotation.y = car.heading;

  // Close all doors
  world.doors.forEach((d) => {
    d.open = false;
    d.angle = 0;
    d.targetAngle = 0;
    d.collider.active = true;
    d.pivot.rotation.y = 0;
  });

  squadArmed = false;
  bossIntroPlayed = false;
  elapsed = 0;
  kills = 0;
  camYaw = 0;
  camPitch = 0.22;

  spawnFriends();
  spawnEnemies();
  updateSquadUI();
  updateHUD();

  ui.titleScreen.classList.add('hidden');
  ui.endScreen.classList.add('hidden');
  ui.objectiveBar.classList.remove('hidden');
  ui.squadPanel.classList.remove('hidden');
  ui.minimapWrap.classList.remove('hidden');
  ui.playerHud.classList.remove('hidden');

  startDialogue(DIALOGUES.intro);
}

ui.playBtn.addEventListener('click', () => {
  sound.unlock();
  resetGame();
});
ui.restartBtn.addEventListener('click', () => {
  sound.unlock();
  resetGame();
});

// Initial world population so title screen looks alive!
spawnFriends();
spawnEnemies();
updateSquadUI();

// --- Main Loop ---
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Animate doors smoothly
  for (const d of world.doors) {
    d.angle = THREE.MathUtils.lerp(d.angle, d.targetAngle, dt * 8);
    d.pivot.rotation.y = d.angle;
  }

  // Ambient world animations
  if (world.fountainGlobe) {
    world.fountainGlobe.rotation.y += dt * 1.1;
    world.fountainGlobe.position.y = 3.1 + Math.sin(now * 0.0025) * 0.14;
  }
  world.beaconDiamond.rotation.y += dt * 2.2;
  world.beaconDiamond.position.y = 5.4 + Math.sin(now * 0.003) * 0.45;

  // Title screen cinematic orbit camera
  if (gameState === 'TITLE') {
    const t = now * 0.00018;
    camera.position.set(Math.cos(t) * 58, 22, Math.sin(t) * 54 - 6);
    camera.lookAt(0, 3, -6);
    renderer.render(scene, camera);
    return;
  }

  if (gameState === 'PLAYING') {
    elapsed += dt;

    // Fallback camera turn keys when not pointer-locked
    if (!pointerLocked && !hero.inCar) {
      if (keys.KeyQ || keys.ArrowLeft) camYaw += 2.1 * dt;
      if (keys.ArrowRight) camYaw -= 2.1 * dt;
    }

    // Player movement / driving
    let playerSpeed = 0;
    if (hero.inCar) {
      car.update(
        dt,
        {
          forward: keys.KeyW || keys.ArrowUp || touchMove.y > 0.25,
          backward: keys.KeyS || keys.ArrowDown || touchMove.y < -0.25,
          left: keys.KeyA || keys.ArrowLeft || touchMove.x < -0.25,
          right: keys.KeyD || keys.ArrowRight || touchMove.x > 0.25,
          brake: keys.Space || touchBrake
        },
        resolveCollision,
        spawnDust
      );
      hero.char.root.position.set(car.group.position.x, 0, car.group.position.z);
      sound.setEngine(true, Math.abs(car.speed) / car.maxSpeed);

      // Chase camera behind bigger car
      const backX = Math.sin(car.heading) * 13.4;
      const backZ = Math.cos(car.heading) * 13.4;
      const desiredCam = new THREE.Vector3(
        car.group.position.x + backX,
        6.0,
        car.group.position.z + backZ
      );
      camera.position.lerp(desiredCam, Math.min(1, dt * 6));
      camera.lookAt(car.group.position.x, 1.4, car.group.position.z);
    } else {
      sound.setEngine(false, 0);
      const forward =
        (keys.KeyW || keys.ArrowUp ? 1 : 0) -
        (keys.KeyS || keys.ArrowDown ? 1 : 0) +
        (Math.abs(touchMove.y) > 0.12 ? touchMove.y : 0);
      const strafe =
        (keys.KeyD ? 1 : 0) -
        (keys.KeyA ? 1 : 0) +
        (Math.abs(touchMove.x) > 0.12 ? touchMove.x : 0);
      const sprinting = keys.ShiftLeft || keys.ShiftRight || Math.hypot(touchMove.x, touchMove.y) > 0.85;
      const moveSpeed = sprinting ? 11.5 : 7.8;

      if (Math.abs(forward) > 0.05 || Math.abs(strafe) > 0.05) {
        const fwdX = -Math.sin(camYaw);
        const fwdZ = -Math.cos(camYaw);
        const rgtX = Math.cos(camYaw);
        const rgtZ = -Math.sin(camYaw);
        let mx = fwdX * forward + rgtX * strafe;
        let mz = fwdZ * forward + rgtZ * strafe;
        const len = Math.hypot(mx, mz) || 1;
        mx /= len;
        mz /= len;
        playerSpeed = moveSpeed;

        const next = resolveCollision(
          hero.char.root.position.x + mx * moveSpeed * dt,
          hero.char.root.position.z + mz * moveSpeed * dt,
          0.62
        );
        hero.char.root.position.x = next.x;
        hero.char.root.position.z = next.z;

        const targetRot = hero.armed ? camYaw : Math.atan2(-mx, -mz);
        let diff = targetRot - hero.char.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        hero.char.root.rotation.y += diff * Math.min(1, dt * 12);
      } else if (hero.armed) {
        hero.char.root.rotation.y = camYaw;
      }

      // Jump (on mobile button or J on PC since Space shoots on foot)
      if ((keys.KeyJ || touchJump) && hero.onGround) {
        hero.vy = 8.4;
        hero.onGround = false;
      }
      hero.vy -= 22 * dt;
      hero.char.root.position.y += hero.vy * dt;
      if (hero.char.root.position.y <= 0) {
        hero.char.root.position.y = 0;
        hero.vy = 0;
        hero.onGround = true;
      }

      // Reload & shooting
      if (hero.reloading > 0) {
        hero.reloading -= dt;
        if (hero.reloading <= 0) {
          const need = HERO_SPEC.magSize - hero.ammo;
          const take = Math.min(need, hero.reserve);
          hero.ammo += take;
          hero.reserve -= take;
        }
      }
      if (hero.fireCooldown > 0) hero.fireCooldown -= dt;
      if (keys.Space || touchShooting) playerShoot();

      // Third-person camera orbit
      const dist = camDistances[camDistMode];
      const lookTarget = new THREE.Vector3(
        hero.char.root.position.x,
        hero.char.root.position.y + 2.15,
        hero.char.root.position.z
      );
      const shoulderOffset = hero.armed ? 0.9 : 0;
      const rightX = Math.cos(camYaw) * shoulderOffset;
      const rightZ = -Math.sin(camYaw) * shoulderOffset;
      const camX = lookTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * dist + rightX;
      const camY = Math.max(1.2, lookTarget.y + Math.sin(camPitch) * dist + 0.65);
      const camZ = lookTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * dist + rightZ;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 12));
      camera.lookAt(lookTarget.x + rightX * 0.5, lookTarget.y + (hero.armed ? -0.1 : 0.1), lookTarget.z + rightZ * 0.5);
    }

    hero.char.animate(dt, { speed: playerSpeed, armed: hero.armed, time: elapsed });
    if (hero.hitFlash > 0) {
      hero.hitFlash -= dt;
      if (hero.hitFlash <= 0) hero.char.setHitFlash(false);
    }

    // Fade house roof when player steps inside!
    const hx = hero.char.root.position.x;
    const hz = hero.char.root.position.z;
    for (const b of world.buildings) {
      const inside = !hero.inCar &&
        hx > b.bounds.minX && hx < b.bounds.maxX &&
        hz > b.bounds.minZ && hz < b.bounds.maxZ;
      const targetOp = inside ? 0.08 : 1.0;
      b.roofMat.opacity = THREE.MathUtils.lerp(b.roofMat.opacity, targetOp, dt * 7);
    }

    // Update Interaction Prompt
    currentInteract = findNearestInteraction();
    if (currentInteract) {
      ui.interactText.textContent = currentInteract.text;
      ui.interactPrompt.classList.remove('hidden');
    } else {
      ui.interactPrompt.classList.add('hidden');
    }

    // Trigger Boss Intro Dialogue when entering compound area
    const distToCompound = Math.hypot(hx - COMPOUND_SPEC.x, hz - COMPOUND_SPEC.z);
    if (squadArmed && !bossIntroPlayed && distToCompound < 26) {
      bossIntroPlayed = true;
      sound.playBossIntro();
      enemies.forEach((e) => { e.aggro = true; });
      updateSquadUI();
      startDialogue(DIALOGUES.bossIntro);
    }

    // Update Friends AI (follow + combat shooting!)
    friends.forEach((f, idx) => {
      if (f.dead || f.inCar) return;
      if (!f.joined) {
        f.char.animate(dt, { speed: 0, armed: false, time: elapsed + idx });
        return;
      }

      // Target nearest alive enemy if armed
      let target = null;
      let targetDist = 36;
      if (f.armed) {
        for (const e of enemies) {
          if (e.dead) continue;
          const d = f.char.root.position.distanceTo(e.char.root.position);
          if (d < targetDist) {
            targetDist = d;
            target = e;
          }
        }
      }

      // Follow formation around hero
      const angle = hero.char.root.rotation.y + ((idx - 1.5) * 0.85) + Math.PI;
      const followDist = 3.2 + (idx % 2) * 1.1;
      const goalX = hero.char.root.position.x + Math.sin(angle) * followDist;
      const goalZ = hero.char.root.position.z + Math.cos(angle) * followDist;
      const dx = goalX - f.char.root.position.x;
      const dz = goalZ - f.char.root.position.z;
      const dGoal = Math.hypot(dx, dz);

      let fSpeed = 0;
      if (dGoal > 1.35) {
        fSpeed = dGoal > 8 ? 10.2 : 6.8;
        const nx = f.char.root.position.x + (dx / dGoal) * fSpeed * dt;
        const nz = f.char.root.position.z + (dz / dGoal) * fSpeed * dt;
        const res = resolveCollision(nx, nz, 0.55);
        f.char.root.position.x = res.x;
        f.char.root.position.z = res.z;
      }

      if (target) {
        const lookAngle = Math.atan2(
          f.char.root.position.x - target.char.root.position.x,
          f.char.root.position.z - target.char.root.position.z
        );
        f.char.root.rotation.y = lookAngle;
        f.fireCooldown -= dt;
        if (f.fireCooldown <= 0) {
          f.fireCooldown = f.spec.fireRate + Math.random() * 0.25;
          f.char.triggerMuzzleFlash();
          sound.playShot(0.08, 1.15);
          const from = f.char.getMuzzleWorldPos();
          const to = target.char.root.position.clone().add(new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            1.4,
            (Math.random() - 0.5) * 0.5
          ));
          spawnTracer(from, to, 0x72efdd);
          damageEnemy(target, f.spec.damage, to);
        }
      } else if (dGoal > 1.35) {
        f.char.root.rotation.y = Math.atan2(-dx, -dz);
      }

      f.char.animate(dt, { speed: fSpeed, armed: f.armed, time: elapsed + idx * 0.7 });
      if (f.hitFlash > 0) {
        f.hitFlash -= dt;
        if (f.hitFlash <= 0) f.char.setHitFlash(false);
      }
    });

    // Update Enemies (10 thugs + 1 Main Boss)
    for (const e of enemies) {
      if (e.dead) {
        e.char.animate(dt, { dead: true });
        continue;
      }
      e.char.updateHpBar(e.hp, camera);

      const distToHero = e.char.root.position.distanceTo(hero.char.root.position);
      if (distToHero < 28 && squadArmed) e.aggro = true;

      let eSpeed = 0;
      if (e.aggro) {
        const dx = hero.char.root.position.x - e.char.root.position.x;
        const dz = hero.char.root.position.z - e.char.root.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        e.char.root.rotation.y = Math.atan2(-dx, -dz);

        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.6 + Math.random() * 2;
        }
        const perpX = -dz / dist;
        const perpZ = dx / dist;
        let mx = perpX * e.strafeDir * 0.65;
        let mz = perpZ * e.strafeDir * 0.65;
        if (dist > (e.isBoss ? 11 : 14)) {
          mx += dx / dist;
          mz += dz / dist;
        }
        eSpeed = e.isBoss ? 4.4 : 3.6;
        const res = resolveCollision(
          e.char.root.position.x + mx * eSpeed * dt,
          e.char.root.position.z + mz * eSpeed * dt,
          e.isBoss ? 0.85 : 0.6
        );
        e.char.root.position.x = res.x;
        e.char.root.position.z = res.z;

        // Fire at hero (or occasionally close friend)
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && dist < 34) {
          e.fireCooldown = e.isBoss ? 0.62 + Math.random() * 0.3 : 1.15 + Math.random() * 0.7;
          e.char.triggerMuzzleFlash();
          sound.playShot(e.isBoss ? 0.14 : 0.08, e.isBoss ? 0.72 : 0.9);
          const from = e.char.getMuzzleWorldPos();
          const hitHero = Math.random() < (hero.inCar ? 0.25 : 0.42);
          const to = hero.char.root.position.clone().add(new THREE.Vector3(
            hitHero ? 0 : (Math.random() - 0.5) * 2.2,
            1.35,
            hitHero ? 0 : (Math.random() - 0.5) * 2.2
          ));
          spawnTracer(from, to, e.isBoss ? 0xff2e4c : 0xff6b6b);
          if (hitHero) {
            damagePlayer(e.isBoss ? 9 : 4);
          }
        }
      }

      e.char.animate(dt, { speed: eSpeed, armed: true, time: elapsed + e.homeX * 0.1 });
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) e.char.setHitFlash(false);
      }
    }

    // Move sun shadow frustum smoothly with player for razor-sharp shadows everywhere!
    sun.position.set(hx + 48, 46, hz - 44);
    sun.target.position.set(hx, 0, hz);

    updateHUD();
    drawMinimap();
  }

  // Update tracers
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.life -= dt;
    t.mat.opacity = Math.max(0, t.life / 0.085);
    if (t.life <= 0) {
      scene.remove(t.line);
      t.line.geometry.dispose();
      t.mat.dispose();
      tracers.splice(i, 1);
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.vel.y -= p.gravity * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mat.opacity = Math.max(0, p.life / p.maxLife);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mat.dispose();
      particles.splice(i, 1);
    }
  }

  // Damage vignette fade
  if (damageFlash > 0) {
    damageFlash = Math.max(0, damageFlash - dt * 1.6);
    ui.damageFlash.style.opacity = damageFlash;
  }

  // Toast timer
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) ui.toast.classList.add('hidden');
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(tick);
