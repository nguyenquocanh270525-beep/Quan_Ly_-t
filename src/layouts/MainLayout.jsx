import React from "react";
import { Layout, Menu, Button, Tag, Typography, Space, ConfigProvider, Popconfirm, message } from "antd";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Smartphone,
  PackagePlus,
  ShoppingCart,
  CreditCard,
  FileText,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { initDatabase } from "../services/storageService";
import { ROLE_PATHS } from "../services/workflow";
import WorkflowNotice from "../components/WorkflowNotice";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export default function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const allowedPaths = ROLE_PATHS[user?.role] || ["/flow"];

  const allItems = [
    { key: "/flow", icon: <FileText size={17} />, label: "Luồng thông tin" },
    { key: "/", icon: <LayoutDashboard size={17} />, label: "Tổng quan" },
    { key: "/orders", icon: <ShoppingCart size={17} />, label: "Bán hàng POS" },
    { key: "/products", icon: <Smartphone size={17} />, label: "Sản phẩm & Kho" },
    { key: "/imports", icon: <PackagePlus size={17} />, label: "Nhập hàng" },
    { key: "/payments", icon: <CreditCard size={17} />, label: "Thanh toán" },
    { key: "/invoices", icon: <FileText size={17} />, label: "Hóa đơn" },
  ].filter((item) => allowedPaths.includes(item.key));

  const handleResetDemo = async () => {
    try {
      await initDatabase(true);
      window.location.reload();
    } catch (err) { message.error(err.message); }
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#d97706",
          borderRadius: 12,
          colorBgLayout: "#f6f4f0",
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Menu: {
            itemSelectedBg: "#fef3c7",
            itemSelectedColor: "#b45309",
            itemHoverBg: "#faf5eb",
            itemBorderRadius: 10,
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh", background: "#f6f4f0" }}>
        <Sider
          breakpoint="lg"
          collapsedWidth="0"
          width={236}
          style={{
            background: "#fffdf9",
            borderRight: "1px solid #ebe6dc",
          }}
        >
          <div className="store-brand">
            <div className="store-brand-icon" aria-hidden="true">
              <Smartphone size={24} strokeWidth={2.2} />
            </div>
            <div className="store-brand-copy">
              <div className="store-brand-name">
                <span>Thế Giới</span>{" "}
                <span>Di Động</span>
              </div>
              <div className="store-brand-caption">Hệ thống quản lý bán hàng</div>
            </div>
          </div>

          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={allItems}
            onClick={({ key }) => navigate(key)}
            style={{
              background: "transparent",
              borderInlineEnd: "none",
              padding: "12px 10px",
            }}
          />
        </Sider>

        <Layout style={{ background: "#f6f4f0" }}>
          <Header
            style={{
              background: "#fffdf9",
              padding: "0 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid #ebe6dc",
            }}
          >
            <Space>
              <Text strong style={{ fontSize: 15, color: "#1e293b" }}>
                Xin chào, {user?.full_name}
              </Text>
              <Tag color="gold" style={{ borderRadius: 8, fontWeight: 600, border: "none" }}>
                {user?.role}
              </Tag>
            </Space>

            <Space>
              {user?.role === "Admin" && <Popconfirm title="Khôi phục dữ liệu mẫu?" description="Các chứng từ và nhật ký bạn tạo sẽ được thay bằng dữ liệu ban đầu." onConfirm={handleResetDemo} okText="Khôi phục" cancelText="Giữ dữ liệu">
              <Button icon={<RotateCcw size={14} />} size="small">
                Khôi phục dữ liệu mẫu
              </Button>
              </Popconfirm>}
              <Button danger icon={<LogOut size={14} />} onClick={logout} size="small">
                Đăng xuất
              </Button>
            </Space>
          </Header>

          <Content style={{ margin: 22 }}>
            <WorkflowNotice />
            <Outlet />
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
