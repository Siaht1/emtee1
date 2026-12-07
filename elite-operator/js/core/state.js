/**
 * Trạng thái toàn cục của ứng dụng (state)
 */

// --- 3. TRẠNG THÁI ỨNG DỤNG ---

const state = {
    mode: 'hangar',       // 'hangar' | 'pve' | 'gameover'
    charClass: 'spectre', // 'spectre' | 'kensei' | 'warden'
    weaponSlot: 'base',   // 'base' | 'Q' | 'E'
    presetIndex: 0,
    colors: {
        primary: '#161d2b',   // Giáp chính tối màu
        secondary: '#273349', // Giáp vai / Khăn choàng
        glow: '#38bdf8',      // Visor / Lõi năng lượng / Lưỡi nhiệt
        weapon: '#3f4c63',    // Thân vũ khí kim loại
        outline: '#050811'    // Viền sắc nét
    },
    options: {
        aimLine: true,
        idleAnim: true
    },
    // Trạng thái chiến đấu PvE
    pve: {
        hp: 100,
        maxHp: 100,
        invulnTimer: 0,
        hitFlashTimer: 0,
        wave: 1,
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
    },
    // Vật lý & Chuyển động
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    angle: 0,
    targetAngle: 0,
    prevAngle: 0,
    angularVel: 0,
    mouse: { x: 140, y: 0 },
    keys: {},
    // Trạng thái giữ nút tấn công (MouseDown hoặc Space) cho vũ khí Q/E
    isPrimaryHeld: false,
    smgCooldown: 0,
    smgSide: 0,             // 0 = tay trái, 1 = tay phải
    smgFlashLeft: 0,
    smgFlashRight: 0,
    smgHeat: 0,             // Twin Fang heat buildup (0-100)
    smgOverheated: false,   // Overheat lockout
    disruptionFieldTimer: 0, // Spectre Q: Disruption Field duration
    disruptionFieldActive: false, // Spectre Q: field active flag
    heliosChannelTime: 0,   // Thời gian duy trì tia Helios Beam
    heliosFocusCharge: 0,   // Focus charge for burst (0-1)
    heliosCooldown: 0,      // Helios Beam: thời gian hồi còn lại (theo cấp)
    heliosCooldownMax: 0,   // Helios Beam: tổng thời gian hồi của lần bắn trước
    heliosLastTier: 0,      // Helios Beam: cấp độ của lần bắn trước (để đổi màu CD)
    glaives: [],            // Mảng phi tiêu Holo-Glaive (Spectre E - 2 đĩa)
    harpoon: null,          // Trạng thái liềm xích Kusarigama đang phóng
    flakHeat: 0,            // Flak heat for RoF bonus
    flakOverheated: false,
    flakOverheatTimer: 0,
    // Kensei X: Crescent Wave charges
    crescentCharges: 3,
    maxCrescentCharges: 3,
    crescentRechargeTimer: 0,
    // --- PHANTOM / VALKYRIE / TITAN COMBAT STATE ---
    weaponCooldown: 0,        // Vũ Khí (Base/Q/E): thời gian hồi còn lại
    history: [],              // Lịch sử {x, y, hp} cho Phantom Time Rewind (mỗi frame)
    activeBlinkDagger: null,  // Phantom E: phi dao đang bay
    phantomEState: 'idle',    // 'idle' | 'armed' - đã ném dao, chờ blink
    phantomETimer: 0,         // thời gian còn lại để blink (giây)
    phantomEBladeX: 0,        // vị trí X mục tiêu blink
    phantomEBladeY: 0,        // vị trí Y mục tiêu blink
    mirrorTimer: 0,           // Phantom X: phân thân gương (giây)
    flightTimer: 0,           // Valkyrie Z: thời gian bay miễn nhiễm
    flightBombTimer: 0,       // Valkyrie Z: tick rải bomb khi bay
    tetherTimer: 0,           // Valkyrie X: thời gian tether
    tetherTarget: null,       // Valkyrie X: id mục tiêu tether
    orbitalBeamTimer: 0,      // Valkyrie C: thời gian tia laser vệ tinh
    orbitalBeamPos: null,     // Valkyrie C: vị trí tia laser
    chargeTimer: 0,           // Titan Z: thời gian húc ủi
    chargeAngle: 0,           // Titan Z: góc húc
    supernovaTimer: 0,        // Titan C: thời gian siêu nova
    supernovaCharge: 0,       // Titan C: năng lượng siêu nova
    invulnTimer: 0,           // Bất tử toàn cục (kỹ năng mới)
    zones: [],                // Vùng hiệu ứng (stasis, grav_trap, starfall, mortar_drop, grav_saw)
    shockwaves: [],           // Sóng xung kích hình tròn
    slashes: [],              // Vết chém (whip, seismic)
    walls: [],                // Tường đá (Titan X)
    turrets: [],              // Tháp pháo laser (Valkyrie Q)
    // Hệ thống hồi chiêu & Buff kỹ năng Z / X / C
    skillCooldowns: { Z: 0, X: 0, C: 0 },
    activeBuffs: {
        cloakTimer: 0,      // Spectre Z
        tempestTimer: 0,    // Kensei C
        aegisTimer: 0,      // Warden Z
        slamTimer: 0        // Warden C lunge
    },
    // Hoạt ảnh & Hiệu ứng
    time: 0,
    walkCycle: 0,
    attackProgress: 0,
    spinSlashTimer: 0,
    isAttacking: false,
    slamTargetX: 0,      // Vị trí dừng sau lunge, dùng tạo xung kích
    slamTargetY: 0,
    slamPending: false,  // Đánh dấu xung kích chưa tạo sau khi lunge dừng
    projectiles: [],
    casings: [],
    afterimages: [],
    sparks: [],
    beams: [],
    fissures: [],
    glaive: null,           // Trạng thái phi tiêu Holo-Glaive đang bay
    harpoon: null           // Trạng thái liềm xích Kusarigama đang phóng
};
