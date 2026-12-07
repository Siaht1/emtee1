/**
 * Chẩn đoán lỗi: hiện banner đỏ trên màn hình khi có lỗi JS hoặc khi một file script/css không tải được.
 * Nạp ĐẦU TIÊN để bắt được mọi lỗi của các file phía sau. Có thể xoá file này khi phát hành.
 */
(function () {
    const messages = [];
    let box = null;

    function render() {
        if (!box) {
            box = document.createElement('pre');
            box.id = 'diagnostics-box';
            box.style.cssText = 'position:fixed;left:0;right:0;bottom:0;max-height:40vh;overflow:auto;margin:0;' +
                'padding:10px 14px;background:#7f1d1d;color:#fff;font:12px/1.4 monospace;z-index:99999;white-space:pre-wrap;user-select:text';
            (document.body || document.documentElement).appendChild(box);
        }
        box.textContent = '⚠ LỖI GAME (chụp ảnh gửi người hỗ trợ):\n' + messages.join('\n');
    }

    function report(text) {
        if (messages.indexOf(text) === -1) messages.push(text);
        if (document.body) render(); else document.addEventListener('DOMContentLoaded', render);
    }

    // Lỗi JS khi chạy
    window.addEventListener('error', function (e) {
        if (e.target && e.target !== window && (e.target.src || e.target.href)) {
            // Lỗi tải tài nguyên: chỉ báo file của dự án (js/, css/), bỏ qua CDN/font
            const url = e.target.src || e.target.href;
            if (/\/(js|css)\//.test(url)) report('Không tải được file: ' + url);
            return;
        }
        const where = e.filename ? ' @ ' + e.filename.split('/').slice(-2).join('/') + ':' + e.lineno : '';
        report('JS: ' + e.message + where);
    }, true);

    window.addEventListener('unhandledrejection', function (e) {
        report('Promise: ' + (e.reason && e.reason.message || e.reason));
    });

    // Sau khi tải xong, kiểm tra các biến cốt lõi đã tồn tại chưa
    window.addEventListener('load', function () {
        setTimeout(function () {
            const info = [];
            if (typeof state === 'undefined') info.push('state chưa được khai báo (js/core/state.js lỗi/không nạp)');
            if (typeof buildCharacterSVG === 'undefined') info.push('buildCharacterSVG chưa có (js/character/builder.js)');
            const svg = document.getElementById('character-svg');
            if (svg && !svg.innerHTML.trim()) info.push('Nhân vật chưa được dựng (character-svg trống)');
            info.forEach(report);
        }, 600);
    });
})();
