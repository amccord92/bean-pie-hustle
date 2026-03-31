// ============================================
// BEAN PIE HUSTLE - Game Engine
// ============================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// === GAME CONFIG ===
const TILE = 40;
const COLS = 12;
const ROWS = 15;
const MOVE_COOLDOWN = 150;

const LANE_SIDEWALK = 'sidewalk';
const LANE_ROAD = 'road';
const LANE_GRASS = 'grass';
const LANE_CUSTOMER = 'customer';
const LANE_START = 'start';

// === GAME STATE ===
let game = {
    state: 'title',
    money: 0,
    pies: 8,
    lives: 3,
    level: 1,
    player: { col: 6, row: 14, animFrame: 0 },
    lanes: [],
    obstacles: [],
    particles: [],
    lastMove: 0,
    invincible: 0,
    frameCount: 0
};

// === COLORS ===
const PAL = {
    skin: '#8B5E3C',
    shirt: '#E8E8E8',
    pants: '#2C3E6B',
    shoes: '#1a1a1a',
    hat: '#C62828',
    pie: '#D4A574',
    pieFill: '#F5DEB3',
    road: '#3a3a3a',
    roadLine: '#FFD54F',
    sidewalk: '#8E8E8E',
    sidewalkLight: '#A0A0A0',
    grass: '#2E7D32',
    grassLight: '#388E3C',
    car1: '#E53935', car2: '#1E88E5', car3: '#FFB300', car4: '#7B1FA2', car5: '#00897B',
    pothole: '#1a1a1a',
    potholeRim: '#555',
    bird: '#4a4a4a',
    birdWing: '#666',
    customer: '#E8B86D',
    money: '#FFD700',
    heart: '#E53935'
};

// === INIT ===
function resizeCanvas() {
    const maxW = window.innerWidth;
    const maxH = window.innerHeight - 80;
    const gameW = COLS * TILE;
    const gameH = ROWS * TILE;
    const scale = Math.min(maxW / gameW, maxH / gameH, 2);
    canvas.width = gameW;
    canvas.height = gameH;
    canvas.style.width = (gameW * scale) + 'px';
    canvas.style.height = (gameH * scale) + 'px';
}

function generateLanes() {
    const lanes = [];
    lanes.push({ type: LANE_CUSTOMER, row: 0 });
    const roadCount = 3 + Math.min(game.level, 5);
    const potholeChance = 0.3 + game.level * 0.05;
    const templates = [];
    for (let r = 1; r <= 13; r++) {
        if (r <= 2) {
            templates.push({ type: LANE_SIDEWALK, row: r, potholes: Math.random() < potholeChance });
        } else if (r <= 2 + roadCount) {
            const speed = (0.8 + Math.random() * 0.8 + game.level * 0.15) * (Math.random() < 0.5 ? 1 : -1);
            const carInterval = Math.max(80 - game.level * 5, 40) + Math.floor(Math.random() * 40);
            templates.push({ type: LANE_ROAD, row: r, speed, carInterval, carTimer: Math.floor(Math.random() * carInterval) });
        } else {
            templates.push({ type: LANE_GRASS, row: r, hasBird: Math.random() < 0.3 + game.level * 0.05 });
        }
    }
    while (templates.length < 13) {
        templates.push({ type: LANE_GRASS, row: templates.length + 1, hasBird: Math.random() < 0.2 });
    }
    templates.forEach((t, i) => { t.row = i + 1; lanes.push(t); });
    lanes.push({ type: LANE_START, row: 14 });
    return lanes;
}

