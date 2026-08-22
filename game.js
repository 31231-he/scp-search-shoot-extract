// ========== SCP 搜打撤 - 俯视角小队射击 ==========
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const mmCanvas = document.getElementById('minimap-canvas');
const mmCtx = mmCanvas.getContext('2d');

// 画布尺寸
let W, H;
function resize() {
  const maxW = 800;
  W = Math.min(maxW, window.innerWidth);
  H = window.innerHeight;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  canvas.width = W * 2;
  canvas.height = H * 2;
  ctx.scale(2, 2);
  mmCanvas.width = 110; mmCanvas.height = 110;
}
resize(); window.addEventListener('resize', resize);

// ==================== 常量 ====================
const TILE = 40;
const MAP_W = 60; // 格子数
const MAP_H = 40;

// 方向
const UP = 0, RIGHT = 1, DOWN = 2, LEFT = 3;

// 武器定义
const WEAPONS = {
  '手枪':     { name:'手枪',     dmg:15, range:200, fireRate:300, ammo:12, spread:0.08, speed:8, size:3, color:'#f39c12' },
  '冲锋枪':   { name:'冲锋枪',   dmg:10, range:180, fireRate:100, ammo:25, spread:0.15, speed:9, size:2, color:'#27ae60' },
  '步枪':     { name:'步枪',     dmg:22, range:280, fireRate:250, ammo:20, spread:0.05, speed:10, size:3, color:'#3498db' },
  '霰弹枪':   { name:'霰弹枪',   dmg:8,  range:120, fireRate:400, ammo:6,  spread:0.3,  speed:7, size:2, color:'#e67e22', pellets:5 },
  '狙击枪':   { name:'狙击枪',   dmg:60, range:350, fireRate:700, ammo:5,  spread:0.0,  speed:15, size:4, color:'#8e44ad' },
  '医疗手枪': { name:'医疗手枪', dmg:5,  range:150, fireRate:350, ammo:8,  spread:0.1,  speed:8,  size:2, color:'#e74c3c' }
};

// 小队成员
const SQUAD = [
  { name:'突击手', title:'前锋', weapon:'手枪',   hp:100, maxHp:100, speed:2.5, size:12, color:'#3498db', icon:'🔫' },
  { name:'医疗兵', title:'治愈', weapon:'医疗手枪',hp:80,  maxHp:80,  speed:2.2, size:12, color:'#27ae60', icon:'❤' },
  { name:'狙击手', title:'狙击', weapon:'狙击枪', hp:70,  maxHp:70,  speed:2.0, size:12, color:'#8e44ad', icon:'🔭' },
  { name:'重装兵', title:'重甲', weapon:'霰弹枪', hp:130, maxHp:130, speed:1.8, size:14, color:'#e67e22', icon:'🛡' },
  { name:'侦察兵', title:'斥候', weapon:'冲锋枪', hp:85,  maxHp:85,  speed:3.0, size:11, color:'#f1c40f', icon:'👁' }
];

// 敌人类型
const ENEMY_TYPES = {
  // 第1关：感染体
  '感染平民':   { hp:30, speed:1.2, size:13, color:'#5a3a2a', dmg:6,  exp:10, type:'melee' },
  '潜伏感染者': { hp:45, speed:1.5, size:14, color:'#6a4a3a', dmg:8,  exp:15, type:'melee' },
  '暴走感染体': { hp:35, speed:2.0, size:15, color:'#8a3a2a', dmg:12, exp:20, type:'melee' },
  // 第2关：基金会
  '基金会哨兵':   { hp:50, speed:1.5, size:13, color:'#2c3e50', dmg:8,  exp:15, type:'ranged', range:180, fireRate:800 },
  '基金会步兵团': { hp:60, speed:1.8, size:14, color:'#34495e', dmg:10, exp:20, type:'ranged', range:200, fireRate:700 },
  // 第3-4关
  'MTF突击小队':  { hp:80, speed:2.0, size:14, color:'#1a5276', dmg:12, exp:25, type:'ranged', range:220, fireRate:600 },
  '武装直升机':   { hp:100, speed:2.5, size:18, color:'#2c3e50', dmg:15, exp:40, type:'ranged', range:250, fireRate:500 },
  'O5武装卫兵':   { hp:120, speed:1.8, size:16, color:'#7b241c', dmg:18, exp:50, type:'ranged', range:230, fireRate:550 },
  // Boss
  'SCP-610母体':  { hp:300, speed:1.0, size:30, color:'#6a0a0a', dmg:20, exp:200, type:'melee' },
  '瘢痕巨兽':     { hp:200, speed:1.4, size:26, color:'#8a3a2a', dmg:15, exp:100, type:'melee' }
};

