/**
 * Dữ liệu tĩnh: kho vũ khí, kỹ năng, HP theo lớp, bảng phối màu
 */

/**
 * ELITE OPERATOR // BLACK OPS VECTOR FORGE
 * Thiết kế giải phẫu top-down điêu khắc 3D + 9 Vũ Khí (Base/Q/E) + 9 Kỹ Năng (Z/X/C).
 * Hệ tọa độ chuẩn Game Engine: viewBox="0 0 140 140", Tâm (70, 70), Hướng nhìn +X (0 độ).
 */

// --- 1. ĐỊNH NGHĨA KHO VŨ KHÍ (BASE / Q / E) CHO TỪNG LỚP ---
const CLASS_WEAPONS = {
    spectre: {
        base: { name: 'Viper SR-9',    badge: 'SNIPER',    desc: 'Bắn tỉa đơn' },
        Q:    { name: 'Disruption Field', badge: 'EMP AURA', desc: '[Q] Vùng EMP 3s, địch chậm 60% • CD 18s' },
        E:    { name: 'Phantom Ricochet', badge: 'SKILL',     desc: '[E] 1 đĩa nảy đòn, sát thương tăng dần' }
    },
    kensei: {
        base: { name: 'Thermal Katana',badge: 'KATANA',    desc: 'Chém nhanh' },
        Q:    { name: 'Tsunami Slash', badge: 'WAVE',     desc: 'Giữ Q: chém 360° tạo sóng đẩy lùi địch 2s • CD 8s' },
        E:    { name: 'Kusarigama',    badge: 'HARPOON',   desc: 'Phóng xích kéo xa (380), dmg 30, stun 0.6s' }
    },
    titan: {
        base: { name: 'Seismic Gauntlet', badge: 'FIST', desc: 'Đấm xung kích hất văng' },
        Q:    { name: 'Magma Mortar', badge: 'MORTAR', desc: '[Q] Pháo cầu vồng tạo hồ dung nham 4s' },
        E:    { name: 'Gravity Saw', badge: 'SAW', desc: '[E] Lưỡi cưa xoay tại vị trí chuột 3s' }
    },
    phantom: {
        base: { name: 'Chrono Disc', badge: 'DISC', desc: 'Đĩa bay làm chậm 75%' },
        Q:    { name: 'Gravity Trap', badge: 'TRAP', desc: '[Q] Bẫy hút gom quái 180px rồi nổ' },
        E:    { name: 'Blink Dagger', badge: 'BLINK', desc: '[E] Ném phi dao; click lần 2 dịch chuyển & chém xoáy' }
    },
    valkyrie: {
        base: { name: 'Solar Whip', badge: 'WHIP', desc: 'Roi ánh sáng hút máu' },
        Q:    { name: 'Prism Turret', badge: 'TURRET', desc: '[Q] Tháp pháo laser xuyên mục tiêu 7s' },
        E:    { name: 'Starfall Volley', badge: 'STARFALL', desc: '[E] Mưa sao băng vùng chuột' }
    },
    warden: {
        base: { name: 'Vulcan + Shield', badge: 'ROTARY', desc: 'Pháo 3 nòng' },
        Q:    { name: 'Thermite Flak', badge: 'SCATTER', desc: '6 mảnh nổ giật' },
        E:    { name: 'Helios Beam', badge: 'CHANNEL', desc: 'Giữ E tụ lực 3/6/10s' }
    },
    titan: {
        base: { name: 'Seismic Gauntlet', badge: 'FIST', desc: 'Đấm xung kích hất văng' },
        Q:    { name: 'Magma Mortar', badge: 'MORTAR', desc: '[Q] Pháo cầu vồng tạo hồ dung nham 4s' },
        E:    { name: 'Gravity Saw', badge: 'SAW', desc: '[E] Lưỡi cưa xoay tại vị trí chuột 3s' }
    }
};