function generateObstacles() {
    const obs = [];
    game.lanes.forEach(lane => {
        if (lane.type === LANE_SIDEWALK && lane.potholes) {
            const count = 1 + Math.floor(Math.random() * 2);
            for (let i = 0; i < count; i++) {
                obs.push({ type: 'pothole', col: 1 + Math.floor(Math.random() * (COLS - 2)), row: lane.row });
            }
        }
        if (lane.type === LANE_GRASS && lane.hasBird) {
            obs.push({ type: 'bird', x: Math.random() * (COLS * TILE), row: lane.row, speed: (1 + Math.random()) * (Math.random() < 0.5 ? 1 : -1), wingFrame: 0 });
        }
    });
    const customerCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < customerCount; i++) {
        obs.push({ type: 'customer', col: 2 + Math.floor(Math.random() * (COLS - 4)), row: 0, served: false });
    }
    return obs;
}

function startLevel() {
    game.lanes = generateLanes();
    game.obstacles = generateObstacles();
    game.player.col = Math.floor(COLS / 2);
    game.player.row = ROWS - 1;
    game.invincible = 0;
    game.state = 'playing';
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('game-over').classList.add('hidden');
    document.getElementById('level-complete').classList.add('hidden');
    if ('ontouchstart' in window) document.getElementById('mobile-controls').classList.remove('hidden');
    updateHUD();
}

function startGame() {
    game.money = 0; game.pies = 8; game.lives = 3; game.level = 1; game.particles = [];
    startLevel();
}

// === DRAWING ===
function drawPlayer(x, y) {
    const s = TILE;
    if (game.invincible > 0 && Math.floor(game.frameCount / 4) % 2 === 0) return;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + 6, y + s - 4, s - 12, 4);
    ctx.fillStyle = PAL.shoes;
    ctx.fillRect(x + 8, y + s - 6, 8, 6);
    ctx.fillRect(x + s - 16, y + s - 6, 8, 6);
    ctx.fillStyle = PAL.pants;
    ctx.fillRect(x + 10, y + s - 16, 8, 12);
    ctx.fillRect(x + s - 18, y + s - 16, 8, 12);
    ctx.fillStyle = PAL.shirt;
    ctx.fillRect(x + 8, y + 12, s - 16, 14);
    ctx.fillStyle = PAL.skin;
    ctx.fillRect(x + 4, y + 14, 6, 10);
    ctx.fillRect(x + s - 10, y + 14, 6, 10);
    ctx.fillRect(x + 12, y + 4, s - 24, 12);
    ctx.fillStyle = PAL.hat;
    ctx.fillRect(x + 10, y + 2, s - 20, 6);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 14, y + 8, 4, 3);
    ctx.fillRect(x + s - 18, y + 8, 4, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 15, y + 9, 2, 2);
    ctx.fillRect(x + s - 17, y + 9, 2, 2);
    if (game.pies > 0) {
        ctx.fillStyle = PAL.pie;
        ctx.fillRect(x + s - 8, y + 16, 8, 6);
        ctx.fillStyle = PAL.pieFill;
        ctx.fillRect(x + s - 7, y + 17, 6, 4);
    }
}

function drawCar(x, y, color, dir) {
    const w = TILE * 1.8, h = TILE - 8, cy = y + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + 2, cy + h - 2, w, 4);
    ctx.fillStyle = color;
    ctx.fillRect(x, cy, w, h);
    ctx.fillStyle = shadeColor(color, -20);
    ctx.fillRect(x + w * 0.25, cy + 2, w * 0.5, h * 0.5);
    ctx.fillStyle = '#87CEEB';
    if (dir > 0) ctx.fillRect(x + w - 12, cy + 4, 8, h - 8);
    else ctx.fillRect(x + 4, cy + 4, 8, h - 8);
    ctx.fillStyle = '#111';
    ctx.fillRect(x + 4, cy + h - 4, 10, 6);
    ctx.fillRect(x + w - 14, cy + h - 4, 10, 6);
    ctx.fillStyle = '#FFE082';
    if (dir > 0) { ctx.fillRect(x + w - 3, cy + 4, 3, 4); ctx.fillRect(x + w - 3, cy + h - 8, 3, 4); }
    else { ctx.fillRect(x, cy + 4, 3, 4); ctx.fillRect(x, cy + h - 8, 3, 4); }
}