// 关卡配置
const STAGES = [
  {
    name:'第1关 · 感染区搜索',  obj:'搜索并消灭感染体，找到撤离点',
    enemies: ['感染平民','感染平民','潜伏感染者','暴走感染体'],
    enemyCount: 8,  // 总生成数
    weapons: ['手枪','冲锋枪'],
    boss: null
  },
  {
    name:'第2关 · 基金会前哨',  obj:'突破基金会防线，找到撤离点',
    enemies: ['基金会哨兵','基金会步兵团','基金会哨兵'],
    enemyCount: 10,
    weapons: ['步枪','冲锋枪','手枪'],
    boss: null
  },
  {
    name:'第3关 · 混合战区',  obj:'穿越混合战区，击退所有敌人',
    enemies: ['基金会步兵团','MTF突击小队','潜伏感染者','暴走感染体'],
    enemyCount: 12,
    weapons: ['步枪','霰弹枪','冲锋枪'],
    boss: null
  },
  {
    name:'第4关 · 中央枢纽',  obj:'突破重兵把守的枢纽，找到撤离点',
    enemies: ['MTF突击小队','O5武装卫兵','武装直升机'],
    enemyCount: 14,
    weapons: ['步枪','霰弹枪','狙击枪'],
    boss: null
  },
  {
    name:'第5关 · 最终撤离',  obj:'消灭 SCP-610 母体，撤离！',
    enemies: ['MTF突击小队','O5武装卫兵','瘢痕巨兽','暴走感染体'],
    enemyCount: 16,
    weapons: ['步枪','霰弹枪','狙击枪','冲锋枪'],
    boss: 'SCP-610母体'
  }
];

// ==================== 游戏状态 ====================
let G = null; // 全局游戏状态

function newGame() {
  G = {
    stage: 0,
    player: null,     // 当前控制的队员索引
    squad: [],        // 队员数组
    bullets: [],
    enemies: [],
    items: [],        // 地上武器
    particles: [],
    walls: [],        // 墙壁
    exit: null,       // 撤离点
    camera: {x:0, y:0},
    keys: {},         // 键盘状态
    mouse: {x:0, y:0, down:false},
    joystick: {active:false, dx:0, dy:0},
    firing: false,
    moveX: 0, moveY: 0,
    paused: false,
    cheatActive: false,
    cheatBuffer: [],
    lastFire: 0,
    gameOver: false,
    searchReq: true,
    foundExit: false,
    escaped: false,
    totalEnemies: 0
  };

  // 初始化小队
  G.squad = SQUAD.map((tmpl, idx) => ({
    ...tmpl, x:0, y:0, curHp: tmpl.hp,
    weapon: { ...WEAPONS[tmpl.weapon] },
    lastFire: 0, active: idx === 0, reloading: false,
    reloadStart: 0, ammo: WEAPONS[tmpl.weapon].ammo,
    maxAmmo: WEAPONS[tmpl.weapon].ammo
  }));

  G.player = 0; // 当前控制第一个队员
  G.squad[0].active = true;

  // 生成地图
  generateMap();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.remove('active');
  requestAnimationFrame(loop);
}

