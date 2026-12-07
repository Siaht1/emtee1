/**
 * Cơ chế tấn công của 9 vũ khí (Base + Q + E) - ĐƠN GIẢN HÓA
 */

// --- VŨ KHÍ PHỤ TRỢ (mới: Phantom / Valkyrie / Titan) ---
function getMuzzleWorldPos(lateralOffset = 0, forwardDist = 48, fromX = state.pos.x, fromY = state.pos.y, fromAngle = state.angle) {
    const cos = Math.cos(fromAngle);
    const sin = Math.sin(fromAngle);
    return {
        x: fromX + cos * forwardDist - sin * lateralOffset,
        y: fromY + sin * forwardDist + cos * lateralOffset
    };
}

// Thời gian hồi vũ khí (giây) cho 3 lớp mới. spectre/kensei/warden giữ nguyên cách hồi riêng.
const WEAPON_COOLDOWN = {
    phantom:  { base: 0.55, Q: 5.0,  E: 4.0 },
    valkyrie: { base: 0.5,  Q: 8.0,  E: 3.0 },
    titan:    { base: 0.8,  Q: 6.0,  E: 5.0 }
};

// --- SPECTRE: DISRUPTION FIELD (Q) ---
// Toggle: 3s aura around player, enemies inside slowed 60% (robot interference), 18s cooldown
const DISRUPTION_DURATION = 7.0;
const DISRUPTION_RADIUS = 230;
const DISRUPTION_COOLDOWN = 12.0;
const DISRUPTION_SLOW = 0.4; // 60% slow = 40% speed

function activateDisruptionField() {
    if (state.disruptionFieldCooldown > 0 || state.disruptionFieldActive) return;
    
    state.disruptionFieldActive = true;
    state.disruptionFieldTimer = DISRUPTION_DURATION;
    state.disruptionFieldCooldown = DISRUPTION_COOLDOWN;
    state.shakeIntensity = 5;
    
    // Visual feedback
    state.sparks.push({
        type: 'ring', x: state.pos.x, y: state.pos.y,
        r: 10, maxR: DISRUPTION_RADIUS, life: 0.4, maxLife: 0.4, color: state.colors.glow
    });
}

function updateDisruptionField(dt) {
    // Cooldown
    if (state.disruptionFieldCooldown > 0) {
        state.disruptionFieldCooldown = Math.max(0, state.disruptionFieldCooldown - dt);
    }
    const qCard = document.getElementById('stage-wpn-Q');
    if (qCard) {
        if (state.disruptionFieldCooldown <= 0) qCard.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
        else qCard.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    }
    
    // Active field
    if (state.disruptionFieldActive) {
        state.disruptionFieldTimer = Math.max(0, state.disruptionFieldTimer - dt);
        
        // Apply slow to enemies in radius
        if (state.mode === 'pve') {
            for (const e of state.pve.enemies) {
                const dist = Math.hypot(e.x - state.pos.x, e.y - state.pos.y);
                if (dist <= DISRUPTION_RADIUS) {
                    e.slowed = DISRUPTION_SLOW;
                    e.slowTimer = dt * 2; // refresh slow
                }
            }
        }
        
        if (state.disruptionFieldTimer <= 0) {
            state.disruptionFieldActive = false;
        }
    }
}

// Legacy Twin Fang (removed) - keep heat update for compatibility
function updateSMGHeat(dt) {
    // Now handles disruption field cooldown
    updateDisruptionField(dt);
}

// --- SPECTRE: PHANTOM RICOCHET (E) ---
// Single high-skill disc: aim → throw → ricochets between enemies with escalating damage → returns
function launchHoloGlaive() {
    if (state.glaives.length > 0) return;
    
    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const shoulderOffsetX = -3;
    const shoulderOffsetY = -29;
    const worldOffsetX = shoulderOffsetX * cos - shoulderOffsetY * sin;
    const worldOffsetY = shoulderOffsetX * sin + shoulderOffsetY * cos;
    const shoulderWorldX = state.pos.x + worldOffsetX;
    const shoulderWorldY = state.pos.y + worldOffsetY;

    state.isAttacking = true;
    state.attackProgress = 0.01;
    state.shakeIntensity = 4;

    state.glaives.push({
        x: shoulderWorldX,
        y: shoulderWorldY,
        vx: cos * 1100,
        vy: sin * 1100,
        speed: 1100,
        bounces: 0,
        maxBounces: 4,
        returning: false,
        age: 0,
        spin: 0,
        hitIds: new Set(),
        damage: 45,
        damageMult: 1.0,
        targetX: shoulderWorldX,
        targetY: shoulderWorldY,
        phase: 'fly' // 'fly' | 'return'
    });

    // Ẩn đĩa trên vai
    const docked = charSvg.querySelector('#glaive-docked-shoulders');
    if (docked) docked.setAttribute('opacity', '0');
}

