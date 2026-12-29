export const TOWN_SIZE = 340;
export const HALF_TOWN = TOWN_SIZE / 2;

// Town 3x3 Avenue Grid (each road is 13m wide, sidewalk 20m wide)
export const ROAD_WIDTH = 13;
export const SIDEWALK_WIDTH = 20;
export const EW_STREETS = [-84, 0, 84];
export const NS_STREETS = [-84, 0, 84];

export const HERO_SPEC = {
  id: 'deva',
  name: 'DEVA',
  role: 'MEMBER 1',
  color: '#4ecdc4',
  skin: '#d9a074',
  shirt: '#1f7a8c',
  pants: '#222b3a',
  hair: '#1b1715',
  hatColor: null,
  sunglasses: true,
  weaponName: 'AK-47 RIFLE',
  weaponType: 'rifle',
  damage: 30,
  fireRate: 0.13,
  magSize: 30
};

export const HOUSE_SPECS = [
  {
    id: 'hero-house',
    label: "DEVA's House",
    friendId: null,
    x: -28,
    z: 18,
    w: 11,
    d: 9,
    h: 4.5,
    facing: 'north', // Main Central Avenue (z = 0)
    wallColor: 0x3b8ea5,
    trimColor: 0xf4efe6,
    roofColor: 0x264653,
    doorColor: 0x6f4518,
    floorColor: 0xd8c3a5
  },
  {
    id: 'jeevaa-house',
    label: "JEEVAA's House",
    friendId: 'jeevaa',
    x: -44,
    z: 102,
    w: 10.5,
    d: 9,
    h: 4.5,
    facing: 'north', // South Avenue (z = 84)
    wallColor: 0xc86d51,
    trimColor: 0xf7eee3,
    roofColor: 0x6d2e22,
    doorColor: 0x5c3716,
    floorColor: 0xe6d5c3
  },
  {
    id: 'vimal-house',
    label: "VIMAL's House",
    friendId: 'vimal',
    x: -46,
    z: -102,
    w: 11,
    d: 9,
    h: 4.5,
    facing: 'south', // North Avenue (z = -84)
    wallColor: 0xd9a441,
    trimColor: 0xfaf3e0,
    roofColor: 0x7f4f24,
    doorColor: 0x4f3014,
    floorColor: 0xe4d6b8
  },
  {
    id: 'karthi-house',
    label: "KARTHI's House",
    friendId: 'karthi',
    x: -102,
    z: 42,
    w: 11,
    d: 9,
    h: 4.5,
    facing: 'east', // West Street (x = -84)
    wallColor: 0xd1607a,
    trimColor: 0xfff5f5,
    roofColor: 0x5c233a,
    doorColor: 0x5e3819,
    floorColor: 0xead8da
  },
  {
    id: 'mani-house',
    label: "MANI's House",
    friendId: 'mani',
    x: 102,
    z: 44,
    w: 10.5,
    d: 9,
    h: 4.5,
    facing: 'west', // East Street (x = 84)
    wallColor: 0x4865a8,
    trimColor: 0xf0f4ff,
    roofColor: 0x223052,
    doorColor: 0x5a391e,
    floorColor: 0xd9e1ec
  }
];

export const FRIEND_SPECS = [
  {
    id: 'jeevaa',
    name: 'JEEVAA',
    role: 'MEMBER 2',
    houseId: 'jeevaa-house',
    color: '#e07a5f',
    skin: '#c98e63',
    shirt: '#b83b2a',
    pants: '#2b2d42',
    hair: '#1a1816',
    hatColor: '#2b2d42',
    sunglasses: false,
    weaponType: 'rifle',
    hp: 150,
    damage: 14,
    fireRate: 0.42
  },
  {
    id: 'vimal',
    name: 'VIMAL',
    role: 'MEMBER 3',
    houseId: 'vimal-house',
    color: '#f2cc8f',
    skin: '#d29a70',
    shirt: '#d48f1c',
    pants: '#1d2d44',
    hair: '#231c18',
    hatColor: '#d48f1c',
    sunglasses: true,
    weaponType: 'smg',
    hp: 150,
    damage: 12,
    fireRate: 0.28
  },
  {
    id: 'karthi',
    name: 'KARTHI',
    role: 'MEMBER 4',
    houseId: 'karthi-house',
    color: '#f28482',
    skin: '#be845b',
    shirt: '#8d2f4e',
    pants: '#1e1e24',
    hair: '#171514',
    hatColor: null,
    sunglasses: false,
    weaponType: 'shotgun',
    hp: 190,
    damage: 20,
    fireRate: 0.72
  },
  {
    id: 'mani',
    name: 'MANI',
    role: 'MEMBER 5',
    houseId: 'mani-house',
    color: '#72a0ff',
    skin: '#d8a178',
    shirt: '#2a4d8f',
    pants: '#1f2630',
    hair: '#191716',
    hatColor: '#1f2630',
    sunglasses: true,
    weaponType: 'rifle',
    hp: 150,
    damage: 18,
    fireRate: 0.48
  }
];

