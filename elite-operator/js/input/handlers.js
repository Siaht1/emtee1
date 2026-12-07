/**
 * Sự kiện nhập liệu: chuột, bàn phím, nút bấm
 */

// --- 11. SỰ KIỆN TƯƠNG TÁC NGƯỜI DÙNG ---
function updatePointerPosition(clientX, clientY) {
    const rect = stageSvg.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    state.mouse.x = clientX - (rect.left + rect.width / 2);
    state.mouse.y = clientY - (rect.top + rect.height / 2);
}

function isStageOverlayButton(target) {
    return target.closest('.skill-card') ||
           target.closest('.stage-wpn-btn') ||
           target.closest('#weapon-dock') ||
           target.closest('#btn-stage-deploy') ||
           target.closest('#btn-exit-pve') ||
           target.closest('#gameover-modal');
}

arena.addEventListener('mousemove', (e) => updatePointerPosition(e.clientX, e.clientY));
arena.addEventListener('mousedown', (e) => {
    if (isStageOverlayButton(e.target)) return;
    if (e.button === 0) {
        updatePointerPosition(e.clientX, e.clientY);
        startPrimaryAction();
    }
});

window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
        stopPrimaryAction();
    }
});
window.addEventListener('blur', () => {
    stopPrimaryAction();
    state.keys = {};
});

window.addEventListener('keydown', (e) => {
    const wasDown = state.keys[e.code];
    state.keys[e.code] = true;
    if (e.code === 'Space') {
        e.preventDefault();
        if (!wasDown) startPrimaryAction();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        triggerDash();
    } else if (e.code === 'KeyQ' && !wasDown) {
        // Spectre: Q key always activates Disruption Field (like a skill), regardless of current weapon
        if (state.charClass === 'spectre' && state.mode === 'pve') {
            e.preventDefault();
            activateDisruptionField();
        } else if (state.charClass === 'kensei' && state.mode === 'pve') {
            e.preventDefault();
            activateTsunamiSlash();
        } else if ((state.charClass === 'warden' || state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan')) {
            if (state.mode === 'pve') {
                e.preventDefault();
                selectWeapon('Q', true);
            } else if (state.mode === 'hangar') {
                selectWeapon('Q', true);
            }
        }
    } else if (e.code === 'KeyE' && !wasDown) {
        // Spectre: E key always launches glaive (like a skill), regardless of current weapon
        if (state.charClass === 'spectre') {
            e.preventDefault();
            launchHoloGlaive();
        } else if (state.charClass === 'phantom') {
            e.preventDefault();
            if (state.mode !== 'pve') return;
            if (state.phantomEState === 'armed') {
                // LẦN NHẤN THỨ 2: blink đến vị trí dao
                state.pos.x = state.phantomEBladeX;
                state.pos.y = state.phantomEBladeY;
                state.invulnTimer = Math.max(state.invulnTimer, 0.45);
                state.shockwaves.push({ x: state.pos.x, y: state.pos.y, r: 12, maxR: 110, life: 0.32, maxLife: 0.32, color: state.colors.glow });
                damageEnemyInCircle(state.pos.x, state.pos.y, 110, 88, 190, 0.8);
                spawnDamageText(state.pos.x, state.pos.y, 'SHADOW BLINK!', state.colors.glow, 13);
                state.shakeIntensity = 8;
                state.activeBlinkDagger = null;
                state.phantomEState = 'idle';
                state.phantomETimer = 0;
                state.weaponCooldown = 0.85;
                showToast('PHANTOM E — BLINK!');
            } else {
                // LẦN NHẤN ĐẦU TIÊN: ném dao và chờ blink
                const m = getMuzzleWorldPos(-10, 46, state.pos.x, state.pos.y, state.angle);
                state.activeBlinkDagger = {
                    x: m.x, y: m.y,
                    vx: Math.cos(state.angle) * 400, vy: Math.sin(state.angle) * 400,
                    angle: state.angle, life: 4.5, color: state.colors.glow
                };
                state.phantomEBladeX = m.x;
                state.phantomEBladeY = m.y;
                state.phantomEState = 'armed';
                state.phantomETimer = 2.0;
                state.weaponCooldown = 0;
                state.shockwaves.push({ x: m.x, y: m.y, r: 6, maxR: 55, life: 0.25, maxLife: 0.25, color: state.colors.glow });
                spawnDamageText(m.x, m.y, 'BLADE ARMED', state.colors.glow, 11);
                showToast('PHANTOM E — BLADE ARMED');
            }
        } else {
            selectWeapon('E', true);
        }
    } else if (e.code === 'KeyZ' && !wasDown) {
        triggerSkill('Z');
    } else if (e.code === 'KeyX' && !wasDown) {
        triggerSkill('X');
    } else if (e.code === 'KeyC' && !wasDown) {
        triggerSkill('C');
    } else if (e.code === 'Digit1') {
        selectClass('spectre'); // chỉ đổi được ở Xưởng; selectClass tự chặn khi đang ở PvE
    } else if (e.code === 'Digit2') {
        selectClass('kensei');
    } else if (e.code === 'Digit3') {
        selectClass('warden');
    } else if (e.code === 'KeyR' && !wasDown) {
        if (state.mode !== 'hangar') return;
        state.presetIndex = (state.presetIndex + 1) % PRESET_KEYS.length;
        const nextKey = PRESET_KEYS[state.presetIndex];
        applyPreset(nextKey);
        showToast(`Ngụy trang: ${nextKey.toUpperCase()}`);
    }
});

window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
    if (e.code === 'Space') {
        stopPrimaryAction();
    }
});

// Click chọn vũ khí trên Stage Dock & Sidebar
document.querySelectorAll('.stage-wpn-btn, .sidebar-wpn-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slot = btn.dataset.weapon;
        // Spectre E weapon: click launches glaive like a skill
        if (state.charClass === 'spectre' && slot === 'E') {
            launchHoloGlaive();
        } else {
            selectWeapon(slot, false);
        }
    });
});

// Click trực tiếp vào thẻ kỹ năng Z / X / C trên Skill Dock
document.querySelectorAll('.skill-card').forEach(card => {
    card.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerSkill(card.dataset.skill);
    });
});

document.querySelectorAll('.class-btn').forEach(btn => {
    btn.addEventListener('click', () => selectClass(btn.dataset.class));
});

document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

// Nút chuyển đổi Hangar <-> PvE Wave Mode
document.getElementById('btn-stage-deploy').addEventListener('click', (e) => {
    e.stopPropagation();
    startPvEMode();
});
document.getElementById('btn-sidebar-deploy').addEventListener('click', startPvEMode);
document.getElementById('btn-exit-pve').addEventListener('click', (e) => {
    e.stopPropagation();
    exitPvEMode();
});
document.getElementById('btn-go-retry').addEventListener('click', (e) => {
    e.stopPropagation();
    startPvEMode();
});
document.getElementById('btn-go-hangar').addEventListener('click', (e) => {
    e.stopPropagation();
    exitPvEMode();
});