function generateMap() {
  const stage = STAGES[G.stage];
  G.walls = [];
  G.exits = [];
  G.items = [];
  G.enemies = [];
  G.foundExit = false;

  // 随机生成地图 —— 用简单墙壁 + 开放区域
  // 墙壁：随机矩形块
  const cw = MAP_W, ch = MAP_H;
  const wallMap = [];
  for (let y=0; y<ch; y++) { wallMap[y] = []; for (let x=0; x<cw; x++) wallMap[y][x] = 0; }

  // 边界墙
  for (let x=0; x<cw; x++) { wallMap[0][x] = 1; wallMap[ch-1][x] = 1; }
  for (let y=0; y<ch; y++) { wallMap[y][0] = 1; wallMap[y][cw-1] = 1; }

  // 随机房间/障碍物
  const roomCount = 6 + G.stage * 2;
  for (let i=0; i<roomCount; i++) {
    const rx = 2 + Math.floor(Math.random() * (cw-6));
    const ry = 2 + Math.floor(Math.random() * (ch-6));
    const rw = 2 + Math.floor(Math.random() * 4);
    const rh = 2 + Math.floor(Math.random() * 4);
    for (let dy=0; dy<rh; dy++) {
      for (let dx=0; dx<rw; dx++) {
        if (ry+dy < ch-1 && rx+dx < cw-1) wallMap[ry+dy][rx+dx] = 1;
      }
    }
  }

  // 转成墙壁数组
  for (let y=0; y<ch; y++) {
    for (let x=0; x<cw; x++) {
      if (wallMap[y][x]) {
        G.walls.push({ x:x*TILE, y:y*TILE, w:TILE, h:TILE });
      }
    }
  }

  // 小队出生点
  for (let i=0; i<G.squad.length; i++) {
    G.squad[i].x = 3 * TILE + i * 20;
    G.squad[i].y = 5 * TILE;
  }

  // 撤离点（随机在远处）
  G.exit = {
    x: (cw - 5) * TILE + Math.floor(Math.random() * 3) * TILE,
    y: (ch - 5) * TILE + Math.floor(Math.random() * 3) * TILE,
    radius: 30
  };

  // 地上武器
  const wpns = stage.weapons;
  for (let i=0; i<2+Math.floor(Math.random()*3); i++) {
    const w = wpns[Math.floor(Math.random()*wpns.length)];
    G.items.push({
      weapon: w,
      x: 2 + Math.floor(Math.random()* (cw-4)) * TILE,
      y: 6 + Math.floor(Math.random()* (ch-8)) * TILE,
      radius: 12
    });
  }

  // 敌人
  G.totalEnemies = stage.enemyCount;
  const enemyTypes = stage.enemies;
  for (let i=0; i<stage.enemyCount; i++) {
    const et = enemyTypes[Math.floor(Math.random()*enemyTypes.length)];
    const def = ENEMY_TYPES[et];
    if (!def) continue;
    G.enemies.push({
      type: et, ...def, curHp: def.hp,
      x: 6 + Math.floor(Math.random()* (cw-10)) * TILE,
      y: 6 + Math.floor(Math.random()* (ch-10)) * TILE,
      lastFire: 0, angle: Math.random()*Math.PI*2,
      state: 'idle', // idle / chase / shoot
      target: null
    });
  }

  // Boss
  if (stage.boss) {
    const bdef = ENEMY_TYPES[stage.boss];
    if (bdef) {
      G.enemies.push({
        type: stage.boss, ...bdef, curHp: bdef.hp,
        x: (cw - 6) * TILE,
        y: (ch - 6) * TILE,
        lastFire: 0, angle: 0, state: 'idle', target: null
      });
    }
  }

  G.searchReq = true;
}

// ==================== 物理 & 碰撞 ====================
function rectCollide(a, b) {
  return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}

function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
  const nearX = Math.max(rx, Math.min(cx, rx+rw));
  const nearY = Math.max(ry, Math.min(cy, ry+rh));
  const dx = cx - nearX;
  const dy = cy - nearY;
  return (dx*dx + dy*dy) < (cr*cr);
}

function pointInRect(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx+rw && py >= ry && py <= ry+rh;
}

function dist(x1,y1,x2,y2) { return Math.sqrt((x2-x1)*(x2-x1)+(y2-y1)*(y2-y1)); }

