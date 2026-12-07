/**
 * Cập nhật đạn, hiệu ứng (FX) và vật thể bay
 */

function updateProjectilesAndFX(dt, centerX, centerY) {
    let underHTML = '';
    let overHTML = '';
    const charScreenX = centerX + state.pos.x;
    const charScreenY = centerY + state.pos.y;
    const charAngleDeg = (state.angle * 180) / Math.PI;
    const boundX = stageMetrics.boundX;
    const boundY = stageMetrics.boundY;
    if (boundX < 10 || boundY < 10) {
        fxUnderLayer.innerHTML = '';
        fxOverLayer.innerHTML = '';
        return;
    }

    // 1. Vết nứt địa chấn trên nền đất (Warden C & Kensei O-Dachi)
    for (let i = state.fissures.length - 1; i >= 0; i--) {
        const f = state.fissures[i];
        f.life -= dt;
        if (f.life <= 0) {
            state.fissures.splice(i, 1);
            continue;
        }
        const alpha = Math.min(1, f.life / 0.8);
        const sx = centerX + f.x;
        const sy = centerY + f.y;
        let lines = '';
        f.cracks.forEach(c => {
            lines += `<polyline points="${c.x1},${c.y1} ${c.x2},${c.y2} ${c.x3},${c.y3}" fill="none" stroke="${f.color}" stroke-width="2.2" stroke-linecap="round" />`;
        });
        underHTML += `<g transform="translate(${sx}, ${sy})" opacity="${alpha * 0.75}" filter="url(#stage-glow)">${lines}</g>`;
    }

    // 1B. Cổng triệu hồi bot & Vật phẩm hồi máu (PvE Mode)
    if (state.mode === 'pve') {
        for (let i = state.pve.portals.length - 1; i >= 0; i--) {
            const p = state.pve.portals[i];
            p.timer -= dt;
            const prog = 1 - Math.max(0, p.timer / p.maxTimer);
            const sx = centerX + p.x;
            const sy = centerY + p.y;
            const r = 10 + prog * 24;
            const spin = state.time * 360;
            underHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${spin})" opacity="${0.35 + prog * 0.65}">
                    <circle cx="0" cy="0" r="${r}" fill="${p.color}" fill-opacity="0.16" stroke="${p.color}" stroke-width="2" stroke-dasharray="10 6" />
                    <polygon points="0,-${r * 0.65} ${r * 0.65},0 0,${r * 0.65} -${r * 0.65},0" fill="none" stroke="#ffffff" stroke-width="1.2" />
                </g>
            `;
            if (p.timer <= 0) {
                spawnEnemyFromPortal(p);
                state.pve.portals.splice(i, 1);
            }
        }

        for (let i = state.pve.pickups.length - 1; i >= 0; i--) {
            const item = state.pve.pickups[i];
            item.life -= dt;
            if (item.life <= 0) {
                state.pve.pickups.splice(i, 1);
                continue;
            }
            const dx = state.pos.x - item.x;
            const dy = state.pos.y - item.y;
            const dist = Math.hypot(dx, dy);
            // Hút nam châm khi lại gần
            if (dist < 115 && dist > 1) {
                item.x += (dx / dist) * 280 * dt;
                item.y += (dy / dist) * 280 * dt;
            }
            if (dist < 28) {
                const healed = Math.min(state.pve.maxHp - state.pve.hp, item.heal);
                state.pve.hp = Math.min(state.pve.maxHp, state.pve.hp + item.heal);
                state.pve.score += 50;
                spawnDamageNumber(state.pos.x, state.pos.y, healed > 0 ? healed : item.heal, '#34d399', false);
                state.sparks.push({
                    type: 'ring', x: state.pos.x, y: state.pos.y,
                    r: 8, maxR: 36, life: 0.25, maxLife: 0.25, color: '#10b981'
                });
                state.pve.pickups.splice(i, 1);
                continue;
            }
            const sx = centerX + item.x;
            const sy = centerY + item.y;
            const bob = Math.sin(state.time * 6 + i) * 2.5;
            underHTML += `
                <g transform="translate(${sx}, ${sy + bob})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="11" fill="#10b981" fill-opacity="0.22" stroke="#34d399" stroke-width="1.6" />
                    <rect x="-2" y="-6" width="4" height="12" rx="1" fill="#ffffff" />
                    <rect x="-6" y="-2" width="12" height="4" rx="1" fill="#ffffff" />
                </g>
            `;
        }
    }

    // 2. Bóng ảnh lướt (Dash Afterimages / Cloak Holo / Iai Blink)
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
        const ghost = state.afterimages[i];
        ghost.life -= dt;
        if (ghost.life <= 0) {
            state.afterimages.splice(i, 1);
            continue;
        }
        const alpha = (ghost.life / ghost.maxLife) * 0.48;
        const sx = centerX + ghost.x;
        const sy = centerY + ghost.y;
        underHTML += `
            <g transform="translate(${sx}, ${sy}) rotate(${ghost.angleDeg})" opacity="${alpha}">
                <polygon points="-18,-24 12,-20 22,0 12,20 -18,24 -10,0" fill="${ghost.color}" />
            </g>
        `;
    }

    // 3. Vỏ đạn văng ra mặt đất
    for (let i = state.casings.length - 1; i >= 0; i--) {
        const c = state.casings[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.91;
        c.vy *= 0.91;
        c.rot += c.vRot * dt;
        c.life -= dt;
        if (c.life <= 0) {
            state.casings.splice(i, 1);
            continue;
        }
        const sx = centerX + c.x;
        const sy = centerY + c.y;
        underHTML += `
            <rect x="${sx - 2.2}" y="${sy - 1}" width="4.5" height="2" fill="#fbbf24" 
                  opacity="${Math.min(1, c.life * 2)}" transform="rotate(${c.rot} ${sx} ${sy})" />
        `;
    }
    
    // 5. Hiệu ứng Buff đang duy trì quanh nhân vật (Aegis Bastion / Blade Tempest / Cloak Aura)
    if (state.activeBuffs.cloakTimer > 0) {
        const pulse = 0.45 + Math.sin(state.time * 16) * 0.2;
        overHTML += `
            <g transform="translate(${charScreenX}, ${charScreenY}) rotate(${charAngleDeg})" opacity="${pulse}">
                <polygon points="-22,-28 14,-24 28,0 14,24 -22,28 -12,0" fill="none" stroke="${state.colors.glow}" stroke-width="1.5" stroke-dasharray="6 4" />
            </g>
        `;
    }

    if (state.activeBuffs.tempestTimer > 0) {
        const orbitAngle = state.time * 460;
        const radius = 56;
        let bladesHTML = '';
        for (let b = 0; b < 4; b++) {
            const deg = orbitAngle + b * 90;
            const rad = (deg * Math.PI) / 180;
            const bx = state.pos.x + Math.cos(rad) * radius;
            const by = state.pos.y + Math.sin(rad) * radius;

            if (state.mode === 'pve') {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (Math.hypot(e.x - bx, e.y - by) <= e.radius + 12) {
                        damageEnemy(e, 38 * dt * 8, state.colors.glow, false, state.pos.x, state.pos.y, 45);
                    }
                }
            }

            bladesHTML += `
                <g transform="rotate(${deg}) translate(${radius}, 0)">
                    <polygon points="-6,-14 6,0 -6,14 -2,0" fill="${state.colors.glow}" />
                    <line x1="0" y1="-12" x2="0" y2="12" stroke="#ffffff" stroke-width="1.2" />
                </g>
            `;
        }
        overHTML += `
            <g transform="translate(${charScreenX}, ${charScreenY})" filter="url(#stage-glow)">
                <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${state.colors.glow}" stroke-width="1" stroke-dasharray="14 10" opacity="0.5" />
                ${bladesHTML}
            </g>
        `;
    }

    if (state.activeBuffs.aegisTimer > 0) {
        const pulse = 0.8 + Math.sin(state.time * 12) * 0.15;
        // Đẩy lùi bot cận chiến chạm vào khiên Aegis Bastion
        if (state.mode === 'pve') {
            const cos = Math.cos(state.angle);
            const sin = Math.sin(state.angle);
            const shieldX = state.pos.x + cos * 44;
            const shieldY = state.pos.y + sin * 44;
            state.pve.enemies.forEach(e => {
                if (Math.hypot(e.x - shieldX, e.y - shieldY) <= e.radius + 34) {
                    e.vx += cos * 480 * dt;
                    e.vy += sin * 480 * dt;
                }
            });
        }
        overHTML += `
            <g transform="translate(${charScreenX}, ${charScreenY}) rotate(${charAngleDeg})" opacity="${pulse}" filter="url(#stage-glow)">
                <path d="M 30,-52 L 50,-32 L 54,0 L 50,32 L 30,52 L 24,44 L 40,26 L 43,0 L 40,-26 L 24,-44 Z" fill="${state.colors.glow}" opacity="0.28" />
                <polyline points="30,-52 50,-32 54,0 50,32 30,52" fill="none" stroke="${state.colors.glow}" stroke-width="3.5" stroke-linejoin="round" />
                <polyline points="27,-46 45,-28 48,0 45,28 27,46" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="8 6" />
            </g>
        `;
    } else if (state.charClass === 'warden') {
        overHTML += `
            <g transform="translate(${charScreenX}, ${charScreenY}) rotate(${charAngleDeg + 180}) scale(0.5)" opacity="0.5" filter="url(#stage-glow)">
                <path d="M 30,-52 L 50,-32 L 54,0 L 50,32 L 30,52 L 24,44 L 40,26 L 43,0 L 40,-26 L 24,-44 Z" fill="${state.colors.glow}" opacity="0.28" />
                <polyline points="30,-52 50,-32 54,0 50,32 30,52" fill="none" stroke="${state.colors.glow}" stroke-width="3.5" stroke-linejoin="round" />
                <polyline points="27,-46 45,-28 48,0 45,28 27,46" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="8 6" />
            </g>
        `;
    }
    // 7. Phi tiêu Phantom Ricochet (Spectre E) - 1 đĩa
    if (state.glaives && state.glaives.length > 0) {
        for (const g of state.glaives) {
            const gx = centerX + g.x;
            const gy = centerY + g.y;
            overHTML += `
                <g transform="translate(${gx}, ${gy}) rotate(${g.spin})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="14" fill="none" stroke="${g.color}" stroke-width="3" />
                    <circle cx="0" cy="0" r="6.5" fill="none" stroke="#ffffff" stroke-width="1.4" />
                    <polygon points="0,-19 4,-11 -4,-11" fill="#ffffff" />
                    <polygon points="0,19 4,11 -4,11" fill="#ffffff" />
                    <polygon points="-19,0 -11,4 -11,-4" fill="#ffffff" />
                    <polygon points="19,0 11,4 11,-4" fill="#ffffff" />
                </g>
            `;
        }
    }

    // 7b. Disruption Field Aura (Spectre Q)
    if (state.disruptionFieldActive) {
        const progress = 1 - (state.disruptionFieldTimer / 5.0); // 0 to 1
        const pulseRadius = 230 + Math.sin(state.time * 8) * 6;
        const opacity = 0.12 + Math.sin(state.time * 10) * 0.06;
        const ringOpacity = 0.35 + Math.sin(state.time * 6) * 0.15;
        const fieldRadius = 225;
        
        // Use character screen position (follows player)
        const auraX = charScreenX;
        const auraY = charScreenY;
        
        overHTML += `
            <g transform="translate(${auraX}, ${auraY})" filter="url(#stage-glow)">
                <!-- Outer pulse ring -->
                <circle cx="0" cy="0" r="${pulseRadius}" fill="none" 
                    stroke="${state.colors.glow}" stroke-width="2" 
                    stroke-dasharray="10 5" opacity="${ringOpacity}">
                    <animate attributeName="stroke-dashoffset" values="0;-30" dur="1.2s" repeatCount="indefinite"/>
                </circle>
                <!-- Inner field -->
                <circle cx="0" cy="0" r="${fieldRadius}" fill="${state.colors.glow}" fill-opacity="${opacity * 0.25}"/>
                <!-- Scan lines -->
                <g stroke="${state.colors.glow}" stroke-width="1" opacity="${opacity}">
                    <line x1="-${fieldRadius}" y1="-45" x2="${fieldRadius}" y2="-45" stroke-dasharray="25 12">
                        <animate attributeName="y1" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                        <animate attributeName="y2" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                    </line>
                    <line x1="-${fieldRadius}" y1="0" x2="${fieldRadius}" y2="0" stroke-dasharray="25 12">
                        <animate attributeName="y1" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                        <animate attributeName="y2" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                    </line>
                    <line x1="-${fieldRadius}" y1="45" x2="${fieldRadius}" y2="45" stroke-dasharray="25 12">
                        <animate attributeName="y1" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                        <animate attributeName="y2" values="-${fieldRadius};${fieldRadius}" dur="2.5s" repeatCount="indefinite"/>
                    </line>
                </g>
                <!-- Center core -->
                <circle cx="0" cy="0" r="9" fill="${state.colors.glow}" opacity="0.85">
                    <animate attributeName="r" values="7;12;7" dur="1s" repeatCount="indefinite"/>
                </circle>
            </g>
        `;
    }

    // 8. Liềm Xích Phóng Lao Kusarigama (Kensei E)
    if (state.harpoon) {
        const h = state.harpoon;
        const cos = Math.cos(state.angle);
        const sin = Math.sin(state.angle);
        const rightX = -sin;
        const rightY = cos;
        const handX = state.pos.x + cos * 38 - rightX * 18;
        const handY = state.pos.y + sin * 38 - rightY * 18;

        if (h.phase === 'out') {
            h.dist += 1450 * dt;
            h.x = handX + h.dirX * h.dist;
            h.y = handY + h.dirY * h.dist;

            // Kiểm tra găm trúng bot đầu tiên
            if (state.mode === 'pve' && !h.hookedEnemy) {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (Math.hypot(e.x - h.x, e.y - h.y) <= e.radius + 14) {
                        h.hookedEnemy = e;
                        h.phase = 'pull';
                        damageEnemy(e, 38, h.color, false, handX, handY, 0);
                        break;
                    }
                }
            }

            if (h.phase === 'out' && h.dist >= h.maxDist) {
                h.phase = 'pull';
                state.shakeIntensity = Math.max(state.shakeIntensity, 4.5);
                state.sparks.push({
                    type: 'ring', x: h.x, y: h.y,
                    r: 6, maxR: 38, life: 0.24, maxLife: 0.24, color: h.color
                });
                for (let s = 0; s < 7; s++) {
                    const sa = Math.random() * Math.PI * 2;
                    state.sparks.push({
                        type: 'spark', x: h.x, y: h.y,
                        vx: Math.cos(sa) * 190, vy: Math.sin(sa) * 190,
                        life: 0.24, color: h.color
                    });
                }
            }
        } else {
            const toHandX = handX - h.x;
            const toHandY = handY - h.y;
            const dist = Math.hypot(toHandX, toHandY);
            if (dist < 26) {
                // Thu hồi xong: tung đòn xoay liềm kết thúc
                state.harpoon = null;
                const docked = charSvg.querySelector('#kusari-kunai-docked');
                if (docked) docked.setAttribute('opacity', '1');
                state.projectiles.push({
                    type: 'crescent_slash',
                    x: state.pos.x + cos * 42,
                    y: state.pos.y + sin * 42,
                    vx: cos * 180, vy: sin * 180,
                    angle: state.angle,
                    damage: 65,
                    hitIds: new Set(),
                    life: 0.22, maxLife: 0.22, color: h.color
                });
            } else {
                const pullSpd = 1650;
                h.x += (toHandX / dist) * pullSpd * dt;
                h.y += (toHandY / dist) * pullSpd * dt;
                if (h.hookedEnemy && h.hookedEnemy.hp > 0 && h.hookedEnemy.type !== 'boss') {
                    h.hookedEnemy.x = h.x;
                    h.hookedEnemy.y = h.y;
                    h.hookedEnemy.stunTimer = 0.4;
                }
            }
        }

        if (state.harpoon) {
            const hx1 = centerX + handX;
            const hy1 = centerY + handY;
            const hx2 = centerX + h.x;
            const hy2 = centerY + h.y;
            const kDeg = (h.angle * 180) / Math.PI;
            overHTML += `
                <g filter="url(#stage-glow)">
                    <line x1="${hx1}" y1="${hy1}" x2="${hx2}" y2="${hy2}" stroke="${h.color}" stroke-width="2.2" stroke-dasharray="6 3" />
                    <line x1="${hx1}" y1="${hy1}" x2="${hx2}" y2="${hy2}" stroke="#ffffff" stroke-width="0.9" opacity="0.7" />
                    <g transform="translate(${hx2}, ${hy2}) rotate(${kDeg})">
                        <polygon points="-10,0 2,-6 18,0 2,6" fill="${h.color}" />
                        <line x1="-6" y1="0" x2="15" y2="0" stroke="#ffffff" stroke-width="1.5" />
                    </g>
                </g>
            `;
        }
    }

    // 9. Tia laser ngắm mục tiêu sắc mảnh
    if (state.options.aimLine) {
        const startX = charScreenX + Math.cos(state.angle) * 48;
        const startY = charScreenY + Math.sin(state.angle) * 48;
        const endX = centerX + state.mouse.x;
        const endY = centerY + state.mouse.y;

        overHTML += `
            <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}" 
                  stroke="${state.colors.glow}" stroke-width="1.2" 
                  stroke-dasharray="10 5" stroke-opacity="0.45" />
        `;
    }

    // 10. Chùm tia Railgun (Spectre X)
    for (let i = state.beams.length - 1; i >= 0; i--) {
        const b = state.beams[i];
        b.life -= dt;
        if (b.life <= 0) {
            state.beams.splice(i, 1);
            continue;
        }
        const ratio = b.life / b.maxLife;
        const sx1 = centerX + b.x1;
        const sy1 = centerY + b.y1;
        const sx2 = centerX + b.x2;
        const sy2 = centerY + b.y2;
        if (b.charge) {
            // Helios: năng lượng tụ vào lõi sáng ở đầu súng
            const w = b.width || 6;
            const focus = b.focus || 0;
            const pulse = 0.78 + Math.sin(state.time * 34) * 0.22;
            const orbR = (w * 1.3 + focus * 6) * pulse;
            const dashOff = (state.time * 260) % 30;
            overHTML += `
                <g filter="url(#stage-glow)">
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${b.color}" stroke-width="${w * 2.1}" stroke-linecap="round" opacity="0.16" />
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${b.color}" stroke-width="${w}" stroke-linecap="round" opacity="0.6" />
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#ffffff" stroke-width="${Math.max(1, w * 0.5)}" stroke-linecap="round" />
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#ffffff" stroke-width="${Math.max(1, w * 0.4)}" stroke-linecap="round" stroke-dasharray="6 24" stroke-dashoffset="${-dashOff}" opacity="0.7" />
                    <circle cx="${sx1}" cy="${sy1}" r="${orbR * 1.8}" fill="${b.color}" opacity="0.28" />
                    <circle cx="${sx1}" cy="${sy1}" r="${orbR}" fill="${b.color}" opacity="0.7" />
                    <circle cx="${sx1}" cy="${sy1}" r="${orbR * 0.55}" fill="#ffffff" opacity="0.95" />
                </g>
            `;
        } else {
            const strokeW = 12 * ratio;
            const coreW = 4 * ratio;
            overHTML += `
                <g opacity="${ratio}" filter="url(#stage-glow)">
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${b.color}" stroke-width="${strokeW}" stroke-linecap="round" opacity="0.55" />
                    <line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#ffffff" stroke-width="${coreW}" stroke-linecap="round" />
                </g>
            `;
        }
    }

    // 11. Đạn năng lượng, Vệt chém, Cầu EMP, Tên lửa, Đạn Flak
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const proj = state.projectiles[i];
        if (proj.type === 'micro_missile' && state.mode === 'pve') {
            // --- Chọn / duy trì mục tiêu (tự tìm mới nếu mục tiêu cũ chết) ---
            let target = null;
            if (proj.targetId) {
                target = state.pve.enemies.find(e => e.id === proj.targetId);
                if (!target || target.hp <= 0) proj.targetId = null;
            }
            if (!proj.targetId) {
                const cx = proj.x, cy = proj.y;
                let best = null, bestDist = Infinity;
                const acquireR = proj.acquireRange || 750;
                for (const e of state.pve.enemies) {
                    const d = Math.hypot(e.x - cx, e.y - cy);
                    if (d > acquireR || d >= bestDist) continue;
                    bestDist = d;
                    best = e;
                }
                target = best;
                if (target) proj.targetId = target.id;
            }

            if (target) {
                // --- Dự báo chặn: bắn về nơi địch SẼ đến (dựa trên vận tốc địch) ---
                const leadTime = Math.min(0.45, Math.hypot(target.x - proj.x, target.y - proj.y) / (proj.speed || 600));
                const leadX = target.x + (target.vx || 0) * leadTime;
                const leadY = target.y + (target.vy || 0) * leadTime;
                const desired = Math.atan2(leadY - proj.y, leadX - proj.x);
                let diff = desired - proj.angle;
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;

                // --- Cua thích ứng: cua gắt khi xa, mịn khi gần (tránh quay vòng quanh mục tiêu) ---
                const dist = Math.hypot(target.x - proj.x, target.y - proj.y);
                const close = Math.min(1, dist / 140);
                const turn = (proj.turnRate || 5.5) * close * dt;
                proj.angle += Math.sign(diff) * Math.min(Math.abs(diff), turn);

                // --- Tăng tốc dần theo thời gian bay (cảm thuyết tên lửa thực) ---
                const age = proj.maxLife - proj.life;
                const ramp = Math.min(1, age / 0.55);
                const spd = 480 + ramp * 160 + (proj.speedAdd || 0);
                proj.vx = Math.cos(proj.angle) * spd;
                proj.vy = Math.sin(proj.angle) * spd;
            }
        }
        if (proj.type === 'odachi_whirlwind') {
            proj.x = state.pos.x;
            proj.y = state.pos.y;
            if (state.mode === 'pve') {
                for (let ep = state.pve.enemyProjectiles.length - 1; ep >= 0; ep--) {
                    const epProj = state.pve.enemyProjectiles[ep];
                    if (Math.hypot(epProj.x - state.pos.x, epProj.y - state.pos.y) <= 80) {
                        state.pve.enemyProjectiles.splice(ep, 1);
                    }
                }
            }
        } else if (proj.type === 'tsunami_wave') {
            // Expand wave radius over time
            const progress = 1 - (proj.life / proj.maxLife);
            proj.radius = proj.maxRadius * progress;
            
            // Apply damage and push to enemies in wave radius
            if (state.mode === 'pve' && proj.life > 0) {
                // Deflect enemy projectiles - redirect to tangential direction around wave
                for (let ep = state.pve.enemyProjectiles.length - 1; ep >= 0; ep--) {
                    const epProj = state.pve.enemyProjectiles[ep];
                    const dist = Math.hypot(epProj.x - proj.x, epProj.y - proj.y);
                    if (dist <= 10 + proj.radius && dist >= proj.radius - 40) {
                        // Calculate tangential direction (perpendicular to radius)
                        const toCenterX = proj.x - epProj.x;
                        const toCenterY = proj.y - epProj.y;
                        const centerDist = Math.hypot(toCenterX, toCenterY);
                        if (centerDist > 0) {
                            // Tangential: rotate 90 degrees (counter-clockwise)
                            const tangentX = -toCenterY / centerDist;
                            const tangentY = toCenterX / centerDist;
                            
                            // Blend current velocity with tangential (strong deflection)
                            const currentSpeed = Math.hypot(epProj.vx, epProj.vy);
                            const deflectStrength = 0.85;
                            epProj.vx = epProj.vx * (1 - deflectStrength) + tangentX * currentSpeed * deflectStrength;
                            epProj.vy = epProj.vy * (1 - deflectStrength) + tangentY * currentSpeed * deflectStrength;
                            
                            // Update angle to match new velocity
                            epProj.angle = Math.atan2(epProj.vy, epProj.vx);
                            
                            // Visual feedback
                            state.sparks.push({
                                type: 'spark', x: epProj.x, y: epProj.y,
                                vx: tangentX * 50, vy: tangentY * 50,
                                life: 0.15, color: proj.color
                            });
                        }
                    }
                }
                
                // Hit enemies
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (proj.hitIds && proj.hitIds.has(e.id)) continue;
                    
                    const dist = Math.hypot(e.x - proj.x, e.y - proj.y);
                    if (dist <= e.radius + proj.radius && dist >= proj.radius - 30) {
                        // Hit enemy with wave
                        if (proj.hitIds) proj.hitIds.add(e.id);
                        
                        damageEnemy(
                            e,
                            proj.damage || TSUNAMI_WAVE_DAMAGE,
                            proj.color,
                            false,
                            proj.x, proj.y,
                            0
                        );
                        
                        // Push enemy away from center
                        if (dist > 0) {
                            const pushX = (e.x - proj.x) / dist;
                            const pushY = (e.y - proj.y) / dist;
                            e.vx += pushX * proj.pushForce * dt;
                            e.vy += pushY * proj.pushForce * dt;
                        }
                        
                        // Visual hit effect
                        state.sparks.push({
                            type: 'ring', x: e.x, y: e.y,
                            r: 4, maxR: 28, life: 0.18, maxLife: 0.18, color: proj.color
                        });
                    }
                }
            }
        } else {
            // Chrono Disc (Phantom Base): hút kẻ địch vào tâm disc mentre bay
            if (proj.type === 'chrono_disc' && state.mode === 'pve') {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (e.hp <= 0) continue;
                    const d = Math.hypot(e.x - proj.x, e.y - proj.y);
                    if (d <= proj.radius + e.radius && d > 0) {
                        const pull = 500;
                        const ax = (proj.x - e.x) / d;
                        const ay = (proj.y - e.y) / d;
                        e.vx += ax * pull * dt;
                        e.vy += ay * pull * dt;
                    }
                }
            }
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;
        }
        proj.life -= dt;

        // Va chạm vũ khí người chơi với bot trong PvE Mode
        let consumed = false;
        if (state.mode === 'pve' && proj.life > 0) {
            const hitRadiusMap = {
                sniper_round: 10,
                empowered_sniper: 14,
                smg_bolt: 9,
                heavy_bolt: 12,
                flak_pellet: 11,
                micro_missile: 14,
                emp_orb: 16,
                crescent_slash: 44,
                odachi_whirlwind: 64 * (proj.scale || 1),
                mega_crescent: 68,
                air_slash: 28,
                glaive_shard: 12,
                helios_burst: 14,
                helios_blast: 16,
                tsunami_wave: 180,
                chrono_disc: 80,
                turret_laser: 10,
                flight_bomb: 22
            };
            const pRad = hitRadiusMap[proj.type];
            if (proj.type === 'helios_blast' || proj.type === 'helios_lance') {
                // Beam cố định: gây damage cho kẻ thù trên đoạn thẳng từ đầu súng
                // helios_lance: thiêu đốt theo tick (reset hitIds mỗi chu kỳ)
                if (proj.type === 'helios_lance') {
                    proj.tick = (proj.tick || 0) - dt;
                    if (proj.tick <= 0) {
                        proj.tick = 0.18;
                        if (proj.hitIds) proj.hitIds.clear();
                    }
                }
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (proj.hitIds && proj.hitIds.has(e.id)) continue;
                    const dx = e.x - proj.x;
                    const dy = e.y - proj.y;
                    const along = dx * Math.cos(proj.angle) + dy * Math.sin(proj.angle);
                    const perp = Math.abs(dx * Math.sin(proj.angle) - dy * Math.cos(proj.angle));
                    if (along > 0 && along < proj.beamLen && perp <= e.radius + (proj.width || 16)) {
                        if (proj.hitIds) proj.hitIds.add(e.id);
                        damageEnemy(
                            e,
                            proj.damage || 25,
                            proj.color,
                            Boolean(proj.isCrit),
                            proj.x, proj.y,
                            0
                        );
                        state.sparks.push({
                            type: 'spark', x: e.x, y: e.y,
                            vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120,
                            life: 0.2, color: proj.color
                        });
                    }
                }
            } else if (pRad) {
                for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                    const e = state.pve.enemies[ei];
                    if (proj.hitIds && proj.hitIds.has(e.id)) continue;
                    if (Math.hypot(e.x - proj.x, e.y - proj.y) <= e.radius + pRad) {
                        // Reactive + predictive sidestep dodge for ranged enemies at ideal distance
                        let dodged = false;
                        if ((e.type === 'trooper' || e.type === 'sniper') && e.idealDist) {
                            const distToPlayer = Math.hypot(e.x - state.pos.x, e.y - state.pos.y);
                            const distDiff = Math.abs(distToPlayer - e.idealDist);
                            // Different dodge capability per enemy type
                            const maxDodgeChance = e.type === 'trooper' ? 0.5 : 0.25; // Trooper 50%, Sniper 25%
                            if (distDiff <= 60) {
                                const dodgeChance = maxDodgeChance * (1 - distDiff / 60);
                                if (Math.random() < dodgeChance) {
                                    dodged = true;
                                    // Predictive sidestep: dodge perpendicular to projectile velocity + slight lead
                                    const projAngle = Math.atan2(proj.vy, proj.vx);
                                    const projSpeed = Math.hypot(proj.vx, proj.vy);
                                    // Choose direction: away from player if possible
                                    const toPlayerAngle = Math.atan2(e.y - state.pos.y, e.x - state.pos.x);
                                    const angleDiff = projAngle - toPlayerAngle;
                                    const normalizedDiff = ((angleDiff + Math.PI) % (2 * Math.PI)) - Math.PI;
                                    const sidestepDir = normalizedDiff > 0 ? 1 : -1;
                                    const sidestepAngle = projAngle + sidestepDir * Math.PI / 2;
                                    const sidestepDist = e.radius * 5.0;
                                    e.x += Math.cos(sidestepAngle) * sidestepDist;
                                    e.y += Math.sin(sidestepAngle) * sidestepDist;
                                    // Visual
                                    state.sparks.push({
                                        type: 'dodge_text', x: e.x, y: e.y - e.radius - 10,
                                        text: 'SIDESTEP', color: '#06b6d4', life: 0.5, vy: -50
                                    });
                                    state.sparks.push({
                                        type: 'ring', x: e.x, y: e.y,
                                        r: e.radius, maxR: e.radius * 4, life: 0.2, maxLife: 0.2, color: '#06b6d4'
                                    });
                                    // Strong speed boost after dodge
                                    e.vx += Math.cos(sidestepAngle) * 450;
                                    e.vy += Math.sin(sidestepAngle) * 450;
                                }
                            }
                        }
                        if (dodged) continue;
                        
                        if (proj.hitIds) proj.hitIds.add(e.id);

                        if (proj.type === 'emp_orb') {
                            proj.life = 0;
                            break;
                        } else if (proj.type === 'micro_missile') {
                            spawnExplosionDamage(proj.x, proj.y, 85, proj.damage || 60, proj.color);
                            proj.life = 0;
                            break;
                        } else if (proj.type === 'flak_pellet') {
                            spawnExplosionDamage(proj.x, proj.y, 44, proj.damage || 22, proj.color);
                            proj.life = 0;
                            break;
                        } else {
                            damageEnemy(
                                e,
                                proj.damage || 25,
                                proj.color,
                                Boolean(proj.isCrit),
                                proj.x - proj.vx * 0.02,
                                proj.y - proj.vy * 0.02,
                                proj.pierce ? 140 : 95
                            );
                            if (!proj.pierce) {
                                    consumed = true;
                                    break;
                            }
                        }
                    }
                }
            }
        }

        if (consumed) {
            state.sparks.push({
                type: 'spark', x: proj.x, y: proj.y,
                vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180,
                life: 0.18, color: proj.color
            });
            state.projectiles.splice(i, 1);
            continue;
        }

        if (proj.life <= 0) {
            if (proj.type === 'emp_orb') {
                state.shakeIntensity = 7.5;
                if (state.mode === 'pve') {
                    for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                        const e = state.pve.enemies[ei];
                        const d = Math.hypot(e.x - proj.x, e.y - proj.y);
                        if (d <= 125 + e.radius) {
                            // Hút nhẹ về tâm EMP và làm choáng 2.0s
                            e.x += (proj.x - e.x) * 0.35;
                            e.y += (proj.y - e.y) * 0.35;
                            e.stunTimer = Math.max(e.stunTimer, 2.0);
                            damageEnemy(e, 85, proj.color, true, proj.x, proj.y, 0);
                        }
                    }
                }
                for (let r = 0; r < 3; r++) {
                    state.sparks.push({
                        type: 'ring', x: proj.x, y: proj.y,
                        r: 8 + r * 10, maxR: 85 + r * 25,
                        life: 0.35 + r * 0.08, maxLife: 0.35 + r * 0.08,
                        color: proj.color
                    });
                }
                for (let a = 0; a < 14; a++) {
                    const ang = (Math.PI * 2 * a) / 14 + Math.random() * 0.3;
                    const spd = 160 + Math.random() * 190;
                    state.sparks.push({
                        type: 'spark', x: proj.x, y: proj.y,
                        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                        life: 0.35, color: proj.color
                    });
                }
            } else if (proj.type === 'micro_missile' || proj.type === 'flak_pellet') {
                state.sparks.push({
                    type: 'ring', x: proj.x, y: proj.y,
                    r: 4, maxR: proj.type === 'flak_pellet' ? 28 : 34,
                    life: 0.22, maxLife: 0.22, color: proj.color
                });
                for (let s = 0; s < 4; s++) {
                    const ang = Math.random() * Math.PI * 2;
                    state.sparks.push({
                        type: 'spark', x: proj.x, y: proj.y,
                        vx: Math.cos(ang) * 150, vy: Math.sin(ang) * 150,
                        life: 0.2, color: proj.color
                    });
                }
            } else if (proj.type === 'flight_bomb') {
                state.shakeIntensity = Math.max(state.shakeIntensity, 7);
                if (state.mode === 'pve') {
                    for (let ei = state.pve.enemies.length - 1; ei >= 0; ei--) {
                        const e = state.pve.enemies[ei];
                        const d = Math.hypot(e.x - proj.x, e.y - proj.y);
                        if (d <= 100 + e.radius) {
                            damageEnemy(e, proj.damage || 70, proj.color, true, proj.x, proj.y, 260);
                        }
                    }
                }
                for (let r = 0; r < 3; r++) {
                    state.sparks.push({
                        type: 'ring', x: proj.x, y: proj.y,
                        r: 8 + r * 10, maxR: 80 + r * 22,
                        life: 0.35 + r * 0.08, maxLife: 0.35 + r * 0.08,
                        color: proj.color
                    });
                }
                for (let a = 0; a < 12; a++) {
                    const ang = (Math.PI * 2 * a) / 12 + Math.random() * 0.3;
                    const spd = 150 + Math.random() * 180;
                    state.sparks.push({
                        type: 'spark', x: proj.x, y: proj.y,
                        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                        life: 0.35, color: proj.color
                    });
                }
            } else if (proj.type === 'chrono_disc' || proj.type === 'turret_laser') {
                state.sparks.push({
                    type: 'ring', x: proj.x, y: proj.y,
                    r: 6, maxR: 34, life: 0.22, maxLife: 0.22, color: proj.color
                });
            }
            state.projectiles.splice(i, 1);
            continue;
        }

        const sx = centerX + proj.x;
        const sy = centerY + proj.y;
        const deg = proj.angle * 180 / Math.PI;

        if (proj.type === 'sniper_round') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-30,-1.8 16,-1.8 24,0 16,1.8 -30,1.8" fill="${proj.color}" />
                    <line x1="-14" y1="0" x2="20" y2="0" stroke="#ffffff" stroke-width="1.3" />
                </g>
            `;
        } else if (proj.type === 'smg_bolt') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-18,-1.5 10,-1.5 16,0 10,1.5 -18,1.5" fill="${proj.color}" />
                    <line x1="-8" y1="0" x2="13" y2="0" stroke="#ffffff" stroke-width="1.1" />
                </g>
            `;
        } else if (proj.type === 'flak_pellet') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-12,-2.4 8,-2.4 13,0 8,2.4 -12,2.4" fill="${proj.color}" />
                    <circle cx="4" cy="0" r="2.2" fill="#ffffff" />
                </g>
            `;
        } else if (proj.type === 'empowered_sniper') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-46,-3.5 22,-3.5 34,0 22,3.5 -46,3.5" fill="${proj.color}" />
                    <line x1="-26" y1="0" x2="28" y2="0" stroke="#ffffff" stroke-width="2.2" />
                </g>
            `;
        } else if (proj.type === 'emp_orb') {
            const spin = state.time * 540;
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${spin})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="10" fill="${proj.color}" opacity="0.45" />
                    <polygon points="0,-12 12,0 0,12 -12,0" fill="none" stroke="#ffffff" stroke-width="1.6" />
                    <circle cx="0" cy="0" r="4.5" fill="#ffffff" />
                </g>
            `;
        } else if (proj.type === 'heavy_bolt') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-28,-4 16,-4 25,0 16,4 -28,4" fill="${proj.color}" />
                    <polygon points="-18,-1.8 14,-1.8 20,0 14,1.8 -18,1.8" fill="#ffffff" />
                </g>
            `;
        } else if (proj.type === 'chrono_disc') {
            const spin = (proj.spin || 0) + state.time * 720;
            const pulse = 0.6 + Math.sin(state.time * 10) * 0.3;
            const ringAlpha = 0.4 + Math.sin(state.time * 8) * 0.2;
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${spin})" filter="url(#stage-glow)">
                    <!-- Vòng ngoài hút - mờ -->
                    <circle cx="0" cy="0" r="50" fill="none" stroke="${proj.color}" stroke-width="2" stroke-dasharray="16 12" opacity="0.18" />
                    <circle cx="0" cy="0" r="36" fill="none" stroke="${proj.color}" stroke-width="1.5" stroke-dasharray="10 8" opacity="0.25" />
                    <!-- Vòng giữa - nhấp nháy nhẹ -->
                    <circle cx="0" cy="0" r="24" fill="none" stroke="${proj.color}" stroke-width="2" stroke-dasharray="6 4" opacity="${0.5 * pulse}" />
                    <!-- Tâm hút -->
                    <circle cx="0" cy="0" r="14" fill="${proj.color}" fill-opacity="${0.2 * pulse}" />
                    <circle cx="0" cy="0" r="7" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <!-- Mũi tên hướng vào tâm -->
                    <polygon points="0,-42 8,-32 -8,-32" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <polygon points="0,42 8,32 -8,32" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <polygon points="-42,0 -32,8 -32,-8" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <polygon points="42,0 32,8 32,-8" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <polygon points="-30,-30 -42,-42 -18,-42" fill="#ffffff" opacity="${0.7 * pulse}" />
                    <polygon points="30,-30 42,-42 18,-42" fill="#ffffff" opacity="${0.7 * pulse}" />
                    <polygon points="-30,30 -42,42 -18,42" fill="#ffffff" opacity="${0.7 * pulse}" />
                    <polygon points="30,30 42,42 18,42" fill="#ffffff" opacity="${0.7 * pulse}" />
                </g>
            `;
        } else if (proj.type === 'turret_laser') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <rect x="0" y="-4" width="2200" height="8" rx="4" fill="${proj.color}" opacity="0.35" />
                    <rect x="0" y="-2" width="2200" height="4" rx="2" fill="${proj.color}" opacity="0.8" />
                    <line x1="0" y1="0" x2="2200" y2="0" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="8 12" stroke-dashoffset="${-(state.time * 500) % 20}" opacity="0.9" />
                    <circle cx="0" cy="0" r="5" fill="${proj.color}" opacity="0.9" />
                </g>
            `;
        } else if (proj.type === 'flight_bomb') {
            const pulse = 0.6 + Math.sin(state.time * 20) * 0.3;
            overHTML += `
                <g transform="translate(${sx}, ${sy})" filter="url(#stage-glow)">
                    <circle cx="0" cy="0" r="12" fill="${proj.color}" fill-opacity="${0.35 * pulse}" />
                    <circle cx="0" cy="0" r="6" fill="${proj.color}" opacity="${0.8 * pulse}" />
                    <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
                </g>
            `;
        } else if (proj.type === 'micro_missile') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <line x1="-22" y1="0" x2="-6" y2="0" stroke="${proj.color}" stroke-width="2" opacity="0.6" />
                    <polygon points="-6,-2.5 8,-2.5 13,0 8,2.5 -6,2.5" fill="#ffffff" />
                    <circle cx="-6" cy="0" r="3" fill="${proj.color}" />
                </g>
            `;
        } else if (proj.type === 'crescent_slash') {
            const alpha = proj.life / proj.maxLife;
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" opacity="${alpha}" filter="url(#stage-glow)">
                    <path d="M -12,-48 Q 34,-28 42,0 Q 34,28 -12,48 Q 20,22 22,0 Q 20,-22 -12,-48 Z" fill="${proj.color}" />
                    <path d="M -4,-42 Q 30,-24 37,0 Q 30,24 -4,42" fill="none" stroke="#ffffff" stroke-width="2" />
                </g>
            `;
        } else if (proj.type === 'odachi_whirlwind') {
            const alpha = proj.life / proj.maxLife;
            const sc = proj.scale || 1.0;
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg}) scale(${sc})" opacity="${alpha}" filter="url(#stage-glow)">
                    <path d="M -38,-48 A 62 62 0 1 1 -38,48 Q 22,28 28,0 Q 22,-28 -38,-48 Z" fill="${proj.color}" opacity="0.85" />
                    <path d="M -32,-42 A 54 54 0 1 1 -32,42" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" />
                </g>
            `;
        } else if (proj.type === 'mega_crescent') {
            const alpha = Math.min(1, (proj.life / proj.maxLife) * 1.4);
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" opacity="${alpha}" filter="url(#stage-glow)">
                    <path d="M -18,-72 Q 46,-42 58,0 Q 46,42 -18,72 Q 26,32 30,0 Q 26,-32 -18,-72 Z" fill="${proj.color}" />
                    <path d="M -6,-62 Q 40,-36 50,0 Q 40,36 -6,62" fill="none" stroke="#ffffff" stroke-width="2.8" />
                </g>
            `;
        } else if (proj.type === 'cross_slash') {
            const alpha = proj.life / proj.maxLife;
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" opacity="${alpha}" filter="url(#stage-glow)">
                    <polygon points="-44,-34 48,30 44,34 -48,-30" fill="${proj.color}" />
                    <polygon points="-44,34 48,-30 44,-34 -48,30" fill="${proj.color}" />
                    <line x1="-40" y1="-31" x2="42" y2="31" stroke="#ffffff" stroke-width="2" />
                    <line x1="-40" y1="31" x2="42" y2="-31" stroke="#ffffff" stroke-width="2" />
                </g>
            `;
        } else if (proj.type === 'air_slash') {
            const alpha = proj.life / (proj.maxLife || 0.38);
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" opacity="${alpha}" filter="url(#stage-glow)">
                    <path d="M -10,-38 Q 30,-20 38,0 Q 30,20 -10,38 Q 18,18 20,0 Q 18,-18 -10,-38 Z" fill="${proj.color}" />
                    <path d="M -2,-32 Q 26,-16 32,0 Q 26,16 -2,32" fill="none" stroke="#ffffff" stroke-width="2" />
                </g>
            `;
        } else if (proj.type === 'glaive_shard') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-14,-2 8,-2 12,0 8,2 -14,2" fill="${proj.color}" />
                    <line x1="-6" y1="0" x2="10" y2="0" stroke="#ffffff" stroke-width="1.2" />
                </g>
            `;
        } else if (proj.type === 'helios_burst') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-22,-3 10,-3 16,0 10,3 -22,3" fill="${proj.color}" />
                    <line x1="-12" y1="0" x2="14" y2="0" stroke="#ffffff" stroke-width="1.5" />
                    ${proj.isCrit ? `<circle cx="8" cy="0" r="3" fill="#ffeb3b" />` : ''}
                </g>
            `;
        } else if (proj.type === 'tsunami_wave') {
            const progress = 1 - (proj.life / proj.maxLife);
            const curRadius = proj.radius + (proj.maxRadius - proj.radius) * progress;
            const waveAlpha = Math.max(0.15, 1 - progress * 0.6);
            
            // Update radius for damage detection
            proj.radius = curRadius;
            
            // Multiple concentric fill layers (inner more opaque)
            let layersHTML = '';
            const numLayers = 4;
            for (let l = 0; l < numLayers; l++) {
                const layerRadius = curRadius * (0.4 + (l / (numLayers - 1)) * 0.6); // 40% to 100%
                const layerOpacity = (0.05 + (l / (numLayers - 1)) * 0.18) * waveAlpha; // 5% to 23%
                
                layersHTML += `
                    <circle cx="0" cy="0" r="${layerRadius}" 
                            fill="${proj.color}" fill-opacity="${layerOpacity}" />
                `;
            }
            
            overHTML += `
                <g transform="translate(${sx}, ${sy})" opacity="${waveAlpha}" filter="url(#stage-glow)">
                    ${layersHTML}
                </g>
            `;
        } else if (proj.type === 'flak_micro') {
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" filter="url(#stage-glow)">
                    <polygon points="-8,-1.2 5,-1.2 7,0 5,1.2 -8,1.2" fill="${proj.color}" />
                    <circle cx="2" cy="0" r="1.5" fill="#ffffff" />
                </g>
            `;
        } else if (proj.type === 'helios_blast' || proj.type === 'helios_lance') {
            const isLance = proj.type === 'helios_lance';
            const alpha = isLance ? Math.min(1, (proj.life / proj.maxLife) * 1.6) : proj.life / proj.maxLife;
            const w = proj.width || 10;
            const len = proj.beamLen || 2000;
            const t = state.time;
            const flick = 0.9 + Math.sin(t * 50 + sx * 0.3) * 0.1;
            const pulse = isLance ? (0.8 + Math.sin(t * 30) * 0.2) : flick;
            const dashSpeed = isLance ? 520 : 900;
            const dashOff = (t * dashSpeed) % 46;
            const flareR = w * (isLance ? 0.3 : 0.36) * (0.85 + Math.sin(t * 26) * 0.15);
            overHTML += `
                <g transform="translate(${sx}, ${sy}) rotate(${deg})" opacity="${alpha}" filter="url(#stage-glow)">
                    <rect x="0" y="${-w * 0.95}" width="${len}" height="${w * 1.9}" rx="${w}" fill="${proj.color}" opacity="${0.16 * pulse}" />
                    <rect x="0" y="${-w * 0.6}" width="${len}" height="${w * 1.2}" rx="${w * 0.6}" fill="${proj.color}" opacity="${0.4 * pulse}" />
                    <rect x="0" y="${-w / 2}" width="${len}" height="${w}" rx="${w / 2}" fill="${proj.color}" opacity="${0.55 * pulse}" />
                    <rect x="0" y="${-w / 4}" width="${len}" height="${w / 2}" rx="${w / 4}" fill="#ffffff" opacity="${0.9 * pulse}" />
                    <line x1="0" y1="0" x2="${len}" y2="0" stroke="#ffffff" stroke-width="${Math.max(1, w * 0.28)}" stroke-linecap="round" stroke-dasharray="16 30" stroke-dashoffset="${-dashOff}" opacity="${0.6 * pulse}" />
                    <circle cx="0" cy="0" r="${flareR * 1.5}" fill="${proj.color}" opacity="0.28" />
                    <circle cx="0" cy="0" r="${flareR}" fill="${proj.color}" opacity="0.65" />
                    <circle cx="0" cy="0" r="${flareR * 0.5}" fill="#ffffff" opacity="0.95" />
                </g>
            `;
        }
    }

    // 12. Tia lửa & Sóng xung kích
    for (let i = state.sparks.length - 1; i >= 0; i--) {
        const sp = state.sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
            state.sparks.splice(i, 1);
            continue;
        }
        const sx = centerX + sp.x;
        const sy = centerY + sp.y;
        if (sp.type === 'ring') {
            const progress = 1 - (sp.life / sp.maxLife);
            const curR = sp.r + (sp.maxR - sp.r) * progress;
            underHTML += `
                <circle cx="${sx}" cy="${sy}" r="${curR}" fill="none" stroke="${sp.color}" 
                        stroke-width="2.2" opacity="${1 - progress}" />
            `;
        } else if (sp.type === 'dodge_text') {
            sp.y += sp.vy * dt;
            const alpha = Math.min(1, sp.life * 2);
            overHTML += `
                <text x="${sx}" y="${sy}" fill="${sp.color}" font-size="11" font-weight="bold" 
                      text-anchor="middle" font-family="JetBrains Mono, monospace" opacity="${alpha}"
                      stroke="#000" stroke-width="3" paint-order="stroke fill">
                    ${sp.text}
                </text>
            `;
        } else if (sp.type === 'helios_mote') {
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            const msx = centerX + sp.x;
            const msy = centerY + sp.y;
            const ma = Math.atan2(sp.vy, sp.vx);
            const sz = sp.size || 2;
            const tail = 5 + sz * 2.5;
            const alpha = Math.min(1, (sp.life / sp.maxLife) * 1.6);
            overHTML += `
                <g opacity="${alpha}" filter="url(#stage-glow)">
                    <line x1="${msx - Math.cos(ma) * tail}" y1="${msy - Math.sin(ma) * tail}" x2="${msx}" y2="${msy}" stroke="${sp.color}" stroke-width="${sz}" stroke-linecap="round" opacity="0.7" />
                    <circle cx="${msx}" cy="${msy}" r="${sz * 0.9}" fill="#ffffff" />
                </g>
            `;
        } else {
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            overHTML += `
                <circle cx="${sx}" cy="${sy}" r="1.9" fill="${sp.color}" opacity="${sp.life * 3}" />
            `;
        }
    }

    // --- FX mới: Phantom / Valkyrie / Titan (under layer) ---
    for (const s of state.shockwaves) {
        const progress = 1 - (s.life / s.maxLife);
        const curR = s.r + (s.maxR - s.r) * progress;
        underHTML += `
            <circle cx="${centerX + s.x}" cy="${centerY + s.y}" r="${curR}" fill="none"
                stroke="${s.color || state.colors.glow}" stroke-width="2.5"
                opacity="${1 - progress}" filter="url(#stage-glow)" />
        `;
    }
    for (const z of state.zones) {
        const pulse = 0.5 + Math.sin(state.time * 6) * 0.3;
        let zColor = z.color || state.colors.glow;
        let zDash = '';
        if (z.type === 'stasis') zColor = '#c084fc';
        if (z.type === 'mortar_drop') zColor = '#f97316';
        if (z.type === 'grav_trap') zDash = 'stroke-dasharray="12 6"';
        if (z.type === 'grav_saw') zDash = 'stroke-dasharray="4 4"';
        underHTML += `
            <g transform="translate(${centerX + z.x}, ${centerY + z.y})" filter="url(#stage-glow)">
                <circle cx="0" cy="0" r="${z.radius}" fill="${zColor}" fill-opacity="${0.12 * pulse}" />
                <circle cx="0" cy="0" r="${z.radius}" fill="none" stroke="${zColor}" stroke-width="2" opacity="${0.5 * pulse}" ${zDash} />
            </g>
        `;
    }
    for (const w of state.walls) {
        underHTML += `
            <line x1="${centerX + w.x1}" y1="${centerY + w.y1}" x2="${centerX + w.x2}" y2="${centerY + w.y2}"
                stroke="#f97316" stroke-width="5" stroke-linecap="round" opacity="0.9" filter="url(#stage-glow)" />
            <line x1="${centerX + w.x1}" y1="${centerY + w.y1}" x2="${centerX + w.x2}" y2="${centerY + w.y2}"
                stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.6" />
        `;
    }

    // --- FX mới: vết chém, tháp pháo, phi dao blink (over layer) ---
    for (const sl of state.slashes) {
        const alpha = sl.life / sl.maxLife;
        overHTML += `
            <line x1="${centerX + sl.x1}" y1="${centerY + sl.y1}" x2="${centerX + sl.x2}" y2="${centerY + sl.y2}"
                stroke="${sl.color || state.colors.glow}" stroke-width="7" stroke-linecap="round" opacity="${alpha}" filter="url(#stage-glow)" />
            <line x1="${centerX + sl.x1}" y1="${centerY + sl.y1}" x2="${centerX + sl.x2}" y2="${centerY + sl.y2}"
                stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="${alpha * 0.9}" />
        `;
    }
    for (const t of state.turrets) {
        const pulse = 0.6 + Math.sin(state.time * 10) * 0.3;
        overHTML += `
            <g transform="translate(${centerX + t.x}, ${centerY + t.y})" filter="url(#stage-glow)">
                <circle cx="0" cy="0" r="13" fill="#111827" stroke="${t.color || state.colors.glow}" stroke-width="2" opacity="${0.9 * pulse}" />
                <rect x="-4" y="-4" width="8" height="8" fill="${t.color || state.colors.glow}" opacity="0.9" />
                <circle cx="0" cy="0" r="26" fill="none" stroke="${t.color || state.colors.glow}" stroke-width="1" stroke-dasharray="6 4" opacity="${0.35 * pulse}" />
            </g>
        `;
    }
    if (state.activeBlinkDagger) {
        const dg = state.activeBlinkDagger;
        const dDeg = (dg.angle * 180) / Math.PI;
        overHTML += `
            <g transform="translate(${centerX + dg.x}, ${centerY + dg.y}) rotate(${dDeg})" filter="url(#stage-glow)">
                <circle cx="0" cy="0" r="14" fill="${dg.color || state.colors.glow}" opacity="0.35" />
                <polygon points="-14,0 6,-12 32,0 6,12" fill="${dg.color || state.colors.glow}" />
                <line x1="-10" y1="0" x2="28" y2="0" stroke="#ffffff" stroke-width="2.5" />
                <circle cx="0" cy="0" r="5" fill="#ffffff" opacity="0.95" />
            </g>
        `;
    }

    fxUnderLayer.innerHTML = underHTML;
    fxOverLayer.innerHTML = overHTML;
}
