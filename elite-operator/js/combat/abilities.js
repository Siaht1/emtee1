/**
 * Kỹ năng Z/X/C và Dash
 */

function triggerSkill(slot) {
    if (state.charClass === 'warden' && slot === 'Z' && state.activeBuffs.aegisTimer > 0) return;
    const skillDef = CLASS_SKILLS[state.charClass]?.[slot];
    if (!skillDef) return;
    
    // Kensei X uses charge system, not cooldown
    if (state.charClass === 'kensei' && slot === 'X') {
        // Handled in the kensei section below
    } else if (state.skillCooldowns[slot] > 0) {
        return;
    }

    // Only set cooldown for non-charge skills
    if (!(state.charClass === 'kensei' && slot === 'X') && !(state.charClass === 'warden' && slot === 'Z')) {
        state.skillCooldowns[slot] = skillDef.cd;
    }

    const cos = Math.cos(state.angle);
    const sin = Math.sin(state.angle);
    const glowColor = state.colors.glow;

    // SPECTRE SKILLS
    if (state.charClass === 'spectre') {
        if (slot === 'Z') {
            state.activeBuffs.cloakTimer = skillDef.duration;
            state.shakeIntensity = 2.5;
            state.sparks.push({
                type: 'ring', x: state.pos.x, y: state.pos.y,
                r: 10, maxR: 55, life: 0.3, maxLife: 0.3, color: glowColor
            });
            for (let i = 0; i < 12; i++) {
                const a = (Math.PI * 2 * i) / 12;
                state.sparks.push({
                    type: 'spark', x: state.pos.x, y: state.pos.y,
                    vx: Math.cos(a) * 140, vy: Math.sin(a) * 140,
                    life: 0.35, color: glowColor
                });
            }
            showToast('SPECTRE [Z]: Cloak Protocol kích hoạt!');
        } else if (slot === 'X') {
            state.shakeIntensity = 8.5;
            state.vel.x -= cos * 140;
            state.vel.y -= sin * 140;
            const startX = state.pos.x + cos * 62;
            const startY = state.pos.y + sin * 62;
            const endX = state.pos.x + cos * 1400;
            const endY = state.pos.y + sin * 1400;
            state.beams.push({
                x1: startX, y1: startY, x2: endX, y2: endY,
                angle: state.angle, life: 0.42, maxLife: 0.42, color: glowColor
            });
            // Sát thương xuyên toàn bộ mục tiêu trên đường tia Railgun
            if (state.mode === 'pve') {
                for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
                    const e = state.pve.enemies[i];
                    if (distToSegment(e.x, e.y, startX, startY, endX, endY) <= e.radius + 14) {
                        damageEnemy(e, 145, glowColor, true, startX, startY, 260);
                    }
                }
            }
            for (let step = 1; step <= 4; step++) {
                state.sparks.push({
                    type: 'ring',
                    x: state.pos.x + cos * (60 + step * 75),
                    y: state.pos.y + sin * (60 + step * 75),
                    r: 4, maxR: 26, life: 0.28, maxLife: 0.28, color: glowColor
                });
            }
        } else if (slot === 'C') {
            const distToMouse = Math.min(340, Math.max(80, Math.hypot(state.mouse.x - state.pos.x, state.mouse.y - state.pos.y)));
            const travelTime = distToMouse / 680;
            state.projectiles.push({
                type: 'emp_orb',
                x: state.pos.x + cos * 45,
                y: state.pos.y + sin * 45,
                vx: cos * 680,
                vy: sin * 680,
                angle: state.angle,
                life: travelTime,
                maxLife: travelTime,
                color: glowColor
            });
        }
    }
    // KENSEI SKILLS
    else if (state.charClass === 'kensei') {
        if (slot === 'Z') {
            if (stageMetrics.width < 10 || stageMetrics.height < 10) return;
            const limitX = stageMetrics.boundX;
            const limitY = stageMetrics.boundY;

            const startX = state.pos.x;
            const startY = state.pos.y;
            const rawDist = Math.hypot(state.mouse.x - startX, state.mouse.y - startY);
            const blinkDist = Math.min(320, rawDist);

            const endX = Math.max(-limitX, Math.min(limitX, startX + cos * blinkDist));
            const endY = Math.max(-limitY, Math.min(limitY, startY + sin * blinkDist));

            for (let i = 0; i < 5; i++) {
                const t = i / 5;
                state.afterimages.push({
                    x: startX + (endX - startX) * t,
                    y: startY + (endY - startY) * t,
                    angleDeg: (state.angle * 180) / Math.PI,
                    life: 0.34, maxLife: 0.34, color: glowColor
                });
            }

            // Gây sát thương chém xuyên mọi bot trên đường lướt Iai Blink
            if (state.mode === 'pve') {
                for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
                    const e = state.pve.enemies[i];
                    if (distToSegment(e.x, e.y, startX, startY, endX, endY) <= e.radius + 32) {
                        damageEnemy(e, 95, glowColor, true, startX, startY, 180);
                    }
                }
            }

            state.pos.x = endX;
            state.pos.y = endY;
            state.vel.x = cos * 160;
            state.vel.y = sin * 160;
            state.shakeIntensity = 6.5;

            state.projectiles.push({
                type: 'cross_slash',
                x: endX + cos * 24, y: endY + sin * 24,
                vx: 0, vy: 0, angle: state.angle,
                life: 0.3, maxLife: 0.3, color: glowColor
            });
            for (let i = 0; i < 14; i++) {
                const a = (Math.PI * 2 * i) / 14;
                state.sparks.push({
                    type: 'spark', x: endX, y: endY,
                    vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
                    life: 0.28, color: glowColor
                });
            }
        } else if (slot === 'X') {
            // Crescent Wave: 3 charges, recharges over time
            if (state.crescentCharges <= 0) return;
            state.crescentCharges--;
            
            // Start/continue recharge timer
            if (state.crescentCharges < state.maxCrescentCharges) {
                state.crescentRechargeTimer = CLASS_SKILLS.kensei.X.cd;
            }
            
            state.spinSlashTimer = 0.26;
            state.shakeIntensity = 7.0;
            
            // Calculate map bounds for full-map travel
            const boundX = stageMetrics.boundX;
            const boundY = stageMetrics.boundY;
            const mapDiagonal = Math.hypot(boundX * 2, boundY * 2);
            
            state.projectiles.push({
                type: 'mega_crescent',
                x: state.pos.x + cos * 48,
                y: state.pos.y + sin * 48,
                vx: cos * 800,
                vy: sin * 800,
                angle: state.angle,
                damage: 115,
                hitIds: new Set(),
                life: mapDiagonal / 800, // Travel time to cross entire map
                maxLife: mapDiagonal / 800,
                color: glowColor
            });
            
            // Visual: charge indicator sparks
            for (let i = 0; i < 8; i++) {
                const a = (Math.PI * 2 * i) / 8;
                state.sparks.push({
                    type: 'spark', x: state.pos.x, y: state.pos.y,
                    vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
                    life: 0.25, color: glowColor
                });
            }
        } else if (slot === 'C') {
            state.activeBuffs.tempestTimer = skillDef.duration;
            state.shakeIntensity = 5.0;
            state.sparks.push({
                type: 'ring', x: state.pos.x, y: state.pos.y,
                r: 14, maxR: 80, life: 0.4, maxLife: 0.4, color: glowColor
            });
            // Speed burst particles
            for (let i = 0; i < 12; i++) {
                const a = (Math.PI * 2 * i) / 12;
                state.sparks.push({
                    type: 'spark', x: state.pos.x, y: state.pos.y,
                    vx: Math.cos(a) * 180, vy: Math.sin(a) * 180,
                    life: 0.3, color: glowColor
                });
            }
            showToast('KENSEI [C]: Blade Tempest! Giảm 40% dmg, tăng 50% tốc độ!');
        }
    }
    // WARDEN SKILLS
    else if (state.charClass === 'warden') {
        if (slot === 'Z') {
            state.activeBuffs.aegisTimer = skillDef.duration;
            state.shakeIntensity = 3.5;
            state.sparks.push({
                type: 'ring', x: state.pos.x + cos * 38, y: state.pos.y + sin * 38,
                r: 8, maxR: 48, life: 0.28, maxLife: 0.28, color: glowColor
            });
            showToast('WARDEN [Z]: Aegis Bastion triển khai!');
        } else if (slot === 'X') {
            state.shakeIntensity = 7.0;
            const count = 8;
            const targets = (state.mode === 'pve')
                ? [...state.pve.enemies].sort((a, b) => Math.hypot(a.x - state.pos.x, a.y - state.pos.y) - Math.hypot(b.x - state.pos.x, b.y - state.pos.y))
                : [];
            for (let i = 0; i < count; i++) {
                const sideOffset = (i < 4 ? -22 : 22);
            const perpX = -sin * sideOffset;
            const perpY = cos * sideOffset;
            const mAngle = state.angle + (i % 4 - 1.5) * 0.18;
            const speed = 520 + (i % 4) * 40;
            const life = 2.2 + Math.random() * 0.3;
            state.projectiles.push({
                type: 'micro_missile',
                x: state.pos.x + cos * 12 + perpX,
                y: state.pos.y + sin * 12 + perpY,
                    vx: Math.cos(mAngle) * speed,
                    vy: Math.sin(mAngle) * speed,
                angle: mAngle,
                turnRate: 5.5,
                speedAdd: 0,
                acquireRange: 750,
                damage: 70,
                targetId: targets.length ? targets[i % targets.length].id : null,
                    life: life,
                    maxLife: life,
                    color: glowColor
                });
            }
        } else if (slot === 'C') {
            state.activeBuffs.slamTimer = 0.32;
            const lungeSpd = 720;
            state.vel.x = cos * lungeSpd;
            state.vel.y = sin * lungeSpd;
            state.shakeIntensity = 10.0;

            // Lưu vị trí dừng sau lunge, xung kích sẽ tạo khi slamTimer hết
            state.slamTargetX = state.pos.x + cos * lungeSpd * state.activeBuffs.slamTimer;
            state.slamTargetY = state.pos.y + sin * lungeSpd * state.activeBuffs.slamTimer;
            state.slamPending = true;
        }
    }
    // PHANTOM SKILLS
    else if (state.charClass === 'phantom') {
        if (slot === 'Z') {
            const snap = state.history.length > 0 ? state.history[0] : { x: state.pos.x, y: state.pos.y, hp: state.pve.hp };
            state.shockwaves.push({ x: state.pos.x, y: state.pos.y, r: 12, maxR: 70, life: 0.3, maxLife: 0.3, color: state.colors.glow });
            state.pos.x = snap.x;
            state.pos.y = snap.y;
            state.invulnTimer = Math.max(state.invulnTimer, 0.7);
            const restored = Math.max(0, snap.hp - state.pve.hp);
            state.pve.hp = Math.min(state.pve.maxHp, state.pve.hp + restored);
            state.shockwaves.push({ x: state.pos.x, y: state.pos.y, r: 12, maxR: 85, life: 0.35, maxLife: 0.35, color: '#34d399' });
            spawnDamageText(state.pos.x, state.pos.y, restored > 0 ? `REWIND +${restored} HP!` : 'TIME REWIND!', '#34d399', 14);
            state.shakeIntensity = 6;
        } else if (slot === 'X') {
            state.mirrorTimer = 5.0;
            spawnDamageText(state.pos.x, state.pos.y, 'MIRROR CLONES (5s)', state.colors.glow, 13);
        } else if (slot === 'C') {
            state.zones.push({
                type: 'stasis', x: state.mouse.x, y: state.mouse.y,
                radius: 155, storedDmg: 65, life: 3.0, maxLife: 3.0, color: state.colors.glow
            });
            state.shakeIntensity = 7;
        }
    }
    // VALKYRIE SKILLS
    else if (state.charClass === 'valkyrie') {
        if (slot === 'Z') {
            state.flightTimer = 2.5;
            state.flightBombTimer = 0.2;
            state.invulnTimer = Math.max(state.invulnTimer, 2.5);
            state.shockwaves.push({ x: state.pos.x, y: state.pos.y, r: 14, maxR: 110, life: 0.35, maxLife: 0.35, color: state.colors.glow });
            spawnDamageText(state.pos.x, state.pos.y, 'VALKYRIE ASCEND!', state.colors.glow, 14);
        } else if (slot === 'X') {
            state.tetherTimer = 4.5;
            state.tetherTarget = null;
            spawnDamageText(state.pos.x, state.pos.y, 'AETHER TETHER!', state.colors.glow, 13);
        } else if (slot === 'C') {
            state.orbitalBeamTimer = 3.5;
            state.orbitalBeamPos = { x: state.mouse.x, y: state.mouse.y };
            state.shakeIntensity = 9;
            spawnDamageText(state.mouse.x, state.mouse.y, "HEAVEN'S WRATH!", '#facc15', 14);
        }
    }
    // TITAN SKILLS
    else if (state.charClass === 'titan') {
        if (slot === 'Z') {
            state.chargeTimer = 0.55;
            state.chargeAngle = state.angle;
            state.invulnTimer = Math.max(state.invulnTimer, 0.7);
            state.shakeIntensity = 8;
            spawnDamageText(state.pos.x, state.pos.y, 'JUGGERNAUT!', '#f97316', 14);
        } else if (slot === 'X') {
            const fDist = 75, sDist = 70;
            const cos = Math.cos(state.angle), sin = Math.sin(state.angle);
            const pCos = -sin, pSin = cos;
            const fx = state.pos.x + cos * fDist, fy = state.pos.y + sin * fDist;
            const flx = fx + pCos * sDist, fly = fy + pSin * sDist;
            const frx = fx - pCos * sDist, fry = fy - pSin * sDist;

            state.walls.push(
                { x1: flx, y1: fly, x2: frx, y2: fry, life: 6.5 },
                { x1: flx, y1: fly, x2: flx - cos * 95, y2: fly - sin * 95, life: 6.5 },
                { x1: frx, y1: fry, x2: frx - cos * 95, y2: fry - sin * 95, life: 6.5 }
            );
            state.shakeIntensity = 10;
            spawnDamageText(state.pos.x, state.pos.y, 'TECTONIC FORTRESS!', '#f97316', 13);
        } else if (slot === 'C') {
            state.supernovaTimer = 2.5;
            state.supernovaCharge = 140;
            state.invulnTimer = Math.max(state.invulnTimer, 2.7);
            spawnDamageText(state.pos.x, state.pos.y, 'CHARGING SUPERNOVA...', '#ef4444', 14);
        }
    }
}