export const ARMORY_SPEC = {
  id: 'armory',
  label: 'Katta Godown',
  x: 22,
  z: -38,
  w: 14,
  d: 10,
  h: 5.2,
  facing: 'west' // Central Street (x = 0)
};

export const COMPOUND_SPEC = {
  x: 124,
  z: -124,
  w: 38,
  d: 32
};

export const DIALOGUES = {
  intro: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'Innaiku Kaali gang-ah mudichae aaganum! Oorula romba over-aa poradhaanunga.'
    },
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'First en 4 friends-ah avanga veetula poi kooppduvom. Door open panni ulla pesalaam — car ready-aa irukku!'
    }
  ],
  jeevaa: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'Dei JEEVAA! Kaali gang oorukulla periya prachana pandraanga. Naan avangala thooka poren, varriya?'
    },
    {
      speaker: 'JEEVAA',
      badge: 'J',
      color: '#e07a5f',
      text: 'Un kooda epdi illama iruppen macha? Plan ready pannidalaam, naan vandhuten!'
    }
  ],
  vimal: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'VIMAL, get ready da! Innaiku night Kaali gang game over.'
    },
    {
      speaker: 'VIMAL',
      badge: 'V',
      color: '#f2cc8f',
      text: 'Super macha! Steering-um gun-um naan paathukiren, vaa polaam!'
    }
  ],
  karthi: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'KARTHI! Thugs-ah veluthu kattanum, full squad-aa erangurom!'
    },
    {
      speaker: 'KARTHI',
      badge: 'K',
      color: '#f28482',
      text: 'Athaan da naan wait pannitu irunthen! Oru punch kooda miss aagadhu, kelambalaam!'
    }
  ],
  mani: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'MANI, final call da. Ellaarum ready, nee mattum dhaan!'
    },
    {
      speaker: 'MANI',
      badge: 'M',
      color: '#72a0ff',
      text: 'Target lock aayiduchu macha! Ippo 5 perum guns edukka Katta Godown-ku polaam!'
    }
  ],
  armory: [
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: 'Ellaarum weapons eduthukonga! 5 perukkum full ammo & rifle ready.'
    },
    {
      speaker: 'JEEVAA',
      badge: 'J',
      color: '#e07a5f',
      text: 'Lock and loaded! Kaali gang-ku innaiku last day!'
    },
    {
      speaker: 'VIMAL',
      badge: 'V',
      color: '#f2cc8f',
      text: 'Car-la yerunga da, North-East Iron Yard compound-ku poitu gundu podalam!'
    }
  ],
  bossIntro: [
    {
      speaker: 'KAALI (MAIN THUG)',
      badge: 'K',
      color: '#ff4757',
      text: 'Yei DEVA! En 10 aalunga munnadi un 4 friends ena panna mudiyum?'
    },
    {
      speaker: 'DEVA',
      badge: 'D',
      color: '#4ecdc4',
      text: '10 enna, 100 per vanthaalum Ooru Squad nippaadhu! Attack da!'
    }
  ]
};

// 10 Thug members + 1 Main Thug Boss (total 11) inside Iron Yard (124, -124)
export const THUG_SPAWNS = [
  { x: 112, z: -114, name: 'Thug 1' },
  { x: 118, z: -113, name: 'Thug 2' },
  { x: 130, z: -114, name: 'Thug 3' },
  { x: 136, z: -118, name: 'Thug 4' },
  { x: 111, z: -125, name: 'Thug 5' },
  { x: 119, z: -129, name: 'Thug 6' },
  { x: 129, z: -130, name: 'Thug 7' },
  { x: 137, z: -128, name: 'Thug 8' },
  { x: 115, z: -136, name: 'Thug 9' },
  { x: 133, z: -136, name: 'Thug 10' }
];

export const BOSS_SPAWN = {
  x: 124,
  z: -132,
  name: 'KAALI'
};