function updateGlaive(dt) {
    if (state.glaives.length === 0) return;

    for (let i = state.glaives.length - 1; i >= 0; i--) {
        const g = state.glaives[i];
        g.age += dt;
        g.spin += dt * 900;

        if (g.phase === 'fly') {
            g.x += g.vx * dt;
            g.y += g.vy * dt;

            // Wall bounce
            const boundX = stageMetrics.boundX;
            const boundY = stageMetrics.boundY;
            let wallBounced = false;
            if (Math.abs(g.x) > boundX) { g.x = Math.sign(g.x) * boundX; g.vx *= -0.7; wallBounced = true; }
            if (Math.abs(g.y) > boundY) { g.y = Math.sign(g.y) * boundY; g.vy *= -0.7; wallBounced = true; }

            // Hit enemies
            if (state.mode === 'pve' && state.pve.enemies.length > 0) {
                for (const e of state.pve.enemies) {
                    if (g.hitIds.has(e.id)) continue;
                    const dist = Math.hypot(e.x - g.x, e.y - g.y);
                    if (dist <= e.radius + 18) {
                        // HIT: damage + ricochet
                        damageEnemy(e, g.damage, g.x, g.y);
                        g.hitIds.add(e.id);
                        g.bounces++;
                        g.damageMult += 0.35; // +35% damage per bounce
                        g.damage = Math.round(45 * g.damageMult);
                        state.shakeIntensity = Math.max(state.shakeIntensity, 3);

                        // Find next target
                        let nextEnemy = null;
                        let nextDist = 9999;
                        for (const e2 of state.pve.enemies) {
                            if (g.hitIds.has(e2.id)) continue;
                            const d = Math.hypot(e2.x - g.x, e2.y - g.y);
                            if (d < nextDist && d <= 280) {
                                nextDist = d;
                                nextEnemy = e2;
                            }
                        }

                        if (nextEnemy && g.bounces < g.maxBounces) {
                            // Ricochet to next enemy
                            const angle = Math.atan2(nextEnemy.y - g.y, nextEnemy.x - g.x);
                            g.vx = Math.cos(angle) * g.speed * 1.05;
                            g.vy = Math.sin(angle) * g.speed * 1.05;
                            g.speed *= 1.08; // slight speed increase
                        } else {
                            // No more targets or max bounces → return
                            g.phase = 'return';
                        }
                        break;
                    }
                }
            }

            // Distance limit → return
            if (Math.hypot(g.x - state.pos.x, g.y - state.pos.y) > 700) {
                g.phase = 'return';
            }
            // Max lifetime → return (prevents orbiting forever)
            if (g.age > 2.5) {
                g.phase = 'return';
            }
        } else {
            // RETURN PHASE: fly back to shoulder (track current shoulder position)
            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            const shoulderOffsetX = -3;
            const shoulderOffsetY = -29;
            const worldOffsetX = shoulderOffsetX * cos - shoulderOffsetY * sin;
            const worldOffsetY = shoulderOffsetX * sin + shoulderOffsetY * cos;
            const currentTargetX = state.pos.x + worldOffsetX;
            const currentTargetY = state.pos.y + worldOffsetY;
            
            const dx = currentTargetX - g.x;
            const dy = currentTargetY - g.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 30) {
                state.glaives.splice(i, 1);
                continue;
            }
            const pullSpeed = 1400;
            g.vx = (dx / dist) * pullSpeed;
            g.vy = (dy / dist) * pullSpeed;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
        }
    }

    // Rebuild when all returned
    if (state.glaives.length === 0) {
        buildCharacterSVG();
    }
}

// --- KENSEI: TSUNAMI SLASH (Q) ---
// Hold Q -> character holds large sword -> 360 slash -> creates wave around character
// Wave damages and pushes enemies away, lasts 2 seconds, 8s cooldown
const TSUNAMI_SLASH_COOLDOWN = 8.0;
const TSUNAMI_WAVE_DURATION = 2.0;
const TSUNAMI_WAVE_RADIUS = 180;
const TSUNAMI_WAVE_DAMAGE = 85;
const TSUNAMI_PUSH_FORCE = 420;

let tsunamiSlashCooldown = 0;

