const STORAGE_KEY = "PHONE_STORE_SEED_DB_V1";
const COLLECTIONS = ["users", "categories", "brands", "suppliers", "products", "customers", "imports", "orders", "invoices", "events"];
const DEFAULT_IMAGE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><rect width='240' height='240' fill='%23fef3c7'/><rect x='78' y='28' width='84' height='184' rx='18' fill='%231e293b'/></svg>";
function normalize(data) {
  return { ...data, ...Object.fromEntries(COLLECTIONS.map(key => [key, data[key] || []])), counters: data.counters || {} };
}
export async function initDatabase(forceReset = false) {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (existing && !forceReset) {
    const db = normalize(JSON.parse(existing)); saveDB(db); return db;
  }
  const response = await fetch("/data/seedData.json");
  if (!response.ok) throw new Error("Không thể tải dữ liệu mẫu. Vui lòng thử lại.");
  const db = normalize(await response.json()); saveDB(db); return db;
}
export function getDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? normalize(JSON.parse(raw)) : null;
}
export function saveDB(db) { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }
export function formatVND(amount = 0) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(amount || 0));
}
function database() {
  const db = getDB(); if (!db) throw new Error("Chưa khởi tạo dữ liệu"); return db;
}
export function localDate() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}
function nextId(db, collection, field, prefix) {
  const max = Math.max(0, ...db[collection].map(item => Number(String(item[field]).replace(prefix, "")) || 0), db.counters[prefix] || 0);
  db.counters[prefix] = max + 1;
  return `${prefix}${String(max + 1).padStart(2, "0")}`;
}
function number(value, label, positive = false, integer = false) {
  const result = Number(value);
  if (value === "" || value == null || !Number.isFinite(result) || (positive ? result <= 0 : result < 0) || (integer && !Number.isInteger(result))) {
    throw new Error(`${label} phải là ${integer ? "số nguyên " : "số "}${positive ? "lớn hơn 0" : "không âm"}`);
  }
  return result;
}
function record(db, { action, documentId, orderId, employeeId, from, to, detail }) {
  const session = JSON.parse(localStorage.getItem("PHONE_STORE_CURRENT_USER") || "null");
  const actor = db.users.find(u => u.user_id === (employeeId || session?.user_id))?.full_name || "Người thao tác demo";
  db.events.unshift({ event_id: nextId(db, "events", "event_id", "EV"), time: new Date().toISOString(), actor, action, document_id: documentId, order_id: orderId || null, from, to, detail });
}
function resolveCustomer(db, customerName, phone = "") {
  const name = (customerName || "").trim(); const cleanPhone = (phone || "").trim();
  if (!name) throw new Error("Vui lòng nhập tên khách hàng");
  if (cleanPhone && !/^0\d{9}$/.test(cleanPhone)) throw new Error("Số điện thoại phải có 10 chữ số, bắt đầu bằng 0");
  const existing = db.customers.find(c => cleanPhone ? c.phone === cleanPhone : c.full_name.toLowerCase() === name.toLowerCase());
  if (existing) return existing;
  const customer = { customer_id: nextId(db, "customers", "customer_id", "KH"), full_name: name, phone: cleanPhone, email: "", address: "Tại quầy" };
  db.customers.unshift(customer); return customer;
}
export function resolveCustomerByNameService(name, phone = "") {
  const db = database(); const customer = resolveCustomer(db, name, phone); saveDB(db); return customer;
}
function productValues(db, payload) {
  if (!payload.product_name?.trim()) throw new Error("Vui lòng nhập tên sản phẩm");
  if (!db.categories.some(c => c.category_id === payload.category_id) || !db.brands.some(b => b.brand_id === payload.brand_id)) throw new Error("Danh mục hoặc thương hiệu không hợp lệ");
  return { ...payload, product_name: payload.product_name.trim(), import_price: number(payload.import_price, "Giá nhập"), selling_price: number(payload.selling_price, "Giá bán"), quantity: number(payload.quantity, "Tồn có thể bán", false, true) };
}
export function addProductService(payload) {
  const db = database(); const values = productValues(db, payload);
  const product = { ...values, product_id: nextId(db, "products", "product_id", "SP"), color: payload.color || "Tiêu chuẩn", storage: payload.storage || "N/A", ram: payload.ram || "N/A", status: "ACTIVE", image: payload.image?.trim() || DEFAULT_IMAGE };
  db.products.unshift(product);
  record(db, { action: "Khai báo sản phẩm", documentId: product.product_id, from: "Quản trị", to: "Danh mục / Kho", detail: `${product.product_name}; tồn đầu kỳ ${product.quantity}.` });
  saveDB(db); return product;
}
export function updateProductService(productId, payload) {
  const db = database(); const product = db.products.find(p => p.product_id === productId);
  if (!product) throw new Error("Không tìm thấy sản phẩm");
  const values = productValues(db, payload);
  if (values.quantity !== product.quantity) throw new Error("Tồn kho được cập nhật qua nhập hàng, lập đơn hoặc hủy đơn");
  Object.assign(product, values, { product_id: productId });
  record(db, { action: "Cập nhật sản phẩm", documentId: productId, from: "Quản trị", to: "Danh mục", detail: product.product_name });
  saveDB(db); return product;
}
export function deleteProductService(productId) {
  const db = database();
  if (db.orders.some(o => o.items.some(i => i.product_id === productId)) || db.imports.some(i => i.product_id === productId)) throw new Error("Sản phẩm đã có chứng từ, cần giữ lại để tra cứu luồng thông tin");
  db.products = db.products.filter(p => p.product_id !== productId);
  record(db, { action: "Xóa sản phẩm", documentId: productId, from: "Quản trị", to: "Danh mục", detail: "Xóa sản phẩm chưa phát sinh chứng từ." });
  saveDB(db);
}
export function createImportService({ supplier_id, employee_id, product_id, quantity, import_price }) {
  const db = database(); const qty = number(quantity, "Số lượng nhập", true, true); const price = number(import_price, "Giá nhập");
  const product = db.products.find(p => p.product_id === product_id);
  if (!product) throw new Error("Không tìm thấy sản phẩm");
  if (!db.suppliers.some(s => s.supplier_id === supplier_id)) throw new Error("Nhà cung cấp không hợp lệ");
  const before = product.quantity; product.quantity += qty; product.import_price = price;
  const receipt = { import_id: nextId(db, "imports", "import_id", "PN"), supplier_id, employee_id, import_date: localDate(), product_id, product_name: product.product_name, quantity: qty, import_price: price, total_amount: qty * price };
  db.imports.unshift(receipt);
  record(db, { action: "Nhập hàng", documentId: receipt.import_id, employeeId: employee_id, from: "Nhà cung cấp", to: "Nhập hàng → Kho", detail: `${product.product_name}: +${qty}; tồn có thể bán ${before} → ${product.quantity}.` });
  saveDB(db); return receipt;
}
export function createOrderService({ customer_id, customer_name, customer_phone, employee_id, items, note }) {
  const db = database(); if (!items?.length) throw new Error("Đơn hàng chưa có sản phẩm");
  const grouped = new Map();
  items.forEach(item => grouped.set(item.product_id, (grouped.get(item.product_id) || 0) + number(item.quantity, "Số lượng bán", true, true)));
  const normalizedItems = [...grouped].map(([id, quantity]) => {
    const product = db.products.find(p => p.product_id === id && p.status === "ACTIVE");
    if (!product) throw new Error(`Sản phẩm ${id} không còn được bán`);
    if (product.quantity < quantity) throw new Error(`"${product.product_name}" chỉ còn ${product.quantity} sản phẩm có thể bán`);
    return { product_id: id, product_name: product.product_name, quantity, unit_price: product.selling_price };
  });
  const customer = customer_name !== undefined ? resolveCustomer(db, customer_name, customer_phone) : db.customers.find(c => c.customer_id === customer_id);
  if (!customer) throw new Error("Khách hàng không hợp lệ");
  normalizedItems.forEach(item => { db.products.find(p => p.product_id === item.product_id).quantity -= item.quantity; });
  const order = { order_id: nextId(db, "orders", "order_id", "DH"), customer_id: customer.customer_id, employee_id, order_date: localDate(), items: normalizedItems, total_amount: normalizedItems.reduce((sum, i) => sum + i.quantity * i.unit_price, 0), note: note || "", status: "PENDING" };
  db.orders.unshift(order);
  record(db, { action: "Lập đơn / Giữ hàng", documentId: order.order_id, orderId: order.order_id, employeeId: employee_id, from: "Khách hàng → Bán hàng", to: "Đơn chờ → Thu ngân", detail: `${customer.full_name}; ${normalizedItems.reduce((sum, i) => sum + i.quantity, 0)} sản phẩm; giữ hàng, chưa ghi nhận doanh thu.` });
  saveDB(db); return order;
}
export function cancelOrderService(orderId) {
  const db = database(); const order = db.orders.find(o => o.order_id === orderId);
  if (!order || order.status !== "PENDING") throw new Error("Chỉ được hủy đơn đang chờ thanh toán");
  order.items.forEach(item => {
    const product = db.products.find(p => p.product_id === item.product_id);
    if (!product) throw new Error("Thiếu sản phẩm để hoàn tồn");
    product.quantity += item.quantity;
  });
  order.status = "CANCELLED";
  record(db, { action: "Hủy đơn / Hoàn giữ hàng", documentId: orderId, orderId, from: "Bán hàng", to: "Kho", detail: "Đơn đã hủy; trả toàn bộ lượng giữ về tồn có thể bán; không phát sinh doanh thu." });
  saveDB(db); return order;
}
export function payOrderService(orderId, paymentMethod = "CASH", cashReceived, employeeId) {
  const db = database(); const order = db.orders.find(o => o.order_id === orderId);
  if (!order || order.status !== "PENDING") throw new Error("Chỉ được thanh toán đơn đang chờ");
  if (db.invoices.some(i => i.order_id === orderId)) throw new Error("Đơn đã có hóa đơn");
  if (!["CASH", "BANK_TRANSFER", "CARD"].includes(paymentMethod)) throw new Error("Phương thức thanh toán không hợp lệ");
  const received = paymentMethod === "CASH" ? number(cashReceived, "Tiền khách đưa") : order.total_amount;
  if (received < order.total_amount) throw new Error("Tiền khách đưa chưa đủ để thanh toán");
  order.status = "PAID";
  const invoice = { invoice_id: nextId(db, "invoices", "invoice_id", "HD"), order_id: orderId, invoice_date: localDate(), payment_method: paymentMethod, employee_id: employeeId, cash_received: received, change_amount: received - order.total_amount, total_amount: order.total_amount, status: "PAID" };
  db.invoices.unshift(invoice);
  record(db, { action: "Thu tiền / Xuất hóa đơn", documentId: invoice.invoice_id, orderId, employeeId, from: "Thu ngân", to: "Hóa đơn → Báo cáo", detail: `${orderId} → ${invoice.invoice_id}; ghi nhận doanh thu ${formatVND(invoice.total_amount)}; không trừ kho lần nữa.` });
  saveDB(db); return { order, invoice };
}
