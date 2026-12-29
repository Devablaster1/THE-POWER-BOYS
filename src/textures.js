import * as THREE from 'three';

function makeCanvas(w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createGrassTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e6f3a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 2.5;
    const g = 92 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${55 + Math.floor(Math.random() * 35)}, ${g}, ${38 + Math.floor(Math.random() * 24)})`;
    ctx.fillRect(x, y, r, r);
  }
  return finalizeTexture(c, 22, 22);
}

export function createAsphaltTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 34 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTexture(c, 8, 8);
}

export function createSidewalkTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9f9b92';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#757168';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  for (let i = 0; i < 1800; i++) {
    const v = 135 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.45)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeTexture(c, 12, 12);
}

export function createStuccoTexture(baseHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const delta = Math.floor((Math.random() - 0.5) * 26);
    ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + delta))},${Math.max(0, Math.min(255, g + delta))},${Math.max(0, Math.min(255, b + delta))},0.5)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Subtle lower weathering
  const grad = ctx.createLinearGradient(0, 175, 0, 256);
  grad.addColorStop(0, 'rgba(30,20,10,0)');
  grad.addColorStop(1, 'rgba(30,20,10,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 175, 256, 81);
  return finalizeTexture(c, 2, 1);
}

export function createRoofTileTexture(baseHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  const tileW = 32;
  for (let y = 0; y < 256; y += rowH) {
    for (let x = 0; x < 256; x += tileW) {
      const shade = Math.floor((Math.random() - 0.5) * 22);
      ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, r + shade))},${Math.max(0, Math.min(255, g + shade))},${Math.max(0, Math.min(255, b + shade))})`;
      ctx.fillRect(x + 1, y + 1, tileW - 2, rowH - 3);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(x, y + rowH - 3, tileW, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 2, y + 2, tileW - 4, 4);
    }
  }
  return finalizeTexture(c, 3, 2);
}

export function createWoodDoorTexture(baseHex) {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 128, 256);

  // Wood grain lines
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,220,180,0.06)';
    ctx.fillRect(i * 3, 0, 2, 256);
  }
  // Carved door panels
  ctx.strokeStyle = 'rgba(0,0,0,0.38)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 18, 96, 94);
  ctx.strokeRect(16, 134, 96, 102);
  ctx.strokeStyle = 'rgba(255,220,160,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 22, 88, 86);
  ctx.strokeRect(20, 138, 88, 94);
  return finalizeTexture(c, 1, 1);
}

export function createFloorTileTexture(baseHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(40,30,20,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  return finalizeTexture(c, 3, 3);
}

export function createContainerTexture(baseHex) {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 4, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 4, 0, 3, 128);
  }
  return finalizeTexture(c, 2, 1);
}

export function createSignTexture(title, subtitle, bg = '#161b26', accent = '#ffb347') {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = accent;
  ctx.font = '900 48px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 52 : 66);

  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Segoe UI, sans-serif';
    ctx.fillText(subtitle, 256, 94);
  }
  return finalizeTexture(c, 1, 1);
}

export function createFaceTexture({ skin = '#d9a074', sunglasses = false, villain = false, boss = false }) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 256, 256);

  if (boss) {
    // Fierce glowing visor shades + beard
    ctx.fillStyle = '#18181c';
    ctx.fillRect(36, 84, 184, 46);
    ctx.fillStyle = '#ff2e4c';
    ctx.fillRect(46, 94, 72, 24);
    ctx.fillRect(138, 94, 72, 24);
    // Scar
    ctx.strokeStyle = '#7a1f24';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(186, 56); ctx.lineTo(168, 174); ctx.stroke();
    // Stubble / beard
    ctx.fillStyle = 'rgba(20,16,14,0.65)';
    ctx.fillRect(58, 182, 140, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(92, 166, 72, 10);
  } else if (villain) {
    // Angry eyes + smirk
    ctx.fillStyle = '#161414';
    ctx.fillRect(66, 92, 28, 28);
    ctx.fillRect(162, 92, 28, 28);
    ctx.fillStyle = '#ff5e3a';
    ctx.fillRect(76, 100, 10, 10);
    ctx.fillRect(172, 100, 10, 10);
    // Angry brows
    ctx.strokeStyle = '#141212';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(54, 72); ctx.lineTo(106, 88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(202, 72); ctx.lineTo(150, 88); ctx.stroke();
    // Mouth
    ctx.beginPath(); ctx.moveTo(86, 176); ctx.lineTo(170, 168); ctx.stroke();
  } else {
    // Expressive Roblox-style face
    if (sunglasses) {
      ctx.fillStyle = '#14171f';
      ctx.fillRect(38, 86, 82, 42);
      ctx.fillRect(136, 86, 82, 42);
      ctx.fillRect(116, 98, 24, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(48, 92, 22, 12);
      ctx.fillRect(146, 92, 22, 12);
    } else {
      ctx.fillStyle = '#17171a';
      ctx.beginPath(); ctx.arc(84, 104, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(172, 104, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(89, 98, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(177, 98, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#221814';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(64, 78); ctx.lineTo(104, 80); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(152, 80); ctx.lineTo(192, 78); ctx.stroke();
    }
    // Confident smile
    ctx.strokeStyle = '#2b1810';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 152, 34, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1);
}