function activateTsunamiSlash() {
    if (tsunamiSlashCooldown > 0) return;
    
    tsunamiSlashCooldown = TSUNAMI_SLASH_COOLDOWN;
    state.isAttacking = true;
    state.attackProgress = 0.01;
    state.shakeIntensity = 10.0;

    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);

    // Push player slightly back from recoil
    state.vel.x -= cos * 180;
    state.vel.y -= sin * 180;

    // Create the expanding wave that stays for 2 seconds
    state.projectiles.push({
        type: 'tsunami_wave',
        x: state.pos.x,
        y: state.pos.y,
        vx: 0, vy: 0,
        angle: state.angle,
        damage: TSUNAMI_WAVE_DAMAGE,
        pushForce: TSUNAMI_PUSH_FORCE,
        radius: 0,
        maxRadius: TSUNAMI_WAVE_RADIUS,
        hitIds: new Set(),
        life: TSUNAMI_WAVE_DURATION,
        maxLife: TSUNAMI_WAVE_DURATION,
        color: state.colors.glow
    });

    // Visual effects
    state.sparks.push({
        type: 'ring', x: state.pos.x, y: state.pos.y,
        r: 10, maxR: 120, life: 0.4, maxLife: 0.4, color: state.colors.glow
    });

    for (let i = 0; i < 20; i++) {
        const spread = state.angle + (Math.PI * 2 * i) / 20;
        const spd = 200 + Math.random() * 300;
        state.sparks.push({
            type: 'spark', x: state.pos.x + cos * 60, y: state.pos.y + sin * 60,
            vx: Math.cos(spread) * spd, vy: Math.sin(spread) * spd,
            life: 0.35 + Math.random() * 0.2, color: state.colors.glow
        });
    }
}

function updateTsunamiSlashCooldown(dt) {
    if (tsunamiSlashCooldown > 0) {
        tsunamiSlashCooldown = Math.max(0, tsunamiSlashCooldown - dt);
    }
    const qCard = document.getElementById('stage-wpn-Q');
    if (qCard) {
        if (tsunamiSlashCooldown <= 0) qCard.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
        else qCard.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    }
}

function getTsunamiSlashCooldown() {
    return tsunamiSlashCooldown;
}

// --- KENSEI: KUSARIGAMA (E) ---
function launchKusarigama() {
    if (state.harpoon) return;
    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const rightX = -sin;
    const rightY = cos;

    state.isAttacking = true;
    state.attackProgress = 0.01;
    state.shakeIntensity = 4.2;

    state.harpoon = {
        x: state.pos.x + cos * 44 - rightX * 18,
        y: state.pos.y + sin * 44 - rightY * 18,
        dirX: cos, dirY: sin, angle: state.angle,
        dist: 0, maxDist: 380,
        phase: 'out', hookedEnemy: null,
        color: state.colors.glow
    };

    const docked = charSvg.querySelector('#kusari-kunai-docked');
    if (docked) docked.setAttribute('opacity', '0');
}

function updateHarpoon(dt) {
    if (!state.harpoon) return;

    const h = state.harpoon;
    const cos = h.dirX, sin = h.dirY;

    if (h.phase === 'out') {
        const extendSpeed = 1100;
        h.x += cos * extendSpeed * dt;
        h.y += sin * extendSpeed * dt;
        h.dist += extendSpeed * dt;

        if (state.mode === 'pve') {
            for (const e of state.pve.enemies) {
                if (Math.hypot(e.x - h.x, e.y - h.y) <= e.radius + 10) {
                    h.phase = 'pull';
                    h.hookedEnemy = e;
                    state.shakeIntensity = 5;
                    break;
                }
            }
        }

        if (h.dist >= h.maxDist) h.phase = 'pull';

    } else if (h.phase === 'pull') {
        if (h.hookedEnemy && state.pve.enemies.includes(h.hookedEnemy)) {
            const e = h.hookedEnemy;
            const dx = state.pos.x - e.x, dy = state.pos.y - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0) {
                e.vx += (dx / dist) * 1400 * dt;
                e.vy += (dy / dist) * 1400 * dt;
            }
            if (dist < 45) {
                damageEnemy(e, 30, e.x, e.y);
                if (state.mode === 'pve') e.stunTimer = Math.max(e.stunTimer, 0.6);
                h.phase = 'return';
            }
        } else {
            h.phase = 'return';
        }

    } else { // return
        h.x += -cos * 1400 * dt;
        h.y += -sin * 1400 * dt;
        h.dist -= 1400 * dt;
        if (h.dist <= 0) {
            state.harpoon = null;
            const docked = charSvg.querySelector('#kusari-kunai-docked');
            if (docked) docked.setAttribute('opacity', '1');
        }
    }
}