// ==================== 输入 ====================
// 键盘
document.addEventListener('keydown', e => {
  if (!G) return;
  G.keys[e.key] = true;
  // 数字键切换队员
  if (e.key >= '1' && e.key <= '5') {
    const idx = parseInt(e.key) - 1;
    if (idx < G.squad.length) switchPlayer(idx);
  }
  // 换弹 R
  if (e.key.toLowerCase() === 'r') reload();
  // 作弊码
  const digit = parseInt(e.key);
  if (!isNaN(digit)) {
    G.cheatBuffer.push(digit);
    if (G.cheatBuffer.length > 6) G.cheatBuffer.shift();
    if (G.cheatBuffer.join('') === '114514') {
      G.cheatActive = true;
      G.cheatBuffer = [];
      document.getElementById('cheat-display').style.display = 'block';
      // 所有队员无限血量
      G.squad.forEach(s => { s.curHp = 9999; s.maxHp = 9999; });
    }
  }
  // 鼠标射击
  if (e.key === ' ' || e.key === 'Enter') G.firing = true;
});
document.addEventListener('keyup', e => {
  if (!G) return;
  G.keys[e.key] = false;
  if (e.key === ' ' || e.key === 'Enter') G.firing = false;
});

// 鼠标
canvas.addEventListener('mousemove', e => {
  if (!G) return;
  const rect = canvas.getBoundingClientRect();
  G.mouse.x = (e.clientX - rect.left) * (W / rect.width);
  G.mouse.y = (e.clientY - rect.top) * (H / rect.height);
});
canvas.addEventListener('mousedown', e => {
  if (!G) return;
  G.mouse.x = e.offsetX * (W / (canvas.width/2));
  G.mouse.y = e.offsetY * (H / (canvas.height/2));
  G.mouse.down = true;
  G.firing = true;
});
canvas.addEventListener('mouseup', () => {
  if (!G) return;
  G.mouse.down = false; G.firing = false;
});
// 防止右键菜单
canvas.addEventListener('contextmenu', e => e.preventDefault());

// 触屏
let touchId = null;
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  if (!G) return;
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  G.mouse.x = (t.clientX - rect.left) * (W / rect.width);
  G.mouse.y = (t.clientY - rect.top) * (H / rect.height);
  G.firing = true;
  // 判断是否在摇杆区
  const r = canvas.getBoundingClientRect();
  const cx = (t.clientX - r.left) * (W / r.width);
  const cy = (t.clientY - r.top) * (H / r.height);
  // 如果在左半屏下半部，激活摇杆
  if (cx < W / 2 && cy > H / 2) {
    G.joystick.active = true;
    G.joystick.dx = 0; G.joystick.dy = 0;
    G.firing = false;
  } else {
    G.joystick.active = false;
  }
});
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!G) return;
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  G.mouse.x = (t.clientX - rect.left) * (W / rect.width);
  G.mouse.y = (t.clientY - rect.top) * (H / rect.height);
  if (G.joystick.active) {
    const baseX = 100, baseY = H - 100;
    G.joystick.dx = (G.mouse.x - baseX) / 50;
    G.joystick.dy = (G.mouse.y - baseY) / 50;
    const m = Math.sqrt(G.joystick.dx*G.joystick.dx+G.joystick.dy*G.joystick.dy);
    if (m > 1) { G.joystick.dx /= m; G.joystick.dy /= m; }
  }
});
canvas.addEventListener('touchend', e => {
  e.preventDefault();
  G.firing = false;
  G.joystick.active = false;
  G.joystick.dx = 0; G.joystick.dy = 0;
});

// 射击按钮
document.getElementById('fire-btn').addEventListener('touchstart', e => { e.preventDefault(); G.firing = true; });
document.getElementById('fire-btn').addEventListener('touchend', e => { e.preventDefault(); G.firing = false; });

// ==================== 游戏逻辑 ====================
function switchPlayer(idx) {
  if (idx < 0 || idx >= G.squad.length) return;
  const s = G.squad[idx];
  if (s.curHp <= 0) return;
  G.squad.forEach(s => s.active = false);
  s.active = true;
  G.player = idx;
  updateHUD();
}

function reload() {
  const p = G.squad[G.player];
  if (p.reloading) return;
  p.ammo = p.maxAmmo;
  p.reloading = false;
}

