/**
 * Điều khiển giao diện: chọn lớp, preset, đồng bộ màu
 */

function selectClass(className) {
    // Chỉ cho đổi nhân vật ở Xưởng; đang trong trận PvE hoặc màn Game Over thì bỏ qua
    if (state.mode !== 'hangar') return;
    const btn = document.querySelector(`.class-btn[data-class="${className}"]`);
    if (!btn) return;
    document.querySelectorAll('.class-btn').forEach(b => {
        b.classList.remove('active', 'bg-sky-500/15', 'border-sky-500', 'text-white');
        b.classList.add('border-slate-800', 'bg-slate-900/60', 'text-slate-300');
        const title = b.querySelector('span:first-child');
        if (title) title.classList.remove('text-sky-300');
    });
    btn.classList.add('active', 'bg-sky-500/15', 'border-sky-500', 'text-white');
    btn.classList.remove('border-slate-800', 'bg-slate-900/60', 'text-slate-300');
    const activeTitle = btn.querySelector('span:first-child');
    if (activeTitle) activeTitle.classList.add('text-sky-300');

    stopPrimaryAction();
    state.charClass = className;
    state.weaponSlot = 'base';
    state.glaive = null;
    state.harpoon = null;
    state.activeBlinkDagger = null;
    state.activeBuffs = { cloakTimer: 0, tempestTimer: 0, aegisTimer: 0, slamTimer: 0 };
    state.skillCooldowns = { Z: 0, X: 0, C: 0 };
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

    updateWeaponDockUI();
    updateSkillDockUI();
    buildCharacterSVG();
}

// Initialize keybind UI
function initKeybinds() {
    if (window.applyKeybinds) window.applyKeybinds();
    if (window.buildKeybindUI) window.buildKeybindUI();
}

function applyPreset(presetKey) {
    if (state.mode !== 'hangar') return;
    const preset = COLOR_PRESETS[presetKey];
    if (!preset) return;
    Object.assign(state.colors, preset);
    syncColorInputs();
    buildCharacterSVG();
}

// Lazy color inputs - initialized on first use
let colorInputs = null;

function getColorInputs() {
    if (!colorInputs) {
        colorInputs = {
            primary: document.getElementById('color-primary'),
            secondary: document.getElementById('color-secondary'),
            glow: document.getElementById('color-glow'),
            weapon: document.getElementById('color-weapon')
        };
    }
    return colorInputs;
}

function syncColorInputs() {
    const inputs = getColorInputs();
    inputs.primary.value = state.colors.primary;
    inputs.secondary.value = state.colors.secondary;
    inputs.glow.value = state.colors.glow;
    inputs.weapon.value = state.colors.weapon;
}