// --- WARDEN: THERMITE FLAK (Q) ---
function fireThermiteFlak() {
    if (state.isAttacking) return;
    if (state.flakOverheated) return;
    state.isAttacking = true;
    state.attackProgress = 0.01;

    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const rightX = -sin;
    const rightY = cos;
    const muzzleX = state.pos.x + cos * 58 + rightX * 7;
    const muzzleY = state.pos.y + sin * 58 + rightY * 7;

    state.shakeIntensity = 8.5;
    state.vel.x -= cos * 230;
    state.vel.y -= sin * 230;

    state.flakHeat = Math.min(100, state.flakHeat + 16);
    if (state.flakHeat >= 100) {
        state.flakOverheated = true;
        state.flakOverheatTimer = 10.0;
    }
    const heatBonus = state.flakHeat / 100 * 0.4;

    const pellets = 6;
    const cone = 0.44;

    for (let i = 0; i < pellets; i++) {
        const frac = (i / (pellets - 1)) - 0.5;
        const pAngle = state.angle + frac * cone + (Math.random() - 0.5) * 0.06;
        const speed = 920 + Math.random() * 180;
        const life = 0.28 + Math.random() * 0.07;

        state.projectiles.push({
            type: 'flak_pellet',
            x: muzzleX, y: muzzleY,
            vx: Math.cos(pAngle) * speed, vy: Math.sin(pAngle) * speed,
            angle: pAngle, damage: 22, life: life, maxLife: life,
            color: state.colors.glow, heatBonus: heatBonus
        });
    }
    spawnShellCasing(cos, sin);
}

function updateFlakHeat(dt) {
    if (state.flakOverheated) {
        state.flakOverheatTimer = Math.max(0, state.flakOverheatTimer - dt);
        if (state.flakOverheatTimer <= 0) {
            state.flakOverheated = false;
            state.flakHeat = 0;
        }
        return;
    }
    if (state.flakHeat > 0) state.flakHeat = Math.max(0, state.flakHeat - dt * 12);
}

// --- WARDEN: HELIOS BEAM (E) ---
// Giữ E để tụ năng lượng (0→10s). 3 mốc cấp độ: 3s / 6s / 10s — càng lâu càng mạnh.
// Trong lúc giữ: thiêu đốt liên tục theo tia. Nhả E: xông tia xuyên + Lõi Mặt Trời.
let heliosBurnTick = 0;
let heliosPrevTier = 0;
let heliosMoteTick = 0;

// Mốc thời gian tụ lực: 3s → cấp 1, 6s → cấp 2, 10s → cấp 3 (tối đa)
function getHeliosTier(t) {
    if (t >= 10) return 3;
    if (t >= 6) return 2;
    if (t >= 3) return 1;
    return 0;
}

// Chỉ số theo cấp độ (cd = thời gian hồi sau khi bắn). Cấp 0 (<3s) không bắn.
function heliosTierStats(tier) {
    if (tier >= 3) return { dmg: 900, width: 34, lanceDmg: 100, lanceWidth: 42, ring: 320, shake: 26, crit: true, life: 0.65, cd: 16 };
    if (tier === 2) return { dmg: 380, width: 26, lanceDmg: 46, lanceWidth: 30, ring: 240, shake: 20, crit: true, life: 0.6, cd: 10 };
    if (tier === 1) return { dmg: 220, width: 20, lanceDmg: 28, lanceWidth: 24, ring: 180, shake: 15, crit: false, life: 0.55, cd: 5 };
    return { dmg: 0, width: 0, lanceDmg: 0, lanceWidth: 0, ring: 0, shake: 0, crit: false, life: 0, cd: 0 };
}

// Giảm thời gian hồi Helios Beam theo thời gian thực
function updateHeliosCooldown(dt) {
    if (state.heliosCooldown > 0) state.heliosCooldown = Math.max(0, state.heliosCooldown - dt);
}