function drawPothole(x, y) {
    ctx.fillStyle = PAL.potholeRim;
    ctx.beginPath(); ctx.ellipse(x + TILE/2, y + TILE/2, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.pothole;
    ctx.beginPath(); ctx.ellipse(x + TILE/2, y + TILE/2, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(100,150,255,0.3)';
    ctx.beginPath(); ctx.ellipse(x + TILE/2 - 2, y + TILE/2 - 1, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBird(x, y, wingFrame) {
    const cy = y + TILE/2;
    ctx.fillStyle = PAL.bird;
    ctx.fillRect(x - 6, cy - 4, 12, 8);
    ctx.fillRect(x + 6, cy - 6, 6, 6);
    ctx.fillStyle = '#FF8F00';
    ctx.fillRect(x + 12, cy - 4, 4, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 8, cy - 5, 2, 2);
    ctx.fillStyle = PAL.birdWing;
    const wingY = Math.sin(wingFrame * 0.3) * 6;
    ctx.fillRect(x - 4, cy - 8 + wingY, 8, 4);
}

function drawCustomer(x, y, served) {
    if (served) return;
    const s = TILE;
    ctx.fillStyle = PAL.customer;
    ctx.fillRect(x + 12, y + 4, s - 24, 12);
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(x + 8, y + 14, s - 16, 14);
    ctx.fillStyle = '#333';
    ctx.fillRect(x + 10, y + 26, 8, 10);
    ctx.fillRect(x + s - 18, y + 26, 8, 10);
    ctx.fillStyle = PAL.money;
    ctx.font = 'bold 14px Courier New';
    const bounce = Math.sin(game.frameCount * 0.08) * 3;
    ctx.fillText('🥧?', x + s/2 - 8, y - 2 + bounce);
}

function drawLaneBackground(lane) {
    const y = lane.row * TILE;
    switch (lane.type) {
        case LANE_START:
        case LANE_SIDEWALK:
            ctx.fillStyle = PAL.sidewalk;
            ctx.fillRect(0, y, COLS * TILE, TILE);
            ctx.fillStyle = PAL.sidewalkLight;
            for (let c = 0; c < COLS; c++) ctx.fillRect(c * TILE, y, TILE - 1, TILE - 1);
            ctx.strokeStyle = '#777'; ctx.lineWidth = 1;
            for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(c * TILE, y); ctx.lineTo(c * TILE, y + TILE); ctx.stroke(); }
            break;
        case LANE_ROAD:
            ctx.fillStyle = PAL.road;
            ctx.fillRect(0, y, COLS * TILE, TILE);
            ctx.fillStyle = PAL.roadLine;
            for (let i = 0; i < COLS * TILE; i += 30) ctx.fillRect(i, y + TILE/2 - 1, 15, 2);
            break;
        case LANE_GRASS:
            ctx.fillStyle = PAL.grass;
            ctx.fillRect(0, y, COLS * TILE, TILE);
            ctx.fillStyle = PAL.grassLight;
            for (let c = 0; c < COLS; c += 2) { ctx.fillRect(c * TILE + 10, y + 10, 3, 8); ctx.fillRect(c * TILE + 14, y + 8, 3, 10); }
            break;
        case LANE_CUSTOMER:
            ctx.fillStyle = '#5D4037';
            ctx.fillRect(0, y, COLS * TILE, TILE);
            ctx.fillStyle = '#795548';
            for (let c = 0; c < COLS; c += 3) ctx.fillRect(c * TILE + 2, y + 2, TILE * 2.5, TILE - 4);
            ctx.fillStyle = '#C62828';
            ctx.fillRect(0, y, COLS * TILE, 8);
            ctx.fillStyle = '#E53935';
            for (let i = 0; i < COLS * TILE; i += 20) ctx.fillRect(i, y, 10, 8);
            break;
    }
}

function drawParticles() {
    game.particles = game.particles.filter(p => {
        p.life--; p.x += p.vx; p.y += p.vy; p.vy += 0.1;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.globalAlpha = 1;
        return p.life > 0;
    });
}

function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        game.particles.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 - 2, life: 20 + Math.floor(Math.random() * 20), maxLife: 40, size: 2 + Math.floor(Math.random() * 4), color });
    }
}

