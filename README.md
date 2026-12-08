# Demo quản lý cửa hàng điện thoại

Demo phục vụ trình bày luồng thông tin trong môn Phân tích hệ thống thông tin. Phạm vi: một cửa hàng, bán tại quầy, nhập hàng, giữ hàng theo đơn, thu tiền và xuất hóa đơn demo. Dùng React + Vite; dữ liệu lưu trên localStorage của trình duyệt, không cần backend.

## Chạy dự án

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite hiển thị. `npm run build` kiểm tra bản dựng; `npm run lint` kiểm tra mã; `npm test` kiểm tra các bất biến nghiệp vụ.

Tài khoản mẫu: `admin`, `staff1`, `cashier1`; mật khẩu đều là `123`. Dùng cùng một trình duyệt và cùng địa chỉ truy cập khi đổi vai trò để giữ chung bộ dữ liệu. Đây là đăng nhập mô phỏng cho bài học, không phải xác thực dùng thực tế.

## Luồng thông tin

| Tiến trình | Người cung cấp thông tin | Đầu vào | Xử lý | Đầu ra / Nơi nhận |
| --- | --- | --- | --- | --- |
| Nhập hàng | Nhà cung cấp, quản trị | NCC, sản phẩm, số lượng, giá nhập | Kiểm tra, lập phiếu, cộng tồn | Phiếu nhập, thông tin tồn → bán hàng |
| Lập đơn | Khách hàng, nhân viên | Tên/SĐT, giỏ hàng, ghi chú | Kiểm tra tồn, chốt giá, giữ hàng | Đơn PENDING → thu ngân |
| Thu tiền | Khách hàng, thu ngân | Đơn PENDING, phương thức, tiền nhận | Kiểm tra tiền, đổi trạng thái, tạo hóa đơn | Đơn PAID + hóa đơn → khách hàng, báo cáo |
| Hủy đơn chờ | Nhân viên | Mã đơn PENDING | Hoàn giữ hàng, ghi nhận hủy | Đơn CANCELLED → kho, lịch sử |
| Báo cáo | Hệ thống | Hóa đơn PAID, đơn, tồn | Tổng hợp | Doanh thu, bán chạy, cảnh báo tồn → người quản lý |

Trang **Luồng thông tin** mô tả đầu vào–xử lý–đầu ra, truy vết đơn đến hóa đơn và hiển thị nhật ký người gửi/nơi nhận/chứng từ. Đây là bản minh họa luồng xử lý, không thay thế sơ đồ DFD chuẩn trong báo cáo nếu giảng viên yêu cầu.

## Quy tắc nghiệp vụ

- `products.quantity` là lượng **có thể bán**. Tồn thực tế = có thể bán + lượng đang giữ trong các đơn PENDING.
- Lập đơn làm giảm lượng có thể bán; chưa phát sinh doanh thu.
- Thanh toán chỉ áp dụng cho PENDING, không trừ kho lần hai. Mỗi đơn có tối đa một hóa đơn.
- Tiền mặt phải nhận đủ; lưu tiền nhận, tiền thừa và người thu. Chuyển khoản/thẻ chỉ là thu ngân xác nhận mô phỏng.
- Hủy chỉ áp dụng cho PENDING, hoàn lượng đang giữ; không hỗ trợ hoàn tiền/đổi trả trong phạm vi demo.
- Giá trên dòng đơn là giá chốt lúc lập đơn; sửa giá danh mục không làm đổi chứng từ cũ.
- Sản phẩm đã có chứng từ không được xóa. Tồn hiện có không sửa trực tiếp; sản phẩm mới có thể khai báo tồn đầu kỳ.
- Nhật ký bắt đầu từ các thao tác mới. Không dựng lại nhật ký cho chứng từ cũ; trang truy vết phân biệt rõ dữ liệu mẫu và lịch sử mới.

## Kho dữ liệu và liên kết

Lưu chung tại khóa `PHONE_STORE_SEED_DB_V1`, phiên đăng nhập tại `PHONE_STORE_CURRENT_USER`.

