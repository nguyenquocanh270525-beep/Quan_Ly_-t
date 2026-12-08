import { useState } from "react";
import { Alert, Button, Card, Col, Descriptions, Empty, Row, Select, Space, Table, Tag, Timeline, Typography } from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { formatVND, getDB } from "../../services/storageService";
import { ROLE_PATHS, WORKFLOW } from "../../services/workflow";

const STATUS = { PENDING: { text: "Chờ thu tiền / Đã giữ hàng", color: "gold" }, PAID: { text: "Đã thu tiền / Có hóa đơn", color: "green" }, CANCELLED: { text: "Đã hủy / Đã hoàn giữ hàng", color: "red" } };

export default function FlowPage() {
  const db = getDB();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("order") || db.orders[0]?.order_id);
  const [filter, setFilter] = useState("ALL");
  const order = db.orders.find(item => item.order_id === orderId);
  const invoice = db.invoices.find(item => item.order_id === orderId);
  const customer = db.customers.find(item => item.customer_id === order?.customer_id);
  const seller = db.users.find(item => item.user_id === order?.employee_id);
  const history = db.events.filter(event => event.order_id === orderId).slice().reverse();
  const stock = db.products.map(product => {
    const reserved = db.orders.filter(item => item.status === "PENDING").reduce((sum, item) => sum + item.items.filter(i => i.product_id === product.product_id).reduce((n, i) => n + i.quantity, 0), 0);
    return { ...product, reserved, physical: product.quantity + reserved };
  });

  return <div className="flow-page">
    <div className="flow-heading">
      <Tag color="gold">DEMO PHÂN TÍCH HỆ THỐNG THÔNG TIN</Tag>
      <Typography.Title level={2}>Một giao dịch, một luồng thông tin</Typography.Title>
      <Typography.Paragraph>Ai gửi thông tin? Bộ phận nào xử lý? Chứng từ nào được tạo? Theo dõi từ nhập kho đến báo cáo trên cùng bộ dữ liệu demo.</Typography.Paragraph>
    </div>

    <div className="flow-strip" aria-label="Luồng xử lý chính">
      {WORKFLOW.map((step, index) => <div className="flow-step" key={step.path}>
        <div className="flow-step-number">{index + 1}</div>
        <strong>{step.title.slice(3)}</strong>
        <span>{step.actor}</span>
        <p>{step.output}</p>
        <Button size="small" disabled={!ROLE_PATHS[user.role]?.includes(step.path)} onClick={() => navigate(step.path)}>Mở nghiệp vụ</Button>
      </div>)}
    </div>

    <Alert type="info" showIcon style={{ marginBottom: 20 }} title="Quy tắc xuyên suốt" description="Lập đơn: giữ hàng, chưa có doanh thu. Thanh toán: phát hành hóa đơn và ghi nhận doanh thu, không trừ tồn lần nữa. Hủy đơn chờ: hoàn lượng giữ về kho. Chuyển khoản và thẻ là xác nhận mô phỏng của thu ngân." />

    <Card title="Đầu vào → Xử lý → Đầu ra" className="cafe-shell-card">
      <Table rowKey="path" pagination={false} scroll={{ x: 950 }} dataSource={WORKFLOW} columns={[
        { title: "Tiến trình / Người xử lý", dataIndex: "title", render: (_, step) => <><strong>{step.title}</strong><div>{step.actor}</div></> },
        { title: "Thông tin đầu vào", dataIndex: "input" },
        { title: "Xử lý", dataIndex: "process" },
        { title: "Thông tin đầu ra", dataIndex: "output" },
        { title: "Kho dữ liệu liên quan", dataIndex: "store" },
      ]} />
    </Card>

    <Row gutter={[18, 18]} style={{ marginTop: 20 }}>
      <Col xs={24} xl={14}>
        <Card title="Truy vết một đơn hàng" className="cafe-shell-card">
          <Select aria-label="Chọn đơn hàng để truy vết" style={{ width: "100%", marginBottom: 18 }} value={orderId} onChange={setOrderId} placeholder="Chọn đơn hàng" options={db.orders.map(item => ({ value: item.order_id, label: `${item.order_id} · ${STATUS[item.status]?.text || item.status} · ${formatVND(item.total_amount)}` }))} />
          {order ? <>
            <Descriptions size="small" column={1} bordered items={[
              { key: "customer", label: "Khách gửi yêu cầu", children: `${customer?.full_name || order.customer_id}${customer?.phone ? ` · ${customer.phone}` : ""}` },
              { key: "seller", label: "Nhân viên lập đơn", children: seller?.full_name || order.employee_id },
              { key: "order", label: "Chứng từ đầu vào thu ngân", children: `${order.order_id} · ${order.order_date} · ${formatVND(order.total_amount)}` },
              { key: "state", label: "Trạng thái", children: <Tag color={STATUS[order.status]?.color}>{STATUS[order.status]?.text || order.status}</Tag> },
              { key: "invoice", label: "Chứng từ đầu ra", children: invoice ? `${invoice.invoice_id} · ${invoice.invoice_date} · ${formatVND(invoice.total_amount)}` : order.status === "CANCELLED" ? "Đơn hủy, không phát hành hóa đơn" : "Chờ thu ngân xác nhận thanh toán" },
              { key: "revenue", label: "Đóng góp doanh thu", children: formatVND(invoice?.status === "PAID" ? invoice.total_amount : 0) },
            ]} />
            <Table size="small" rowKey="product_id" pagination={false} style={{ marginTop: 16 }} dataSource={order.items} columns={[
              { title: "Sản phẩm", dataIndex: "product_name" }, { title: "SL", dataIndex: "quantity" },
              { title: "Giá tại lúc lập đơn", dataIndex: "unit_price", render: formatVND },
            ]} />
            <Typography.Paragraph style={{ marginTop: 16 }}>Lịch sử thao tác của đơn:</Typography.Paragraph>
            {history.length ? <Timeline items={history.map(event => ({ key: event.event_id, content: <><strong>{event.action} · {event.document_id}</strong><div>{event.actor} · {new Date(event.time).toLocaleString("vi-VN")}</div><div>{event.detail}</div></> }))} /> : <Alert type="info" title="Chứng từ có sẵn trong dữ liệu mẫu / dữ liệu cũ" description="Thông tin bên trên được đọc từ chứng từ. Nhật ký chi tiết được ghi từ các thao tác mới; hãy tạo một đơn để trình diễn toàn bộ lịch sử." />}
          </> : <Empty description="Chưa có đơn hàng" />}
        </Card>
      </Col>
      <Col xs={24} xl={10}>
        <Card title="Kho có thể bán và hàng đang giữ" className="cafe-shell-card">
          <Typography.Paragraph>Tồn thực tế = Có thể bán + Đang giữ cho đơn chờ. Số liệu được suy ra từ tồn hiện tại và các đơn PENDING.</Typography.Paragraph>
          <Table size="small" rowKey="product_id" pagination={{ pageSize: 6 }} scroll={{ x: 470 }} dataSource={stock} columns={[
            { title: "Sản phẩm", dataIndex: "product_name" },
            { title: "Thực tế", dataIndex: "physical", width: 75 },
            { title: "Đang giữ", dataIndex: "reserved", width: 80 },
            { title: "Có thể bán", dataIndex: "quantity", width: 85 },
          ]} />
        </Card>
        <Card title="Vai trò và bàn giao thông tin" className="cafe-shell-card" style={{ marginTop: 18 }}>
          <p><strong>Quản trị:</strong> khai báo sản phẩm, nhập hàng, theo dõi toàn bộ giao dịch.</p>
          <p><strong>Nhân viên:</strong> nhận yêu cầu khách, lập đơn, chuyển đơn chờ cho thu ngân; hủy khi khách chưa trả tiền.</p>
          <p><strong>Thu ngân:</strong> nhận đơn chờ, xác nhận thu tiền, xuất và tra cứu hóa đơn.</p>
          <p><strong>Khách hàng / Nhà cung cấp:</strong> tác nhân ngoài hệ thống, trao đổi thông tin qua nhân viên.</p>
        </Card>
      </Col>
    </Row>

    <Card title="Nhật ký luân chuyển thông tin" className="cafe-shell-card" style={{ marginTop: 20 }} extra={<Select aria-label="Lọc nhật ký" value={filter} onChange={setFilter} style={{ width: 190 }} options={[{ value: "ALL", label: "Tất cả thao tác" }, { value: "ORDER", label: "Đơn và thanh toán" }, { value: "STOCK", label: "Nhập / Danh mục" }]} />}>
      <Table rowKey="event_id" scroll={{ x: 1000 }} pagination={{ pageSize: 6 }} locale={{ emptyText: "Thực hiện nhập hàng hoặc lập đơn để bắt đầu ghi nhật ký." }} dataSource={db.events.filter(event => filter === "ALL" || (filter === "ORDER" ? !!event.order_id : !event.order_id))} columns={[
        { title: "Thời điểm / Người gửi", dataIndex: "time", render: (_, event) => <>{new Date(event.time).toLocaleString("vi-VN")}<div>{event.actor}</div></> },
        { title: "Thao tác", dataIndex: "action" },
        { title: "Chứng từ", dataIndex: "document_id", render: (id, event) => event.order_id ? <Button type="link" onClick={() => { setOrderId(event.order_id); window.scrollTo({ top: 500, behavior: "smooth" }); }}>{id}</Button> : <Tag>{id}</Tag> },
        { title: "Nguồn → Nơi nhận", render: (_, event) => <Space wrap><span>{event.from}</span><span>→</span><strong>{event.to}</strong></Space> },
        { title: "Nội dung thông tin", dataIndex: "detail" },
      ]} />
    </Card>
  </div>;
}
