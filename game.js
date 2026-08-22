// ========== SCP 撤离计划 - 俯视角撤离射击 ==========
// 参考逃离鸭科夫：搜刮→战斗→撤离 + 基地 + 装备升级

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let W, H;
function resize() { 
  const mw = 800; 
  W = Math.min(mw, window.innerWidth); 
  H = window.innerHeight; 
  canvas.style.width=W+'px'; 
  canvas.style.height=H+'px'; 
  canvas.width=W*2; 
  canvas.height=H*2; 
  ctx.scale(2,2); 
}
resize(); window.addEventListener('resize', resize);

// ===== 武器定义 =====
const WEAPONS = {
  '手枪':   {name:'手枪',dmg:12,range:200,fr:350,ammo:12,spd:8,spread:.06,sz:3,clr:'#f39c12'},
  '冲锋枪': {name:'冲锋枪',dmg:8,range:180,fr:120,ammo:25,spd:9,spread:.12,sz:2,clr:'#27ae60'},
  '步枪':   {name:'步枪',dmg:20,range:280,fr:280,ammo:20,spd:10,spread:.04,sz:3,clr:'#3498db'},
  '霰弹枪': {name:'霰弹枪',dmg:7,range:120,fr:450,ammo:5,spd:7,spread:.35,sz:2,clr:'#e67e22',pellets:5},
  '狙击枪': {name:'狙击枪',dmg:55,range:350,fr:800,ammo:4,spd:14,spread:0,sz:4,clr:'#8e44ad'},
  '医疗枪': {name:'医疗枪',dmg:0,range:120,fr:400,ammo:6,spd:7,spread:.1,sz:3,clr:'#27ae60',heal:20}
};

// ===== 敌人 =====
const ENEMY = {
  '感染体':   {hp:30,spd:1.2,sz:13,clr:'#5a3a2a',dmg:6,exp:10,typ:'m'},
  '潜伏者':   {hp:45,spd:1.6,sz:12,clr:'#4a2a1a',dmg:9,exp:15,typ:'m'},
  '暴走体':   {hp:35,spd:2.2,sz:15,clr:'#8a2a1a',dmg:13,exp:20,typ:'m'},
  '基金会兵': {hp:50,spd:1.4,sz:13,clr:'#2c3e50',dmg:8,exp:15,typ:'r',rg:180,fr:900},
  'MTF兵':    {hp:70,spd:1.8,sz:14,clr:'#1a5276',dmg:12,exp:25,typ:'r',rg:220,fr:700},
  '重甲兵':   {hp:100,spd:1.2,sz:16,clr:'#7b241c',dmg:15,exp:35,typ:'r',rg:200,fr:800},
  '瘢痕巨兽': {hp:200,spd:1.2,sz:28,clr:'#6a0a0a',dmg:18,exp:100,typ:'m'},
  'SCP母体':  {hp:350,spd:1.0,sz:35,clr:'#4a0000',dmg:25,exp:200,typ:'m'}
};

// ===== 关卡 =====
const STAGES = [
  {name:'感染边缘',obj:'搜刮3件物资，找到撤离点',enemies:['感染体','感染体','潜伏者'],cnt:6,lootNeed:3,wpns:['手枪','冲锋枪'],boss:null},
  {name:'沦陷区',obj:'搜刮4件物资，找到撤离点',enemies:['潜伏者','暴走体','感染体'],cnt:8,lootNeed:4,wpns:['冲锋枪','步枪'],boss:null},
  {name:'基金会前哨',obj:'搜刮4件物资，找到撤离点',enemies:['基金会兵','基金会兵','暴走体'],cnt:8,lootNeed:4,wpns:['步枪','霰弹枪'],boss:null},
  {name:'混合战区',obj:'搜刮5件物资，找到撤离点',enemies:['MTF兵','重甲兵','潜伏者'],cnt:10,lootNeed:5,wpns:['步枪','霰弹枪','狙击枪'],boss:null},
  {name:'最终撤离',obj:'搜刮5件物资，击退母体，撤离',enemies:['MTF兵','重甲兵','暴走体','瘢痕巨兽'],cnt:12,lootNeed:5,wpns:['步枪','霰弹枪','狙击枪','冲锋枪'],boss:'SCP母体'}
];

