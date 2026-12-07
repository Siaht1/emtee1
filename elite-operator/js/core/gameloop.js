/**
 * Vòng lặp chính 60fps
 */

// Vòng lặp chính 60fps
let lastTimestamp = performance.now();
let afterimageSpawnTimer = 0;
let heliosSparkTimer = 0;

function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    state.time += dt;

    if (state.mode === 'gameover') {
        requestAnimationFrame(gameLoop);
        return;
    }

    // Cập nhật metrics nếu cần (fallback cho resize chưa kịp fire)
    if (stageMetrics.width < 10) updateStageMetrics();
    if (stageMetrics.width < 10 || stageMetrics.height < 10) {
        requestAnimationFrame(gameLoop);
        return;
    }
    const centerX = stageMetrics.centerX;
    const centerY = stageMetrics.centerY;
    const boundX = stageMetrics.boundX;
    const boundY = stageMetrics.boundY;

    // Rung chấn màn hình
    if (state.shakeIntensity > 0.1) {
        const sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
        const sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
        cameraShakeGroup.setAttribute('transform', `translate(${sx}, ${sy})`);
        state.shakeIntensity *= Math.pow(0.04, dt);
    } else {
        cameraShakeGroup.removeAttribute('transform');
    }

    // Cập nhật hồi chiêu vũ khí & kỹ năng
    if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    if (state.smgCooldown > 0) state.smgCooldown = Math.max(0, state.smgCooldown - dt);
    if (state.smgFlashLeft > 0) state.smgFlashLeft = Math.max(0, state.smgFlashLeft - dt);
    if (state.smgFlashRight > 0) state.smgFlashRight = Math.max(0, state.smgFlashRight - dt);
    if (state.weaponCooldown > 0) state.weaponCooldown = Math.max(0, state.weaponCooldown - dt);

    // Weapon-specific passive updates
    updateSMGHeat(dt);
    updateFlakHeat(dt);
    updateHeliosCooldown(dt);
    updateTsunamiSlashCooldown(dt);

    // Xử lý cơ chế giữ nút tấn công (Hold-to-Fire / Hold-to-Charge / Hold-to-Channel)
    if (state.isPrimaryHeld) {
        if (state.charClass === 'spectre' && state.weaponSlot === 'Q') {
            // Disruption Field: press Q to activate (handled in input handler)
        } else if (state.charClass === 'kensei' && state.weaponSlot === 'Q') {
            // Tsunami Slash: press Q to activate (handled in input handler)
        } else if (state.charClass === 'kensei' && state.weaponSlot === 'E' && state.harpoon) {
            updateHarpoon(dt);
        } else if (state.charClass === 'warden' && state.weaponSlot === 'E') {
            updateHeliosBeam(dt);
        } else if (state.charClass === 'spectre' && state.glaives.length > 0) {
            updateGlaive(dt);
        }
    } else {
        // Update projectiles even when not holding (glaive return, harpoon pull)
        if (state.charClass === 'spectre' && state.glaives.length > 0) {
            updateGlaive(dt);
        }
        if (state.charClass === 'kensei' && state.weaponSlot === 'E' && state.harpoon) {
            updateHarpoon(dt);
        }
    }

    const classSkillDefs = CLASS_SKILLS[state.charClass];
    ['Z', 'X', 'C'].forEach(slot => {
        if (state.skillCooldowns[slot] > 0) {
            state.skillCooldowns[slot] = Math.max(0, state.skillCooldowns[slot] - dt);
        }
        const cd = state.skillCooldowns[slot];
        const maxCd = classSkillDefs[slot].cd;
        const overlay = document.getElementById(`skill-cd-overlay-${slot}`);
        const statusEl = document.getElementById(`skill-status-${slot}`);
        const activeBar = document.getElementById(`skill-active-bar-${slot}`);

        let isBuffActive = false;
        if (state.charClass === 'spectre' && slot === 'Z' && state.activeBuffs.cloakTimer > 0) isBuffActive = true;
        if (state.charClass === 'kensei' && slot === 'C' && state.activeBuffs.tempestTimer > 0) isBuffActive = true;
        if (state.charClass === 'warden' && slot === 'Z' && state.activeBuffs.aegisTimer > 0) isBuffActive = true;

        if (activeBar) {
            activeBar.style.opacity = isBuffActive ? '1' : '0';
            activeBar.style.backgroundColor = state.colors.glow;
        }

        // Kensei X: Crescent Wave uses charge system, not cooldown
        if (state.charClass === 'kensei' && slot === 'X') {
            if (state.crescentCharges > 0) {
                if (overlay) overlay.style.height = '0%';
                if (statusEl) {
                    statusEl.textContent = `${state.crescentCharges}/${state.maxCrescentCharges}`;
                    statusEl.className = 'text-[10px] font-mono font-bold text-emerald-400';
                }
                const card = document.getElementById(`skill-card-${slot}`);
                if (card) card.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
            } else if (state.crescentRechargeTimer > 0) {
                const pct = (state.crescentRechargeTimer / maxCd) * 100;
                if (overlay) overlay.style.height = `${pct}%`;
                if (statusEl) {
                    statusEl.textContent = `${state.crescentRechargeTimer.toFixed(1)}s`;
                    statusEl.className = 'text-[10px] font-mono font-bold text-amber-400';
                }
                const card = document.getElementById(`skill-card-${slot}`);
                if (card) card.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
            }
        } else if (cd > 0) {
            const pct = (cd / maxCd) * 100;
            if (overlay) overlay.style.height = `${pct}%`;
            if (statusEl) {
                statusEl.textContent = isBuffActive ? 'ACTIVE' : `${cd.toFixed(1)}s`;
                statusEl.className = isBuffActive
                    ? 'text-[10px] font-mono font-bold text-sky-300'
                    : 'text-[10px] font-mono font-bold text-amber-400';
            }
            const card = document.getElementById(`skill-card-${slot}`);
            if (card) card.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
        } else {
            if (overlay) overlay.style.height = '0%';
            if (statusEl) {
                statusEl.textContent = '';
                statusEl.className = 'text-[10px] font-mono font-bold text-emerald-400';
            }
            const card = document.getElementById(`skill-card-${slot}`);
            if (card) card.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
        }
    });

    // Cập nhật thời gian Buff
    if (state.activeBuffs.cloakTimer > 0) state.activeBuffs.cloakTimer = Math.max(0, state.activeBuffs.cloakTimer - dt);
    if (state.activeBuffs.tempestTimer > 0) state.activeBuffs.tempestTimer = Math.max(0, state.activeBuffs.tempestTimer - dt);
    if (state.activeBuffs.aegisTimer > 0) {
        const prev = state.activeBuffs.aegisTimer;
        state.activeBuffs.aegisTimer = Math.max(0, state.activeBuffs.aegisTimer - dt);
        if (prev > 0 && state.activeBuffs.aegisTimer === 0 && state.charClass === 'warden') {
            state.skillCooldowns.Z = CLASS_SKILLS?.warden?.Z?.cd ?? 7.0;
        }
    }
    if (state.activeBuffs.slamTimer > 0) {
        const prevSlam = state.activeBuffs.slamTimer;
        state.activeBuffs.slamTimer = Math.max(0, state.activeBuffs.slamTimer - dt);
        if (prevSlam > 0 && state.activeBuffs.slamTimer === 0 && state.charClass === 'warden' && state.slamPending) {
            state.slamPending = false;
            const slamX = state.slamTargetX;
            const slamY = state.slamTargetY;
            const glowColor = state.colors.glow;

            // Sát thương địa chấn diện rộng + làm choáng 3s tại vị trí dừng
            if (state.mode === 'pve') {
                for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
                    const e = state.pve.enemies[i];
                    if (Math.hypot(e.x - slamX, e.y - slamY) <= 150 + e.radius) {
                        e.stunTimer = Math.max(e.stunTimer, 3.0);
                        damageEnemy(e, 120, glowColor, true, slamX, slamY, 340);
                    }
                }
            }

            for (let rIdx = 0; rIdx < 3; rIdx++) {
                state.sparks.push({
                    type: 'ring',
                    x: slamX, y: slamY,
                    r: 10 + rIdx * 12,
                    maxR: 105 + rIdx * 32,
                    life: 0.36 + rIdx * 0.08,
                    maxLife: 0.36 + rIdx * 0.08,
                    color: glowColor
                });
            }

            const crackPaths = [];
            for (let c = 0; c < 7; c++) {
                const ca = (Math.PI * 2 * c) / 7 + (Math.random() - 0.5) * 0.35;
                const len1 = 26 + Math.random() * 18;
                const len2 = len1 + 22 + Math.random() * 20;
                const bend = ca + (Math.random() - 0.5) * 0.5;
                crackPaths.push({
                    x1: Math.cos(ca) * 10, y1: Math.sin(ca) * 10,
                    x2: Math.cos(ca) * len1, y2: Math.sin(ca) * len1,
                    x3: Math.cos(bend) * len2, y3: Math.sin(bend) * len2
                });
            }
            state.fissures.push({
                x: slamX, y: slamY,
                cracks: crackPaths,
                life: 2.5, maxLife: 2.5,
                color: glowColor
            });
        }
    }

    // Kensei X: Crescent Wave charge recharge
    if (state.charClass === 'kensei' && state.crescentCharges < state.maxCrescentCharges) {
        if (state.crescentRechargeTimer > 0) {
            state.crescentRechargeTimer = Math.max(0, state.crescentRechargeTimer - dt);
            if (state.crescentRechargeTimer <= 0) {
                state.crescentCharges = Math.min(state.maxCrescentCharges, state.crescentCharges + 1);
                if (state.crescentCharges < state.maxCrescentCharges) {
                    state.crescentRechargeTimer = CLASS_SKILLS.kensei.X.cd;
                }
            }
        } else {
            state.crescentRechargeTimer = CLASS_SKILLS.kensei.X.cd;
        }
    }

    // --- PHANTOM / VALKYRIE / TITAN: timers, history, zones, effects ---
    const isNewClass = state.charClass === 'phantom' || state.charClass === 'valkyrie' || state.charClass === 'titan';

    // Lịch sử vị trí/HP cho Phantom Time Rewind (mỗi frame, giữ cửa sổ ~2.5s)
    if (isNewClass) {
        state.history.push({ x: state.pos.x, y: state.pos.y, hp: state.pve.hp });
        if (state.history.length > 150) state.history.shift();
    }

    // Hồi chiêu vũ khí & giảm các timer kỹ năng mới
    if (state.mirrorTimer > 0) state.mirrorTimer = Math.max(0, state.mirrorTimer - dt);
    if (state.flightTimer > 0) state.flightTimer = Math.max(0, state.flightTimer - dt);
    if (state.flightBombTimer > 0) state.flightBombTimer = Math.max(0, state.flightBombTimer - dt);
    if (state.tetherTimer > 0) state.tetherTimer = Math.max(0, state.tetherTimer - dt);
    if (state.orbitalBeamTimer > 0) state.orbitalBeamTimer = Math.max(0, state.orbitalBeamTimer - dt);
    if (state.chargeTimer > 0) state.chargeTimer = Math.max(0, state.chargeTimer - dt);
    if (state.supernovaTimer > 0) state.supernovaTimer = Math.max(0, state.supernovaTimer - dt);
    if (state.supernovaCharge > 0) state.supernovaCharge = Math.max(0, state.supernovaCharge - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);

    // Vùng hiệu ứng (zones): stasis, grav_trap, starfall, mortar_drop, grav_saw
    for (let i = state.zones.length - 1; i >= 0; i--) {
        const z = state.zones[i];
        z.life = Math.max(0, z.life - dt);
        if (z.life <= 0) {
            // Stasis Field hết hạn: phát nổ dồn lại tất cả sát thương đã hút
            if (z.type === 'stasis' && state.mode === 'pve' && z.storedDmg > 0) {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (e.hp <= 0) continue;
                    if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
                        damageEnemy(e, z.storedDmg, '#c084fc', true, z.x, z.y, 260);
                    }
                }
                spawnDamageText(z.x, z.y, `STASIS BURST +${Math.round(z.storedDmg)}`, '#c084fc', 13);
                state.shakeIntensity = Math.max(state.shakeIntensity, 7);
            }
            state.zones.splice(i, 1);
            continue;
        }

        if (state.mode !== 'pve') continue;

        if (z.type === 'grav_trap') {
            z.armTimer = Math.max(0, (z.armTimer || 0) - dt);
            if (z.armTimer <= 0 && !z.triggered) {
                z.triggered = true;
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    const d = Math.hypot(e.x - z.x, e.y - z.y);
                    if (d <= z.pullRadius + e.radius) {
                        const a = Math.atan2(e.y - z.y, e.x - z.x);
                        e.vx += Math.cos(a) * 700 * dt;
                        e.vy += Math.sin(a) * 700 * dt;
                    }
                }
            }
            // Kích nổ sau arm
            if (z.triggered) {
                z.detonateTimer = Math.max(0, (z.detonateTimer || 0) - dt);
                if (z.detonateTimer <= 0) {
                    damageEnemyInCircle(z.x, z.y, z.radius * 1.6, 95, 300, 0.6);
                    state.shockwaves.push({ x: z.x, y: z.y, r: 8, maxR: z.radius * 1.6, life: 0.3, maxLife: 0.3, color: state.colors.glow });
                    state.zones.splice(i, 1);
                    continue;
                }
            }
        } else if (z.type === 'starfall') {
            // Mưa sao băng: giảm dần life đã xử lý, gây damage khi trùng bot (tick nhẹ)
        } else if (z.type === 'mortar_drop') {
            // Đánh ngay khi tạo (đã xử lý trong executeAttackFromOrigin qua damage? mortar chỉ tạo vùng, damage xử lý ở đây)
            if ((z.tickTimer || 0) <= 0) {
                damageEnemyInCircle(z.x, z.y, z.radius, 110, 260, 0.5);
                z.tickTimer = 0.6;
            } else {
                z.tickTimer = Math.max(0, z.tickTimer - dt);
            }
        } else if (z.type === 'grav_saw') {
            if ((z.tickTimer || 0) <= 0) {
                damageEnemyInCircle(z.x, z.y, z.radius, 28, 120, 0.2);
                z.tickTimer = 0.15;
            } else {
                z.tickTimer = Math.max(0, z.tickTimer - dt);
            }
        }
    }

    // Sóng xung kích & vết chém: giảm life
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
        const s = state.shockwaves[i];
        s.life = Math.max(0, s.life - dt);
        if (s.life <= 0) state.shockwaves.splice(i, 1);
    }
    for (let i = state.slashes.length - 1; i >= 0; i--) {
        const s = state.slashes[i];
        s.life = Math.max(0, s.life - dt);
        if (s.life <= 0) state.slashes.splice(i, 1);
    }

    // Tường đá (Titan X): giảm life
    for (let i = state.walls.length - 1; i >= 0; i--) {
        const w = state.walls[i];
        w.life = Math.max(0, w.life - dt);
        if (w.life <= 0) state.walls.splice(i, 1);
    }

    // Tháp pháo (Valkyrie Q): rédu life + bắn laser tại mục tiêu gần nhất
    for (let i = state.turrets.length - 1; i >= 0; i--) {
        const t = state.turrets[i];
        t.life = Math.max(0, t.life - dt);
        if (t.life <= 0) {
            state.turrets.splice(i, 1);
            continue;
        }
        t.fireTimer = Math.max(0, (t.fireTimer || 0) - dt);
        if (state.mode === 'pve' && t.fireTimer <= 0) {
            let target = null, bestDist = 9999;
            for (const e of state.pve.enemies) {
                if (e.hp <= 0) continue;
                const d = Math.hypot(e.x - t.x, e.y - t.y);
                if (d < bestDist && d <= 620) { bestDist = d; target = e; }
            }
            if (target) {
                const a = Math.atan2(target.y - t.y, target.x - t.x);
                state.projectiles.push({
                    type: 'turret_laser', x: t.x, y: t.y,
                    vx: Math.cos(a) * 900, vy: Math.sin(a) * 900,
                    angle: a, damage: 42, pierce: true, hitIds: new Set(),
                    life: 0.8, color: state.colors.glow
                });
                state.sparks.push({ type: 'spark', x: t.x, y: t.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.15, color: state.colors.glow });
            }
            t.fireTimer = 0.6;
        }
    }

    // Phi dao blink (Phantom E): bay đi, va chạm kẻ địch gây daño, rồi biến mất
    if (state.activeBlinkDagger) {
        const dg = state.activeBlinkDagger;
        dg.x += dg.vx * dt;
        dg.y += dg.vy * dt;
        state.phantomEBladeX = dg.x;
        state.phantomEBladeY = dg.y;
        dg.life = Math.max(0, dg.life - dt);
        if (dg.life <= 0) {
            state.activeBlinkDagger = null;
            state.phantomEState = 'idle';
            state.phantomETimer = 0;
        } else if (state.mode === 'pve') {
            for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                const e = state.pve.enemies[ei];
                if (Math.hypot(e.x - dg.x, e.y - dg.y) <= e.radius + 12) {
                    damageEnemy(e, 34, state.colors.glow, false, dg.x, dg.y, 150);
                    state.activeBlinkDagger = null;
                    state.phantomEState = 'idle';
                    state.phantomETimer = 0;
                    break;
                }
            }
        }
    }

    // Giảm thời gian chờ blink của Phantom E
    if (state.phantomETimer > 0) {
        state.phantomETimer = Math.max(0, state.phantomETimer - dt);
        if (state.phantomETimer <= 0) {
            state.phantomEState = 'idle';
            state.activeBlinkDagger = null;
        }
    }

    // Valkyrie Z: rải bomb khi bay
    if (state.flightTimer > 0 && state.mode === 'pve') {
        if (state.flightBombTimer <= 0) {
            state.projectiles.push({
                type: 'flight_bomb', x: state.pos.x, y: state.pos.y,
                vx: 0, vy: 0, angle: state.angle, damage: 70,
                life: 1.0, maxLife: 1.0, color: state.colors.glow
            });
            state.shockwaves.push({ x: state.pos.x, y: state.pos.y, r: 8, maxR: 55, life: 0.25, maxLife: 0.25, color: state.colors.glow });
            state.flightBombTimer = 0.25;
        }
    }

    // Valkyrie X: tether kéo & sát thương mục tiêu
    if (state.tetherTimer > 0 && state.tetherTarget && state.mode === 'pve') {
        const tgt = state.pve.enemies.find(e => e.id === state.tetherTarget);
        if (!tgt || tgt.hp <= 0) state.tetherTarget = null;
        else {
            const a = Math.atan2(state.pos.y - tgt.y, state.pos.x - tgt.x);
            const d = Math.hypot(tgt.x - state.pos.x, tgt.y - state.pos.y);
            tgt.vx += Math.cos(a) * 500 * dt;
            tgt.vy += Math.sin(a) * 500 * dt;
            if (d <= 120) damageEnemy(tgt, 14 * dt * 10, state.colors.glow, false, state.pos.x, state.pos.y, 60);
        }
    }

    // Titan Z: húc ủi cuốn quái
    if (state.chargeTimer > 0) {
        state.invulnTimer = Math.max(state.invulnTimer, 0.3);
        const cs = Math.cos(state.chargeAngle), sn = Math.sin(state.chargeAngle);
        state.vel.x = cs * 760;
        state.vel.y = sn * 760;
        if (state.mode === 'pve') {
            for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                const e = state.pve.enemies[ei];
                if (e.hp <= 0) continue;
                if (Math.hypot(e.x - state.pos.x, e.y - state.pos.y) <= e.radius + 30) {
                    damageEnemy(e, 52 * dt * 10, state.colors.glow, false, state.pos.x, state.pos.y, 300);
                }
            }
        }
    }

    // Titan C: siêu nova - nén năng lượng rồi phát nổ toàn vùng khi hết hạn
    if (state.supernovaTimer > 0) {
        state.invulnTimer = Math.max(state.invulnTimer, 0.3);
        if (state.supernovaTimer <= 0.15 && state.supernovaCharge > 0) {
            state.shakeIntensity = Math.max(state.shakeIntensity, 14);
            spawnDamageText(state.pos.x, state.pos.y, 'SUPERNOVA!', '#ef4444', 15);
            if (state.mode === 'pve') {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (e.hp <= 0) continue;
                    damageEnemy(e, state.supernovaCharge, '#ef4444', true, state.pos.x, state.pos.y, 420);
                }
            }
            state.supernovaCharge = 0;
        }
    }

    // Vật lý di chuyển
    if (state.dashTimer > 0 || state.activeBuffs.slamTimer > 0) {
        if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
        afterimageSpawnTimer -= dt;
        if (afterimageSpawnTimer <= 0) {
            afterimageSpawnTimer = 0.03;
            state.afterimages.push({
                x: state.pos.x,
                y: state.pos.y,
                angleDeg: (state.angle * 180) / Math.PI,
                life: 0.22,
                maxLife: 0.22,
                color: state.colors.glow
            });
        }
    } else {
        // Stun effect: prevent movement input, decay velocity
        if (state.stunTimer > 0) {
            state.stunTimer = Math.max(0, state.stunTimer - dt);
            state.vel.x *= 0.85;
            state.vel.y *= 0.85;
        } else {
            let inputX = 0;
            let inputY = 0;
            if (state.keys['KeyW'] || state.keys['ArrowUp']) inputY -= 1;
            if (state.keys['KeyS'] || state.keys['ArrowDown']) inputY += 1;
            if (state.keys['KeyA'] || state.keys['ArrowLeft']) inputX -= 1;
            if (state.keys['KeyD'] || state.keys['ArrowRight']) inputX += 1;

            if (inputX !== 0 && inputY !== 0) {
                const inv = 1 / Math.sqrt(2);
                inputX *= inv;
                inputY *= inv;
            }

            const speedMap = { spectre: 265, kensei: 295, warden: (state.activeBuffs.aegisTimer > 0 ? 120 : 140) };
            let maxSpeed = speedMap[state.charClass] || 265;
            if (state.activeBuffs.cloakTimer > 0) maxSpeed *= 1.4;
            if (state.activeBuffs.tempestTimer > 0) maxSpeed *= 1.25;
            if (state.heliosChannelTime > 0) maxSpeed *= 0.65;

            const accel = 16;
            state.vel.x += (inputX * maxSpeed - state.vel.x) * Math.min(1, accel * dt);
            state.vel.y += (inputY * maxSpeed - state.vel.y) * Math.min(1, accel * dt);

            if (state.activeBuffs.cloakTimer > 0 && Math.hypot(state.vel.x, state.vel.y) > 40) {
                afterimageSpawnTimer -= dt;
                if (afterimageSpawnTimer <= 0) {
                    afterimageSpawnTimer = 0.09;
                    state.afterimages.push({
                        x: state.pos.x, y: state.pos.y,
                        angleDeg: (state.angle * 180) / Math.PI,
                        life: 0.2, maxLife: 0.2, color: state.colors.glow
                    });
                }
            }
        }
    }

    state.pos.x += state.vel.x * dt;
    state.pos.y += state.vel.y * dt;

    // Kẹp biên dùng stageMetrics (tính từ stage-svg)
    state.pos.x = Math.max(-boundX, Math.min(boundX, state.pos.x));
    state.pos.y = Math.max(-boundY, Math.min(boundY, state.pos.y));

    // Xoay mượt mà theo con trỏ chuột
    const dx = state.mouse.x - state.pos.x;
    const dy = state.mouse.y - state.pos.y;
    state.targetAngle = Math.atan2(dy, dx);

    let diff = state.targetAngle - state.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    
    state.prevAngle = state.angle;
    state.angle += diff * Math.min(1, 22 * dt);
    state.angularVel = (state.angle - state.prevAngle) / Math.max(0.001, dt);

    const angleDeg = (state.angle * 180) / Math.PI;
    const currentSpeed = Math.hypot(state.vel.x, state.vel.y);

    // Scale down character in PVE mode for better map visibility
    const charScale = state.mode === 'pve' ? 0.55 : 1;

    charTransform.setAttribute(
        'transform',
        `translate(${centerX + state.pos.x}, ${centerY + state.pos.y}) rotate(${angleDeg}) scale(${charScale})`
    );
    reticle.setAttribute('transform', `translate(${centerX + state.mouse.x}, ${centerY + state.mouse.y})`);

    updateAnimationParts(dt, currentSpeed);
    updateProjectilesAndFX(dt, centerX, centerY);
    updatePvECombat(dt, centerX, centerY);

    // Hiệu ứng nháy đỏ khi người chơi trúng đạn
    if (state.mode === 'pve' && state.pve.hitFlashTimer > 0) {
        charSvg.style.filter = 'brightness(2.2) sepia(1) hue-rotate(-50deg) saturate(5)';
    } else {
        charSvg.style.filter = '';
    }

    // Cập nhật HUD Telemetry
    const headingDeg = String(Math.round((angleDeg + 360) % 360)).padStart(3, '0');
    const px = (state.pos.x >= 0 ? '+' : '-') + String(Math.abs(Math.round(state.pos.x))).padStart(3, '0');
    const py = (state.pos.y >= 0 ? '+' : '-') + String(Math.abs(Math.round(state.pos.y))).padStart(3, '0');
    hudPos.textContent = `POS: ${px}, ${py}`;
    hudAngle.textContent = `HDG: ${headingDeg}°`;

    if (state.dashCooldown > 0) {
        hudDash.textContent = `DASH: ${state.dashCooldown.toFixed(1)}s`;
        hudDash.className = 'text-amber-400 font-semibold';
    } else {
        hudDash.textContent = '●';
        hudDash.className = 'text-emerald-400 font-semibold text-2xl drop-shadow-[0_0_12px_rgba(16,185,129,1)]';
    }

    // Update Spectre Q cooldown display
    // Xóa glow Q cũ khi đổi sang lớp khác (tránh glow dính lại từ lớp trước)
    const isOldQClass = state.charClass === 'spectre' || state.charClass === 'kensei' || state.charClass === 'warden';
    if (!isOldQClass) {
        const qStageBtn = document.getElementById('stage-wpn-Q');
        const qSbBtn = document.querySelector('.sidebar-wpn-btn[data-weapon="Q"]');
        if (qStageBtn) qStageBtn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]', 'active', 'ring-cyan-500');
        if (qSbBtn) qSbBtn.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_18px_rgba(16,185,129,0.8)]');
    }

    updateDisruptionFieldCooldownUI();
    updateTsunamiSlashCooldownUI();
    updateWardenFlakOverheatUI();
    updateWardenHeliosChargeUI();

    requestAnimationFrame(gameLoop);
}
