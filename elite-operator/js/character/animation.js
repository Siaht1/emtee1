/**
 * Hoạt ảnh các bộ phận nhân vật
 */

function updateAnimationParts(dt, speed) {
    const torso = charSvg.querySelector('#part-torso');
    const head = charSvg.querySelector('#part-head');
    const scarf = charSvg.querySelector('#part-scarf');
    const weaponGroup = charSvg.querySelector('#part-weapon-group');
    const footLeft = charSvg.querySelector('#foot-left');
    const footRight = charSvg.querySelector('#foot-right');

    if (state.activeBuffs.cloakTimer > 0) {
        charSvg.setAttribute('opacity', '0.28');
    } else {
        charSvg.removeAttribute('opacity');
    }

    // 1. Nhịp thở chiến thuật
    const breath = state.options.idleAnim ? Math.sin(state.time * 4.2) * 0.025 : 0;
    if (torso) {
        torso.setAttribute('transform', `translate(70, 70) scale(${1 + breath}, ${1 - breath * 0.6}) translate(-70, -70)`);
    }
    if (head) {
        const scan = state.options.idleAnim ? Math.sin(state.time * 2.0) * 2.0 : 0;
        head.setAttribute('transform', `rotate(${scan} 70 70)`);
    }

    // 2. Vật lý khăn choàng
    if (scarf) {
        const windWave = Math.sin(state.time * 7) * (2.5 + speed * 0.025);
        const turnLag = Math.max(-18, Math.min(18, -state.angularVel * 2.8));
        const scarfAngle = windWave + turnLag;
        const stretchX = 1 + Math.min(0.28, speed * 0.0006);
        scarf.setAttribute('transform', `translate(55, 70) rotate(${scarfAngle}) scale(${stretchX}, 1) translate(-55, -70)`);
    }

    // 3. Bước chân chiến thuật
    if (speed > 8) {
        state.walkCycle += dt * (speed * 0.065);
        const stride = Math.sin(state.walkCycle) * 8;
        if (footLeft) footLeft.setAttribute('transform', `translate(${stride}, 0)`);
        if (footRight) footRight.setAttribute('transform', `translate(${-stride}, 0)`);
    } else {
        if (footLeft) footLeft.setAttribute('transform', `translate(0, 0)`);
        if (footRight) footRight.setAttribute('transform', `translate(0, 0)`);
    }

    // 4. Hoạt ảnh Vũ Khí (Base + Q + E)
    if (state.isAttacking) {
        const tempestBoost = (state.charClass === 'kensei' && state.activeBuffs.tempestTimer > 0) ? 1.5 : 1.0;
        const attackSpeed =
            (state.charClass === 'kensei' && state.weaponSlot === 'Q') ? 3.8 * tempestBoost :
            (state.charClass === 'kensei') ? 5.2 * tempestBoost :
            (state.charClass === 'warden' && state.weaponSlot === 'base') ? 3.5 :
            (state.charClass === 'warden') ? 6.8 : 5.8;
        state.attackProgress += dt * attackSpeed;
        if (state.attackProgress >= 1) {
            state.isAttacking = false;
            state.attackProgress = 0;
        }
    }

    if (state.spinSlashTimer > 0) {
        state.spinSlashTimer = Math.max(0, state.spinSlashTimer - dt);
    }

    if (weaponGroup) {
        const p = state.attackProgress;
        if (state.charClass === 'spectre') {
            if (state.weaponSlot === 'base') {
                const recoil = p > 0 ? Math.sin(p * Math.PI) * -6.5 : 0;
                weaponGroup.setAttribute('transform', `translate(${recoil}, 0)`);
                const flash = charSvg.querySelector('#muzzle-flash');
                if (flash) flash.setAttribute('opacity', (p > 0 && p < 0.28) ? '1' : '0');
            } else if (state.weaponSlot === 'Q') {
                // Giật luân phiên tay trái / tay phải của Twin Fang SMGs
                const leftGroup = charSvg.querySelector('#smg-left-group');
                const rightGroup = charSvg.querySelector('#smg-right-group');
                const flashL = charSvg.querySelector('#muzzle-flash-left');
                const flashR = charSvg.querySelector('#muzzle-flash-right');
                const recL = state.smgFlashLeft > 0 ? -4.5 : 0;
                const recR = state.smgFlashRight > 0 ? -4.5 : 0;
                if (leftGroup) leftGroup.setAttribute('transform', `translate(${recL}, 0)`);
                if (rightGroup) rightGroup.setAttribute('transform', `translate(${recR}, 0)`);
                if (flashL) flashL.setAttribute('opacity', state.smgFlashLeft > 0 ? '1' : '0');
                if (flashR) flashR.setAttribute('opacity', state.smgFlashRight > 0 ? '1' : '0');
            } else if (state.weaponSlot === 'E') {
                const flick = p > 0 ? Math.sin(p * Math.PI) * 14 : 0;
                weaponGroup.setAttribute('transform', `rotate(${flick} 70 70)`);
            }
        } else if (state.charClass === 'warden') {
            const cannon = charSvg.querySelector('#warden-cannon');
            if (state.weaponSlot === 'base') {
                const recoil = p > 0 ? Math.sin(p * Math.PI) * -7.5 : 0;
                if (cannon) cannon.setAttribute('transform', `translate(${recoil}, 0)`);
                const flash = charSvg.querySelector('#muzzle-flash');
                if (flash) flash.setAttribute('opacity', (p > 0 && p < 0.35) ? '1' : '0');
            } else if (state.weaponSlot === 'Q') {
                const recoil = p > 0 ? Math.sin(p * Math.PI) * -10.5 : 0;
                if (cannon) cannon.setAttribute('transform', `translate(${recoil}, 0)`);
                const flash = charSvg.querySelector('#muzzle-flash');
                if (flash) flash.setAttribute('opacity', (p > 0 && p < 0.38) ? '1' : '0');
            } else if (state.weaponSlot === 'E') {
                const vib = state.heliosChannelTime > 0 ? (Math.random() - 0.5) * 1.8 : 0;
                if (cannon) cannon.setAttribute('transform', `translate(-2, ${vib})`);
            }
        } else if (state.charClass === 'kensei') {
            if (state.spinSlashTimer > 0) {
                const spinProg = 1 - (state.spinSlashTimer / 0.26);
                weaponGroup.setAttribute('transform', `rotate(${spinProg * 360} 70 70)`);
            } else if (state.weaponSlot === 'Q') {
                // Tsunami Slash: hold large sword behind back
                const windup = 35;
                weaponGroup.setAttribute('transform', `rotate(${windup} 70 70)`);
            } else if (state.weaponSlot === 'E') {
                const thrust = p > 0 ? Math.sin(p * Math.PI) * 6 : 0;
                weaponGroup.setAttribute('transform', `translate(${thrust}, 0)`);
            } else {
                const swingAngle = p > 0 ? Math.sin(p * Math.PI) * -115 : 0;
                weaponGroup.setAttribute('transform', `rotate(${swingAngle} 70 70)`);
            }
        }
    }
}
