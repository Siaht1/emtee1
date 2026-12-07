/**
 * Sát thương: số damage, nổ, đánh/giết kẻ địch, người chơi nhận sát thương
 */

function spawnDamageNumber(x, y, amount, color = '#ffffff', isCrit = false) {
    if (state.mode !== 'pve') return;
    state.pve.damageNumbers.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - 18,
        vy: -55 - Math.random() * 20,
        text: isCrit ? `${Math.round(amount)}!` : `${Math.round(amount)}`,
        color: color,
        isCrit: isCrit,
        life: 0.72,
        maxLife: 0.72
    });
}

function spawnExplosionDamage(x, y, radius, damage, color) {
    if (state.mode !== 'pve') return;
    for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
        const e = state.pve.enemies[i];
        const d = Math.hypot(e.x - x, e.y - y);
        if (d <= radius + e.radius) {
            damageEnemy(e, damage, color, false, x, y, 220);
        }
    }
}

function spawnDamageText(x, y, text, color = '#ffffff', size = 13) {
    if (state.mode !== 'pve') return;
    state.pve.damageNumbers.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 16,
        vy: -48,
        text,
        color,
        size,
        life: 0.75,
        maxLife: 0.75
    });
}

function damageEnemyInCircle(cx, cy, radius, dmg, knockback, stun = 0) {
    if (state.mode !== 'pve') return 0;
    let hitCount = 0;
    for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
        const e = state.pve.enemies[i];
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - cx, e.y - cy) <= radius + e.radius) {
            damageEnemy(e, dmg, state.colors.glow, false, cx, cy, knockback, stun);
            hitCount++;
        }
    }
    return hitCount;
}

function damageEnemyOnSegment(x1, y1, x2, y2, thickness, dmg, knockback) {
    if (state.mode !== 'pve') return 0;
    let hitCount = 0;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    for (let i = state.pve.enemies.length - 1; i >= 0; i--) {
        const e = state.pve.enemies[i];
        if (e.hp <= 0) continue;
        if (distToSegment(e.x, e.y, x1, y1, x2, y2) <= thickness + e.radius) {
            damageEnemy(e, dmg, state.colors.glow, true, x1, y1, knockback, 0);
            hitCount++;
        }
    }
    return hitCount;
}

function damageEnemy(enemy, amount, color = '#ffffff', isCrit = false, sourceX = null, sourceY = null, knockback = 90, stunTime = 0) {
    if (state.mode !== 'pve' || enemy.hp <= 0) return;

    // Stasis Field (Phantom C): hút & dồn sát thương thay vì trừ HP trực tiếp
    for (const z of state.zones) {
        if (z.type === 'stasis' && Math.hypot(enemy.x - z.x, enemy.y - z.y) <= z.radius + enemy.radius) {
            z.storedDmg = (z.storedDmg || 0) + amount;
            spawnDamageText(enemy.x, enemy.y, `STASIS +${amount}`, '#c084fc', 11);
            return;
        }
    }

    let finalDmg = amount;
    let blockedByShield = false;
    let shieldAbsorbed = false;

    // Juggernaut Boss Phase 2: Shield absorbs damage first (300 shield)
    if (enemy.type === 'juggernaut' && enemy.phase === 2 && enemy.shield > 0) {
        const shieldDmg = Math.min(enemy.shield, finalDmg);
        enemy.shield -= shieldDmg;
        finalDmg -= shieldDmg;
        shieldAbsorbed = true;
        
        if (enemy.shield <= 0) {
            enemy.shieldBroken = true;
            enemy.shieldRegenTimer = 8.0;
        }
    }

    // Juggernaut Boss frontal shield: 60% damage reduction from front (120 degree cone)
    if (enemy.type === 'juggernaut' && sourceX !== null && sourceY !== null) {
        const angleFromBoss = Math.atan2(sourceY - enemy.y, sourceX - enemy.x);
        let angleDiff = angleFromBoss - enemy.angle;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        if (Math.abs(angleDiff) < 0.95) { // ~108 degrees
            finalDmg = Math.max(2, Math.round(finalDmg * 0.4));
            blockedByShield = true;
        }
    }
    
    // Regular boss frontal shield
    if (enemy.type === 'boss' && sourceX !== null && sourceY !== null) {
        const angleFromBoss = Math.atan2(sourceY - enemy.y, sourceX - enemy.x);
        let angleDiff = angleFromBoss - enemy.angle;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        if (Math.abs(angleDiff) < 0.95) {
            finalDmg = Math.max(2, Math.round(amount * 0.4));
            blockedByShield = true;
        }
    }

    enemy.hp -= finalDmg;
    enemy.flashTimer = 0.1;
    if (stunTime > 0) enemy.stunTimer = Math.max(enemy.stunTimer, stunTime);

    if (state.charClass === 'kensei') {
        const maxHp = CLASS_MAX_HP[state.charClass] || 100;
        state.pve.hp = Math.min(maxHp, state.pve.hp + finalDmg * 0.03);
    }

    if (sourceX !== null && sourceY !== null && knockback > 0) {
        const resist = (enemy.type === 'boss' || enemy.type === 'juggernaut') ? 0.15 : 1.0;
        const ang = Math.atan2(enemy.y - sourceY, enemy.x - sourceX);
        enemy.vx += Math.cos(ang) * knockback * resist;
        enemy.vy += Math.sin(ang) * knockback * resist;
    }

    spawnDamageNumber(
        enemy.x,
        enemy.y,
        finalDmg,
        shieldAbsorbed ? '#fbbf24' : (blockedByShield ? '#94a3b8' : (isCrit ? '#facc15' : color)),
        isCrit
    );

    if (enemy.hp <= 0) {
        killEnemy(enemy);
    }
}

