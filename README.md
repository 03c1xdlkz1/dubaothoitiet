# Dự báo thời tiết

Ứng dụng thời tiết desktop tiếng Việt xây dựng bằng Electron. Dự báo và chất lượng không khí lấy từ [Open-Meteo](https://open-meteo.com/), không cần API key. Ứng dụng không có tài khoản, quảng cáo hay dịch vụ phân tích; địa điểm, tùy chọn, danh sách nhạc và lịch sử được lưu cục bộ trên thiết bị. Khi bật định vị, tọa độ được gửi tới Open-Meteo để lấy dự báo.

## Tính năng

- Thời tiết hiện tại, cảm giác như, độ ẩm, gió, xác suất mưa, UV và AQI/PM2.5/PM10/CO/O₃.
- Dự báo theo giờ 24 giờ, 14 ngày, biểu đồ nhiệt độ, hướng gió và lượng mưa.
- Tìm kiếm địa điểm, lưu nhiều địa điểm và đánh dấu yêu thích.
- Bản đồ tương tác với lớp mưa, gió, mây và nhiệt độ (cần Internet).
- Cảnh báo desktop, nhắc nhở mưa/UV/sương mù/dông bão.
- Widget luôn nổi, khay hệ thống, chế độ thu gọn và tùy chọn khởi động cùng Windows.
- Trình phát MP3/WAV, danh sách phát, phát ngẫu nhiên/lặp lại, âm lượng và gợi ý nhạc theo thời tiết dựa trên tên bài trong danh sách.
- Cache thời tiết khi ngoại tuyến, lịch sử cục bộ, xuất CSV/PDF.
- Chế độ sáng/tối/tự động, °C/°F, km/h/m/s, mm/in và giao diện Việt/Anh.
- Phím tắt toàn hệ thống: `Ctrl + Alt + Space` phát/tạm dừng; `Ctrl + Alt + R` làm mới dự báo.
- Cập nhật tự động từ GitHub Releases.

## Yêu cầu

- Node.js 20 trở lên và npm.
- Windows 10/11 để chạy bộ cài NSIS. Có thể chạy ở chế độ phát triển trên các nền tảng Electron hỗ trợ.

## Phát triển

```bash
npm install
npm start
```

Ứng dụng dùng Open-Meteo khi có kết nối. Nếu ngoại tuyến, dữ liệu dự báo đã lưu theo địa điểm và đơn vị sẽ được hiển thị; nếu chưa có cache, ứng dụng báo lỗi rõ ràng. Bản đồ Windy cần kết nối Internet.

## Build Windows

```bash
npm run dist
```

Bản cài đặt NSIS `Setup.exe` và các tệp phát hành được tạo trong thư mục `release/`. Script build tạo `assets/icon.ico` từ mã nguồn biểu tượng SVG trước khi đóng gói.

## Phát hành và cập nhật

1. Tăng `version` trong `package.json`.
2. Tạo GitHub Release với tag cùng phiên bản, ví dụ `v1.0.1`.
3. Tạo GitHub Release đã xuất bản cho tag trên. Workflow `.github/workflows/windows-release.yml` sẽ build trên Windows và đính kèm `Setup.exe` cùng metadata cập nhật vào release.
4. Để phát hành thủ công trên Windows, với token có quyền ghi vào repository:

```bash
npm run publish
```

Lệnh publish build NSIS và tải tài sản cập nhật lên GitHub Release. `electron-updater` tự kiểm tra phiên bản mới ở bản cài đặt; người dùng có thể cài đặt sau khi tải xong bằng nút khởi động lại trong ứng dụng.

## Quyền riêng tư

Địa điểm đã lưu, cài đặt, lịch sử, cache và danh sách tệp âm thanh chỉ lưu trong hồ sơ ứng dụng trên thiết bị. Không có đồng bộ Google hay dịch vụ nền thu thập dữ liệu. Google Maps chỉ mở khi người dùng nhấn nút; bản đồ nhúng gửi tọa độ đang chọn tới Windy khi người dùng mở mục bản đồ. Định vị chỉ chạy khi người dùng bật tùy chọn và chấp thuận quyền của hệ điều hành. Để nhận dự báo cho tọa độ đã chọn, ứng dụng gửi tọa độ đó tới API Open-Meteo.