function triggerDash() {
    if (state.mode === 'gameover' || state.dashCooldown > 0 || state.dashTimer > 0) return;
    const isNewClass = state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan';

    if (isNewClass) {
        state.dashTimer = 0.18;
        state.dashCooldown = 1.15;
        state.invulnTimer = Math.max(state.invulnTimer, 0.25);
        state.shockwaves.push({
            x: state.pos.x, y: state.pos.y,
            r: 10, maxR: 58, life: 0.24, maxLife: 0.24,
            color: state.colors.glow
        });
    } else {
        state.dashTimer = 0.16;
        state.dashCooldown = 0.85;
        state.shakeIntensity = 3.5;
        state.sparks.push({
            type: 'ring',
            x: state.pos.x,
            y: state.pos.y,
            r: 12,
            maxR: 48,
            life: 0.25,
            maxLife: 0.25,
            color: state.colors.glow
        });
    }

    let dirX = 0;
    let dirY = 0;
    if (state.keys['KeyW'] || state.keys['ArrowUp']) dirY -= 1;
    if (state.keys['KeyS'] || state.keys['ArrowDown']) dirY += 1;
    if (state.keys['KeyA'] || state.keys['ArrowLeft']) dirX -= 1;
    if (state.keys['KeyD'] || state.keys['ArrowRight']) dirX += 1;

    if (dirX === 0 && dirY === 0) {
        dirX = Math.cos(state.angle);
        dirY = Math.sin(state.angle);
    } else {
        const len = Math.hypot(dirX, dirY);
        dirX /= len;
        dirY /= len;
    }

    const dashSpeed = isNewClass ? 920 : (state.charClass === 'warden' ? (state.activeBuffs.aegisTimer > 0 ? 680 : 700) : 920);
    state.vel.x = dirX * dashSpeed;
    state.vel.y = dirY * dashSpeed;

    if (isNewClass) state.shakeIntensity = Math.max(state.shakeIntensity, 3.5);
}