// ===== 可搜刮物资（SCP物品）=====
const LOOT_TYPES = ['SCP-500','SCP-714','SCP-1025','SCP-268','SCP-914零件','加密文件','弹药箱','医疗包','防弹衣','能量饮料'];

// ===== 游戏状态 =====
let G = null;
const TILE = 40, MAP_W = 55, MAP_H = 35;

function newGame() {
  G = {
    stage:0, score:0, lootCollected:0, lootTotal:0, lootItems:[],
    player:null, team:[], bullets:[], enemies:[], walls:[], items:[], loots:[],
    exit:null, particles:[], camera:{x:0,y:0},
    keys:{}, mouse:{x:0,y:0,down:false}, firing:false, moveX:0, moveY:0,
    joystick:{active:false,dx:0,dy:0},
    cheatActive:false, cheatBuffer:[],
    lastFire:0, gameOver:false, foundExit:false, turn:0,
    escaped:false, interactRdy:false
  };
  // 玩家
  G.player = {x:0,y:0,hp:100,maxHp:100,spd:2.8,sz:12,weapon:{...WEAPONS['手枪']},ammo:12,maxAmmo:12,lastFire:0,reloading:false};
  // 队友（AI跟随）
  G.team = [
    {name:'特工A',x:0,y:0,hp:80,maxHp:80,spd:2.2,sz:12,weapon:{...WEAPONS['冲锋枪']},ammo:25,maxAmmo:25,lastFire:0,alive:true},
    {name:'特工B',x:0,y:0,hp:90,maxHp:90,spd:2.0,sz:12,weapon:{...WEAPONS['步枪']},ammo:20,maxAmmo:20,lastFire:0,alive:true}
  ];
  generateMap();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.remove('active');
  if (!gameLoop) { gameLoop = requestAnimationFrame(loop); }
}

function generateMap() {
  const st = STAGES[G.stage]; if (!st) return;
  G.walls = []; G.enemies = []; G.loots = []; G.items = []; G.bullets = []; G.particles = [];
  G.foundExit = false; G.lootCollected = 0; G.turn = 0;

  // 墙壁生成
  const wm = []; for(let y=0;y<MAP_H;y++){wm[y]=[];for(let x=0;x<MAP_W;x++)wm[y][x]=0;}
  for(let x=0;x<MAP_W;x++){wm[0][x]=1;wm[MAP_H-1][x]=1;}
  for(let y=0;y<MAP_H;y++){wm[y][0]=1;wm[y][MAP_W-1]=1;}
  for(let i=0;i<8+st.cnt*2;i++){
    let rx=2+Math.floor(Math.random()*(MAP_W-6)),ry=2+Math.floor(Math.random()*(MAP_H-6));
    let rw=2+Math.floor(Math.random()*4), rh=2+Math.floor(Math.random()*4);
    for(let dy=0;dy<rh;dy++)for(let dx=0;dx<rw;dx++)if(ry+dy<MAP_H-1&&rx+dx<MAP_W-1)wm[ry+dy][rx+dx]=1;
  }
  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++)if(wm[y][x])G.walls.push({x:x*TILE,y:y*TILE,w:TILE,h:TILE});

  // 出生点
  G.player.x = 3*TILE; G.player.y = 4*TILE;
  G.team[0].x = 3*TILE+20; G.team[0].y = 4*TILE;
  G.team[1].x = 3*TILE+40; G.team[1].y = 4*TILE;

  // 撤离点（远处）
  G.exit = {x:(MAP_W-5)*TILE+Math.floor(Math.random()*3)*TILE, y:(MAP_H-5)*TILE+Math.floor(Math.random()*3)*TILE, radius:30};

  // 物资（SCP物品）
  G.lootTotal = st.lootNeed;
  for(let i=0;i<st.lootNeed+2;i++){
    let lt = LOOT_TYPES[Math.floor(Math.random()*LOOT_TYPES.length)];
    G.loots.push({name:lt,x:3+Math.floor(Math.random()*(MAP_W-6))*TILE,y:4+Math.floor(Math.random()*(MAP_H-8))*TILE,radius:10,found:false});
  }

  // 敌人
  for(let i=0;i<st.cnt;i++){
    let et = st.enemies[Math.floor(Math.random()*st.enemies.length)];
    let d = ENEMY[et]; if(!d) continue;
    G.enemies.push({type:et,...d,curHp:d.hp,x:6+Math.floor(Math.random()*(MAP_W-10))*TILE,y:6+Math.floor(Math.random()*(MAP_H-10))*TILE,lastFire:0,angle:0});
  }
  if(st.boss){
    let bd = ENEMY[st.boss]; if(bd) G.enemies.push({type:st.boss,...bd,curHp:bd.hp,x:(MAP_W-6)*TILE,y:(MAP_H-6)*TILE,lastFire:0,angle:0});
  }

  // 地上武器
  st.wpns.forEach(w=>{
    G.items.push({weapon:w,x:3+Math.floor(Math.random()*(MAP_W-6))*TILE,y:4+Math.floor(Math.random()*(MAP_H-8))*TILE,radius:12});
  });
}