| Tập dữ liệu | Ý nghĩa / liên kết |
| --- | --- |
| users | Người dùng, vai trò Admin / Staff / Cashier |
| products | Danh mục sản phẩm; tham chiếu categories, brands |
| customers | Khách mua, tham chiếu bởi orders.customer_id |
| suppliers | Nhà cung cấp, tham chiếu bởi imports.supplier_id |
| imports | Phiếu nhập một mặt hàng; tham chiếu sản phẩm, NCC và nhân viên |
| orders | Đơn bán, nhân viên, khách, trạng thái và các dòng items |
| invoices | Hóa đơn tham chiếu orders.order_id, tiền nhận, tiền thừa, người thu |
| events | Thời điểm, người xử lý, nguồn/đích thông tin, chứng từ, nội dung |
| counters | Bộ đếm mã để không tái sử dụng mã sau khi xóa |

Mở ứng dụng lần đầu sẽ nạp [dữ liệu mẫu](./public/data/seedData.json). Tải lại trang giữ dữ liệu hiện có; dữ liệu cũ được bổ sung tập nhật ký và bộ đếm khi khởi tạo. Quản trị có thể chọn **Khôi phục dữ liệu mẫu** và xác nhận để bắt đầu lại. Xóa dữ liệu trình duyệt sẽ mất các thao tác demo. Dữ liệu không chia sẻ giữa máy, trình duyệt hoặc các địa chỉ/port khác nhau; nên thao tác tuần tự trong một tab.

## Kịch bản thuyết trình

1. Đăng nhập `admin`, mở **Luồng thông tin**, giải thích tác nhân và các kho dữ liệu.
2. Sang **Nhập hàng**, nhập thêm 2 chiếc cho một sản phẩm. Xem phiếu nhập và nhật ký ghi lượng tồn trước/sau.
3. Đăng xuất, đăng nhập `staff1`, chọn sản phẩm, nhập khách mới và lập đơn. Ghi lại mã đơn. Mở **Chi tiết / Luồng** để thấy thông tin bàn giao thu ngân và lượng đang giữ; doanh thu chưa tăng.
4. Đăng nhập `cashier1`, chọn đúng mã đơn ở **Thanh toán**. Nhập thiếu tiền để thấy nút xác nhận bị chặn, rồi nhập đủ và xác nhận.
5. Mở hóa đơn vừa tạo, kiểm tra mã đơn, khách, người thu, tiền nhận/thừa và in. Chọn **Xem luồng đơn hàng** để thấy hai lần bàn giao và chứng từ liên kết.
6. Xem báo cáo: doanh thu và số lượng đã bán chỉ ghi nhận đơn đã thanh toán. Tải lại trang để chứng minh dữ liệu còn lưu.
7. Tạo đơn khác rồi hủy trước thanh toán; kiểm tra kho được hoàn và không có hóa đơn/doanh thu mới.

## Kiểm tra nghiệm thu

- Khách mới tồn tại sau khi lập đơn và tải lại dữ liệu.
- Không bán vượt tồn, kể cả khi đầu vào chứa nhiều dòng cùng một sản phẩm.
- Không chấp nhận số lượng lẻ, âm hoặc dữ liệu số không hợp lệ.
- Không thanh toán thiếu tiền, thanh toán hai lần hay hủy đơn đã thu tiền.
- Hủy đơn hoàn đúng lượng giữ, không hoàn hai lần.
- Nhân viên bán hàng không mở được đường dẫn thu ngân/nhập hàng; thu ngân không lập đơn.
- Báo cáo đã bán không tính đơn chờ; hóa đơn giữ nguyên giá chốt của đơn.

Giới hạn có chủ đích: chưa quản lý IMEI, bảo hành, công nợ, nhiều cửa hàng, nhập nhiều dòng trong cùng phiếu hay cổng thanh toán thật. Tập trung minh họa luồng thông tin của một giao dịch hoàn chỉnh.