function update(dt) {
  if (!G || G.gameOver) return;
  const p = G.squad[G.player];
  if (!p || p.curHp <= 0) {
    // 找下一个活着的队员
    let found = false;
    for (let i=0; i<G.squad.length; i++) {
      if (G.squad[i].curHp > 0) { switchPlayer(i); found = true; break; }
    }
    if (!found) { gameOver(false); return; }
  }

  // 移动 (键盘 + 触屏摇杆)
  let mx = 0, my = 0;
  if (G.keys['w'] || G.keys['W'] || G.keys['ArrowUp']) my = -1;
  if (G.keys['s'] || G.keys['S'] || G.keys['ArrowDown']) my = 1;
  if (G.keys['a'] || G.keys['A'] || G.keys['ArrowLeft']) mx = -1;
  if (G.keys['d'] || G.keys['D'] || G.keys['ArrowRight']) mx = 1;
  if (G.joystick.active) { mx = G.joystick.dx; my = G.joystick.dy; }

  const m = Math.sqrt(mx*mx + my*my);
  if (m > 1) { mx /= m; my /= m; }

  // 移动当前队员
  const speed = p.speed * 60 * dt;
  let nx = p.x + mx * speed;
  let ny = p.y + my * speed;
  // 碰撞检测
  let blocked = false;
  for (const w of G.walls) {
    if (circleRectCollide(nx, ny, p.size, w.x, w.y, w.w, w.h)) { blocked = true; break; }
  }
  if (!blocked) { p.x = nx; p.y = ny; }
  else {
    nx = p.x + mx * speed;
    if (!G.walls.some(w => circleRectCollide(nx, p.y, p.size, w.x, w.y, w.w, w.h))) p.x = nx;
    ny = p.y + my * speed;
    if (!G.walls.some(w => circleRectCollide(p.x, ny, p.size, w.x, w.y, w.w, w.h))) p.y = ny;
  }

  // 非当前队员跟随
  for (let i=0; i<G.squad.length; i++) {
    if (i === G.player || G.squad[i].curHp <= 0) continue;
    const squadmate = G.squad[i];
    const dx = p.x - squadmate.x;
    const dy = p.y - squadmate.y;
    const d = Math.sqrt(dx*dx+dy*dy);
    if (d > 80) {
      const followSpeed = squadmate.speed * 50 * dt;
      squadmate.x += (dx/d) * followSpeed;
      squadmate.y += (dy/d) * followSpeed;
      // 碰撞
      for (const w of G.walls) {
        if (circleRectCollide(squadmate.x, squadmate.y, squadmate.size, w.x, w.y, w.w, w.h)) {
          squadmate.x -= (dx/d) * followSpeed * 2;
          squadmate.y -= (dy/d) * followSpeed * 2;
        }
      }
    }
  }

  // 射击
  if (G.firing) {
    const now = Date.now();
    const wpn = p.weapon;
    if (now - G.lastFire > wpn.fireRate && p.ammo > 0) {
      // 计算鼠标世界坐标
      const wx = G.camera.x + G.mouse.x;
      const wy = G.camera.y + G.mouse.y;
      const angle = Math.atan2(wy - p.y, wx - p.x);

      if (wpn.pellets) {
        for (let i=0; i<wpn.pellets; i++) {
          const a = angle + (Math.random()-0.5) * wpn.spread * 2;
          G.bullets.push({
            x: p.x, y: p.y, vx: Math.cos(a)*wpn.speed, vy: Math.sin(a)*wpn.speed,
            dmg: wpn.dmg, owner: 'player', size: wpn.size, color: wpn.color,
            life: wpn.range / wpn.speed
          });
        }
      } else {
        const a = angle + (Math.random()-0.5) * wpn.spread * 2;
        G.bullets.push({
          x: p.x, y: p.y, vx: Math.cos(a)*wpn.speed, vy: Math.sin(a)*wpn.speed,
          dmg: wpn.dmg, owner: 'player', size: wpn.size, color: wpn.color,
          life: wpn.range / wpn.speed
        });
      }
      p.ammo--;
      G.lastFire = now;
      if (p.ammo <= 0) reload();
    }
  }

  // 更新子弹
  G.bullets = G.bullets.filter(b => {
    b.x += b.vx; b.y += b.vy;
    b.life--;
    // 墙壁碰撞
    for (const w of G.walls) {
      if (b.x > w.x && b.x < w.x+w.w && b.y > w.y && b.y < w.y+w.h) return false;
    }
    // 命中敌人
    if (b.owner === 'player') {
      for (const e of G.enemies) {
        if (dist(b.x, b.y, e.x, e.y) < e.size + b.size) {
          e.curHp -= b.dmg * (G.cheatActive ? 1000 : 1);
          G.particles.push({ x:e.x, y:e.y, life:15, r:5, color:'#e74c3c' });
          if (e.curHp <= 0) {
            // 死亡
            G.particles.push({ x:e.x, y:e.y, life:30, r:15, color:'#ff6b6b' });
          }
          return false;
        }
      }
    }
    return b.life > 0;
  });

  // 更新敌人
  G.enemies = G.enemies.filter(e => e.curHp > 0);
  G.enemies.forEach(e => {
    // 找最近的队员
    let nearest = null, minDist = 99999;
    for (const s of G.squad) {
      if (s.curHp <= 0) continue;
      const d = dist(e.x, e.y, s.x, s.y);
      if (d < minDist) { minDist = d; nearest = s; }
    }
    e.target = nearest;
    if (!e.target) return;

    if (e.type === 'melee') {
      // 近战：追玩家
      const dx = e.target.x - e.x;
      const dy = e.target.y - e.y;
      const d = Math.sqrt(dx*dx+dy*dy);
      if (d > 30) {
        e.x += (dx/d) * e.speed * 60 * dt;
        e.y += (dy/d) * e.speed * 60 * dt;
        // 墙壁碰撞
        for (const w of G.walls) {
          if (circleRectCollide(e.x, e.y, e.size, w.x, w.y, w.w, w.h)) {
            e.x -= (dx/d) * e.speed * 60 * dt * 2;
            e.y -= (dy/d) * e.speed * 60 * dt * 2;
          }
        }
      }
      if (d < 30) {
        // 攻击
        e.target.curHp -= e.dmg * (G.cheatActive ? 0 : 1);
        if (e.target.curHp <= 0) e.target.curHp = 0;
      }
    } else {
      // 远程：射击
      const dx = e.target.x - e.x;
      const dy = e.target.y - e.y;
      const d = Math.sqrt(dx*dx+dy*dy);
      e.angle = Math.atan2(dy, dx);
      // 稍微移动
      if (d > e.range * 0.7) {
        e.x += (dx/d) * e.speed * 40 * dt;
        e.y += (dy/d) * e.speed * 40 * dt;
      } else if (d < e.range * 0.3) {
        e.x -= (dx/d) * e.speed * 30 * dt;
        e.y -= (dy/d) * e.speed * 30 * dt;
      }
      // 射击
      const now = Date.now();
      if (now - e.lastFire > e.fireRate && d < e.range) {
        G.bullets.push({
          x: e.x, y: e.y, vx: Math.cos(e.angle)*5, vy: Math.sin(e.angle)*5,
          dmg: e.dmg, owner: 'enemy', size: 3, color: '#ff6b6b',
          life: e.range / 5
        });
        e.lastFire = now;
      }
    }
  });

  // 更新敌方子弹
  const playerBullets = G.bullets.filter(b => b.owner === 'enemy');
  playerBullets.forEach(b => {
    b.x += b.vx; b.y += b.vy; b.life--;
    // 碰墙
    for (const w of G.walls) {
      if (b.x > w.x && b.x < w.x+w.w && b.y > w.y && b.y < w.y+w.h) { b.life = 0; break; }
    }
    // 命中玩家
    for (const s of G.squad) {
      if (s.curHp <= 0) continue;
      if (dist(b.x, b.y, s.x, s.y) < s.size + b.size) {
        s.curHp -= b.dmg * (G.cheatActive ? 0 : 1);
        if (s.curHp <= 0) s.curHp = 0;
        b.life = 0;
        break;
      }
    }
  });
  G.bullets = G.bullets.filter(b => b.life > 0);

  // 捡武器
  const curP = G.squad[G.player];
  G.items = G.items.filter(item => {
    if (dist(curP.x, curP.y, item.x, item.y) < 30) {
      const wpn = WEAPONS[item.weapon];
      curP.weapon = { ...wpn };
      curP.ammo = wpn.ammo;
      curP.maxAmmo = wpn.ammo;
      addLog('捡起 ' + item.weapon);
      return false;
    }
    return true;
  });

  // 撤离点检测
  if (G.exit && dist(curP.x, curP.y, G.exit.x, G.exit.y) < 50) {
    G.foundExit = true;
  }

  // 粒子更新
  G.particles = G.particles.filter(p => { p.life--; return p.life > 0; });

  // 镜头
  G.camera.x = p.x - W/2;
  G.camera.y = p.y - H/2;

  // 胜利条件：如果所有敌人消灭且找到撤离点
  if (G.enemies.length === 0 && G.foundExit) {
    // 撤离成功
    G.stage++;
    if (G.stage >= STAGES.length) {
      gameOver(true);
    } else {
      generateMap();
      // 恢复队员HP
      G.squad.forEach(s => { if (s.curHp > 0) s.curHp = Math.min(s.maxHp, s.curHp + 30); });
      updateHUD();
    }
  }

  updateHUD();
  // 更新小地图
  updateMiniMap();
}