function killEnemy(enemy) {
    const idx = state.pve.enemies.indexOf(enemy);
    if (idx !== -1) state.pve.enemies.splice(idx, 1);

    // Minions don't give kills/score/drops
    if (!enemy.isMinion) {
        state.pve.kills++;
        state.pve.score += enemy.scoreValue;
    }
    state.shakeIntensity = Math.max(state.shakeIntensity, enemy.type === 'juggernaut' ? 14 : (enemy.type === 'boss' ? 11 : 4.2));

    // Vụ nổ hạt vector khi hạ gục bot
    state.sparks.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        r: 8,
        maxR: enemy.type === 'juggernaut' ? 120 : (enemy.type === 'boss' ? 88 : 44),
        life: 0.32,
        maxLife: 0.32,
        color: enemy.accentColor
    });
    const sparkCount = enemy.type === 'juggernaut' ? 30 : (enemy.type === 'boss' ? 22 : 10);
    for (let i = 0; i < sparkCount; i++) {
        const a = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.3;
        const spd = 120 + Math.random() * 210;
        state.sparks.push({
            type: 'spark',
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.32 + Math.random() * 0.15,
            color: enemy.accentColor
        });
    }

    // Rơi vật phẩm Nano-Medkit (+20 HP)
    // Minions don't drop items
    if (!enemy.isMinion) {
        const dropChance = enemy.type === 'juggernaut' ? 1.0 : (enemy.type === 'boss' ? 1.0 : 0.28);
        if (Math.random() < dropChance) {
            state.pve.pickups.push({
                x: enemy.x,
                y: enemy.y,
                heal: enemy.type === 'juggernaut' ? 60 : (enemy.type === 'boss' ? 45 : 20),
                life: 14.0
            });
        }
    }
}

function damagePlayer(amount, sourceX = null, sourceY = null) {
    if (state.mode !== 'pve') return;
    // Bất tử khi đang lướt Dash hoặc vừa nhận sát thương
    if (state.dashTimer > 0 || state.pve.invulnTimer > 0 || state.invulnTimer > 0) return;

    let finalDmg = amount;
    let shieldBlocked = false;

    // Kensei Blade Tempest (C) - Damage reduction 40%
    if (state.charClass === 'kensei' && state.activeBuffs.tempestTimer > 0) {
        finalDmg = Math.round(amount * 0.6);
    }

    // Warden Aegis Bastion (Z) hoặc Khiên trái tự động chặn đạn từ phía trước
    if (state.charClass === 'warden' && sourceX !== null && sourceY !== null) {
        const angleToSource = Math.atan2(sourceY - state.pos.y, sourceX - state.pos.x);
        let diff = angleToSource - state.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;

        if (state.activeBuffs.aegisTimer && Math.abs(diff) < 1.15) {
            finalDmg = 0;
            shieldBlocked = true;
        } else if (!state.activeBuffs.aegisTimer && Math.abs(diff) > 2.6) {
            finalDmg = Math.max(2, Math.round(amount * 0.5));
            shieldBlocked = true;
        }
    }

    if (shieldBlocked && sourceX !== null && sourceY !== null) {
        state.sparks.push({
            type: 'ring',
            x: (state.pos.x + sourceX) * 0.5,
            y: (state.pos.y + sourceY) * 0.5,
            r: 4,
            maxR: 26,
            life: 0.2,
            maxLife: 0.2,
            color: state.colors.glow
        });
    }

    if (finalDmg <= 0) return;

    state.pve.hp = Math.max(0, state.pve.hp - finalDmg);
    state.pve.invulnTimer = 0.42;
    state.pve.hitFlashTimer = 0.16;
    state.shakeIntensity = Math.max(state.shakeIntensity, 6.5);

    if (sourceX !== null && sourceY !== null) {
        const pushAng = Math.atan2(state.pos.y - sourceY, state.pos.x - sourceX);
        state.vel.x += Math.cos(pushAng) * 190;
        state.vel.y += Math.sin(pushAng) * 190;
    }

    if (state.pve.hp <= 0) {
        triggerGameOver();
    }
}
