/**
 * Đo kích thước sân khấu (stage SVG)
 */

// --- 4B. HÀM ĐO KÍCH THƯỚC SÂN KHẤU (STAGE SVG) ---
let stageMetrics = { width: 0, height: 0, centerX: 0, centerY: 0, boundX: 0, boundY: 0 };
function updateStageMetrics() {
    const rect = stageSvg.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    stageMetrics.width = rect.width;
    stageMetrics.height = rect.height;
    stageMetrics.centerX = rect.width / 2;
    stageMetrics.centerY = rect.height / 2;
    stageMetrics.boundX = Math.max(50, rect.width / 2 - 52);
    stageMetrics.boundY = Math.max(50, rect.height / 2 - 52);
    
    // Cập nhật vị trí origin-marker (tâm radar) vào giữa stage-svg
    originMarker.setAttribute('transform', `translate(${stageMetrics.centerX}, ${stageMetrics.centerY})`);
}
// Gọi lần đầu và khi resize
updateStageMetrics();
window.addEventListener('resize', updateStageMetrics);