function updateHeliosBeam(dt) {
    if (state.heliosChannelTime <= 0) return;

    state.heliosChannelTime = Math.min(10, state.heliosChannelTime + dt);
    state.heliosFocusCharge = Math.min(1, state.heliosChannelTime / 10);

    const tier = getHeliosTier(state.heliosChannelTime);

    // Phản hồi khi đạt cấp độ mới
    if (tier > heliosPrevTier) {
        heliosPrevTier = tier;
        state.shakeIntensity = Math.max(state.shakeIntensity, 4 + tier * 3);
        state.sparks.push({
            type: 'ring',
            x: state.pos.x + Math.cos(state.angle) * 52,
            y: state.pos.y + Math.sin(state.angle) * 52,
            r: 10, maxR: 60 + tier * 45, life: 0.35, maxLife: 0.35, color: state.colors.glow
        });

        // Cấp 3: XUNG KÍCH đẩy tất cả địch phía trước ra xa
        if (tier === 3 && state.mode === 'pve') {
            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            const ox = state.pos.x + cos * 52;
            const oy = state.pos.y + sin * 52;
            const range = 540;
            const halfWidth = 210;
            for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                const e = state.pve.enemies[ei];
                if (e.hp <= 0) continue;
                const dx = e.x - ox;
                const dy = e.y - oy;
                const along = dx * cos + dy * sin;
                const perp = Math.abs(dx * sin - dy * cos);
                if (along > 0 && along < range && perp < halfWidth + e.radius) {
                    const push = e.type === 'boss' ? 180 : 560;
                    e.vx += cos * push;
                    e.vy += sin * push;
                    state.sparks.push({
                        type: 'ring', x: e.x, y: e.y,
                        r: 6, maxR: 36, life: 0.26, maxLife: 0.26, color: state.colors.glow
                    });
                    state.sparks.push({
                        type: 'spark', x: e.x, y: e.y,
                        vx: cos * 260, vy: sin * 260, life: 0.25, color: state.colors.glow
                    });
                }
            }
            state.shakeIntensity = Math.max(state.shakeIntensity, 13);
            state.sparks.push({
                type: 'ring', x: ox, y: oy,
                r: 24, maxR: range, life: 0.42, maxLife: 0.42, color: state.colors.glow
            });
        }
    }

    state.shakeIntensity = Math.max(state.shakeIntensity, 1.5 + state.heliosFocusCharge * 4 + tier * 0.8);

    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const originX = state.pos.x + cos * 52;
    const originY = state.pos.y + sin * 52;

    // Hiệu ứng charge: tia ngắn nón trước mặt, dài & rộng dần theo focus + cấp
    const chargeLen = 240 + state.heliosFocusCharge * 260 + tier * 60;
    const chargeWidth = 4 + state.heliosFocusCharge * 5 + tier * 1.5;
    state.beams.push({
        x1: originX, y1: originY,
        x2: originX + cos * chargeLen,
        y2: originY + sin * chargeLen,
        angle: state.angle, width: chargeWidth,
        damage: 0, life: dt, color: state.colors.glow,
        focus: state.heliosFocusCharge,
        charge: true
    });

    // Thiêu đốt: chỉ gây 1 sát thương mỗi 1s
    heliosBurnTick -= dt;
    if (state.mode === 'pve' && heliosBurnTick <= 0) {
        heliosBurnTick = 1.0;
        const burnLen = 200 + state.heliosFocusCharge * 220;
        const burnWidth = chargeWidth;
        for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
            const e = state.pve.enemies[ei];
            if (e.hp <= 0) continue;
            const dx = e.x - originX;
            const dy = e.y - originY;
            const along = dx * cos + dy * sin;
            const perp = Math.abs(dx * sin - dy * cos);
            if (along > 0 && along < burnLen && perp <= e.radius + burnWidth) {
                damageEnemy(e, 1, state.colors.glow, false, originX, originY, 0);
                if (Math.random() < 0.5) {
                    state.sparks.push({
                        type: 'spark', x: e.x, y: e.y,
                        vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 150,
                        life: 0.2, color: state.colors.glow
                    });
                }
            }
        }
    }

    // Hạt năng lượng bị hút vào lõi ở đầu súng
    heliosMoteTick -= dt;
    if (heliosMoteTick <= 0) {
        heliosMoteTick = 0.03;
        const motes = 1 + tier;
        for (let m = 0; m < motes; m++) {
            const a = Math.random() * Math.PI * 2;
            const R = 55 + Math.random() * 95;
            const life = 0.22 + Math.random() * 0.16;
            const spd = R / life;
            state.sparks.push({
                type: 'helios_mote',
                x: originX + Math.cos(a) * R,
                y: originY + Math.sin(a) * R,
                vx: -Math.cos(a) * spd,
                vy: -Math.sin(a) * spd,
                life, maxLife: life,
                color: state.colors.glow,
                size: 1.4 + Math.random() * 1.8
            });
        }
    }

    if (Math.random() < 0.15) {
        const sa = state.angle + (Math.random() - 0.5) * 0.2;
        state.sparks.push({
            type: 'spark', x: originX + cos * (50 + Math.random() * 200),
            y: originY + sin * (50 + Math.random() * 200),
            vx: Math.cos(sa) * 120, vy: Math.sin(sa) * 120,
            life: 0.18, color: state.colors.glow
        });
    }
}

