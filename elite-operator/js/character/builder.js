/**
 * Bộ dựng đồ họa vector nhân vật (9 mẫu vũ khí)
 */

// --- 6. BỘ DỰNG ĐỒ HỌA VECTOR ĐIÊU KHẮC (HỖ TRỢ ĐẦY ĐỦ 9 MẪU VŨ KHÍ) ---
function buildCharacterSVG() {
    const { primary, secondary, glow, weapon, outline } = state.colors;
    const wSlot = state.weaponSlot;
    const primaryDeep = adjustHexColor(primary, -26);
    const primaryHi = adjustHexColor(primary, 32);
    const primaryRim = adjustHexColor(primary, 65);
    const secondaryDeep = adjustHexColor(secondary, -28);
    const secondaryHi = adjustHexColor(secondary, 28);
    const secondaryRim = adjustHexColor(secondary, 60);
    const weaponDeep = adjustHexColor(weapon, -32);
    const weaponHi = adjustHexColor(weapon, 34);
    const glowBright = adjustHexColor(glow, 85);

    const defsLayer = `
        <defs>
            <filter id="optic-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.9" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id="armor-grad" x1="0%" y1="15%" x2="100%" y2="85%">
                <stop offset="0%" stop-color="${primaryHi}" />
                <stop offset="52%" stop-color="${primary}" />
                <stop offset="100%" stop-color="${primaryDeep}" />
            </linearGradient>
            <linearGradient id="pauldron-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${secondaryHi}" />
                <stop offset="55%" stop-color="${secondary}" />
                <stop offset="100%" stop-color="${secondaryDeep}" />
            </linearGradient>
            <linearGradient id="weapon-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="${weaponHi}" />
                <stop offset="48%" stop-color="${weapon}" />
                <stop offset="100%" stop-color="${weaponDeep}" />
            </linearGradient>
            <linearGradient id="energy-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="${glow}" />
                <stop offset="55%" stop-color="${glowBright}" />
                <stop offset="100%" stop-color="#ffffff" />
            </linearGradient>
        </defs>
    `;

    // Lớp 1: Bóng đổ chiến thuật
    let shadowLayer = '';
    if (state.options.idleAnim) {
        if (state.charClass === 'warden') {
            shadowLayer = `<polygon id="part-shadow" points="42,35 84,35 95,52 95,88 84,105 42,105 34,88 34,52" fill="#010308" opacity="0.65" />`;
        } else {
            shadowLayer = `<polygon id="part-shadow" points="48,41 79,41 89,56 89,86 79,101 48,101 40,86 40,56" fill="#010308" opacity="0.62" />`;
        }
    }

    // Lớp 2: Khăn choàng / Áo choàng động (thiết kế uốn lượn mềm + viền phát sáng)
    let scarfLayer = '';

    // Lớp 3: Giày chiến thuật bọc thép
    const feetLayer = `
        <g id="part-feet">
            <g id="foot-left">
                <polygon points="59,45 77,45 82,48.5 82,53 59,53" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="72" y1="46" x2="72" y2="52" stroke="${secondaryHi}" stroke-width="1.2" />
            </g>
            <g id="foot-right">
                <polygon points="59,87 82,87 82,91.5 77,95 59,95" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="72" y1="88" x2="72" y2="94" stroke="${secondaryHi}" stroke-width="1.2" />
            </g>
        </g>
    `;

    let torsoAndArmsLayer = '';
    let headLayer = '';

    if (state.charClass === 'spectre') {
        // =========================================================================
        // LỚP 1: SPECTRE (Thân giáp + 3 Vũ Khí: Base SR-9 / Q Twin Fang / E Holo-Glaive)
        // =========================================================================
        const discsReady = state.glaives.length === 0;
        let spectreWeaponSVG = '';
        if (wSlot === 'base') {
            spectreWeaponSVG = `
                <polygon points="73,44 83,49 85,57 76,54" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="81,51 87,54 88,61 82,58" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="84,56 96,65 94,70 82,61" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="91,64 98,64 99,70 91,70" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="74,95 83,89 82,81 74,86" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="77,84 82,76 76,74 73,82" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="75,73 82,73 82,79 75,79" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="60,70 76,69.5 76,76.5 60,76" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <rect x="63" y="71.5" width="9" height="3" fill="${primaryDeep}" />
                <polygon points="85,76 92,76 94,81 87,81" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.6" />

                <polygon points="75,68.5 107,68.5 110,70.5 110,75.5 107,77.5 75,77.5" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <line x1="78" y1="70.5" x2="106" y2="70.5" stroke="${weaponHi}" stroke-width="1.2" />
                <line x1="99" y1="73" x2="106" y2="73" stroke="${glow}" stroke-width="1.4" />

                <polygon points="80,66.5 98,66.5 101,65.5 101,71.5 98,70.5 80,70.5" fill="${primaryDeep}" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <line x1="83" y1="68" x2="96" y2="68" stroke="${secondaryHi}" stroke-width="1" />
                <circle cx="100" cy="68.5" r="1.5" fill="${glow}" filter="url(#optic-glow)" />

                <polygon points="110,70 131,70.5 131,75.5 110,76" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="114" y1="73" x2="127" y2="73" stroke="${glow}" stroke-width="1.3" filter="url(#optic-glow)" />
                <line x1="128" y1="70.5" x2="128" y2="75.5" stroke="${weaponHi}" stroke-width="1.2" />

                <rect x="97" y="77.5" width="9" height="2.6" rx="0.5" fill="${glow}" filter="url(#optic-glow)" />
                <polygon id="muzzle-flash" points="132,73 140,66 136,73 140,73 136,73 140,80" fill="${glow}" opacity="0" />
            `;
        } else if (wSlot === 'Q') {
            spectreWeaponSVG = `
                <g id="smg-left-group">
                    <polygon points="73,45 86,47 87,54 75,52" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <polygon points="83,47 91,47 91,54 83,54" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                    <polygon points="85,46 112,47 115,49 115,53 112,55 85,55" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <polygon points="94,43 102,43 103,46.5 93,46.5" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.5" />
                    <rect x="115" y="48.5" width="8" height="4" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.6" />
                    <line x1="92" y1="51" x2="111" y2="51" stroke="${glow}" stroke-width="1.5" filter="url(#optic-glow)" />
                    <polygon id="muzzle-flash-left" points="124,50.5 133,45 129,50.5 133,56" fill="${glow}" opacity="0" />
                </g>
                <g id="smg-right-group">
                    <polygon points="73,95 86,93 87,86 75,88" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <polygon points="83,86 91,86 91,93 83,93" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                    <polygon points="85,85 112,85 115,87 115,91 112,93 85,94" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <polygon points="94,93.5 102,93.5 103,97 93,97" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.5" />
                    <rect x="115" y="87.5" width="8" height="4" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.6" />
                    <line x1="92" y1="89" x2="111" y2="89" stroke="${glow}" stroke-width="1.5" filter="url(#optic-glow)" />
                    <polygon id="muzzle-flash-right" points="124,89.5 133,84 129,89.5 133,95" fill="${glow}" opacity="0" />
                </g>
            `;
        } else {
            spectreWeaponSVG = `
                <polygon points="73,44 83,49 85,57 76,54" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="81,51 87,54 88,61 82,58" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="84,56 96,65 94,70 82,61" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="91,64 98,64 99,70 91,70" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="74,95 83,89 82,81 74,86" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="77,84 82,76 76,74 73,82" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="75,73 82,73 82,79 75,79" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="60,70 76,69.5 76,76.5 60,76" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <rect x="63" y="71.5" width="9" height="3" fill="${primaryDeep}" />
                <polygon points="85,76 92,76 94,81 87,81" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.6" />

                <polygon points="75,68.5 107,68.5 110,70.5 110,75.5 107,77.5 75,77.5" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <line x1="78" y1="70.5" x2="106" y2="70.5" stroke="${weaponHi}" stroke-width="1.2" />
                <line x1="99" y1="73" x2="106" y2="73" stroke="${glow}" stroke-width="1.4" />

                <polygon points="80,66.5 98,66.5 101,65.5 101,71.5 98,70.5 80,70.5" fill="${primaryDeep}" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <line x1="83" y1="68" x2="96" y2="68" stroke="${secondaryHi}" stroke-width="1" />
                <circle cx="100" cy="68.5" r="1.5" fill="${glow}" filter="url(#optic-glow)" />

                <polygon points="110,70 131,70.5 131,75.5 110,76" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="114" y1="73" x2="127" y2="73" stroke="${glow}" stroke-width="1.3" filter="url(#optic-glow)" />
                <line x1="128" y1="70.5" x2="128" y2="75.5" stroke="${weaponHi}" stroke-width="1.2" />

                <rect x="97" y="77.5" width="9" height="2.6" rx="0.5" fill="${glow}" filter="url(#optic-glow)" />
                <polygon id="muzzle-flash" points="132,73 140,66 136,73 140,73 136,73 140,80" fill="${glow}" opacity="0" />
            `;
        }

        torsoAndArmsLayer = `
            <g id="part-torso">
                <polygon points="46,58 55,54 55,86 46,82" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <rect x="49" y="59" width="3" height="22" rx="1" fill="url(#energy-grad)" filter="url(#optic-glow)" />

                <polygon points="53,48 74,44 84,55 84,85 74,96 53,92" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <polygon points="62,49 75,48 81,56 81,67 64,67" fill="${primaryHi}" stroke="${outline}" stroke-width="1.4" stroke-linejoin="round" />
                <polygon points="62,91 75,92 81,84 81,73 64,73" fill="${primaryHi}" stroke="${outline}" stroke-width="1.4" stroke-linejoin="round" />
                <polyline points="74,45 83,55 83,85 74,95" fill="none" stroke="${primaryRim}" stroke-width="1" opacity="0.65" />

                <g>
                    <polygon points="53,41 76,40 82,48 51,50" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                    <polygon points="55,38 70,38 66,41.5 54,41.5" fill="${glow}" filter="url(#optic-glow)" />
                    <line x1="56" y1="45" x2="76" y2="44" stroke="${secondaryRim}" stroke-width="1.1" />
                    <g id="glaive-docked-shoulders" opacity="${discsReady ? '1' : '0'}">
                        <circle cx="63" cy="40" r="3" fill="${glow}" opacity="0.7">
                            <animate attributeName="opacity" values="0.5;0.9;0.5" dur="1.8s" repeatCount="indefinite"/>
                        </circle>
                        <circle cx="63" cy="40" r="6" fill="none" stroke="${glow}" stroke-width="0.8" opacity="0.4">
                            <animate attributeName="r" values="6;9;6" dur="2s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.4;0.15;0.4" dur="2s" repeatCount="indefinite"/>
                        </circle>
                    </g>
                </g>

                <polygon points="55,98 76,97 81,90 53,90" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <line x1="58" y1="94" x2="75" y2="93.5" stroke="${secondaryHi}" stroke-width="1.1" />
            </g>

            <g id="part-weapon-group">
                ${spectreWeaponSVG}
            </g>
        `;

        headLayer = `
            <g id="part-head">
                <polygon points="48,70 56,52 75,51 86,61 86,79 75,89 56,88" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <polyline points="56,52 67,70 56,88" fill="none" stroke="${secondaryDeep}" stroke-width="2.4" stroke-linejoin="round" />
                <polyline points="57,53 74,52 84,61" fill="none" stroke="${secondaryRim}" stroke-width="1.1" opacity="0.7" />
                <polygon points="64,55 76,55 83,62 83,78 76,85 64,85" fill="${primaryDeep}" stroke="${outline}" stroke-width="1.5" />
                <polygon points="73,67 85,70 73,73" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.4" />
                <g filter="url(#optic-glow)">
                    <polygon points="77,58 85.5,62.5 84.5,68 77.5,64.5" fill="url(#energy-grad)" />
                    <polygon points="77,82 85.5,77.5 84.5,72 77.5,75.5" fill="url(#energy-grad)" />
                </g>
            </g>
        `;

    } else if (state.charClass === 'kensei') {
        // =========================================================================
        // LỚP 2: KENSEI (Thân giáp + 3 Vũ Khí: Base Katana / Q O-Dachi / E Kusarigama)
        // =========================================================================
        let kenseiWeaponSVG = '';
        if (wSlot === 'base') {
            kenseiWeaponSVG = `
                <polygon points="74,45 84,48 87,55 77,53" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="79,53 87,53 87,60 79,60" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="73,94 82,89 80,81 71,86" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />

                <polygon points="80,85 128,64 137,58 124,57 77,79" fill="${glow}" opacity="0.42" filter="url(#optic-glow)" />
                <polygon points="79,83 125,63 135,58 123,58 77,79" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="88" y1="77" x2="115" y2="65" stroke="${glow}" stroke-width="1.2" stroke-dasharray="4 3" />
                <line x1="80" y1="84.5" x2="134" y2="59" stroke="url(#energy-grad)" stroke-width="2.8" stroke-linecap="round" filter="url(#optic-glow)" />
                <line x1="83" y1="83.5" x2="131" y2="60.5" stroke="#ffffff" stroke-width="1" stroke-linecap="round" />

                <polygon points="74,77 80,74.5 84,85.5 78,88" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="61,86 75,79.5 78,86 64,92.5" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="65" y1="85" x2="67" y2="90" stroke="${glow}" stroke-width="1.4" />
                <line x1="69" y1="83" x2="71" y2="88" stroke="${glow}" stroke-width="1.4" />
                <polygon points="71,81 79,77.5 81.5,85 73.5,88.5" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
            `;
        } else if (wSlot === 'Q') {
            kenseiWeaponSVG = `
                <polygon points="74,45 84,52 87,63 77,57" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="81,60 88,60 88,68 81,68" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="73,94 83,88 83,79 73,85" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="76,76 84,76 84,84 76,84" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />

                <polygon points="64,74 86,67 88,73 66,80" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="70" y1="73" x2="72" y2="78" stroke="${glow}" stroke-width="1.4" />
                <line x1="76" y1="71" x2="78" y2="76" stroke="${glow}" stroke-width="1.4" />
                <polygon points="84,62 91,60 95,76 88,78" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />

                <polygon points="90,75 133,52 139,43 125,44 87,67" fill="${glow}" opacity="0.45" filter="url(#optic-glow)" />
                <polygon points="89,73 131,51 138,43 126,45 87,66" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <line x1="94" y1="67" x2="124" y2="51" stroke="${glow}" stroke-width="1.6" stroke-dasharray="6 3" />
                <line x1="90" y1="74.5" x2="137" y2="44.5" stroke="url(#energy-grad)" stroke-width="3.6" stroke-linecap="round" filter="url(#optic-glow)" />
                <line x1="93" y1="73" x2="135" y2="46" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" />
            `;
        } else {
            const kunaiReady = !state.harpoon;
            kenseiWeaponSVG = `
                <polygon points="74,45 86,48 86,56 75,53" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="83,48 90,48 90,56 83,56" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <path d="M 88,54 Q 95,70 86,84" fill="none" stroke="${glow}" stroke-width="1.6" stroke-dasharray="3 2" filter="url(#optic-glow)" />
                <g id="kusari-kunai-docked" opacity="${kunaiReady ? '1' : '0'}">
                    <circle cx="91" cy="52" r="3" fill="none" stroke="${glow}" stroke-width="1.5" />
                    <polygon points="94,52 104,48 116,52 104,56" fill="url(#energy-grad)" stroke="${outline}" stroke-width="1.6" filter="url(#optic-glow)" />
                </g>

                <polygon points="73,94 86,91 86,83 74,86" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="83,83 90,83 90,91 83,91" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="78,86 105,84 105,89 78,91" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <path d="M 101,85 Q 112,68 126,64 Q 116,74 106,87 Z" fill="url(#energy-grad)" stroke="${outline}" stroke-width="1.8" filter="url(#optic-glow)" />
                <path d="M 104,84 Q 114,70 125,65" fill="none" stroke="#ffffff" stroke-width="1.2" />
            `;
        }

        torsoAndArmsLayer = `
            <g id="part-torso">
                <polygon points="35,40 76,52 74,56 33,44" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="40" y1="43" x2="68" y2="51.5" stroke="${glow}" stroke-width="1.3" opacity="0.85" />

                <polygon points="48,59 56,56 56,84 48,81" fill="${primaryDeep}" stroke="${outline}" stroke-width="2" />
                <circle cx="52" cy="70" r="2.8" fill="url(#energy-grad)" filter="url(#optic-glow)" />

                <polygon points="54,49 75,45 84,56 84,84 75,95 54,91" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <line x1="60" y1="51" x2="78" y2="89" stroke="${secondaryDeep}" stroke-width="3.2" />
                <line x1="78" y1="51" x2="60" y2="89" stroke="${secondaryDeep}" stroke-width="3.2" />
                <polygon points="69,66 74,70 69,74 64,70" fill="url(#energy-grad)" stroke="${outline}" stroke-width="1.4" filter="url(#optic-glow)" />

                <g>
                    <polygon points="52,40 77,39 81,47 50,48" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                    <line x1="54" y1="42.5" x2="77" y2="42.5" stroke="${secondaryRim}" stroke-width="1.1" />
                    <line x1="55" y1="45.5" x2="77" y2="45.5" stroke="${glow}" stroke-width="1.5" filter="url(#optic-glow)" />
                </g>
                <g>
                    <polygon points="52,100 77,101 81,93 50,92" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                    <line x1="54" y1="97.5" x2="77" y2="97.5" stroke="${secondaryRim}" stroke-width="1.1" />
                    <line x1="55" y1="94.5" x2="77" y2="94.5" stroke="${glow}" stroke-width="1.5" filter="url(#optic-glow)" />
                </g>
            </g>

            <g id="part-weapon-group">
                ${kenseiWeaponSVG}
            </g>
        `;

        headLayer = `
            <g id="part-head">
                <polygon points="51,70 57,53 75,53 86,63 86,77 75,87 57,87" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <polygon points="68,53 86,44 77,56" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round" />
                <line x1="71" y1="53" x2="84" y2="46" stroke="${glow}" stroke-width="1.2" />
                <polygon points="68,87 86,96 77,84" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round" />
                <line x1="71" y1="87" x2="84" y2="94" stroke="${glow}" stroke-width="1.2" />
                <polygon points="55,65 73,66 73,74 55,75" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.7" stroke-linejoin="round" />
                <line x1="58" y1="70" x2="70" y2="70" stroke="${glow}" stroke-width="1.4" />
                <g filter="url(#optic-glow)">
                    <polygon points="77,57 86,63.5 84.5,68 77.5,63.5" fill="url(#energy-grad)" />
                    <polygon points="77,83 86,76.5 84.5,72 77.5,76.5" fill="url(#energy-grad)" />
                </g>
            </g>
        `;

    } else if (state.charClass === 'warden') {
        // =========================================================================
        // LỚP 3: WARDEN (Thân giáp + Khiên trái + 3 Vũ Khí Phải: Base Vulcan / Q Flak / E Helios)
        // =========================================================================
        let wardenRightWeaponSVG = '';
        if (wSlot === 'base') {
            wardenRightWeaponSVG = `
                <polygon points="69,65 106,65 111,69 111,83 106,87 69,87" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <line x1="73" y1="68" x2="104" y2="68" stroke="${weaponHi}" stroke-width="1.3" />
                <polygon points="75,87 92,87 90,94 77,94" fill="${secondaryDeep}" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round" />
                <rect x="79" y="89.5" width="9" height="2.2" fill="${glow}" filter="url(#optic-glow)" />
                <rect x="81" y="74.5" width="41" height="3" fill="url(#energy-grad)" filter="url(#optic-glow)" />
                <rect x="109" y="68" width="17" height="3.4" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.8" />
                <rect x="109" y="74.3" width="19" height="3.4" fill="${weaponHi}" stroke="${outline}" stroke-width="1.8" />
                <rect x="109" y="80.6" width="17" height="3.4" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.8" />
                <polygon points="119,66.5 123.5,66.5 123.5,85.5 119,85.5" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" />
                <line x1="121.2" y1="68" x2="121.2" y2="84" stroke="${glow}" stroke-width="1.2" />
                <polygon points="85,62 95,62 96,68.5 85,68.5" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon id="muzzle-flash" points="129,76 140,65 135,76 140,76 135,76 140,87" fill="${glow}" opacity="0" />
            `;
        } else if (wSlot === 'Q') {
            wardenRightWeaponSVG = `
                <polygon points="69,63 107,63 112,67 112,87 107,91 69,91" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <rect x="78" y="67" width="22" height="3" fill="${glow}" filter="url(#optic-glow)" />
                <rect x="78" y="84" width="22" height="3" fill="${glow}" filter="url(#optic-glow)" />
                <polygon points="111,66 128,65 128,74 111,74" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <polygon points="111,80 128,80 128,89 111,88" fill="${weaponDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                <line x1="114" y1="69.5" x2="126" y2="69.5" stroke="${glow}" stroke-width="1.6" />
                <line x1="114" y1="84.5" x2="126" y2="84.5" stroke="${glow}" stroke-width="1.6" />
                <polygon id="muzzle-flash" points="129,77 140,63 135,77 140,91" fill="${glow}" opacity="0" />
            `;
        } else {
            wardenRightWeaponSVG = `
                <polygon points="69,66 105,66 110,70 110,84 105,88 69,88" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                <rect x="78" y="73.5" width="32" height="7" rx="2" fill="${primaryDeep}" stroke="${outline}" stroke-width="1.5" />
                <rect x="80" y="75.5" width="28" height="3" fill="url(#energy-grad)" filter="url(#optic-glow)" />
                <polygon points="108,65 127,69 125,73 108,71" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="108,89 127,85 125,81 108,83" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <circle cx="126" cy="77" r="4.8" fill="url(#energy-grad)" stroke="${outline}" stroke-width="1.2" filter="url(#optic-glow)" />
                <circle cx="126" cy="77" r="2.2" fill="#ffffff" />
            `;
        }

        torsoAndArmsLayer = `
            <g id="part-torso">
                <polygon points="40,50 53,48 53,67 40,66" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <rect x="42.5" y="53" width="4.5" height="10" fill="url(#energy-grad)" filter="url(#optic-glow)" />
                <polygon points="40,74 53,73 53,92 40,90" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
                <rect x="42.5" y="77" width="4.5" height="10" fill="url(#energy-grad)" filter="url(#optic-glow)" />

                <polygon points="50,42 77,40 87,52 87,88 77,100 50,98" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" />
                <polygon points="58,47 75,46 82,55 82,85 75,94 58,93" fill="${primaryHi}" stroke="${outline}" stroke-width="1.5" stroke-linejoin="round" />
                <polyline points="77,41 86,52 86,88 77,99" fill="none" stroke="${primaryRim}" stroke-width="1.2" opacity="0.65" />

                <g>
                    <polygon points="50,34 80,34 85,46 48,46" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                    <line x1="53" y1="37.5" x2="78" y2="37.5" stroke="${secondaryRim}" stroke-width="1.2" />
                    <line x1="54" y1="41.5" x2="78" y2="41.5" stroke="${glow}" stroke-width="2.2" filter="url(#optic-glow)" />
                </g>
                <g>
                    <polygon points="50,106 80,106 85,94 48,94" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />
                    <line x1="53" y1="102.5" x2="78" y2="102.5" stroke="${secondaryRim}" stroke-width="1.2" />
                    <line x1="54" y1="98.5" x2="78" y2="98.5" stroke="${glow}" stroke-width="2.2" filter="url(#optic-glow)" />
                </g>
            </g>

            <g id="warden-shoulder-pods">
                <polygon points="46,30 62,28 66,36 50,38" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <polygon points="46,102 62,104 66,96 50,94" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
            </g>

            <g id="part-weapon-group">
                <polygon points="73,42 84,45 85,54 75,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" />

                <g id="warden-cannon">
                    ${wardenRightWeaponSVG}
                </g>
            </g>
        `;

        headLayer = `
            <g id="part-head">
                <polygon points="52,55 77,54 86,61 86,79 77,86 52,85" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round" />
                <polygon points="55,58 75,58 75,82 55,82" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="1.8" stroke-linejoin="round" />
                <rect x="61" y="52" width="8" height="3" fill="${secondaryDeep}" stroke="${outline}" stroke-width="1.4" />
                <rect x="61" y="85" width="8" height="3" fill="${secondaryDeep}" stroke="${outline}" stroke-width="1.4" />
                <g filter="url(#optic-glow)">
                    <polygon points="78,60 86,62.5 86,77.5 78,80" fill="url(#energy-grad)" />
                </g>
                <line x1="78" y1="70" x2="86" y2="70" stroke="${outline}" stroke-width="2.4" />
                <line x1="81.5" y1="61" x2="81.5" y2="79" stroke="${outline}" stroke-width="1.6" />
            </g>
        `;
    } else if (state.charClass === 'phantom') {
        if (state.options.scarf) {
            scarfLayer = `
                <g id="part-scarf">
                    <path id="scarf-tail-top" d="M 55,56 L 32,45 L 11,48 L 24,57 L 53,63 Z" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <path id="scarf-tail-bot" d="M 55,84 L 32,95 L 11,92 L 24,83 L 53,77 Z" fill="${secondary}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" />
                    <line x1="16" y1="49" x2="48" y2="57" stroke="${glow}" stroke-width="1.2" opacity="0.7" />
                    <line x1="16" y1="91" x2="48" y2="83" stroke="${glow}" stroke-width="1.2" opacity="0.7" />
                </g>
            `;
        }
        let weaponMarkup = '';
        if (state.weaponSlot === 'base') {
            weaponMarkup = `<polygon points="72,46 88,52 85,58 70,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="72,94 86,87 83,82 70,89" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><circle cx="96" cy="58" r="10" fill="none" stroke="${glow}" stroke-width="2.5" stroke-dasharray="6 3" filter="url(#optic-glow)" /><circle cx="96" cy="58" r="3" fill="#ffffff" />`;
        } else if (state.weaponSlot === 'q') {
            weaponMarkup = `<polygon points="72,46 88,55 84,61 69,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="78,64 104,64 108,70 104,76 78,76" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" /><circle cx="96" cy="70" r="5" fill="${glow}" filter="url(#optic-glow)" />`;
        } else {
            weaponMarkup = `<polygon points="72,46 88,52 85,58 70,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="84,56 118,59 86,63" fill="url(#energy-grad)" stroke="${outline}" stroke-width="1.4" filter="url(#optic-glow)" /><polygon points="72,94 86,87 83,82 70,89" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" />`;
        }
        torsoAndArmsLayer = `<g id="part-torso"><rect x="44" y="50" width="9" height="11" rx="2" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.9" /><rect x="44" y="79" width="9" height="11" rx="2" fill="${weaponDeep}" stroke="${outline}" stroke-width="1.9" /><circle cx="48.5" cy="55.5" r="2.5" fill="${glow}" filter="url(#optic-glow)" /><circle cx="48.5" cy="84.5" r="2.5" fill="${glow}" filter="url(#optic-glow)" /><polygon points="53,48 75,45 84,56 84,84 75,95 53,92" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round" /><polyline points="60,55 74,58 78,70 74,82 60,85" fill="none" stroke="${glow}" stroke-width="1.6" opacity="0.85" /><polygon points="52,40 77,42 82,49 51,49" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.1" /><polygon points="52,100 77,98 82,91 51,91" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.1" /></g><g id="part-weapon-group">${weaponMarkup}</g>`;
        headLayer = `<g id="part-head"><polygon points="50,53 69,50 85,63 85,77 69,90 50,87" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" /><polygon points="57,57 74,57 83,65 83,75 74,83 57,83" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" /><polygon points="73,60 82,66 77,70 82,74 73,80 71,70" fill="url(#energy-grad)" filter="url(#optic-glow)" /><circle cx="77" cy="70" r="1.5" fill="#ffffff" /></g>`;
    } else if (state.charClass === 'valkyrie') {
        const wingsMarkup = state.options.scarf ? `<g id="wing-top"><polygon points="56,47 36,24 22,28 45,53" fill="${secondary}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" /><polygon points="35,27 16,32 39,47" fill="url(#energy-grad)" opacity="0.88" filter="url(#optic-glow)" /></g><g id="wing-bot"><polygon points="56,93 36,116 22,112 45,87" fill="${secondary}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" /><polygon points="35,113 16,108 39,93" fill="url(#energy-grad)" opacity="0.88" filter="url(#optic-glow)" /></g>` : '';
        let weaponMarkup = '';
        if (state.weaponSlot === 'base') weaponMarkup = `<polygon points="72,46 88,52 85,58 70,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" /><polygon points="72,94 87,89 85,83 70,88" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2" /><rect x="82" y="83" width="16" height="5" rx="2" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="1.8" /><path d="M 98,85.5 Q 112,75 126,85.5 T 140,85.5" fill="none" stroke="${glow}" stroke-width="2.5" filter="url(#optic-glow)" />`;
        else if (state.weaponSlot === 'q') weaponMarkup = `<polygon points="72,46 89,55 85,61 70,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="72,94 89,85 85,79 70,89" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="86,62 104,62 108,70 104,78 86,78" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2" /><polygon points="94,65 102,70 94,75" fill="${glow}" filter="url(#optic-glow)" />`;
        else weaponMarkup = `<polygon points="72,46 89,55 85,61 70,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><polygon points="72,94 89,85 85,79 70,89" fill="url(#armor-grad)" stroke="${outline}" stroke-width="1.9" /><rect x="76" y="68" width="34" height="4" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="1.8" /><polygon points="110,63 122,70 110,77 114,70" fill="${glow}" filter="url(#optic-glow)" />`;
        torsoAndArmsLayer = `<g id="part-torso">${wingsMarkup}<polygon points="54,48 75,46 84,56 84,84 75,94 54,92" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round" /><polygon points="65,55 79,70 65,85 71,70" fill="url(#energy-grad)" filter="url(#optic-glow)" /><polygon points="52,41 76,40 82,48 51,49" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.1" /><polygon points="52,99 76,100 82,92 51,91" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.1" /></g><g id="part-weapon-group">${weaponMarkup}</g>`;
        headLayer = `<g id="part-head"><polygon points="55,56 75,55 85,64 85,76 75,85 55,84" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.3" /><polygon points="62,55 48,47 56,57" fill="${glow}" stroke="${outline}" stroke-width="1.4" /><polygon points="62,85 48,93 56,83" fill="${glow}" stroke="${outline}" stroke-width="1.4" /><polygon points="74,60 83,65 83,75 74,80 76,70" fill="url(#energy-grad)" filter="url(#optic-glow)" /><line x1="78" y1="64" x2="78" y2="76" stroke="#ffffff" stroke-width="1.3" /></g>`;
    } else {
        if (state.options.scarf) {
            scarfLayer = `<g id="part-scarf"><polygon id="scarf-tail-top" points="45,49 21,46 25,58 45,59" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" /><polygon id="scarf-tail-bot" points="45,91 21,94 25,82 45,81" fill="${secondaryDeep}" stroke="${outline}" stroke-width="2" stroke-linejoin="round" /></g>`;
        }
        let weaponMarkup = '';
        if (state.weaponSlot === 'base') weaponMarkup = `<polygon points="70,42 94,48 92,58 68,51" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.2" /><rect x="86" y="45" width="12" height="15" rx="3" fill="${glow}" stroke="${outline}" stroke-width="2" filter="url(#optic-glow)" /><polygon points="70,98 94,92 92,82 68,89" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.2" /><rect x="86" y="80" width="12" height="15" rx="3" fill="${glow}" stroke="${outline}" stroke-width="2" filter="url(#optic-glow)" />`;
        else if (state.weaponSlot === 'q') weaponMarkup = `<polygon points="70,42 90,50 86,57 68,49" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.2" /><polygon points="72,79 118,77 122,82 122,96 118,101 72,99" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.5" /><circle cx="96" cy="89" r="4.5" fill="${glow}" filter="url(#optic-glow)" />`;
        else weaponMarkup = `<polygon points="70,42 90,50 86,57 68,49" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.2" /><polygon points="72,82 106,82 106,96 72,96" fill="url(#weapon-grad)" stroke="${outline}" stroke-width="2.3" /><circle cx="116" cy="89" r="12" fill="${weaponDeep}" stroke="${glow}" stroke-width="3" stroke-dasharray="5 3" filter="url(#optic-glow)" />`;
        torsoAndArmsLayer = `<g id="part-torso"><polygon points="39,48 50,45 50,95 39,92" fill="${weaponDeep}" stroke="${outline}" stroke-width="2.4" /><rect x="41" y="54" width="6" height="32" rx="1.5" fill="url(#energy-grad)" filter="url(#optic-glow)" /><polygon points="48,39 78,37 91,52 91,88 78,103 48,101" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.8" stroke-linejoin="round" /><polygon points="58,46 79,45 86,57 86,83 79,95 58,94" fill="${primaryHi}" stroke="${outline}" stroke-width="1.8" /><polygon points="46,32 80,31 87,43 45,44" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.6" /><polygon points="46,108 80,109 87,97 45,96" fill="url(#pauldron-grad)" stroke="${outline}" stroke-width="2.6" /><rect x="54" y="35" width="18" height="4" fill="${glow}" filter="url(#optic-glow)" /><rect x="54" y="101" width="18" height="4" fill="${glow}" filter="url(#optic-glow)" /></g><g id="part-weapon-group">${weaponMarkup}</g>`;
        headLayer = `<g id="part-head"><polygon points="56,53 79,52 89,61 89,79 79,88 56,87" fill="url(#armor-grad)" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" /><rect x="76" y="61" width="9" height="18" rx="1" fill="url(#energy-grad)" filter="url(#optic-glow)" /><line x1="75" y1="67" x2="86" y2="67" stroke="${outline}" stroke-width="1.8" /><line x1="75" y1="73" x2="86" y2="73" stroke="${outline}" stroke-width="1.8" /></g>`;
    }

    // --- Ghép các lớp theo thứ tự từ dưới lên và dựng vào SVG ---
    charSvg.innerHTML =
        defsLayer +
        shadowLayer +
        feetLayer +
        torsoAndArmsLayer +
        headLayer;
}