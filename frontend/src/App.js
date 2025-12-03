// ✅ src/App.js
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/user/Home';
import ProductList from './pages/user/ProductList';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminRegister from './pages/auth/AdminRegister';
import AdminDashboard from './pages/admin/AdminDashboard';
import ProductManagement from './pages/admin/ProductManagement';
import UserManagement from './pages/admin/UserManagement';
import NotFound from './pages/NotFound';
import AdminLayout from './components/admin/AdminLayout';
import AdminRoute from './components/common/AdminRoute';
import Navbar from './components/common/Navbar';
import ProductDetails from './pages/user/ProductDetails';
import { CartProvider } from './context/CartContext';
import Cart from './pages/user/Cart';
import Checkout from './pages/user/Checkout';
import MyOrders from './pages/user/MyOrders';
import Orders from './pages/admin/Orders';
import DeliveryDashboard from './pages/delivery/DeliveryDashboard';
import DeliveryAnalytics from './pages/admin/DeliveryAnalytics';
import CategoryManagement from './pages/admin/CategoryManagement';
import Receipt from './pages/user/Receipt';
import VerifyEmail from './pages/auth/VerifyEmail';
import VerifyAdminUser from './pages/auth/VerifyAdminUser';
import ChangePassword from './pages/auth/ChangePassword';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

function DeliveryRoute({ children }) {
  const userInfo = JSON.parse(localStorage.getItem('userInfo')) || JSON.parse(localStorage.getItem('user'));
  if (!userInfo || userInfo.role !== 'delivery') {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  return (
    <CartProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<ProductList />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/register" element={<AdminRegister />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/admin/orders" element={<Orders />} />
        <Route path="/delivery/dashboard" element={
          <DeliveryRoute>
            <DeliveryDashboard />
          </DeliveryRoute>
        } />
        <Route path="/receipt/:orderId" element={<Receipt />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/verify-admin-user/:token" element={<VerifyAdminUser />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="products" element={<ProductManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="analytics" element={<DeliveryAnalytics />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </CartProvider>
  );
}

export default App;