// === GAME LOGIC ===
const carColors = [PAL.car1, PAL.car2, PAL.car3, PAL.car4, PAL.car5];

function updateObstacles() {
    game.lanes.forEach(lane => {
        if (lane.type === LANE_ROAD) {
            lane.carTimer = (lane.carTimer || 0) + 1;
            if (lane.carTimer >= (lane.carInterval || 80)) {
                lane.carTimer = 0;
                const dir = lane.speed > 0 ? 1 : -1;
                game.obstacles.push({ type: 'car', x: dir > 0 ? -TILE * 2 : COLS * TILE + TILE, row: lane.row, speed: lane.speed, color: carColors[Math.floor(Math.random() * carColors.length)], dir });
            }
        }
    });
    game.obstacles = game.obstacles.filter(obs => {
        if (obs.type === 'car') { obs.x += obs.speed; if (obs.speed > 0 && obs.x > COLS * TILE + TILE * 2) return false; if (obs.speed < 0 && obs.x < -TILE * 3) return false; }
        if (obs.type === 'bird') { obs.x += obs.speed; obs.wingFrame = (obs.wingFrame || 0) + 1; if (obs.x > COLS * TILE + 20) obs.x = -20; if (obs.x < -20) obs.x = COLS * TILE + 20; }
        return true;
    });
}

function checkCollisions() {
    if (game.invincible > 0) { game.invincible--; return; }
    const px = game.player.col * TILE;
    const pSize = TILE * 0.7;
    const pLeft = px + (TILE - pSize) / 2;
    const pRight = pLeft + pSize;

    for (const obs of game.obstacles) {
        if (obs.type === 'car' && obs.row === game.player.row) {
            if (pRight > obs.x && pLeft < obs.x + TILE * 1.8) { hitPlayer(); return; }
        }
        if (obs.type === 'pothole' && obs.row === game.player.row && obs.col === game.player.col) { hitPlayer(); return; }
        if (obs.type === 'bird' && obs.row === game.player.row) {
            if (Math.abs(obs.x - (px + TILE/2)) < 20) { hitPlayer(); return; }
        }
        if (obs.type === 'customer' && !obs.served && obs.row === game.player.row && obs.col === game.player.col) { sellPie(obs); }
    }
}

function hitPlayer() {
    game.lives--;
    game.invincible = 60;
    spawnParticles(game.player.col * TILE + TILE/2, game.player.row * TILE + TILE/2, '#ff0000', 15);
    if (game.lives <= 0) {
        game.state = 'dead';
        document.getElementById('final-score').textContent = 'You made $' + game.money;
        document.getElementById('final-pies').textContent = 'Pies sold: ' + (8 - game.pies) + ' | Level: ' + game.level;
        document.getElementById('game-over').classList.remove('hidden');
    }
    updateHUD();
}

function sellPie(customer) {
    if (game.pies <= 0) return;
    customer.served = true;
    game.pies--;
    const earnings = 10 + game.level * 5;
    game.money += earnings;
    spawnParticles(customer.col * TILE + TILE/2, customer.row * TILE, PAL.money, 12);
    spawnParticles(customer.col * TILE + TILE/2, customer.row * TILE, '#FFF', 5);
    updateHUD();
    const unsolved = game.obstacles.filter(o => o.type === 'customer' && !o.served);
    if (unsolved.length === 0 || game.pies <= 0) {
        game.state = 'levelComplete';
        const bonus = game.lives * 10;
        game.money += bonus;
        game.pies = 8;
        document.getElementById('level-msg').textContent = 'Level ' + game.level + ' done! Earned $' + earnings + ' + $' + bonus + ' life bonus. Total: $' + game.money;
        document.getElementById('level-complete').classList.remove('hidden');
    }
}

