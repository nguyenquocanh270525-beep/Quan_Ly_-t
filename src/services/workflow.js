export const ROLE_PATHS = {
  Admin: ["/", "/flow", "/orders", "/products", "/imports", "/payments", "/invoices"],
  Staff: ["/", "/flow", "/orders", "/products"],
  Cashier: ["/", "/flow", "/payments", "/invoices"],
};

export const WORKFLOW = [
  { path: "/imports", title: "1. Nhập hàng", actor: "Quản trị / Nhà cung cấp", input: "Thông tin nhà cung cấp, sản phẩm, số lượng, đơn giá nhập.", process: "Kiểm tra dữ liệu, lập phiếu nhập và cộng tồn có thể bán.", output: "Phiếu nhập → Kho sản phẩm", store: "Phiếu nhập, Sản phẩm" },
  { path: "/orders", title: "2. Lập đơn bán", actor: "Nhân viên / Khách hàng", input: "Yêu cầu mua, thông tin khách hàng và giỏ hàng.", process: "Kiểm tra tồn, chốt giá bán và giữ hàng cho đơn chờ thu tiền.", output: "Đơn chờ thanh toán → Thu ngân", store: "Khách hàng, Đơn hàng, Sản phẩm" },
  { path: "/payments", title: "3. Thu tiền", actor: "Thu ngân / Khách hàng", input: "Đơn chờ, phương thức và số tiền khách đưa.", process: "Kiểm tra tiền, xác nhận thanh toán, tạo hóa đơn; không trừ tồn lần hai.", output: "Đơn đã thanh toán + Hóa đơn", store: "Đơn hàng, Hóa đơn" },
  { path: "/invoices", title: "4. Tra cứu hóa đơn", actor: "Thu ngân / Khách hàng", input: "Hóa đơn, mã đơn, danh sách sản phẩm và khách hàng.", process: "Liên kết chứng từ để xem chi tiết và in hóa đơn bán hàng demo.", output: "Hóa đơn chi tiết → Khách hàng", store: "Hóa đơn, Đơn hàng, Khách hàng" },
  { path: "/", title: "5. Tổng hợp báo cáo", actor: "Người quản lý", input: "Hóa đơn đã thanh toán, đơn hàng và số lượng tồn hiện tại.", process: "Tổng hợp doanh thu, hàng đã bán và cảnh báo tồn thấp.", output: "Thông tin quản lý → Quyết định nhập hàng", store: "Đọc Hóa đơn, Đơn hàng, Sản phẩm" },
];