function fireHeliosBlast() {
    // Dưới 3s (cấp 0): không bắn gì, không tính cooldown
    if (getHeliosTier(state.heliosChannelTime) < 1) {
        state.heliosChannelTime = 0;
        state.heliosFocusCharge = 0;
        heliosBurnTick = 0;
        heliosPrevTier = 0;
        heliosMoteTick = 0;
        return;
    }

    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const originX = state.pos.x + cos * 52;
    const originY = state.pos.y + sin * 52;

    const boundX = stageMetrics.boundX;
    const boundY = stageMetrics.boundY;
    const maxLen = Math.hypot(boundX * 2, boundY * 2) + 200;

    const tier = getHeliosTier(state.heliosChannelTime);
    const stats = heliosTierStats(tier);

    state.shakeIntensity = Math.max(state.shakeIntensity, stats.shake);
    state.vel.x -= cos * (120 + tier * 40);
    state.vel.y -= sin * (120 + tier * 40);

    // Tia beam chính: cố định từ đầu súng, xuyên trọn đường, tồn tại ngắn rồi biến mất
    state.projectiles.push({
        type: 'helios_blast',
        x: originX, y: originY,
        vx: 0, vy: 0,
        angle: state.angle,
        damage: stats.dmg,
        isCrit: stats.crit,
        life: stats.life, maxLife: stats.life,
        color: state.colors.glow,
        pierce: true, hitIds: new Set(),
        width: stats.width,
        beamLen: maxLen
    });

    // Lõi Mặt Trời: trường plasma tồn tại 1.1s, thiêu đốt theo tick dọc đường beam
    state.projectiles.push({
        type: 'helios_lance',
        x: originX, y: originY,
        vx: 0, vy: 0,
        angle: state.angle,
        damage: stats.lanceDmg,
        life: 1.1, maxLife: 1.1,
        color: state.colors.glow,
        width: stats.lanceWidth,
        beamLen: maxLen,
        tick: 0, hitIds: new Set()
    });

    state.sparks.push({
        type: 'ring', x: originX, y: originY,
        r: 14, maxR: stats.ring,
        life: 0.45, maxLife: 0.45, color: state.colors.glow
    });
    state.sparks.push({
        type: 'ring', x: originX, y: originY,
        r: 8, maxR: stats.ring * 0.6,
        life: 0.3, maxLife: 0.3, color: '#ffffff'
    });

    state.heliosChannelTime = 0;
    state.heliosFocusCharge = 0;
    heliosBurnTick = 0;
    heliosPrevTier = 0;
    heliosMoteTick = 0;

    // Đặt thời gian hồi theo cấp độ vừa bắn
    state.heliosCooldown = stats.cd;
    state.heliosCooldownMax = stats.cd;
    state.heliosLastTier = tier;
}

// --- COMMON: SHELL CASING ---
function spawnShellCasing(cos, sin) {
    const rightX = -sin;
    const rightY = cos;
    state.casings.push({
        x: state.pos.x + cos * 22 + rightX * 10,
        y: state.pos.y + sin * 22 + rightY * 10,
        vx: rightX * (85 + Math.random() * 60) - cos * 35,
        vy: rightY * (85 + Math.random() * 60) - sin * 35,
        rot: Math.random() * 360, vRot: (Math.random() - 0.5) * 1000,
        life: 0.85
    });
}

