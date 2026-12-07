/**
 * Giao diện kho vũ khí & kỹ năng (Base/Q/E, Z/X/C)
 */

// --- 7. CẬP NHẬT GIAO DIỆN KHO VŨ KHÍ (BASE / Q / E) ---
function updateWeaponDockUI() {
    const wpns = CLASS_WEAPONS[state.charClass];
    const activeWpn = wpns[state.weaponSlot];
    if (hudWeapon && activeWpn) {
        hudWeapon.textContent = `WPN: ${activeWpn.name.toUpperCase()}`;
    }

    ['base', 'Q', 'E'].forEach(slot => {
        const info = wpns[slot];
        const isSelected = state.weaponSlot === slot;

        // Cập nhật Stage Weapon Dock
        const stageBtn = document.getElementById(`stage-wpn-${slot}`);
        const stageName = document.getElementById(`stage-wpn-name-${slot}`);
        const stageBadge = document.getElementById(`stage-wpn-badge-${slot}`);
        const stageCooldown = document.getElementById(`stage-wpn-cooldown-${slot}`);
        if (stageName) stageName.textContent = info.name;
        if (stageBadge) stageBadge.textContent = info.badge;
        
        // Cooldown/Active timer for Spectre Q
        if (slot === 'Q' && state.charClass === 'spectre') {
            if (state.disruptionFieldActive) {
                const remaining = state.disruptionFieldTimer.toFixed(1);
                if (stageCooldown) stageCooldown.textContent = `ACTIVE ${remaining}s`;
                if (stageBtn) stageBtn.classList.add('active', 'ring-2', 'ring-cyan-500');
            } else if (state.disruptionFieldCooldown > 0) {
                const remaining = Math.ceil(state.disruptionFieldCooldown);
                if (stageCooldown) stageCooldown.textContent = `CD ${remaining}s`;
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            } else {
                if (stageCooldown) stageCooldown.textContent = 'READY';
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            }
        }
        
        // Cooldown for Kensei Q (Tsunami Slash)
        if (slot === 'Q' && state.charClass === 'kensei') {
            const cd = getTsunamiSlashCooldown();
            if (cd > 0) {
                const remaining = Math.ceil(cd);
                if (stageCooldown) stageCooldown.textContent = `CD ${remaining}s`;
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            } else {
                if (stageCooldown) stageCooldown.textContent = 'READY';
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            }
        }

        // Cooldown for new classes Q (Phantom / Valkyrie / Titan)
        if (slot === 'Q' && (state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan')) {
            if (state.weaponCooldown > 0) {
                const remaining = Math.ceil(state.weaponCooldown);
                if (stageCooldown) stageCooldown.textContent = `CD ${remaining}s`;
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            } else {
                if (stageCooldown) stageCooldown.textContent = 'READY';
                if (stageBtn) stageBtn.classList.remove('active', 'ring-2', 'ring-cyan-500');
            }
        }

        if (stageBtn) {
            if (isSelected) {
                stageBtn.className = 'skill-card active relative w-14 sm:w-16 px-1 py-0.5 rounded-md border border-slate-700/60 bg-slate-900/60 text-left transition active:scale-95';
                if (stageName) stageName.className = 'text-[8px] font-bold text-slate-100 truncate';
                if (stageBadge) stageBadge.className = 'text-[7px] font-mono text-emerald-400/80 truncate max-w-[36px]';
            } else {
                stageBtn.className = 'skill-card relative w-14 sm:w-16 px-1 py-0.5 rounded-md border border-slate-700/60 bg-slate-900/60 hover:bg-slate-800/80 text-left transition active:scale-95';
                if (stageName) stageName.className = 'text-[8px] font-bold text-slate-100 truncate';
                if (stageBadge) stageBadge.className = 'text-[7px] font-mono text-slate-400 truncate max-w-[36px]';
            }
        }

        // Cập nhật Sidebar Weapon Selector
        const sbBtn = document.querySelector(`.sidebar-wpn-btn[data-weapon="${slot}"]`);
        const sbName = document.getElementById(`sb-wpn-name-${slot}`);
        const sbDesc = document.getElementById(`sb-wpn-desc-${slot}`);
        const sbCooldown = document.getElementById(`sb-wpn-cooldown-${slot}`);
        if (sbName) sbName.textContent = info.name;
        if (sbDesc) sbDesc.textContent = info.desc;
        
        // Sidebar cooldown for Spectre Q
        if (slot === 'Q' && state.charClass === 'spectre') {
            if (state.disruptionFieldActive) {
                const remaining = state.disruptionFieldTimer.toFixed(1);
                if (sbCooldown) sbCooldown.textContent = `ACTIVE ${remaining}s`;
            } else if (state.disruptionFieldCooldown > 0) {
                const remaining = Math.ceil(state.disruptionFieldCooldown);
                if (sbCooldown) sbCooldown.textContent = `CD ${remaining}s`;
            } else {
                if (sbCooldown) sbCooldown.textContent = 'READY';
            }
        }
        
        // Sidebar cooldown for Kensei Q (Tsunami Slash)
        if (slot === 'Q' && state.charClass === 'kensei') {
            const cd = getTsunamiSlashCooldown();
            if (cd > 0) {
                const remaining = Math.ceil(cd);
                if (sbCooldown) sbCooldown.textContent = `CD ${remaining}s`;
            } else {
                if (sbCooldown) sbCooldown.textContent = 'READY';
            }
        }

        // Sidebar cooldown for new classes Q (Phantom / Valkyrie / Titan)
        if (slot === 'Q' && (state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan')) {
            if (state.weaponCooldown > 0) {
                const remaining = Math.ceil(state.weaponCooldown);
                if (sbCooldown) sbCooldown.textContent = `CD ${remaining}s`;
            } else {
                if (sbCooldown) sbCooldown.textContent = 'READY';
            }
        }

        if (sbBtn) {
            if (isSelected) {
                sbBtn.className = 'sidebar-wpn-btn active p-2 rounded-lg border border-emerald-500 bg-emerald-500/15 text-left transition flex flex-col gap-0.5';
                if (sbName) sbName.className = 'text-[11px] font-extrabold text-white truncate';
            } else {
                sbBtn.className = 'sidebar-wpn-btn p-2 rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-left transition flex flex-col gap-0.5';
                if (sbName) sbName.className = 'text-[11px] font-extrabold text-slate-300 truncate';
            }
        }
    });
}

function selectWeapon(slot, toggleBack = false) {
    if (toggleBack && state.weaponSlot === slot) {
        state.weaponSlot = 'base';
    } else {
        state.weaponSlot = slot;
    }
    // Reset trạng thái giữ đòn / tụ lực khi đổi vũ khí
    state.heliosChannelTime = 0;
    state.heliosFocusCharge = 0;
    state.glaives = [];
    state.isAttacking = false;
    state.attackProgress = 0;

    updateWeaponDockUI();
    buildCharacterSVG();
    const wName = CLASS_WEAPONS[state.charClass][state.weaponSlot].name;
    showToast(`Trang bị: ${wName}`);
}

// Lightweight update for Spectre Q cooldown display (called every frame)
function updateDisruptionFieldCooldownUI() {
    if (state.charClass !== 'spectre') return;
    
    const stageCooldown = document.getElementById('stage-wpn-cooldown-Q');
    const sbCooldown = document.getElementById('sb-wpn-cooldown-Q');
    const stageBtn = document.getElementById('stage-wpn-Q');
    
    if (state.disruptionFieldActive) {
        const remaining = state.disruptionFieldTimer.toFixed(1);
        const text = `ACTIVE ${remaining}s`;
        if (stageCooldown) stageCooldown.textContent = text;
        if (sbCooldown) sbCooldown.textContent = text;
        if (stageBtn) stageBtn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    } else if (state.disruptionFieldCooldown > 0) {
        const remaining = Math.ceil(state.disruptionFieldCooldown);
        const text = `CD ${remaining}s`;
        if (stageCooldown) stageCooldown.textContent = text;
        if (sbCooldown) sbCooldown.textContent = text;
        if (stageBtn) stageBtn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    } else {
        if (stageCooldown) stageCooldown.textContent = '';
        if (sbCooldown) sbCooldown.textContent = '';
        if (stageBtn) stageBtn.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    }
}

// Lightweight update for Warden Q (Thermite Flak) overheat display
function updateWardenFlakOverheatUI() {
    if (state.charClass !== 'warden') return;
    const stageCooldown = document.getElementById('stage-wpn-cooldown-Q');
    const sbCooldown = document.getElementById('sb-wpn-cooldown-Q');
    const stageBtn = document.getElementById('stage-wpn-Q');
    const ready = !state.flakOverheated && state.flakHeat < 100;
    if (state.flakOverheated) {
        const text = `OVERHEAT ${Math.ceil(state.flakOverheatTimer)}s`;
        if (stageCooldown) stageCooldown.textContent = text;
        if (sbCooldown) sbCooldown.textContent = text;
    } else {
        const text = state.flakHeat > 0 ? `HEAT ${Math.round(state.flakHeat)}%` : 'READY';
        if (stageCooldown) stageCooldown.textContent = text;
        if (sbCooldown) sbCooldown.textContent = text;
    }
    [stageBtn].forEach(btn => {
        if (!btn) return;
        if (ready) btn.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
        else btn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    });
}
// Lightweight per-frame update for Warden E (Helios Beam) charge tier / cooldown display
function updateWardenHeliosChargeUI() {
    const overlay = document.getElementById('stage-wpn-cd-overlay-E');
    const status = document.getElementById('stage-wpn-badge-E');
    const sbStatus = document.getElementById('sb-wpn-cooldown-E');
    const btn = document.getElementById('stage-wpn-E');
    if (!overlay || !btn) return;

    const tierColors = ['#64748b', '#22d3ee', '#f59e0b', '#f43f5e'];
    const isWarden = state.charClass === 'warden';
    const t = state.heliosChannelTime;
    const channeling = isWarden && state.weaponSlot === 'E' && t > 0 && state.heliosCooldown <= 0;
    const onCooldown = isWarden && state.heliosCooldown > 0 && !channeling;

    // Trạng thái thường: không tụ lực, không hồi chiêu
    if (!channeling && !onCooldown) {
        if (overlay.style.height !== '0%') {
            overlay.style.height = '0%';
            overlay.style.background = 'transparent';
            overlay.style.opacity = '';
        }
        if (status) { status.textContent = CLASS_WEAPONS[state.charClass].E.badge; status.style.color = ''; }
        if (sbStatus) { sbStatus.textContent = ''; sbStatus.style.color = ''; }
        btn.classList.remove('ring-2');
        btn.style.boxShadow = '';
        btn.style.borderColor = '';
        return;
    }

    // Đang hồi chiêu: thanh co lại dần + nhãn CD, màu theo cấp vừa bắn
    if (onCooldown) {
        const color = tierColors[state.heliosLastTier] || tierColors[0];
        const ratio = state.heliosCooldownMax > 0 ? (state.heliosCooldown / state.heliosCooldownMax) : 0;
        overlay.style.height = `${Math.round(ratio * 100)}%`;
        overlay.style.background = color;
        overlay.style.opacity = '0.3';
        const label = `CD ${state.heliosCooldown.toFixed(1)}s`;
        if (status) { status.textContent = label; status.style.color = color; }
        if (sbStatus) { sbStatus.textContent = label; sbStatus.style.color = color; }
        btn.classList.remove('ring-2');
        btn.style.boxShadow = '';
        btn.style.borderColor = color;
        return;
    }

    // Đang tụ lực: thanh nạp chạy từ dưới lên + nhãn cấp
    const tier = getHeliosTier(t);
    const color = tierColors[tier];
    const focus = Math.min(1, t / 10);
    overlay.style.height = `${Math.round(focus * 100)}%`;
    overlay.style.background = color;
    overlay.style.opacity = '0.38';
    const nextAt = tier === 0 ? 3 : tier === 1 ? 6 : tier === 2 ? 10 : 0;
    const label = nextAt > 0 ? `LV${tier} ${(nextAt - t).toFixed(1)}s` : 'LV3 MAX';
    if (status) { status.textContent = label; status.style.color = color; }
    if (sbStatus) { sbStatus.textContent = label; sbStatus.style.color = color; }
    btn.classList.add('ring-2');
    btn.style.boxShadow = `0 0 18px ${color}`;
    btn.style.borderColor = color;
}

function updateTsunamiSlashCooldownUI() {
    if (state.charClass !== 'kensei') return;
    
    const stageCooldown = document.getElementById('stage-wpn-cooldown-Q');
    const sbCooldown = document.getElementById('sb-wpn-cooldown-Q');
    const stageBtn = document.getElementById('stage-wpn-Q');
    
    const cd = getTsunamiSlashCooldown();
    if (cd > 0) {
        const remaining = Math.ceil(cd);
        const text = `CD ${remaining}s`;
        if (stageCooldown) stageCooldown.textContent = text;
        if (sbCooldown) sbCooldown.textContent = text;
        if (stageBtn) stageBtn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    } else {
        if (stageCooldown) stageCooldown.textContent = '';
        if (sbCooldown) sbCooldown.textContent = '';
        if (stageBtn) stageBtn.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    }
}

// --- 8. HỆ THỐNG KỸ NĂNG CHỦ ĐỘNG Z / X / C (ALL 9 SKILLS) ---
function updateSkillDockUI() {
    const skills = CLASS_SKILLS[state.charClass];
    ['Z', 'X', 'C'].forEach(slot => {
        const nameEl = document.getElementById(`skill-name-${slot}`);
        if (nameEl && skills[slot]) {
            nameEl.textContent = skills[slot].name;
        }
        // Show description in tooltip or status
        const descEl = document.getElementById(`skill-desc-${slot}`);
        if (descEl && skills[slot] && skills[slot].desc) {
            descEl.textContent = skills[slot].desc;
        }
    });
}
