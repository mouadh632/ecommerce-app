// ✅ src/components/admin/AdminLayout.js
import React from 'react';
import { useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import './AdminLayout.css';

const AdminLayout = () => {
  const { userInfo } = useSelector((state) => state.auth);
  return (
    <div className="admin-container">
      <Sidebar />
      <main className="admin-content">
        <div className="admin-header">
          <h2>Admin Panel</h2>
          <div className="admin-user">
            <span>{userInfo?.email}</span>
            {userInfo?.role === 'admin' && <span className="admin-badge">ADMIN</span>}
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;