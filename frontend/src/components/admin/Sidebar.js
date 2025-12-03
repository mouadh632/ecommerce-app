// ✅ src/components/admin/Sidebar.js
import React from 'react';
import { Link } from 'react-router-dom';
import { FaTachometerAlt, FaBoxOpen, FaUsers } from 'react-icons/fa';

const Sidebar = () => {
  return (
    <nav className="sidebar" aria-label="Admin sidebar navigation">
      <h3>Admin</h3>
      <div className="sidebar-links">
        <Link to="/admin/dashboard" className="sidebar-link">
          <FaTachometerAlt className="sidebar-icon" /> Dashboard
        </Link>
        <Link to="/admin/products" className="sidebar-link">
          <FaBoxOpen className="sidebar-icon" /> Products
        </Link>
        <Link to="/admin/users" className="sidebar-link">
          <FaUsers className="sidebar-icon" /> Users
        </Link>
      </div>
    </nav>
  );
};

export default Sidebar;

