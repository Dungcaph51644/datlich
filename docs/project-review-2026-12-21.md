# Rà soát hiệu năng ngày 21/12/2026

## Điều hướng trên điện thoại

Ở giao diện hiện tại, thanh điều hướng cố định ở đầu trang. Người dùng có thể vuốt ngang hoặc bấm ☰ để xem tất cả các mục. Hình ảnh, kiểu hiển thị và cách sử dụng được mô tả trong [README](../README.md#cách-dùng-nhanh).

- Bản dựng cục bộ đã qua 362/362 kiểm thử, bao gồm [hai kiểm thử điều hướng](../tests/club-navigation.test.tsx). Kiểm tra TypeScript và `git diff --check` đều đạt.
- Chromium 156 với dữ liệu mô phỏng không ghi nhận tràn ngang toàn trang ở 7 mục chính trên 16 độ rộng từ 320 đến 1600 px. Đã thử vuốt, mở menu, chọn mục, chuyển tuần và đăng ký. Khi xoay ngang ở 568 × 320, 740 × 360 và 844 × 390 px, cả 7 mục đều hiện trong menu hai cột mà không cần cuộn. Chưa thử trên điện thoại thật.
- Sau khi thay [ảnh bìa mèo Chibi](../design/club-artwork.md), CSS trang đầu là 41,90 kB gzip. JavaScript chính và Supabase cộng lại là 196,48 kB gzip. Hai bản ảnh bìa WebP có dung lượng 51.824 và 155.270 byte. Khi mở lịch lần đầu ở 390 px với tỉ lệ điểm ảnh 1, trình duyệt tải bản 768 px.

## Số đo trước khi chuyển menu lên đầu trang

Trang lịch, việc cá nhân, danh sách thành viên, phân công, tiền sân, du lịch và album dùng chung thanh điều hướng. Điện thoại có thanh truy cập nhanh ở cạnh dưới. Người mới xem được lịch trước khi chọn tên. Trong lịch tuần, chọn tên ngay trên một ca sẽ đưa người dùng trở về ca đó.

### Đo lại trên Chromium

| Điều kiện đo | Trước | Sau |
| --- | ---: | ---: |
| Yêu cầu đọc khi mở lịch, đã nhớ tên | 4 | 2 |
| Yêu cầu đọc khi nhận liên tiếp `focus` và `visibilitychange` | 4 | 2 |
| Từ lúc bấm **Đi** đến khi nút hiển thị lựa chọn đã xác nhận và dùng lại được | 967 ms | 274 ms |
| Dòng thành viên dựng sẵn trong danh sách đóng | 176 | 0 |
| Ảnh nền và ảnh bìa yêu cầu ở 390 px, tỉ lệ điểm ảnh 1 | 805.556 byte | 29.304 byte |

Cùng kịch bản production cục bộ trên Chromium 156, 390 × 844 px, 22 người, 12 ca, 7 ca trong tuần. Độ trễ mô phỏng là 100 ms khi ghi đăng ký, 100 ms khi đọc lịch và 600 ms khi đọc hồ sơ. Mỗi mốc thời gian trên là một lần chạy. WebSocket bị chặn để tách số lượt tải do giao diện. Khi dùng Realtime, ứng dụng vẫn đối chiếu sau kết nối lại và sau 30 giây khi đang xem trang. Ảnh WebP lớn dùng trên máy tính nặng 79.434 byte. JPEG gốc được giữ để dự phòng.

### Thay đổi chính

- [Hàng đợi tải](../src/refreshQueue.ts) gộp các tín hiệu trong 120 ms và giữ một lượt đối chiếu tiếp theo khi có thay đổi trong lúc đọc. [Dữ liệu lịch](../src/useClub.ts) hiển thị độc lập với huy hiệu. Phản hồi thuộc danh tính cũ bị loại bỏ.
- [Bảng tra theo ca](../src/attendanceIndex.ts) dùng chung cho các thẻ và bộ lọc. Mở một danh sách trong bản thử hiển thị đủ 22 người. Khi lưu, chỉ các nút tương ứng với ca và thành viên đó bị khóa. Nếu ghi chú lỗi, trình soạn thảo mở lại với bản nháp và nút thử lại.
- [Album](../src/useTeamAlbum.ts) bỏ lượt tải thừa sau mỗi ảnh, gộp lượt đối chiếu cho các thao tác ghi đồng thời. Trang phân công nhóm ca theo tuần. Tiền sân và du lịch hiện thêm 12 mục mỗi lần bấm. Danh sách và bộ sưu tập huy hiệu tách thành hai mục.
- CSS của album và phần thanh toán nạp theo trang. Thanh tiến độ cập nhật trực tiếp khi cuộn. Điện thoại đặt Cầu Cầu ở góc thanh đầu trang, tránh che nút đăng ký.

### Kiểm tra sau khi sửa

- `npm run build`, `npm run check:chat-types` và `git diff --check` đều đạt. Chạy `node --import tsx --test --test-concurrency=3 tests/*.test.ts tests/*.test.tsx` đạt 360/360, không bỏ qua kiểm thử nào.
- Chromium không ghi nhận tràn ngang toàn trang ở 7 mục chính với các độ rộng 320, 360, 390, 600, 701, 768, 900, 1161, 1280 và 1440 px. Đã mở chi tiết, chọn tên, đăng ký, quay lại ca cuối tuần và nhóm nhiều ca sau chọn tên, chuyển tuần, tìm thành viên không dấu và mở mục huy hiệu.
- CSS trang đầu giảm từ 46,94 xuống 37,61 kB gzip. JavaScript chính cùng Supabase tăng từ 193,70 lên 196,05 kB gzip.
- Với CPU mô phỏng chậm 4 lần, 240 ca và 22 thành viên, thời gian từ bỏ lọc ngày đến khung hình kế tiếp có 7 thẻ trong DOM là 38–101 ms trong 6 lần thử. Vẫn có khung hình chậm. Cách đo ngắn này chỉ dùng để kiểm tra lại, không so phần trăm trực tiếp với thử nghiệm 14 mẫu ở mục 2.

### Phạm vi

Bản cập nhật chỉ sửa phía trình duyệt và kiểm thử, không cần migration mới. Các gợi ý tối ưu SQL ở mục 5 vẫn cần đo riêng. Chưa kiểm thử Safari, Zalo, đồng bộ hai thiết bị hoặc tải ảnh thật. Chưa triển khai trang lên môi trường thật.

---

## Rà soát ban đầu tại `7d50866`

Các nhận xét và số dòng bên dưới mô tả mã trước khi sửa. Phần thử nghiệm ở mục 2 chỉ thay đổi cách dựng danh sách, khác với bản cập nhật hoàn chỉnh ở trên.

## Kết quả kiểm tra

- `npm run build` và `npm run check:chat-types` thành công. `npm test` đạt 352/352, không bỏ qua ca nào.
- Đã đọc 4 API công khai của dự án bằng GET, mỗi API một lần. Chỉ lấy số liệu tổng hợp. Không đăng nhập, ghi dữ liệu, tải ảnh lên hay chạy migration trên Supabase.
- Đã thử bản production trên Chromium 156 headless ở 390 × 844 với dữ liệu giả, chặn WebSocket và thay toàn bộ API bằng phản hồi cục bộ. Các kiểm tra khác gồm đọc mã nguồn và kiểm thử tự động. Chưa đo trên Safari, trình duyệt trong Zalo, điện thoại thật hoặc hai thiết bị có Realtime.

| API công khai | Dung lượng JSON sau giải nén | Quy mô quan sát được |
| --- | ---: | --- |
| `get_quick_snapshot` | 68.906 byte | 22 thành viên, 12 ca, 228 dòng danh sách, 119 lượt phản hồi |
| `get_member_hub` | 17.190 byte | 22 hồ sơ |
| `get_activity_snapshot` | 74.747 byte | 13 hoạt động, đã bao gồm dữ liệu lịch |
| `get_team_album_snapshot` | 18.713 byte | 6 album, 32 ảnh, chỉ tính metadata |

Các API được đo riêng để biết quy mô. Không cộng bốn dòng thành dung lượng mở trang. Ứng dụng ưu tiên `get_app_snapshot` và `get_member_hub`. Không đo trực tiếp RPC gộp trên hệ thống thật vì [hàm phân công](../supabase/migrations/202611100002_booking_responsibility.sql#L751) có thể cập nhật yêu cầu đổi tuần đã quá hạn. Chưa đo dung lượng tài chính của người đã xác minh.

## 1. Mở lịch, quay lại tab và bấm Đi

**Đã tái hiện** trên bản production với API giả. Mở lịch khi đã nhớ tên phát sinh hai lượt `get_app_snapshot` và hai lượt `get_member_hub`. Phát liền hai sự kiện `focus` và `visibilitychange` lúc trang hiện cũng tạo thêm bốn yêu cầu. Không cần WebSocket để tái hiện.

Trong [useClub](../src/useClub.ts#L236), cùng một effect vừa tải dữ liệu, vừa đăng ký kênh. Sau lần tải đầu, `quickReady` và `bookingReady` đổi giá trị, khiến effect chạy lại. Cả hai sự kiện khi quay lại tab gọi thẳng `reload`. Bộ đếm `sequence` ngăn kết quả cũ ghi đè nhưng yêu cầu đã gửi vẫn chạy. Khi có Realtime, đăng ký kênh thành công cũng hẹn tải lại. Ngoài ra, trang đang hiện đọc lại sau mỗi 30 giây.

Khi bấm Đi, [nút đăng ký](../src/QuickRegistration.tsx#L148) đợi [hàm lưu](../src/useClub.ts#L345) đọc lại dữ liệu. [Lịch và huy hiệu](../src/useClub.ts#L137) chạy song song nhưng cùng phải hoàn tất mới cập nhật. Trong một lần thử, đặt độ trễ ghi 100 ms, đọc lịch 100 ms, huy hiệu 600 ms. Nút chuyển sang trạng thái Đi và dùng lại được sau **967 ms**. Đây là kịch bản mô phỏng, không phải thời gian máy chủ thật.

**Cách sửa đề xuất**

1. Tách khởi tạo dữ liệu khỏi việc cấu hình kênh. Gộp các tín hiệu quay lại tab và kết nối lại. Nếu có cập nhật mới trong khi đang tải, hẹn một lượt đối chiếu sau khi tải xong. Giữ đối chiếu sau khi mất kết nối để không bỏ sót thay đổi.
2. Cho phép lịch hiển thị ngay khi có kết quả hợp lệ. Tải huy hiệu độc lập, đặt thời hạn chờ và loại bỏ phản hồi cũ khi đổi danh tính. Không giữ dữ liệu riêng của người trước.
3. Khóa thao tác theo cặp ca và thành viên, dùng chung tại thẻ sắp tới và lịch tuần. Chỉ báo thành công sau khi máy chủ nhận. Nếu ghi thành công nhưng đọc lại bị lỗi, báo riêng tình trạng chưa cập nhật được danh sách. Giữ xử lý hết chỗ, hạn đăng ký và xung đột phiên bản ghi chú.

**Kiểm tra sau sửa** với WebSocket tắt, lần vào lịch không quá một cặp yêu cầu và cặp sự kiện quay lại tab tối đa một lần đối chiếu. Làm chậm riêng huy hiệu 5 giây, kiểm tra lịch và thao tác đăng ký không phải chờ. Trên hai thiết bị, thử tranh chỗ cuối, đổi người dùng khi đang tải và sửa cùng một ghi chú.

## 2. Đổi ngày và xem danh sách đi sân

Mỗi [TeamSummary](../src/QuickRegistration.tsx#L216) dựng sẵn ba nhóm trạng thái ngay cả khi thẻ `details` đang đóng. Với 22 người mỗi ca, 7 ca trong tuần và thẻ sắp tới, Chromium ghi nhận **176 dòng thành viên ẩn**. Component lọc danh sách và tìm phản hồi nhiều lần cho từng thành viên trên toàn lịch sử. [Thẻ ca](../src/App.tsx#L1447) cũng tính lại [tổng số người](../src/lib.ts#L111). [Hộp thoại chi tiết](../src/App.tsx#L2283) lặp lại cách tra cứu này.

### Thử nghiệm chỉ dựng danh sách khi mở

Đã tạo bản build tạm với một thay đổi trong `TeamSummary`. Khi thẻ đóng, chỉ tính tổng, bỏ qua phần lọc và dựng từng người. Số dòng ẩn giảm từ **176 xuống 0**, mở một thẻ vẫn thấy đủ 22 người. Lúc đo so sánh, bản thử nằm trong thư mục tạm.

| Số ca giả lập, 22 người mỗi ca | Bản ban đầu | Bản thử | Nhận xét |
| --- | ---: | ---: | --- |
| 12 ca | 266,5 ms | 287 ms | Chưa thấy lợi ích về thời gian ở quy mô nhỏ |
| 240 ca | 653 ms | 183,5 ms | Giảm khoảng 72% trong bài thử lịch sử dài |

Số liệu là trung vị thời gian từ lúc gọi `click()` bỏ lọc ngày đến callback `requestAnimationFrame` tiếp theo khi đã có 7 thẻ trong DOM. Chromium làm chậm CPU 4 lần, 14 mẫu mỗi ô, thứ tự chạy gốc → thử → thử → gốc, mỗi lượt 7 lần chọn rồi bỏ lọc ngày đầu tuần. Dữ liệu gồm một ca mỗi ngày, một nửa thành viên đã trả lời, các ca cũ đứng trước tuần hiện tại. Các phần phụ như huy hiệu và tài chính dùng mảng trống. Trong một phần phép đo có bài thử tải khác cùng chạy, đặc biệt ở bộ 12 ca. Thời gian này có thể dao động theo tải máy, không đo thời điểm màn hình thực sự vẽ xong hay INP của người dùng.

**Thứ tự sửa** là giữ số người đi và chỗ trống luôn hiển thị, chỉ dựng phần chi tiết khi mở. Sau đó lập bảng tra theo ca và thành viên một lần khi dữ liệu thay đổi. Dùng chung cho thẻ, bộ lọc, chi tiết và [Việc của tôi](../src/MyTasks.tsx#L15). Khi tính số người chưa phản hồi, giữ cả người có bản ghi điểm danh ngoài danh sách gốc như hàm hiện tại. Kiểm tra mở bằng bàn phím, đóng rồi mở lại và cập nhật Realtime khi đang mở.

## 3. Album và tải nhiều ảnh

[Hàng đợi](../src/AlbumUploadDialog.tsx#L149) gọi `write` cho từng ảnh. [useTeamAlbum](../src/useTeamAlbum.ts#L163) đã tải lại danh sách sau khi ghi, sau đó [onUploaded](../src/AlbumUploadDialog.tsx#L230) lại gọi [store.reload](../src/TeamAlbumPage.tsx#L819). Theo luồng mã, 10 ảnh thành công khi vẫn ở trang, có mạng sẽ tạo 20 lượt đọc toàn bộ metadata, chưa tính Realtime. Chưa thực hiện upload thật.

Đầu tiên bỏ lần tải lại thứ hai. Tiếp theo dùng bản ghi do máy chủ xác nhận để cập nhật ảnh và gộp đối chiếu cuối đợt, kể cả đợt có ảnh lỗi. Giữ khả năng thử lại từng ảnh, kiểm tra chú thích và chống dữ liệu cũ ghi đè. Lưới đã giới hạn 24 mục ban đầu, dùng ảnh thu nhỏ và tải chậm. [Chế độ ảnh bay](../src/AlbumSpace.tsx#L313) đã giảm tần suất vẽ trên thiết bị yếu và dừng khi khuất.

## 4. Tải trang và cuộn trên điện thoại

| Tài nguyên thực sự được yêu cầu khi mở lịch thử | Dung lượng |
| --- | ---: |
| JS chính và Supabase | 193,70 kB gzip theo Vite |
| CSS chung | 46,94 kB gzip theo Vite |
| 3 ảnh JPEG của trang lịch | 805.556 byte trên đĩa |
| 8 tệp WOFF2 | 135.464 byte trên đĩa |

Ba ảnh là phần lớn nhất trong nhóm tài nguyên tĩnh. Ưu tiên ảnh hero có nhiều kích thước và định dạng WebP/AVIF kèm JPEG dự phòng. Thử thay ảnh nền thanh đầu trang bằng gradient, kiểm tra độ tương phản. [JavaScript Album và Hoạt động](../src/App.tsx#L101) đã tách riêng, còn [CSS](../src/main.tsx#L4) nạp toàn bộ ngay từ đầu. Khi tách CSS theo trang cần kiểm tra thứ tự ghi đè sau khi chuyển tab.

Khi cuộn, [SportUI](../src/SportUI.tsx#L164) ghi biến CSS lên phần tử gốc mỗi khung hình. Khi cây con thay đổi, [bộ theo dõi](../src/SportUI.tsx#L207) quét toàn trang. [Linh vật](../src/ClubMascot.tsx#L215) cũng quan sát toàn thân trang và đo chiều cao thông báo. Nên thử đặt transform trực tiếp trên thanh tiến độ, chỉ xét phần tử mới thêm, dùng ResizeObserver cho thông báo. Đo riêng tác động của [nền cố định và thanh đầu trang làm mờ](../src/sport.css#L18) trên điện thoại. Chưa có bằng chứng để quy giật khung hình cho một hiệu ứng cụ thể.

## 5. Khi số ca và hoạt động tăng

- [RPC gộp](../supabase/migrations/202611110003_practical_updates.sql#L54) trả một bản lịch nhưng cả [phân công](../supabase/migrations/202611100002_booking_responsibility.sql#L766) và [tài chính](../supabase/migrations/202611100004_auto_fees_and_covers.sql#L118) đều gọi `get_quick_snapshot()` trước khi loại phần trùng. [Lịch](../supabase/migrations/202611100003_finance_travel.sql#L420) gom toàn bộ danh sách và điểm danh. Nên tách hàm nội bộ để chỉ dựng lịch một lần, giữ API cũ cho bản đang dùng. Kiểm tra kế hoạch thực thi trên dữ liệu thử trước khi thêm chỉ mục.
- Với người đã xác minh, dữ liệu tài chính có thể kèm sổ thu, chi, lịch sử, chi tiết chốt phí và tính toán cho từng hoạt động. Tách danh sách tóm tắt khỏi chi tiết khi mở bảng phí hoặc chuyến đi. Giữ số dư cho Việc của tôi, sự kiện trên lịch, quyền xem QR và phiên bản chốt phí. Viết migration mới, kiểm thử cả khách, thành viên và quản trị.
- [Phân công](../src/BookingFeatures.tsx#L665) lọc tất cả ca theo từng tuần. [Tiền sân và du lịch](../src/ActivityFeatures.tsx#L329) dựng mọi thẻ cùng lúc. Nên nhóm ca theo tuần, hiển thị lịch sử theo đợt và giữ khả năng mở trực tiếp bằng liên kết. Tách ô tìm thành viên khỏi [App](../src/App.tsx#L130) để mỗi lần gõ không phải tính lại bộ lọc lịch.
- [Huy hiệu](../supabase/migrations/202611260002_member_avatar_upload.sql#L85) gọi [hàm thống kê](../supabase/migrations/202611260001_member_honors.sql#L28) theo thành viên. Khi dữ liệu tăng, so sánh với phương án tổng hợp theo nhóm một lần. Chưa có số đo SQL chứng minh cần đổi ngay.

## Kiểm thử cần bổ sung

Ưu tiên kiểm thử vòng đời `useClub` ở cấp giao diện. [Kiểm thử API hiện có](../tests/club-transport.test.ts#L40) kiểm tra một lần gọi hàm đọc, chưa bảo đảm trang chỉ gọi hàm đó một lần. Thêm kiểm tra số lượt đọc khi mở lịch, quay lại tab, mất mạng, đăng ký và tải nhiều ảnh. Ghi riêng độ trễ phản hồi nút, thời gian hiển thị dữ liệu đã xác nhận, số dòng DOM khi đóng danh sách và thời gian đổi ngày. Dùng cùng bộ dữ liệu khi so sánh giữa các bản.