function executeAttackFromOrigin(ox, oy, oAngle, isClone = false) {
    const cls = state.charClass;
    const slot = state.weaponSlot;

    // ================= PHANTOM =================
    if (cls === 'phantom') {
        if (slot === 'base') {
            const m = getMuzzleWorldPos(-10, 44, ox, oy, oAngle);
            state.projectiles.push({
                type: 'chrono_disc', x: m.x, y: m.y,
                vx: Math.cos(oAngle) * 240, vy: Math.sin(oAngle) * 240,
                angle: oAngle, spin: 0, dmg: 12,
                radius: 80, pierce: true, hitIds: new Set(),
                life: 1.85, color: state.colors.glow
            });
            if (!isClone) state.shakeIntensity = 1;
        } else if (slot === 'Q') {
            const dx = state.mouse.x - ox, dy = state.mouse.y - oy;
            const dist = Math.min(260, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            const tx = ox + Math.cos(ang) * dist, ty = oy + Math.sin(ang) * dist;

            // Tối đa 3 bẫy Gravity Trap đồng thời
            const traps = state.zones.filter(z => z.type === 'grav_trap');
            while (traps.length >= 3) {
                const oldest = traps.shift();
                const idx = state.zones.indexOf(oldest);
                if (idx !== -1) state.zones.splice(idx, 1);
            }

            state.zones.push({
                type: 'grav_trap', x: tx, y: ty, radius: 55, pullRadius: 220,
                armTimer: 0.35, triggered: false, detonateTimer: 0.45,
                life: 12.0, maxLife: 12.0, color: state.colors.glow
            });
            state.shockwaves.push({ x: tx, y: ty, r: 6, maxR: 32, life: 0.2, maxLife: 0.2, color: state.colors.glow });
            spawnDamageText(tx, ty, 'GRAVITY TRAP', state.colors.glow, 11);
        }
    // ================= VALKYRIE =================
    } else if (cls === 'valkyrie') {
        if (slot === 'base') {
            const m = getMuzzleWorldPos(14, 34, ox, oy, oAngle);
            const tipX = m.x + Math.cos(oAngle) * 165, tipY = m.y + Math.sin(oAngle) * 165;
            state.slashes.push({ type: 'whip', x1: m.x, y1: m.y, x2: tipX, y2: tipY, life: 0.2, maxLife: 0.2, color: state.colors.glow });
            const hits = damageEnemyOnSegment(m.x, m.y, tipX, tipY, 24, 46, 130);
            if (hits > 0 && state.mode === 'pve' && state.pve.hp < state.pve.maxHp) {
                const heal = Math.min(state.pve.maxHp - state.pve.hp, hits * 4);
                state.pve.hp += heal;
                spawnDamageText(state.pos.x, state.pos.y, `+${heal} HP`, '#34d399', 11);
            }
            state.shakeIntensity = 3.5;
        } else if (slot === 'Q') {
            const dx = state.mouse.x - ox, dy = state.mouse.y - oy;
            const dist = Math.min(220, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            const tx = ox + Math.cos(ang) * dist, ty = oy + Math.sin(ang) * dist;

            if (state.turrets.length >= 2) state.turrets.shift();
            state.turrets.push({ x: tx, y: ty, fireTimer: 0.25, life: 7.5, maxLife: 7.5, color: state.colors.glow });
            state.shockwaves.push({ x: tx, y: ty, r: 8, maxR: 38, life: 0.25, maxLife: 0.25, color: state.colors.glow });
            spawnDamageText(tx, ty, 'TURRET ONLINE', state.colors.glow, 11);
        } else {
            for (let i = 0; i < 4; i++) {
                const a = Math.random() * Math.PI * 2;
                const r = Math.random() * 68;
                state.zones.push({
                    type: 'starfall',
                    x: state.mouse.x + Math.cos(a) * r,
                    y: state.mouse.y + Math.sin(a) * r,
                    radius: 42, life: 0.25 + i * 0.08, maxLife: 0.25 + i * 0.08,
                    color: state.colors.glow
                });
            }
            state.shakeIntensity = 4.5;
        }
    // ================= TITAN =================
    } else if (cls === 'titan') {
        if (slot === 'base') {
            const m = getMuzzleWorldPos(0, 42, ox, oy, oAngle);
            const ex = m.x + Math.cos(oAngle) * 115, ey = m.y + Math.sin(oAngle) * 115;
            state.slashes.push({ type: 'seismic', x1: m.x, y1: m.y, x2: ex, y2: ey, life: 0.22, maxLife: 0.22, color: state.colors.glow });
            damageEnemyInCircle(m.x + Math.cos(oAngle) * 55, m.y + Math.sin(oAngle) * 55, 68, 62, 460, 0.35);
            state.shakeIntensity = 7;
        } else if (slot === 'Q') {
            state.zones.push({
                type: 'mortar_drop', x: state.mouse.x, y: state.mouse.y,
                radius: 75, life: 0.38, maxLife: 0.38, color: '#f97316'
            });
            state.shakeIntensity = 4;
        } else {
            const dx = state.mouse.x - ox, dy = state.mouse.y - oy;
            const dist = Math.min(290, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            state.zones.push({
                type: 'grav_saw',
                x: ox + Math.cos(ang) * dist,
                y: oy + Math.sin(ang) * dist,
                radius: 44, tickTimer: 0.15, life: 3.2, maxLife: 3.2,
                color: state.colors.glow
            });
            state.shakeIntensity = 4.5;
        }
    }
}

// --- START/STOP PRIMARY ACTION ---
function startPrimaryAction() {
    state.isPrimaryHeld = true;

    if (state.charClass === 'spectre') {
        if (state.weaponSlot === 'base') {
            if (state.isAttacking) return;
            state.isAttacking = true;
            state.attackProgress = 0.01;

            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            const wasCloaked = state.activeBuffs.cloakTimer > 0;
            if (wasCloaked) {
                state.activeBuffs.cloakTimer = 0;
                state.shakeIntensity = 7.0;
                state.sparks.push({
                    type: 'ring', x: state.pos.x + cos * 60, y: state.pos.y + sin * 60,
                    r: 6, maxR: 42, life: 0.26, maxLife: 0.26, color: state.colors.glow
                });
            } else {
                state.shakeIntensity = 4.5;
            }

            state.projectiles.push({
                type: wasCloaked ? 'empowered_sniper' : 'sniper_round',
                x: state.pos.x + cos * 60, y: state.pos.y + sin * 60,
                vx: cos * (wasCloaked ? 1750 : 1450), vy: sin * (wasCloaked ? 1750 : 1450),
                angle: state.angle, damage: wasCloaked ? 140 : 56,
                isCrit: wasCloaked, pierce: wasCloaked, hitIds: new Set(),
                life: 0.55, color: state.colors.glow
            });
            spawnShellCasing(cos, sin);
        } else if (state.weaponSlot === 'Q') {
            // Disruption Field: press Q to activate (handled in input handler)
            // No hold-to-fire behavior
        } else if (state.weaponSlot === 'E') {
            launchHoloGlaive();
        }
    } else if (state.charClass === 'kensei') {
        if (state.weaponSlot === 'base') {
            if (state.isAttacking) return;
            state.isAttacking = true;
            state.attackProgress = 0.01;

            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            state.shakeIntensity = 5.0;
            state.projectiles.push({
                type: 'crescent_slash', x: state.pos.x + cos * 45, y: state.pos.y + sin * 45,
                vx: cos * 220, vy: sin * 220, angle: state.angle,
                damage: 48, hitIds: new Set(), life: 0.25, maxLife: 0.25, color: state.colors.glow
            });
            if (state.mode === 'pve') {
                const slashX = state.pos.x + cos * 46, slashY = state.pos.y + sin * 46;
                for (let ep = state.pve.enemyProjectiles.length - 1; ep >= 0; ep--) {
                    const proj = state.pve.enemyProjectiles[ep];
                    if (Math.hypot(proj.x - slashX, proj.y - slashY) <= 52) {
                        state.pve.enemyProjectiles.splice(ep, 1);
                        state.sparks.push({ type: 'spark', x: proj.x, y: proj.y, vx: cos * 180, vy: sin * 180, life: 0.22, color: state.colors.glow });
                    }
                }
            }
            for (let i = 0; i < 8; i++) {
                const spread = state.angle + (Math.random() - 0.5) * 1.4;
                const spd = 140 + Math.random() * 220;
                state.sparks.push({ type: 'spark', x: state.pos.x + cos * 42, y: state.pos.y + sin * 42, vx: Math.cos(spread) * spd, vy: Math.sin(spread) * spd, life: 0.25 + Math.random() * 0.15, color: state.colors.glow });
            }
        } else if (state.weaponSlot === 'Q') {
            if (!state.isAttacking) {
                activateTsunamiSlash();
            }
        } else if (state.weaponSlot === 'E') {
            launchKusarigama();
        }
    } else if (state.charClass === 'warden') {
        if (state.weaponSlot === 'base') {
            if (state.isAttacking) return;
            state.isAttacking = true;
            state.attackProgress = 0.01;

            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            state.shakeIntensity = 6.0;
            state.projectiles.push({
                type: 'heavy_bolt', x: state.pos.x + cos * 58, y: state.pos.y + sin * 58,
                vx: cos * 1150, vy: sin * 1150, angle: state.angle,
                damage: 78, life: 0.65, color: state.colors.glow
            });
            state.vel.x -= cos * 85; state.vel.y -= sin * 85;
            spawnShellCasing(cos, sin);
        } else if (state.weaponSlot === 'Q') {
            fireThermiteFlak();
        } else if (state.weaponSlot === 'E') {
            if (state.heliosCooldown > 0) return;
            state.heliosChannelTime = Math.max(state.heliosChannelTime, 0.02);
            state.heliosFocusCharge = Math.max(state.heliosFocusCharge, 0.02);
            heliosBurnTick = 0;
            heliosPrevTier = 0;
            heliosMoteTick = 0;
        }
    } else if (state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan') {
        if (state.weaponCooldown > 0) return;
        const cls = state.charClass;
        const slot = state.weaponSlot;
        state.weaponCooldown = WEAPON_COOLDOWN[cls][slot];

        executeAttackFromOrigin(state.pos.x, state.pos.y, state.angle, false);

        // Phân thân gương của Phantom nhại đòn đánh (chỉ Base)
        if (cls === 'phantom' && state.mirrorTimer > 0 && slot === 'base') {
            for (const side of [-1, 1]) {
                const perp = state.angle + (Math.PI / 2) * side;
                const cx = state.pos.x + Math.cos(perp) * 65;
                const cy = state.pos.y + Math.sin(perp) * 65;
                const cAng = Math.atan2(state.mouse.y - cy, state.mouse.x - cx);
                executeAttackFromOrigin(cx, cy, cAng, true);
            }
        }
    }
}

function stopPrimaryAction() {
    state.isPrimaryHeld = false;

    if (state.charClass === 'warden' && state.weaponSlot === 'E') {
        fireHeliosBlast();
    } else {
        state.heliosChannelTime = 0;
        state.heliosFocusCharge = 0;
    }
}