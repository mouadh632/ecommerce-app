// ✅ src/components/common/AdminRoute.js
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const AdminRoute = () => {
  const user = JSON.parse(localStorage.getItem('user'));

  if (!user) {
    // Not logged in
    return <Navigate to="/login" />;
  }

  if (user.role !== 'admin') {
    // Logged in but not admin
    return <Navigate to="/" />;
  }

  // Access granted
  return <Outlet />;
};

export default AdminRoute;