// ===== 工具函数 =====
function dist(x1,y1,x2,y2){return Math.sqrt((x2-x1)*(x2-x1)+(y2-y1)*(y2-y1));}
function crc(cx,cy,cr,rx,ry,rw,rh){let nx=Math.max(rx,Math.min(cx,rx+rw)),ny=Math.max(ry,Math.min(cy,ry+rh));return dist(cx,cy,nx,ny)<cr;}

// ===== 输入 =====
document.addEventListener('keydown',e=>{
  if(!G)return; G.keys[e.key]=true;
  if(e.key.toLowerCase()==='r'){let p=G.player;if(!p.reloading){p.ammo=p.maxAmmo;p.reloading=false;}}
  if(e.key==='e'||e.key===' '){G.interactRdy=true;if(!G.firing)G.firing=true;}
  let d=parseInt(e.key);if(!isNaN(d)){G.cheatBuffer.push(d);if(G.cheatBuffer.length>6)G.cheatBuffer.shift();if(G.cheatBuffer.join('')==='114514'){G.cheatActive=true;G.cheatBuffer=[];document.getElementById('cheat-display').style.display='block';G.player.hp=9999;G.player.maxHp=9999;G.team.forEach(s=>{s.hp=9999;s.maxHp=9999;});}}
});
document.addEventListener('keyup',e=>{if(!G)return;G.keys[e.key]=false;if(e.key===' '||e.key==='e'){G.firing=false;G.interactRdy=false;}});
canvas.addEventListener('mousemove',e=>{if(!G)return;let r=canvas.getBoundingClientRect();G.mouse.x=(e.clientX-r.left)*(W/r.width);G.mouse.y=(e.clientY-r.top)*(H/r.height);});
canvas.addEventListener('mousedown',e=>{G.firing=true;});
canvas.addEventListener('mouseup',()=>{G.firing=false;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('touchstart',e=>{e.preventDefault();G.firing=true;let t=e.touches[0],r=canvas.getBoundingClientRect();G.mouse.x=(t.clientX-r.left)*(W/r.width);G.mouse.y=(t.clientY-r.top)*(H/r.height);});
canvas.addEventListener('touchmove',e=>{e.preventDefault();let t=e.touches[0],r=canvas.getBoundingClientRect();G.mouse.x=(t.clientX-r.left)*(W/r.width);G.mouse.y=(t.clientY-r.top)*(H/r.height);});
canvas.addEventListener('touchend',e=>{e.preventDefault();G.firing=false;});

// ===== 游戏逻辑 =====
function update(dt) {
  if(!G||G.gameOver) return;
  if(G.player.hp<=0) { gameOver(false); return; }

  // 移动
  let mx=0, my=0;
  if(G.keys['w']||G.keys['W']||G.keys['ArrowUp']) my=-1;
  if(G.keys['s']||G.keys['S']||G.keys['ArrowDown']) my=1;
  if(G.keys['a']||G.keys['A']||G.keys['ArrowLeft']) mx=-1;
  if(G.keys['d']||G.keys['D']||G.keys['ArrowRight']) mx=1;
  let m=Math.sqrt(mx*mx+my*my);
  if(m>1){mx/=m;my/=m;}
  let spd = G.player.spd * 60 * dt;
  let nx = G.player.x + mx * spd;
  let ny = G.player.y + my * spd;
  let blocked = false;
  for(let w of G.walls){if(crc(nx,ny,G.player.sz,w.x,w.y,w.w,w.h)){blocked=true;break;}}
  if(!blocked){G.player.x=nx;G.player.y=ny;}
  else{
    nx=G.player.x+mx*spd; if(!G.walls.some(w=>crc(nx,G.player.y,G.player.sz,w.x,w.y,w.w,w.h))) G.player.x=nx;
    ny=G.player.y+my*spd; if(!G.walls.some(w=>crc(G.player.x,ny,G.player.sz,w.x,w.y,w.w,w.h))) G.player.y=ny;
  }

  // 队友跟随
  G.team.forEach((s,i)=>{
    if(!s.alive) return;
    let dx=G.player.x-s.x, dy=G.player.y-s.y, d=dist(s.x,s.y,G.player.x,G.player.y);
    if(d>70){
      let fspd=s.spd*50*dt;
      s.x+=(dx/d)*fspd; s.y+=(dy/d)*fspd;
      for(let w of G.walls){if(crc(s.x,s.y,s.sz,w.x,w.y,w.w,w.h)){s.x-=(dx/d)*fspd*2;s.y-=(dy/d)*fspd*2;}}
    }
    // 队友AI射击
    let near=G.enemies[0]; let nd=9999;
    G.enemies.forEach(e=>{let d=dist(s.x,s.y,e.x,e.y);if(d<nd){nd=d;near=e;}});
    if(near&&nd<250){
      let now=Date.now();
      if(now-s.lastFire>s.weapon.fr){
        let a=Math.atan2(near.y-s.y,near.x-s.x)+(Math.random()-0.5)*s.weapon.spread;
        G.bullets.push({x:s.x,y:s.y,vx:Math.cos(a)*s.weapon.spd,vy:Math.sin(a)*s.weapon.spd,dmg:s.weapon.dmg,owner:'player',sz:s.weapon.sz,clr:s.weapon.clr,life:s.weapon.range/s.weapon.spd});
        s.lastFire=now;
      }
    }
  });

  // 射击
  if(G.firing){
    let now=Date.now(), p=G.player, w=p.weapon;
    if(now-p.lastFire>w.fr&&p.ammo>0){
      let wx=G.camera.x+G.mouse.x, wy=G.camera.y+G.mouse.y;
      let a=Math.atan2(wy-p.y,wx-p.x);
      if(w.heal&&G.player.hp<G.player.maxHp){
        G.player.hp=Math.min(G.player.maxHp,G.player.hp+w.heal);
        G.particles.push({x:p.x,y:p.y,life:15,r:10,clr:'#27ae60'});
      } else if(w.pellets){
        for(let i=0;i<w.pellets;i++){let ang=a+(Math.random()-0.5)*w.spread*2;G.bullets.push({x:p.x,y:p.y,vx:Math.cos(ang)*w.spd,vy:Math.sin(ang)*w.spd,dmg:w.dmg,owner:'player',sz:w.sz,clr:w.clr,life:w.range/w.spd});}
      } else {
        let ang=a+(Math.random()-0.5)*w.spread*2;
        G.bullets.push({x:p.x,y:p.y,vx:Math.cos(ang)*w.spd,vy:Math.sin(ang)*w.spd,dmg:w.dmg,owner:'player',sz:w.sz,clr:w.clr,life:w.range/w.spd});
      }
      p.ammo--; p.lastFire=now;
      if(p.ammo<=0){p.ammo=p.maxAmmo;}
    }
  }

  // 子弹更新
  G.bullets=G.bullets.filter(b=>{
    b.x+=b.vx; b.y+=b.vy; b.life--;
    for(let w of G.walls){if(b.x>w.x&&b.x<w.x+w.w&&b.y>w.y&&b.y<w.y+w.h)return false;}
    if(b.owner==='player'){
      for(let e of G.enemies){
        if(dist(b.x,b.y,e.x,e.y)<e.sz+b.sz){
          e.curHp-=b.dmg*(G.cheatActive?1000:1);
          G.particles.push({x:e.x,y:e.y,life:10,r:4,clr:'#e74c3c'});
          if(e.curHp<=0){
            G.particles.push({x:e.x,y:e.y,life:20,r:12,clr:'#ff6b6b'});
          }
          return false;
        }
      }
    } else {
      if(dist(b.x,b.y,G.player.x,G.player.y)<G.player.sz+b.sz){
        G.player.hp-=b.dmg*(G.cheatActive?0:1);
        G.particles.push({x:G.player.x,y:G.player.y,life:8,r:5,clr:'#ff6b6b'});
        return false;
      }
      G.team.forEach(s=>{
        if(s.alive&&dist(b.x,b.y,s.x,s.y)<s.sz+b.sz){s.hp-=b.dmg*(G.cheatActive?0:1);if(s.hp<=0)s.alive=false;return false;}
      });
    }
    return b.life>0;
  });

  // 敌人行动
  G.enemies=G.enemies.filter(e=>e.curHp>0);
  G.enemies.forEach(e=>{
    let target=G.player;
    let dx=target.x-e.x, dy=target.y-e.y, d=dist(e.x,e.y,target.x,target.y);
    if(e.typ==='m'){
      if(d>30){e.x+=(dx/d)*e.spd*60*dt; e.y+=(dy/d)*e.spd*60*dt; for(let w of G.walls){if(crc(e.x,e.y,e.sz,w.x,w.y,w.w,w.h)){e.x-=(dx/d)*e.spd*60*dt*2; e.y-=(dy/d)*e.spd*60*dt*2;}}}
      if(d<30){target.hp-=e.dmg*(G.cheatActive?0:1);}
    } else {
      e.angle=Math.atan2(dy,dx);
      if(d>e.rg*0.7){e.x+=(dx/d)*e.spd*40*dt; e.y+=(dy/d)*e.spd*40*dt;}
      else if(d<e.rg*0.3){e.x-=(dx/d)*e.spd*30*dt; e.y-=(dy/d)*e.spd*30*dt;}
      let now=Date.now();
      if(now-e.lastFire>e.fr&&d<e.rg){
        G.bullets.push({x:e.x,y:e.y,vx:Math.cos(e.angle)*5,vy:Math.sin(e.angle)*5,dmg:e.dmg,owner:'enemy',sz:3,clr:'#ff6b6b',life:e.rg/5});
        e.lastFire=now;
      }
    }
  });

  // 捡物资
  G.loots=G.loots.filter(l=>{
    if(dist(G.player.x,G.player.y,l.x,l.y)<25){
      G.lootCollected++;
      G.particles.push({x:l.x,y:l.y,life:20,r:8,clr:'#9b59b6'});
      return false;
    }
    return true;
  });

  // 捡武器
  G.items=G.items.filter(it=>{
    if(dist(G.player.x,G.player.y,it.x,it.y)<25){
      let w=WEAPONS[it.weapon]; if(w){G.player.weapon={...w};G.player.ammo=w.ammo;G.player.maxAmmo=w.ammo;}
      return false;
    }
    return true;
  });

  // 撤离点检测
  if(G.exit&&dist(G.player.x,G.player.y,G.exit.x,G.exit.y)<50){G.foundExit=true;}

  // 通关条件：物资搜集够 + 找到撤离点
  if(G.lootCollected>=G.lootTotal&&G.foundExit&&G.enemies.length===0){
    G.stage++;
    if(G.stage>=STAGES.length){gameOver(true);return;}
    G.player.hp=Math.min(G.player.maxHp,G.player.hp+40);
    G.team.forEach(s=>{if(s.alive)s.hp=Math.min(s.maxHp,s.hp+30);});
    generateMap();
  }

  // 粒子
  G.particles=G.particles.filter(p=>{p.life--;return p.life>0;});

  // 镜头
  G.camera.x=G.player.x-W/2; G.camera.y=G.player.y-H/2;
  updateHUD();
}

// ===== 渲染 =====
function render() {
  ctx.fillStyle='#111'; ctx.fillRect(0,0,W,H);
  if(!G)return;
  ctx.save(); ctx.translate(-G.camera.x,-G.camera.y);

  // 网格
  ctx.strokeStyle='#1a1a1a'; ctx.lineWidth=1;
  for(let x=Math.floor(G.camera.x/TILE)*TILE;x<G.camera.x+W+TILE;x+=TILE){ctx.beginPath();ctx.moveTo(x,Math.max(G.camera.y,0));ctx.lineTo(x,Math.min(G.camera.y+H,MAP_H*TILE));ctx.stroke();}
  for(let y=Math.floor(G.camera.y/TILE)*TILE;y<G.camera.y+H+TILE;y+=TILE){ctx.beginPath();ctx.moveTo(Math.max(G.camera.x,0),y);ctx.lineTo(Math.min(G.camera.x+W,MAP_W*TILE),y);ctx.stroke();}

  // 墙壁
  ctx.fillStyle='#2a2a3a';
  G.walls.forEach(w=>{ctx.fillRect(w.x,w.y,w.w,w.h);ctx.strokeStyle='#3a3a4a';ctx.lineWidth=1;ctx.strokeRect(w.x,w.y,w.w,w.h);});

  // 物资
  G.loots.forEach(l=>{
    ctx.fillStyle='#9b59b6'; ctx.globalAlpha=0.3+Math.sin(Date.now()/300)*0.2;
    ctx.beginPath();ctx.arc(l.x,l.y,12,0,Math.PI*2);ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText('📦',l.x,l.y+3);
  });

  // 武器
  G.items.forEach(it=>{
    ctx.fillStyle='#f39c12'; ctx.beginPath();ctx.arc(it.x,it.y,10,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText('🔫',it.x,it.y+3);
  });

  // 撤离点
  if(G.exit){
    ctx.fillStyle=G.foundExit?'#27ae60':'#f39c12'; ctx.globalAlpha=0.2+Math.sin(Date.now()/200)*0.2;
    ctx.beginPath();ctx.arc(G.exit.x,G.exit.y,30,0,Math.PI*2);ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle='#fff'; ctx.font='16px sans-serif'; ctx.textAlign='center'; ctx.fillText('🚁',G.exit.x,G.exit.y+5);
  }

  // 敌人
  G.enemies.forEach(e=>{
    ctx.fillStyle=e.clr; ctx.beginPath();ctx.arc(e.x,e.y,e.sz,0,Math.PI*2);ctx.fill();
    let bw=e.sz*2; ctx.fillStyle='#300'; ctx.fillRect(e.x-bw/2,e.y-e.sz-8,bw,4);
    ctx.fillStyle='#e74c3c'; ctx.fillRect(e.x-bw/2,e.y-e.sz-8,bw*(e.curHp/e.hp),4);
    if(e.typ==='r'){ctx.strokeStyle='#ff6b6b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.angle)*e.sz*1.5,e.y+Math.sin(e.angle)*e.sz*1.5);ctx.stroke();}
  });

  // 子弹
  G.bullets.forEach(b=>{ctx.fillStyle=b.clr;ctx.beginPath();ctx.arc(b.x,b.y,b.sz,0,Math.PI*2);ctx.fill();});

  // 队友
  G.team.forEach(s=>{if(!s.alive)return;
    ctx.fillStyle='#2980b9'; ctx.beginPath();ctx.arc(s.x,s.y,s.sz,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='10px sans-serif'; ctx.textAlign='center'; ctx.fillText('👤',s.x,s.y+3);
    let bw=20; ctx.fillStyle='#300'; ctx.fillRect(s.x-bw/2,s.y-s.sz-6,bw,3);
    ctx.fillStyle='#27ae60'; ctx.fillRect(s.x-bw/2,s.y-s.sz-6,bw*(s.hp/s.maxHp),3);
  });

  // 玩家
  let p=G.player;
  ctx.fillStyle='#3498db'; ctx.beginPath();ctx.arc(p.x,p.y,p.sz*1.1,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.arc(p.x,p.y,p.sz,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff'; ctx.font='12px sans-serif'; ctx.textAlign='center'; ctx.fillText('🎯',p.x,p.y+4);

  // 粒子
  G.particles.forEach(pp=>{ctx.globalAlpha=pp.life/20;ctx.fillStyle=pp.clr;ctx.beginPath();ctx.arc(pp.x,pp.y,pp.r*(pp.life/20),0,Math.PI*2);ctx.fill();});
  ctx.globalAlpha=1;

  ctx.restore();
}

// ===== HUD =====
function updateHUD(){
  let p=G.player,st=STAGES[G.stage];
  document.getElementById('hp-display').textContent=`❤ HP: ${Math.max(0,Math.floor(p.hp))}/${p.maxHp}`;
  document.getElementById('weapon-display').textContent=`🔫 ${p.weapon.name}`;
  document.getElementById('ammo-display').textContent=`🔴 ${p.ammo}/${p.maxAmmo}`;
  document.getElementById('stage-display').textContent=st?`${st.name}`:'完成';
  document.getElementById('obj-display').textContent=st?`🎯 ${st.obj}`:'';
  document.getElementById('loot-display').textContent=`🎒 ${G.lootCollected}/${G.lootTotal}`;
  document.getElementById('enemy-count').textContent=`👹 敌: ${G.enemies.length}`;
  let teamTxt='👥 ';
  G.team.forEach((s,i)=>{teamTxt+=`[${i+1}]${s.alive?'❤':'💀'}${Math.floor(Math.max(0,s.hp))} `;});
  document.getElementById('team-display').textContent=teamTxt;
}

// ===== 循环 =====
let gameLoop = null;
function loop(time){
  if(!G) { gameLoop=requestAnimationFrame(loop); return; }
  let dt=Math.min(0.05,(time-(lastTime||time))/1000); lastTime=time;
  update(dt); render(); gameLoop=requestAnimationFrame(loop);
}
let lastTime=0;

// ===== 游戏结束 =====
function gameOver(win){
  G.gameOver=true;
  let es=document.getElementById('end-screen'); es.classList.add('active'); es.className='active'+(win?' end-good':' end-bad');
  document.getElementById('end-title').textContent=win?'✅ 全部撤离成功！':'❌ 任务失败';
  document.getElementById('end-text').textContent=win?`你完成了所有 ${STAGES.length} 关撤离行动！搜刮的物资已带回基地。`:`你在第${G.stage+1}关「${STAGES[G.stage].name}」中阵亡了。`;
}

// ===== UI =====
function startGame(){newGame();if('ontouchstart'in window){document.getElementById('joystick').style.display='block';document.getElementById('fire-btn').style.display='block';}}
function showRules(){showModal('操作说明','SCP 撤离计划 - 俯视角撤离射击\n\n电脑:\nWASD移动,鼠标瞄准,左键射击\nR换弹,E/空格搜刮/互动\n\n手机:\n左侧摇杆移动,右侧射击\n\n规则:\n搜刮物资->找到撤离点->消灭所有敌人->撤离\n5关,每关需搜刮指定数量物资\n失败会丢失物资,成功带回基地\n\n作弊码:114514');}
function showModal(title,text){document.getElementById('modal-title').textContent=title;document.getElementById('modal-text').innerHTML=text.replace(/\n/g,'<br>');document.getElementById('modal').classList.add('active');}
function closeModal(){document.getElementById('modal').classList.remove('active');}