// --- 2. ĐỊNH NGHĨA BỘ KỸ NĂNG Z / X / C CHO TỪNG LỚP NHÂN VẬT ---
const CLASS_SKILLS = {
    spectre: {
        Z: { name: 'Cloak Protocol', cd: 8.0, duration: 3.5 },
        X: { name: 'Rail Pierce',    cd: 7.0, duration: 0 },
        C: { name: 'EMP Nova',       cd: 9.0, duration: 0 }
    },
    kensei: {
        Z: { name: 'Iai Blink',      cd: 6.0, duration: 0, desc: '[Z] Lướt 320, chém xuyên đường đi' },
        X: { name: 'Crescent Wave',  cd: 5.0, duration: 0, desc: '[X] Tích tối đa 3 lần, chém xuyên map • 5s hồi 1 lần' },
        C: { name: 'Blade Tempest',  cd: 9.0, duration: 4.0, desc: '[C] Giảm 40% dmg nhận, tăng 50% tốc độ chém & chạy 4s' }
    },
    warden: {
        Z: { name: 'Aegis Bastion',  cd: 7.0, duration: 5.0 },
        X: { name: 'Hellfire Salvo', cd: 7.0, duration: 0 },
        C: { name: 'Seismic Slam',   cd: 8.0, duration: 0 }
    },
    phantom: {
        Z: { name: 'Time Rewind', cd: 7.5, duration: 0, desc: '[Z] Tua ngược vị trí 2.5s trước & hồi HP' },
        X: { name: 'Mirror Clones', cd: 8.0, duration: 5.0, desc: '[X] 2 phân thân nhại đòn 5s' },
        C: { name: 'Stasis Field', cd: 9.5, duration: 3.0, desc: '[C] Đóng băng vùng rộng 3s, dồn sát thương nổ' }
    },
    valkyrie: {
        Z: { name: 'Valkyrie Ascend', cd: 7.0, duration: 2.5, desc: '[Z] Bay 2.5s miễn nhiễm & rải bom' },
        X: { name: 'Aether Tether', cd: 7.5, duration: 4.5, desc: '[X] Tia liên kết tự nhảy' },
        C: { name: "Heaven's Wrath", cd: 9.5, duration: 3.5, desc: '[C] Laser vệ tinh quét theo chuột 3.5s' }
    },
    titan: {
        Z: { name: 'Juggernaut Charge', cd: 6.5, duration: 0, desc: '[Z] Húc ủi cuốn quái' },
        X: { name: 'Tectonic Fortress', cd: 8.5, duration: 6.5, desc: '[X] Pháo đài đá chữ U' },
        C: { name: 'Supernova Core', cd: 10.0, duration: 2.5, desc: '[C] Hút đạn 3s rồi nổ toàn map' }
    }
};


const CLASS_MAX_HP = { spectre: 100, kensei: 130, warden: 180, phantom: 115, valkyrie: 125, titan: 220 };

// 6 Bộ phối màu chiến thuật cao cấp
const PRESET_KEYS = ['shadow', 'oni', 'arctic', 'volt', 'syndicate', 'venom', 'aether', 'valkyrie', 'magma', 'solar', 'tesla'];
const COLOR_PRESETS = {
    shadow:    { primary: '#161d2b', secondary: '#273349', glow: '#38bdf8', weapon: '#3f4c63' },
    oni:       { primary: '#141417', secondary: '#7f1d1d', glow: '#f43f5e', weapon: '#3f3f46' },
    arctic:    { primary: '#cbd5e1', secondary: '#475569', glow: '#06b6d4', weapon: '#334155' },
    volt:      { primary: '#18181b', secondary: '#3f3f46', glow: '#facc15', weapon: '#52525b' },
    syndicate: { primary: '#1c1917', secondary: '#78350f', glow: '#f59e0b', weapon: '#44403c' },
    venom:     { primary: '#0f1715', secondary: '#14532d', glow: '#10b981', weapon: '#293532' },
    aether:    { primary: '#171326', secondary: '#4c1d95', glow: '#c084fc', weapon: '#3b3554' },
    valkyrie:  { primary: '#cbd5e1', secondary: '#0284c7', glow: '#38bdf8', weapon: '#334155' },
    magma:     { primary: '#18181b', secondary: '#7c2d12', glow: '#f97316', weapon: '#3f3f46' },
    solar:     { primary: '#1c1917', secondary: '#78350f', glow: '#f59e0b', weapon: '#44403c' },
    tesla:     { primary: '#0f172a', secondary: '#155e75', glow: '#06b6d4', weapon: '#334155' }
};