function nextLevel() { game.level++; startLevel(); }

// === INPUT ===
const keys = {};
document.addEventListener('keydown', e => { keys[e.key] = true; if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)) e.preventDefault(); });
document.addEventListener('keyup', e => { keys[e.key] = false; });

function handleInput() {
    const now = Date.now();
    if (now - game.lastMove < MOVE_COOLDOWN) return;
    let moved = false;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) { if (game.player.row > 0) { game.player.row--; moved = true; } }
    else if (keys['ArrowDown'] || keys['s'] || keys['S']) { if (game.player.row < ROWS - 1) { game.player.row++; moved = true; } }
    else if (keys['ArrowLeft'] || keys['a'] || keys['A']) { if (game.player.col > 0) { game.player.col--; moved = true; } }
    else if (keys['ArrowRight'] || keys['d'] || keys['D']) { if (game.player.col < COLS - 1) { game.player.col++; moved = true; } }
    if (moved) { game.lastMove = now; game.player.animFrame++; }
}

function setupMobileInput(id, key) {
    const btn = document.getElementById(id);
    if (!btn) return;
    const press = (e) => { e.preventDefault(); keys[key] = true; };
    const release = (e) => { e.preventDefault(); keys[key] = false; };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
}

let touchStartX = 0, touchStartY = 0;
canvas.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; }, { passive: true });
canvas.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0 && game.player.col < COLS - 1) game.player.col++; else if (dx < 0 && game.player.col > 0) game.player.col--; }
    else { if (dy > 0 && game.player.row < ROWS - 1) game.player.row++; else if (dy < 0 && game.player.row > 0) game.player.row--; }
    game.lastMove = Date.now();
}, { passive: true });

// === HUD ===
function updateHUD() {
    document.getElementById('hud-money').textContent = '💰 $' + game.money;
    document.getElementById('hud-pies').textContent = '🥧 ×' + game.pies;
    document.getElementById('hud-lives').textContent = '❤️'.repeat(game.lives) + '🖤'.repeat(Math.max(0, 3 - game.lives));
    document.getElementById('hud-level').textContent = '📍 Lv ' + game.level;
}

// === MAIN LOOP ===
function gameLoop() {
    game.frameCount++;
    if (game.state === 'playing') { handleInput(); updateObstacles(); checkCollisions(); }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (game.state === 'playing' || game.state === 'dead' || game.state === 'levelComplete') {
        game.lanes.forEach(lane => drawLaneBackground(lane));
        game.obstacles.forEach(obs => {
            switch (obs.type) {
                case 'pothole': drawPothole(obs.col * TILE, obs.row * TILE); break;
                case 'car': drawCar(obs.x, obs.row * TILE, obs.color, obs.dir); break;
                case 'bird': drawBird(obs.x, obs.row * TILE, obs.wingFrame); break;
                case 'customer': drawCustomer(obs.col * TILE, obs.row * TILE, obs.served); break;
            }
        });
        drawPlayer(game.player.col * TILE, game.player.row * TILE);
        drawParticles();
    }
    requestAnimationFrame(gameLoop);
}

function shadeColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, Math.max(0, (num >> 16) + amt));
    const G = Math.min(255, Math.max(0, (num >> 8 & 0x00FF) + amt));
    const B = Math.min(255, Math.max(0, (num & 0x0000FF) + amt));
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
}

// === START ===
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('retry-btn').addEventListener('click', startGame);
document.getElementById('next-level-btn').addEventListener('click', nextLevel);
setupMobileInput('ctrl-up', 'ArrowUp');
setupMobileInput('ctrl-down', 'ArrowDown');
setupMobileInput('ctrl-left', 'ArrowLeft');
setupMobileInput('ctrl-right', 'ArrowRight');
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
gameLoop();
