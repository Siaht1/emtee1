/**
 * Chế độ PvE: vào/thoát trận, wave, cổng sinh quái
 */

// --- 5B. QUẢN LÝ CHẾ ĐỘ PVE WAVE & SINH QUÁI AI ---
function startPvEMode() {
    state.mode = 'pve';
    state.pos = { x: 0, y: 0 };
    state.vel = { x: 0, y: 0 };
    state.glaive = null;
    state.harpoon = null;
    state.projectiles = [];
    state.beams = [];
    state.fissures = [];
    state.casings = [];
    state.afterimages = [];
    state.sparks = [];
    state.skillCooldowns = { Z: 0, X: 0, C: 0 };
    state.activeBuffs = { cloakTimer: 0, tempestTimer: 0, aegisTimer: 0, slamTimer: 0 };
    state.dashTimer = 0;
    state.dashCooldown = 0;
    state.heliosChannelTime = 0;
    state.heliosFocusCharge = 0;
    state.heliosCooldown = 0;
    state.heliosCooldownMax = 0;
    state.heliosLastTier = 0;
    tsunamiSlashCooldown = 0;
    state.crescentCharges = 3;
    state.maxCrescentCharges = 3;
    state.crescentRechargeTimer = 0;
    state.isPrimaryHeld = false;
    state.disruptionFieldCooldown = 0;
    state.disruptionFieldActive = false;
    state.disruptionFieldTimer = 0;
    state.activeBlinkDagger = null;
    state.weaponCooldown = 0;
    state.history = [];
    state.mirrorTimer = 0;
    state.flightTimer = 0;
    state.flightBombTimer = 0;
    state.tetherTimer = 0;
    state.tetherTarget = null;
    state.orbitalBeamTimer = 0;
    state.orbitalBeamPos = null;
    state.chargeTimer = 0;
    state.chargeAngle = 0;
    state.supernovaTimer = 0;
    state.supernovaCharge = 0;
    state.invulnTimer = 0;
    state.zones = [];
    state.shockwaves = [];
    state.slashes = [];
    state.walls = [];
    state.turrets = [];
    state.phantomEState = 'idle';
    state.phantomETimer = 0;
    state.phantomEBladeX = 0;
    state.phantomEBladeY = 0;

    const maxHp = CLASS_MAX_HP[state.charClass] || 100;
    state.pve = {
        hp: maxHp,
        maxHp: maxHp,
        invulnTimer: 0.8,
        hitFlashTimer: 0,
        wave: 0,
        score: 0,
        kills: 0,
        waveIntroTimer: 0,
        spawnQueue: [],
        spawnTimer: 0,
        enemies: [],
        enemyProjectiles: [],
        portals: [],
        pickups: [],
        damageNumbers: [],
        nextEnemyId: 1
    };

    hangarTopBar.classList.add('hidden');
    hangarSidebar.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    pveHud.classList.remove('hidden');
    arena.classList.add('pve-mode');
    document.body.classList.add('pve-active');

    document.getElementById('pve-operator-tag').textContent = `${state.charClass.toUpperCase()} // HP`;
    
    // Reset vị trí nhân vật về giữa (0,0) và cập nhật metrics
    state.pos = { x: 0, y: 0 };
    state.vel = { x: 0, y: 0 };
    updateStageMetrics();
    buildCharacterSVG();
    
    // Force layout reflow after hiding sidebar, then start wave
    startNextWave();
}

function exitPvEMode() {
    state.mode = 'hangar';
    state.pve.enemies = [];
    state.pve.enemyProjectiles = [];
    state.pve.portals = [];
    state.pve.pickups = [];
    state.pve.damageNumbers = [];
    enemiesLayer.innerHTML = '';

    pveHud.classList.add('hidden');
    waveBanner.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    hangarTopBar.classList.remove('hidden');
    hangarSidebar.classList.remove('hidden');
    arena.classList.remove('pve-mode');
    document.body.classList.remove('pve-active');

    state.pos = { x: 0, y: 0 };
    state.vel = { x: 0, y: 0 };
    updateStageMetrics();
    buildCharacterSVG();
}

function triggerGameOver() {
    state.mode = 'gameover';
    state.isPrimaryHeld = false;
    state.heliosChannelTime = 0;
    state.heliosFocusCharge = 0;
    state.heliosCooldown = 0;
    state.heliosCooldownMax = 0;
    state.heliosLastTier = 0;
    tsunamiSlashCooldown = 0;
    state.crescentCharges = 3;
    state.crescentRechargeTimer = 0;

    document.getElementById('go-operator-summary').textContent =
        `ĐẶC NHIỆM: ${state.charClass.toUpperCase()} // VŨ KHÍ: ${CLASS_WEAPONS[state.charClass][state.weaponSlot].name.toUpperCase()}`;
    document.getElementById('go-wave').textContent = state.pve.wave;
    document.getElementById('go-kills').textContent = state.pve.kills;
    document.getElementById('go-score').textContent = state.pve.score;
    gameoverModal.classList.remove('hidden');
}

