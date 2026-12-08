import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import MainLayout from "./layouts/MainLayout";
import LoginPage from "./pages/Login/LoginPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import ProductsPage from "./pages/Products/ProductsPage";
import ImportsPage from "./pages/Imports/ImportsPage";
import OrdersPage from "./pages/Orders/OrdersPage";
import PaymentsPage from "./pages/Payments/PaymentsPage";
import InvoicesPage from "./pages/Invoices/InvoicesPage";
import FlowPage from "./pages/Flow/FlowPage";
import { ROLE_PATHS } from "./services/workflow";
import { useLocation } from "react-router-dom";

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  if (!ROLE_PATHS[user.role]?.includes(pathname)) return <Navigate to="/flow" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="flow" element={<FlowPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="imports" element={<ImportsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