// ==================== 渲染 ====================
function render() {
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(0, 0, W, H);

  if (!G) return;
  const { camera } = G;

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // 网格背景
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  for (let x = Math.floor(camera.x/TILE)*TILE; x < camera.x+W+TILE; x += TILE) {
    ctx.beginPath(); ctx.moveTo(x, Math.max(camera.y,0)); ctx.lineTo(x, Math.min(camera.y+H, MAP_H*TILE)); ctx.stroke();
  }
  for (let y = Math.floor(camera.y/TILE)*TILE; y < camera.y+H+TILE; y += TILE) {
    ctx.beginPath(); ctx.moveTo(Math.max(camera.x,0), y); ctx.lineTo(Math.min(camera.x+W, MAP_W*TILE), y); ctx.stroke();
  }

  // 墙壁
  ctx.fillStyle = '#2a2a3a';
  for (const w of G.walls) {
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = '#3a3a4a';
    ctx.lineWidth = 1;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }

  // 撤离点
  if (G.exit) {
    ctx.fillStyle = G.foundExit ? '#27ae60' : '#f39c12';
    ctx.globalAlpha = 0.3 + Math.sin(Date.now()/200)*0.2;
    ctx.beginPath(); ctx.arc(G.exit.x, G.exit.y, 30, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚁', G.exit.x, G.exit.y+5);
  }

  // 地上武器
  for (const item of G.items) {
    ctx.fillStyle = '#f39c12';
    ctx.beginPath(); ctx.arc(item.x, item.y, 12, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔫', item.x, item.y+4);
  }

  // 敌人
  for (const e of G.enemies) {
    ctx.fillStyle = e.color;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI*2); ctx.fill();
    // 血条
    const bw = e.size * 2;
    ctx.fillStyle = '#300';
    ctx.fillRect(e.x - bw/2, e.y - e.size - 8, bw, 4);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(e.x - bw/2, e.y - e.size - 8, bw * (e.curHp/e.hp), 4);
    // 方向（远程的枪口）
    if (e.type === 'ranged') {
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.angle)*e.size*1.5, e.y + Math.sin(e.angle)*e.size*1.5); ctx.stroke();
    }
  }

  // 子弹
  for (const b of G.bullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, Math.PI*2); ctx.fill();
  }

  // 小队
  for (let i=0; i<G.squad.length; i++) {
    const s = G.squad[i];
    if (s.curHp <= 0) continue;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    if (s.active) {
      ctx.arc(s.x, s.y, s.size * 1.1, 0, Math.PI*2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, s.x, s.y + 3);
    // 血条
    if (s.curHp < s.maxHp) {
      const bw = 20;
      ctx.fillStyle = '#300';
      ctx.fillRect(s.x - bw/2, s.y - s.size - 6, bw, 3);
      ctx.fillStyle = '#27ae60';
      ctx.fillRect(s.x - bw/2, s.y - s.size - 6, bw * (s.curHp / s.maxHp), 3);
    }
  }

  // 粒子
  for (const p of G.particles) {
    ctx.globalAlpha = p.life / 30;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.life/30), 0, Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

// ==================== HUD ====================
function updateHUD() {
  const p = G.squad[G.player];
  if (!p) return;
  document.getElementById('hp-display').textContent = `❤ HP: ${Math.max(0, p.curHp)}/${p.maxHp}`;
  document.getElementById('weapon-display').textContent = `🔫 ${p.weapon.name} | ${p.speed.toFixed(1)}速度`;
  document.getElementById('ammo-display').textContent = `🔴 弹匣: ${p.ammo}/${p.maxAmmo}`;
  const st = STAGES[G.stage];
  document.getElementById('stage-display').textContent = st ? `${st.name}` : '已完成';
  document.getElementById('obj-display').textContent = st ? `🎯 ${st.obj}` : '';
  // 小队状态
  let squadInfo = '';
  G.squad.forEach((s, i) => {
    squadInfo += `[${i+1}]${s.name}${s.active?'★':''} ${Math.max(0,s.curHp)}/${s.maxHp} `;
  });
  document.getElementById('weapon-display').textContent = squadInfo ? `队伍: ${squadInfo}` : `🔫 ${p.weapon.name}`;
}

function addLog(msg) {
  // 简单日志（在HUD上显示）
}

function updateMiniMap() {
  const c = mmCtx;
  c.fillStyle = 'rgba(0,0,0,.6)';
  c.fillRect(0, 0, 110, 110);
  const scale = 110 / (MAP_W * TILE);
  // 墙壁
  c.fillStyle = '#333';
  G.walls.forEach(w => c.fillRect(w.x*scale, w.y*scale, Math.max(2, w.w*scale), Math.max(2, w.h*scale)));
  // 敌人
  c.fillStyle = '#e74c3c';
  G.enemies.forEach(e => { c.beginPath(); c.arc(e.x*scale, e.y*scale, 3, 0, Math.PI*2); c.fill(); });
  // 小队
  c.fillStyle = '#3498db';
  G.squad.forEach(s => { if (s.curHp>0) { c.beginPath(); c.arc(s.x*scale, s.y*scale, 3, 0, Math.PI*2); c.fill(); } });
  // 撤离点
  if (G.exit) {
    c.fillStyle = '#27ae60';
    c.beginPath(); c.arc(G.exit.x*scale, G.exit.y*scale, 4, 0, Math.PI*2); c.fill();
  }
}

// ==================== 游戏循环 ====================
let lastTime = 0;
function loop(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

// ==================== 游戏结束 ====================
function gameOver(win) {
  G.gameOver = true;
  const es = document.getElementById('end-screen');
  es.classList.add('active');
  es.className = 'active' + (win ? ' end-good' : ' end-bad');
  document.getElementById('end-title').textContent = win ? '✅ 撤离成功！' : '❌ 全员阵亡';
  const st = STAGES[G.stage] || { name: '' };
  document.getElementById('end-text').textContent = win ?
    `你完成了所有 ${STAGES.length} 关搜打撤行动！小队成功撤离，SCP 感染区暂时安全。` :
    `小队全员阵亡。搜打撤行动失败。第 ${G.stage+1} 关「${st.name}」未能完成。`;
}

// ==================== UI ====================
function startGame() {
  newGame();
  // 手机检测
  if ('ontouchstart' in window) {
    document.getElementById('joystick').style.display = 'block';
    document.getElementById('fire-btn').style.display = 'block';
  }
}

function showRules() {
  showModal('操作说明',
    'SCP 搜打撤 — 俯视角射击\n\n' +
    '电脑操作：\n' +
    '• WASD / 方向键：移动当前队员\n' +
    '• 鼠标移动：瞄准\n' +
    '• 鼠标左键 / 空格 / Enter：射击\n' +
    '• 数字键 1~5：切换队员\n' +
    '• R 键：换弹\n\n' +
    '手机操作：\n' +
    '• 左下方拖拽：虚拟摇杆移动\n' +
    '• 右下方按钮：射击\n\n' +
    '游戏规则：\n' +
    '• 5 关搜打撤行动\n' +
    '• 消灭所有敌人 → 找到撤离点 → 过关\n' +
    '• 地上有武器可捡（靠近自动拾取）\n' +
    '• 小队全部阵亡则游戏结束\n\n' +
    '作弊码：114514（键盘输入，全员无敌）'
  );
}

function showModal(title, text) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-text').innerHTML = text.replace(/\n/g, '<br>');
  document.getElementById('modal').classList.add('active');
}
function closeModal() { document.getElementById('modal').classList.remove('active'); }

// 初始化
console.log('SCP 搜打撤 游戏已加载！');