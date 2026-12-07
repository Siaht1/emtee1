/**
 * Điểm khởi chạy
 * Chạy ngay khi DOM sẵn sàng (không chờ window.onload để khỏi bị kẹt khi font/CDN tải chậm).
 */

function initGame() {
    updateWeaponDockUI();
    updateSkillDockUI();
    initKeybinds();
    buildCharacterSVG();
    requestAnimationFrame(gameLoop);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    initGame();
}
