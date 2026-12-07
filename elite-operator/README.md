# ELITE OPERATOR // Black Ops Vector Forge

Game top-down 2D thuần HTML/CSS/JS (không cần build). Mở `index.html` trực tiếp trong trình duyệt là chạy.

## Cấu trúc

```
elite-operator/
├── index.html                  # Markup (giao diện) + nạp script theo thứ tự
├── css/style.css               # Nền lưới, scrollbar, animation
└── js/
    ├── config/
    │   ├── tailwind.config.js  # Cấu hình Tailwind (font, dark mode)
    │   └── data.js             # Vũ khí, kỹ năng, HP theo lớp, preset màu
    ├── core/
    │   ├── state.js            # Trạng thái toàn cục
    │   ├── dom.js              # Tham chiếu DOM
    │   ├── stage.js            # Đo kích thước sân khấu
    │   ├── utils.js            # Hàm tiện ích
    │   └── gameloop.js         # Vòng lặp chính 60fps
    ├── character/
    │   ├── builder.js          # Dựng SVG nhân vật
    │   └── animation.js        # Hoạt ảnh bộ phận
    ├── combat/
    │   ├── damage.js           # Sát thương
    │   ├── abilities.js        # Kỹ năng Z/X/C + Dash
    │   └── weapons.js          # 9 vũ khí
    ├── fx/projectiles.js       # Đạn & hiệu ứng
    ├── pve/
    │   ├── waves.js            # Wave, cổng sinh quái
    │   └── enemies.js          # AI địch
    ├── input/handlers.js       # Chuột, bàn phím
    ├── ui/
    │   ├── docks.js            # Dock vũ khí/kỹ năng
    │   ├── controls.js         # Chọn lớp, preset, màu
    │   ├── bindings.js         # Gắn sự kiện nút
    │   └── toast.js            # Thông báo
    └── main.js                 # Khởi chạy
```

## Lưu ý
- Các file JS là script thường (không phải ES module) và dùng chung scope toàn cục, nên **thứ tự thẻ `<script>` trong `index.html` rất quan trọng**. Khi thêm file mới, hãy chèn đúng vị trí phụ thuộc.
- Dùng script thường thay vì ES module để mở bằng `file://` vẫn chạy (module bị chặn CORS khi mở trực tiếp).
