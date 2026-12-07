/**
 * AI kẻ địch & đạn địch trong chế độ PvE
 */

// --- 9B. CẬP NHẬT AI BOT ĐỊCH & ĐẠN ĐỊCH TRONG CHẾ ĐỘ PVE ---
function updatePvECombat(dt, centerX, centerY) {
    if (state.mode !== 'pve') {
        enemiesLayer.innerHTML = '';
        return;
    }

    const pve = state.pve;
    if (pve.invulnTimer > 0) pve.invulnTimer = Math.max(0, pve.invulnTimer - dt);
    if (pve.hitFlashTimer > 0) pve.hitFlashTimer = Math.max(0, pve.hitFlashTimer - dt);

    if (pve.waveIntroTimer > 0) {
        pve.waveIntroTimer = Math.max(0, pve.waveIntroTimer - dt);
        if (pve.waveIntroTimer <= 0) {
            waveBanner.classList.add('hidden');
        }
    }

    // Sinh quái theo hàng đợi
    if (pve.spawnQueue.length > 0) {
        pve.spawnTimer -= dt;
        if (pve.spawnTimer <= 0) {
            const nextType = pve.spawnQueue.shift();
            createSpawnPortal(nextType);
            pve.spawnTimer = nextType === 'boss' ? 1.2 : Math.max(0.32, 0.78 - pve.wave * 0.04);
        }
    } else if (pve.portals.length === 0 && pve.enemies.length === 0) {
        startNextWave();
    }

    if (stageMetrics.width < 10 || stageMetrics.height < 10) return;
    const limitX = stageMetrics.boundX;
    const limitY = stageMetrics.boundY;
    const isPlayerCloaked = state.activeBuffs.cloakTimer > 0;

    let enemiesHTML = '';

    for (let i = pve.enemies.length - 1; i >= 0; i--) {
        const e = pve.enemies[i];
        if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);

        // Slow effect handling
        if (e.slowTimer > 0) {
            e.slowTimer = Math.max(0, e.slowTimer - dt);
            if (e.slowTimer <= 0) e.slowed = 1.0;
        }
        const slowMult = e.slowed || 1.0;

        if (e.stunTimer > 0) {
            e.stunTimer = Math.max(0, e.stunTimer - dt);
            e.vx *= 0.85;
            e.vy *= 0.85;
        } else if (isPlayerCloaked) {
            // Bot mất dấu đứng cảnh giác quay chậm
            e.angle += dt * 1.4;
            e.vx *= 0.88;
            e.vy *= 0.88;
        } else {
            const dx = state.pos.x - e.x;
            const dy = state.pos.y - e.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const dirX = dx / dist;
            const dirY = dy / dist;

            if (e.telegraphTimer > 0) {
                // Sniper đang khóa mục tiêu bằng tia laser đỏ
                e.telegraphTimer -= dt;
                e.vx *= 0.82;
                e.vy *= 0.82;
                if (e.telegraphTimer <= 0) {
                    const sCos = Math.cos(e.telegraphAngle);
                    const sSin = Math.sin(e.telegraphAngle);
                    pve.enemyProjectiles.push({
                        type: 'sniper_laser',
                        x: e.x + sCos * 24,
                        y: e.y + sSin * 24,
                        vx: sCos * 1180,
                        vy: sSin * 1180,
                        angle: e.telegraphAngle,
                        damage: 26,
                        life: 1.1,
                        color: '#f59e0b'
                    });
                    e.aiTimer = 2.4;
                }
            } else {
                const targetAng = Math.atan2(dy, dx);
                let diff = targetAng - e.angle;
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;
                e.angle += diff * Math.min(1, 8 * dt);

                if (e.type === 'stalker') {
                    const spd = e.speed * slowMult;
                    e.vx += (dirX * spd - e.vx) * Math.min(1, 9 * dt);
                    e.vy += (dirY * spd - e.vy) * Math.min(1, 9 * dt);
                    if (dist <= e.radius + 26) {
                        damagePlayer(14, e.x, e.y);
                        e.vx = -dirX * 160;
                        e.vy = -dirY * 160;
                    }
                } else if (e.type === 'trooper') {
                    const idealDist = e.idealDist || 230;
                    let moveX = 0;
                    let moveY = 0;
                    const distDiff = dist - idealDist;
                    // Tighter dead zone: only move if >15 units off ideal
                    if (distDiff > 15) { moveX += dirX; moveY += dirY; }
                    else if (distDiff < -15) { moveX -= dirX; moveY -= dirY; }
                    // Strong pushback when too close (< ideal - 40)
                    if (distDiff < -40) { moveX -= dirX * 2.5; moveY -= dirY * 2.5; }
                    
                    // Aggressive strafing when at ideal distance
                    const atIdealRange = Math.abs(distDiff) <= 40;
                    const strafeMult = atIdealRange ? 1.5 : 0.8;
                    moveX += -dirY * e.strafeDir * strafeMult;
                    moveY += dirX * e.strafeDir * strafeMult;

                    const spd = e.speed * slowMult;
                    e.vx += (moveX * spd - e.vx) * Math.min(1, 7 * dt);
                    e.vy += (moveY * spd - e.vy) * Math.min(1, 7 * dt);

                    e.aiTimer -= dt;
                    if (e.aiTimer <= 0) {
                        e.aiTimer = 1.45 + Math.random() * 0.6;
                        if (Math.random() < 0.35) e.strafeDir *= -1;
                        
                        // Suppression fire: if player dash on cooldown, aim at dash endpoints
                        let aimAngle;
                        const dashCD = state.dashCooldown;
                        if (dashCD > 0 && dashCD < 2.0) {
                            // Player likely to dash soon - aim at dash endpoints
                            const dashDir = Math.atan2(state.mouse.y, state.mouse.x);
                            const dashDist = 180; // dash distance
                            const endpoints = [
                                { x: state.pos.x + Math.cos(dashDir) * dashDist, y: state.pos.y + Math.sin(dashDir) * dashDist },
                                { x: state.pos.x + Math.cos(dashDir + Math.PI) * dashDist, y: state.pos.y + Math.sin(dashDir + Math.PI) * dashDist }
                            ];
                            // Pick closer endpoint
                            const closer = endpoints[0].x - e.x < endpoints[1].x - e.x ? endpoints[0] : endpoints[1];
                            aimAngle = Math.atan2(closer.y - e.y, closer.x - e.x);
                        } else {
                            // Normal lead targeting
                            const leadTime = 0.35;
                            const leadX = state.pos.x + state.vel.x * leadTime;
                            const leadY = state.pos.y + state.vel.y * leadTime;
                            aimAngle = Math.atan2(leadY - e.y, leadX - e.x);
                        }
                        const fCos = Math.cos(aimAngle);
                        const fSin = Math.sin(aimAngle);
                        e.angle = aimAngle;
                        pve.enemyProjectiles.push({
                            type: 'red_bolt',
                            x: e.x + fCos * 22,
                            y: e.y + fSin * 22,
                            vx: fCos * 540,
                            vy: fSin * 540,
                            angle: aimAngle,
                            damage: 12,
                            life: 1.8,
                            color: '#fb7185'
                        });
                    }
                } else if (e.type === 'sniper') {
                    const idealDist = e.idealDist || 330;
                    let moveX = 0;
                    let moveY = 0;
                    const distDiff = dist - idealDist;
                    // Tighter dead zone
                    if (distDiff > 20) { moveX += dirX; moveY += dirY; }
                    else if (distDiff < -20) { moveX -= dirX; moveY -= dirY; }
                    // Strong pushback when too close
                    if (distDiff < -50) { moveX -= dirX * 3.0; moveY -= dirY * 3.0; }
                    
                    // Strafe at ideal range
                    const atIdealRange = Math.abs(distDiff) <= 50;
                    const strafeMult = atIdealRange ? 1.3 : 0.6;
                    moveX += -dirY * e.strafeDir * strafeMult;
                    moveY += dirX * e.strafeDir * strafeMult;

                    const spd = e.speed * slowMult;
                    e.vx += (moveX * spd - e.vx) * Math.min(1, 6 * dt);
                    e.vy += (moveY * spd - e.vy) * Math.min(1, 6 * dt);

                    e.aiTimer -= dt;
                    if (e.aiTimer <= 0) {
                         // Telegraph time: 1.0s (was 1.1)
                        e.telegraphTimer = 0.8;
                        // Suppression: if player dash on cooldown, adjust telegraph angle to dash endpoint
                        const dashCD = state.dashCooldown;
                        if (dashCD > 0 && dashCD < 2.0) {
                            const dashDir = Math.atan2(state.mouse.y, state.mouse.x);
                            const dashDist = 180;
                            const endpoints = [
                                { x: state.pos.x + Math.cos(dashDir) * dashDist, y: state.pos.y + Math.sin(dashDir) * dashDist },
                                { x: state.pos.x + Math.cos(dashDir + Math.PI) * dashDist, y: state.pos.y + Math.sin(dashDir + Math.PI) * dashDist }
                            ];
                            const closer = endpoints[0].x - e.x < endpoints[1].x - e.x ? endpoints[0] : endpoints[1];
                            e.telegraphAngle = Math.atan2(closer.y - e.y, closer.x - e.x);
                        } else {
                            // Lead targeting based on player velocity
                            const leadTime = 0.45;
                            const leadX = state.pos.x + state.vel.x * leadTime;
                            const leadY = state.pos.y + state.vel.y * leadTime;
                            e.telegraphAngle = Math.atan2(leadY - e.y, leadX - e.x);
                        }
                        e.angle = e.telegraphAngle;
}
                } else if (e.type === 'juggernaut') {
                    // ===== JUGGERNAUT PRIME BOSS AI (Wave 3) =====
                    const spd = e.speed * slowMult;
                    const wScale = 1 + (state.pve.wave - 1) * 0.14;
                    
                    // Phase tracking
                    const hpPct = e.hp / e.maxHp;
                    const wasPhase2 = e.phase === 2;
                    e.phase = hpPct < 0.5 ? 2 : 1;
                    
                    // Phase transition effects
                    if (!wasPhase2 && e.phase === 2) {
                        // Gain 500 shield
                        e.shield = 500;
                        e.maxShield = 500;
                        e.shieldRegenTimer = 0;
                        e.shieldBroken = false;
                        
                        // Spawn 2 trooper minions
                        for (let m = 0; m < 2; m++) {
                            const angle = e.angle + (m === 0 ? -0.8 : 0.8);
                            const mx = e.x + Math.cos(angle) * 60;
                            const my = e.y + Math.sin(angle) * 60;
                            state.pve.enemies.push({
                                id: state.pve.nextEnemyId++,
                                type: 'trooper',
                                x: mx,
                                y: my,
                                vx: 0,
                                vy: 0,
                                angle: angle,
                                hp: Math.round(90 * wScale),
                                maxHp: Math.round(90 * wScale),
                                speed: 135,
                                radius: 20,
                                scoreValue: 0, // No score/kills
                                accentColor: '#fb7185',
                                idealDist: 300,
                                aiTimer: 0.5 + Math.random() * 0.5,
                                telegraphTimer: 0,
                                telegraphAngle: 0,
                                slamCooldown: 3.5,
                                strafeDir: Math.random() < 0.5 ? -1 : 1,
                                flashTimer: 0,
                                stunTimer: 0,
                                slowed: 1.0,
                                slowTimer: 0,
                                isMinion: true // Flag to deny score/drops
                            });
                        }
                        
                        // Visual: golden glow
                        state.sparks.push({
                            type: 'ring', x: e.x, y: e.y,
                            r: 20, maxR: 180, life: 0.6, maxLife: 0.6, color: '#fbbf24'
                        });
                        state.shakeIntensity = Math.max(state.shakeIntensity, 12);
                    }
                    
                    // Shield regen logic (Phase 2)
                    if (e.phase === 2 && e.shield > 0 && e.shield < e.maxShield && e.shieldBroken) {
                        e.shieldRegenTimer -= dt;
                        if (e.shieldRegenTimer <= 0) {
                            e.shield = Math.min(e.maxShield, e.shield + e.maxShield * 0.02 * dt);
                        }
                    }
                    if (e.phase === 2 && e.shield <= 0) {
                        e.shieldBroken = true;
                        e.shieldRegenTimer = 8.0; // Start 8s regen timer after break
                    }
                    
                    // Dash indicator ring visual
                    if (e.dashTelegraph > 0) {
                        e.dashTelegraph -= dt;
                    }
                    
                    // Movement: approach player
                    const dx = state.pos.x - e.x;
                    const dy = state.pos.y - e.y;
                    const dist = Math.max(1, Math.hypot(dx, dy));
                    const dirX = dx / dist;
                    const dirY = dy / dist;
                    
                    // Dash charge (650 speed) when 200-500 units away
                    if (dist >= 200 && dist <= 500 && e.dashCooldown <= 0 && Math.random() < 0.02) {
                        e.dashTelegraph = 0.6; // 0.6s telegraph
                        e.dashAngle = Math.atan2(dy, dx);
                        e.dashCooldown = 3.5;
                        e.isDashing = true;
                        e.dashTimer = 0.35; // dash duration
                    }
                    
                    if (e.isDashing) {
                        e.dashTimer -= dt;
                        const dashSpd = 650;
                        e.vx = Math.cos(e.dashAngle) * dashSpd;
                        e.vy = Math.sin(e.dashAngle) * dashSpd;
                        if (e.dashTimer <= 0) {
                            e.isDashing = false;
                            e.vx *= 0.3;
                            e.vy *= 0.3;
                        }
                    } else {
                        // Normal movement
                        e.vx += (dirX * spd - e.vx) * Math.min(1, 5 * dt);
                        e.vy += (dirY * spd - e.vy) * Math.min(1, 5 * dt);
                    }
                    
                    if (e.dashCooldown > 0) e.dashCooldown -= dt;
                    
                    // Attack patterns - 3 core attacks for both phases
                    e.aiTimer -= dt;
                    if (e.aiTimer <= 0 && !e.isDashing) {
                        const patterns = ['fan7', 'spread12', 'shotgun'];
                        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
                        
                        if (pattern === 'fan7') {
                            // Stun wave: 7 projectiles, NO DAMAGE, applies 1.5s stun on hit
                            for (let b = -3; b <= 3; b++) {
                                const bAng = e.angle + b * 0.18;
                                pve.enemyProjectiles.push({
                                    type: 'juggernaut_stun',
                                    x: e.x + Math.cos(bAng) * 38,
                                    y: e.y + Math.sin(bAng) * 38,
                                    vx: Math.cos(bAng) * 500,
                                    vy: Math.sin(bAng) * 500,
                                    angle: bAng,
                                    damage: 0,
                                    stunDuration: 1.5,
                                    life: 2.2,
                                    color: '#38bdf8' // cyan for stun
                                });
                            }
                            e.aiTimer = 1.5; // slightly longer CD for CC
                        } else if (pattern === 'spread12') {
                            // 12 projectiles full circle, faster
                            for (let b = 0; b < 12; b++) {
                                const bAng = e.angle + b * (Math.PI * 2 / 12);
                                pve.enemyProjectiles.push({
                                    type: 'juggernaut_orb',
                                    x: e.x + Math.cos(bAng) * 38,
                                    y: e.y + Math.sin(bAng) * 38,
                                    vx: Math.cos(bAng) * 540,
                                    vy: Math.sin(bAng) * 540,
                                    angle: bAng,
                                    damage: 20,
                                    life: 2.2,
                                    color: '#fbbf24'
                                });
                            }
                            e.aiTimer = 1.3;
                        } else if (pattern === 'shotgun') {
                            // Shotgun blast every 1.3s: 2 slugs side-by-side
                            const aimAng = Math.atan2(state.pos.y - e.y, state.pos.x - e.x);
                            const cosA = Math.cos(aimAng);
                            const sinA = Math.sin(aimAng);
                            const perpX = -sinA;
                            const perpY = cosA;
                            const lateralOffset = 8;
                            
                            for (let b = -1; b <= 1; b += 2) {
                                const offsetX = perpX * b * lateralOffset;
                                const offsetY = perpY * b * lateralOffset;
                                pve.enemyProjectiles.push({
                                    type: 'juggernaut_slug',
                                    x: e.x + cosA * 40 + offsetX,
                                    y: e.y + sinA * 40 + offsetY,
                                    vx: cosA * 680,
                                    vy: sinA * 680,
                                    angle: aimAng,
                                    damage: 32,
                                    life: 1.3,
                                    color: '#fbbf24'
                                });
                            }
                            e.aiTimer = 1.3; // fire every 1.3s
                        }
                    }
                    
                    // More frequent dash
                    if (dist >= 180 && dist <= 550 && e.dashCooldown <= 0 && Math.random() < 0.035) {
                        e.dashTelegraph = 0.5;
                        e.dashAngle = Math.atan2(state.pos.y - e.y, state.pos.x - e.x);
                        e.dashCooldown = 2.8;
                        e.isDashing = true;
                        e.dashTimer = 0.3;
                    }
                    
                    // Melee slam at close range - harder
                    e.slamCooldown -= dt;
                    if (dist < 110 && e.slamCooldown <= 0 && !e.isDashing) {
                        e.slamCooldown = 2.2;
                        state.shakeIntensity = Math.max(state.shakeIntensity, 14);
                        state.sparks.push({
                            type: 'ring', x: e.x, y: e.y,
                            r: 26, maxR: 180, life: 0.45, maxLife: 0.45, color: e.phase === 2 ? '#fde047' : '#ef4444'
                        });
                        damagePlayer(32, e.x, e.y);
                    }
                } else if (e.type === 'boss') {
                    const spd = e.speed * slowMult;
                    e.vx += (dirX * spd - e.vx) * Math.min(1, 5 * dt);
                    e.vy += (dirY * spd - e.vy) * Math.min(1, 5 * dt);

                    e.aiTimer -= dt;
                    if (e.aiTimer <= 0) {
                        e.aiTimer = 1.85;
                        // Bắn chùm 5 đạn hình quạt
                        for (let b = -2; b <= 2; b++) {
                            const bAng = e.angle + b * 0.18;
                            pve.enemyProjectiles.push({
                                type: 'boss_orb',
                                x: e.x + Math.cos(bAng) * 34,
                                y: e.y + Math.sin(bAng) * 34,
                                vx: Math.cos(bAng) * 480,
                                vy: Math.sin(bAng) * 480,
                                angle: bAng,
                                damage: 16,
                                life: 2.1,
                                color: '#ef4444'
                            });
                        }
                    }

                    e.slamCooldown -= dt;
                    if (dist < 115 && e.slamCooldown <= 0) {
                        e.slamCooldown = 4.2;
                        state.shakeIntensity = Math.max(state.shakeIntensity, 8.5);
                        state.sparks.push({
                            type: 'ring', x: e.x, y: e.y,
                            r: 18, maxR: 125, life: 0.38, maxLife: 0.38, color: '#ef4444'
                        });
                        damagePlayer(22, e.x, e.y);
                    }
                }
            }
        }

        // Tách nhẹ các bot không chồng đè lên nhau
        for (let j = i - 1; j >= 0; j--) {
            const other = pve.enemies[j];
            const sdx = e.x - other.x;
            const sdy = e.y - other.y;
            const sdist = Math.hypot(sdx, sdy);
            const minDist = e.radius + other.radius + 6;
            if (sdist > 0.1 && sdist < minDist) {
                const push = (minDist - sdist) * 4 * dt;
                e.vx += (sdx / sdist) * push * 60;
                e.vy += (sdy / sdist) * push * 60;
            }
        }

        e.x = Math.max(-limitX, Math.min(limitX, e.x + e.vx * dt));
        e.y = Math.max(-limitY, Math.min(limitY, e.y + e.vy * dt));

        // Dựng đồ họa Vector cho từng chủng loại Bot
        const sx = centerX + e.x;
        const sy = centerY + e.y;
        const deg = (e.angle * 180) / Math.PI;
        const bodyFill = e.flashTimer > 0 ? '#ffffff' : '#111827';
        const armorFill = e.flashTimer > 0 ? '#ffffff' : '#1f2937';

        let botSVG = '';
        if (e.type === 'stalker') {
            botSVG = `
                <polygon points="-14,-13 8,-10 17,0 8,10 -14,13 -8,0" fill="${bodyFill}" stroke="#050811" stroke-width="2" />
                <polygon points="4,-14 21,-8 10,-6" fill="${e.accentColor}" />
                <polygon points="4,14 21,8 10,6" fill="${e.accentColor}" />
                <polygon points="4,-4 13,0 4,4" fill="#ffffff" />
            `;
        } else if (e.type === 'trooper') {
            botSVG = `
                <polygon points="-15,-16 10,-15 16,-6 16,6 10,15 -15,16" fill="${bodyFill}" stroke="#050811" stroke-width="2" />
                <polygon points="-10,-19 8,-19 10,-13 -10,-13" fill="${armorFill}" stroke="#050811" stroke-width="1.6" />
                <polygon points="-10,19 8,19 10,13 -10,13" fill="${armorFill}" stroke="#050811" stroke-width="1.6" />
                <rect x="6" y="4" width="22" height="5" rx="1" fill="#374151" stroke="#050811" stroke-width="1.6" />
                <line x1="12" y1="6.5" x2="26" y2="6.5" stroke="${e.accentColor}" stroke-width="1.6" />
                <rect x="9" y="-6" width="5" height="12" fill="${e.accentColor}" />
            `;
        } else if (e.type === 'sniper') {
            botSVG = `
                <polygon points="-16,-14 9,-12 16,0 9,12 -16,14" fill="${bodyFill}" stroke="#050811" stroke-width="2" />
                <rect x="4" y="-2.5" width="30" height="5" fill="#374151" stroke="#050811" stroke-width="1.6" />
                <circle cx="11" cy="0" r="3.5" fill="${e.accentColor}" />
                ${e.telegraphTimer > 0 ? `<line x1="34" y1="0" x2="900" y2="0" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="8 4" opacity="0.85" />` : ''}
            `;
        } else if (e.type === 'boss') {
            botSVG = `
                <polygon points="-26,-28 16,-28 28,-14 28,14 16,28 -26,28 -32,0" fill="${bodyFill}" stroke="#050811" stroke-width="2.6" />
                <polygon points="-18,-20 12,-20 20,-10 20,10 12,20 -18,20" fill="${armorFill}" stroke="${e.accentColor}" stroke-width="1.5" />
                <!-- Khiên năng lượng phía trước của Boss -->
                <polyline points="20,-26 34,-14 36,0 34,14 20,26" fill="none" stroke="${e.accentColor}" stroke-width="3.5" opacity="0.85" />
                <rect x="14" y="-8" width="9" height="16" fill="${e.accentColor}" />
                <circle cx="0" cy="0" r="7" fill="${e.accentColor}" opacity="0.6" />
            `;
        } else if (e.type === 'juggernaut') {
            const glowColor = e.phase === 2 ? '#fde047' : '#fbbf24';
            const bodyGlow = e.flashTimer > 0 ? '#ffffff' : '#111827';
            const armorGlow = e.flashTimer > 0 ? '#ffffff' : '#1f2937';
            
            // Dash indicator ring
            const dashRing = e.dashTelegraph > 0 ? `
                <circle cx="0" cy="0" r="${42 + 15 * (1 - e.dashTelegraph / 0.6)}" 
                    fill="none" stroke="${glowColor}" stroke-width="3" opacity="${0.6 * (e.dashTelegraph / 0.6)}" 
                    stroke-dasharray="12 8">
                    <animate attributeName="stroke-dashoffset" values="0;-40" dur="0.5s" repeatCount="indefinite"/>
                </circle>
            ` : '';
            
            // Golden glow aura (Phase 2)
            const goldenAura = e.phase === 2 ? `
                <circle cx="0" cy="0" r="55" fill="none" stroke="${glowColor}" stroke-width="2" opacity="0.4">
                    <animate attributeName="r" values="55;65;55" dur="2s" repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.4;0.15;0.4" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="0" cy="0" r="70" fill="none" stroke="${glowColor}" stroke-width="1" opacity="0.25">
                    <animate attributeName="r" values="70;85;70" dur="3s" repeatCount="indefinite"/>
                </circle>
            ` : '';
            
            botSVG = `
                ${goldenAura}
                ${dashRing}
                <polygon points="-30,-32 20,-32 34,-16 34,16 20,32 -30,32 -38,0" fill="${bodyGlow}" stroke="#050811" stroke-width="3" />
                <polygon points="-20,-24 14,-24 24,-12 24,12 14,24 -20,24" fill="${armorGlow}" stroke="${glowColor}" stroke-width="2" />
                <!-- Frontal energy shield (60% damage reduction visual) -->
                <polyline points="24,-30 42,-16 44,0 42,16 24,30" fill="none" stroke="${glowColor}" stroke-width="4.5" opacity="0.75" />
                <rect x="18" y="-10" width="11" height="20" fill="${glowColor}" />
                <circle cx="2" cy="0" r="9" fill="${glowColor}" opacity="0.5" />
                <circle cx="0" cy="0" r="5" fill="#ffffff" opacity="0.8" />
            `;
        }

        // Thanh máu nhỏ phía trên đầu bot
        const hpPct = Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100));
        const barW = (e.type === 'boss' || e.type === 'juggernaut') ? 56 : 32;
        const barY = -e.radius - 11;
        const hpBarHTML = (e.hp < e.maxHp || e.type === 'boss' || e.type === 'juggernaut') ? `
            <g transform="translate(${sx}, ${sy + barY})">
                <rect x="${-barW / 2}" y="0" width="${barW}" height="4" rx="1.5" fill="#090d16" stroke="#1e293b" stroke-width="1" />
                <rect x="${-barW / 2 + 0.5}" y="0.5" width="${Math.max(0, (barW - 1) * (hpPct / 100))}" height="3" rx="1" fill="${e.accentColor}" />
            </g>
        ` : '';
        
        // Shield bar for Juggernaut Phase 2
        const shieldBar = (e.type === 'juggernaut' && e.phase === 2 && e.shield > 0) ? `
            <g transform="translate(${sx}, ${sy - e.radius - 22})">
                <rect x="${-60/2}" y="0" width="60" height="5" rx="2" fill="#090d16" stroke="#1e293b" stroke-width="1" />
                <rect x="${-60/2 + 0.5}" y="0.5" width="${Math.max(0, 59 * (e.shield / e.maxShield))}" height="4" rx="1.5" fill="${e.phase === 2 ? '#fde047' : '#fbbf24'}" />
                <rect x="${-60/2}" y="0" width="60" height="5" rx="2" fill="none" stroke="${e.phase === 2 ? '#fde047' : '#fbbf24'}" stroke-width="1.5" opacity="0.6"/>
            </g>
        ` : '';

        const stunRing = e.stunTimer > 0 ? `
            <circle cx="${sx}" cy="${sy}" r="${e.radius + 6}" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="5 4" />
        ` : '';
        
        const slowRing = (e.slowed && e.slowed < 1.0) ? `
            <circle cx="${sx}" cy="${sy}" r="${e.radius + 10}" fill="none" stroke="#06b6d4" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.7">
                <animate attributeName="stroke-dashoffset" values="0;-20" dur="0.8s" repeatCount="indefinite"/>
            </circle>
        ` : '';

        enemiesHTML += `
            <g transform="translate(${sx}, ${sy}) rotate(${deg})">${botSVG}</g>
            ${stunRing}
            ${slowRing}
            ${hpBarHTML}
            ${shieldBar}
        `;
    }

    enemiesLayer.innerHTML = enemiesHTML;

    // Cập nhật đạn của bot địch
    let enemyProjHTML = '';
    for (let i = pve.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = pve.enemyProjectiles[i];
        
        // Disruption Field slows enemy projectiles too
        let projSlowMult = 1.0;
        if (state.disruptionFieldActive) {
            const dist = Math.hypot(ep.x - state.pos.x, ep.y - state.pos.y);
            if (dist <= 230) { // DISRUPTION_RADIUS
                projSlowMult = 0.4; // 60% slow
            }
        }
        
        ep.x += ep.vx * dt * projSlowMult;
        ep.y += ep.vy * dt * projSlowMult;
        ep.life -= dt;

        if (ep.life <= 0) {
            pve.enemyProjectiles.splice(i, 1);
            continue;
        }

        // Kiểm tra va chạm với người chơi
        if (Math.hypot(ep.x - state.pos.x, ep.y - state.pos.y) <= 22) {
            if (ep.type === 'juggernaut_stun') {
                // Apply stun, no damage
                state.stunTimer = Math.max(state.stunTimer || 0, ep.stunDuration || 1.5);
                state.sparks.push({
                    type: 'ring', x: ep.x, y: ep.y,
                    r: 6, maxR: 30, life: 0.2, maxLife: 0.2, color: '#38bdf8'
                });
            } else {
                damagePlayer(ep.damage, ep.x - ep.vx * 0.02, ep.y - ep.vy * 0.02);
            }
            pve.enemyProjectiles.splice(i, 1);
            continue;
        }

        const sx = centerX + ep.x;
        const sy = centerY + ep.y;
        const deg = (ep.angle * 180) / Math.PI;
        if (ep.type === 'sniper_laser') {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <rect x="-26" y="-2" width="46" height="4" rx="2" fill="${ep.color}" />
                    <line x1="-20" y1="0" x2="18" y2="0" stroke="#ffffff" stroke-width="1.5" />
                </g>
            `;
        } else if (ep.type === 'juggernaut_orb') {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="7.5" fill="${ep.color}" />
                    <circle cx="0" cy="0" r="4" fill="#fde047" />
                    <circle cx="0" cy="0" r="2" fill="#ffffff" />
                </g>
            `;
        } else if (ep.type === 'juggernaut_slug') {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <ellipse cx="0" cy="0" rx="10" ry="5" fill="${ep.color}" />
                    <ellipse cx="0" cy="0" rx="6" ry="3" fill="#fde047" />
                    <ellipse cx="2" cy="0" rx="3" ry="1.5" fill="#fffde7" />
                </g>
            `;
        } else if (ep.type === 'juggernaut_stun') {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="9" fill="none" stroke="${ep.color}" stroke-width="2.5" stroke-dasharray="6 4" opacity="0.8">
                        <animate attributeName="stroke-dashoffset" values="0;-20" dur="0.6s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="0" cy="0" r="5" fill="${ep.color}" opacity="0.6" />
                    <circle cx="0" cy="0" r="2" fill="#ffffff" />
                </g>
            `;
        } else if (ep.type === 'boss_orb') {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="6.5" fill="${ep.color}" />
                    <circle cx="0" cy="0" r="3" fill="#ffffff" />
                </g>
            `;
        } else {
            enemyProjHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <rect x="-12" y="-2" width="22" height="4" rx="2" fill="${ep.color}" />
                    <circle cx="6" cy="0" r="2" fill="#ffffff" />
                </g>
            `;
        }
    }

    // Số sát thương bay lên (Floating Damage Numbers)
    let dmgTextHTML = '';
    for (let i = pve.damageNumbers.length - 1; i >= 0; i--) {
        const dn = pve.damageNumbers[i];
        dn.y += dn.vy * dt;
        dn.vy *= 0.94;
        dn.life -= dt;
        if (dn.life <= 0) {
            pve.damageNumbers.splice(i, 1);
            continue;
        }
        const alpha = Math.min(1, dn.life / 0.25);
        const sx = centerX + dn.x;
        const sy = centerY + dn.y;
        const size = dn.isCrit ? 15 : 12;
        dmgTextHTML += `
            <text x="${sx}" y="${sy}" fill="${dn.color}" stroke="#050811" stroke-width="2.5" paint-order="stroke"
                  font-family="JetBrains Mono, monospace" font-weight="800" font-size="${size}"
                  text-anchor="middle" opacity="${alpha}">${dn.text}</text>
        `;
    }

    fxOverLayer.innerHTML += enemyProjHTML + dmgTextHTML;

    // Cập nhật HUD PvE
    const hpPct = Math.max(0, Math.min(100, (pve.hp / pve.maxHp) * 100));
    document.getElementById('pve-hp-text').textContent = `${Math.ceil(pve.hp)} / ${pve.maxHp}`;
    const hpBar = document.getElementById('pve-hp-bar');
    hpBar.style.width = `${hpPct}%`;
    hpBar.className = hpPct <= 30
        ? 'h-full bg-gradient-to-r from-rose-600 to-amber-500 rounded-full transition-all duration-150'
        : 'h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-150';

    const dashPct = state.dashCooldown > 0 ? Math.max(0, (1 - state.dashCooldown / 0.85) * 100) : 100;
    document.getElementById('pve-dash-bar').style.width = `${dashPct}%`;
    const box = document.getElementById('pve-hp-dash-box');
    if (box) {
        if (state.dashCooldown > 0) {
            box.classList.remove('ring-2', 'ring-emerald-400', 'shadow-[0_0_16px_rgba(16,185,129,0.8)]');
        } else {
            box.classList.add('ring-2', 'ring-emerald-400', 'shadow-[0_0_16px_rgba(16,185,129,0.8)]');
        }
    }

    document.getElementById('pve-wave-num').textContent = String(pve.wave).padStart(2, '0');
    document.getElementById('pve-enemies-left').textContent = pve.enemies.length + pve.portals.length + pve.spawnQueue.length;
    document.getElementById('pve-kills-num').textContent = pve.kills;
    document.getElementById('pve-score-num').textContent = String(pve.score).padStart(4, '0');
}