function startNextWave() {
    state.pve.wave++;
    const w = state.pve.wave;
    const queue = [];

    const stalkerCount = 2 + Math.floor(w * 1.4);
    const trooperCount = w >= 2 ? 1 + Math.floor(w * 0.9) : 1;
    const sniperCount = w >= 3 ? Math.floor((w - 1) * 0.6) : 0;

    for (let i = 0; i < stalkerCount; i++) queue.push('stalker');
    for (let i = 0; i < trooperCount; i++) queue.push('trooper');
    for (let i = 0; i < sniperCount; i++) queue.push('sniper');

    // Xáo trộn thứ tự xuất hiện ngẫu nhiên
    for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
    }

    // Wave 3 có JUGGERNAUT BOSS đặc biệt (thay vì boss thường)
    const hasBoss = w % 3 === 0;
    const isJuggernautWave = w === 3;
    if (hasBoss) {
        queue.push(isJuggernautWave ? 'juggernaut' : 'boss');
    }

    state.pve.spawnQueue = queue;
    state.pve.spawnTimer = 0.4;
    state.pve.waveIntroTimer = 1.9;

    // Hồi nhẹ 15 HP sau mỗi Wave
    if (w > 1) {
        state.pve.hp = Math.min(state.pve.maxHp, state.pve.hp + 15);
    }

    const bannerTitle = document.getElementById('wave-banner-title');
    const bannerSub = document.getElementById('wave-banner-sub');
    bannerTitle.textContent = `WAVE ${String(w).padStart(2, '0')}`;
    if (isJuggernautWave) {
        bannerSub.textContent = '⚠️ CẢNH BÁO: JUGGERNAUT PRIME — PHÁ HỦY';
    } else {
        bannerSub.textContent = hasBoss ? '⚠️ CẢNH BÁO: JUGGERNAUT BOSS XUẤT HIỆN' : 'ĐỢT TẤN CÔNG MỚI ĐANG ĐỔ BỘ';
    }
    waveBanner.classList.remove('hidden');
}

function createSpawnPortal(enemyType) {
    if (stageMetrics.width < 10 || stageMetrics.height < 10) return;
    const boundX = stageMetrics.boundX;
    const boundY = stageMetrics.boundY;

    // Spawn từ ngoài màn hình (off-screen) thay vì chỉ xa 150 đơn vị
    const margin = 80; // khoảng cách thêm ra khỏi bound
    const side = Math.floor(Math.random() * 4); // 0=top, 1=right, 2=bottom, 3=left
    let sx = 0, sy = 0;

    switch (side) {
        case 0: // top
            sx = (Math.random() * 2 - 1) * boundX;
            sy = -boundY - margin - Math.random() * 120;
            break;
        case 1: // right
            sx = boundX + margin + Math.random() * 120;
            sy = (Math.random() * 2 - 1) * boundY;
            break;
        case 2: // bottom
            sx = (Math.random() * 2 - 1) * boundX;
            sy = boundY + margin + Math.random() * 120;
            break;
        case 3: // left
            sx = -boundX - margin - Math.random() * 120;
            sy = (Math.random() * 2 - 1) * boundY;
            break;
    }

    const colorMap = {
        stalker: '#f43f5e',
        trooper: '#fb7185',
        sniper: '#f59e0b',
        boss: '#ef4444',
        juggernaut: '#fbbf24'
    };

    state.pve.portals.push({
        x: sx,
        y: sy,
        enemyType: enemyType,
        timer: 1.0,
        maxTimer: 1.0,
        color: colorMap[enemyType] || '#f43f5e'
    });
}

function spawnEnemyFromPortal(portal) {
    const wScale = 1 + (state.pve.wave - 1) * 0.14;
    const type = portal.enemyType;
    const baseStats = {
        stalker: { hp: 55,  speed: 195, radius: 18, score: 100, accent: '#f43f5e', idealDist: 0 },
        trooper: { hp: 75,  speed: 125, radius: 20, score: 150, accent: '#fb7185', idealDist: 350 },
        sniper:  { hp: 60,  speed: 95,  radius: 19, score: 200, accent: '#f59e0b', idealDist: 450 },
        boss:    { hp: 720, speed: 78,  radius: 38, score: 1000, accent: '#ef4444', idealDist: 0 },
        juggernaut: { hp: 2200, speed: 95, radius: 44, score: 3500, accent: '#fbbf24', idealDist: 0 }
    }[type];

    const maxHp = Math.round(baseStats.hp * wScale);
    state.pve.enemies.push({
        id: state.pve.nextEnemyId++,
        type: type,
        x: portal.x,
        y: portal.y,
        vx: 0,
        vy: 0,
        angle: Math.atan2(state.pos.y - portal.y, state.pos.x - portal.x),
        hp: maxHp,
        maxHp: maxHp,
        speed: baseStats.speed,
        radius: baseStats.radius,
        scoreValue: baseStats.score,
        accentColor: baseStats.accent,
        idealDist: baseStats.idealDist,
        aiTimer: 0.6 + Math.random() * 0.8,
        telegraphTimer: 0,
        telegraphAngle: 0,
        slamCooldown: 3.5,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        flashTimer: 0,
        stunTimer: 0,
        slowed: 1.0,
        slowTimer: 0
    });
}
