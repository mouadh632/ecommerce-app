// ✅ src/components/common/Navbar.js
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../../slices/authSlice';
import { useCart } from '../../context/CartContext';
import api from '../../utils/api';
import '../../style/navbar.css';


const Navbar = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { cart } = useCart();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef();

  useEffect(() => {
    const fetchNotifications = async () => {
      const userId = userInfo?._id || userInfo?.id;
      if (userId) {
        try {
          const res = await api.get(`/users/${userId}/notifications`);
          setNotifications(res.data);
        } catch {}
      }
    };
    fetchNotifications();
  }, [userInfo]);

  // Mark all as read when dropdown is opened
  useEffect(() => {
    const userId = userInfo?._id || userInfo?.id;
    if (showNotif && notifications.some(n => !n.read) && userId) {
      notifications.forEach(async (n) => {
        if (!n.read) {
          await api.patch(`/users/${userId}/notifications/${n._id}/read`);
        }
      });
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    }
  }, [showNotif]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false);
      }
    };
    if (showNotif) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showNotif]);

  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem('user'); // Optional: clear from localStorage too
  };

  return (
    <nav className="navbar">
      <div className="nav-buttons nav-left">
        <Link className="nav-btn" to="/">Home</Link>
        <Link className="nav-btn" to="/products">Products</Link>
        {userInfo?.role === 'admin' && (
          <>
            <Link className="nav-btn" to="/admin/dashboard">Admin Panel</Link>
            <Link className="nav-btn" to="/admin/orders">All Orders</Link>
          </>
        )}
        {userInfo?.role === 'delivery' && (
          <Link className="nav-btn" to="/delivery/dashboard">My Deliveries</Link>
        )}
        {userInfo && (
          <Link className="nav-btn" to="/my-orders">My Orders</Link>
        )}
      </div>
      <div className="nav-right">
        <Link to="/cart" className="cart-btn">
          <span role="img" aria-label="cart" style={{fontSize: '1.5rem', marginRight: 4}}>🛒</span>
          <span className="cart-count">{cartCount}</span>
        </Link>
        {userInfo && (
          <div className="notif-bell-wrapper" ref={notifRef} style={{position: 'relative', display: 'inline-block', marginRight: 12}}>
            <button
              className="notif-bell-btn"
              onClick={() => setShowNotif(v => !v)}
              style={{background: 'none', border: 'none', cursor: 'pointer', position: 'relative'}}
            >
              <span role="img" aria-label="notifications" style={{fontSize: '1.6rem'}}>🔔</span>
              {notifications.some(n => !n.read) && (
                <span style={{position: 'absolute', top: 0, right: 0, background: '#e53935', color: '#fff', borderRadius: '50%', width: 16, height: 16, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>•</span>
              )}
            </button>
            {showNotif && (
              <div className="notif-dropdown" style={{position: 'absolute', right: 0, top: 36, background: '#fff', border: '1px solid #ddd', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', minWidth: 260, zIndex: 100}}>
                <div style={{padding: '0.7rem 1rem', borderBottom: '1px solid #eee', fontWeight: 600, color: '#1976d2'}}>Notifications</div>
                {notifications.length === 0 ? (
                  <div style={{padding: '1rem', color: '#888'}}>No notifications</div>
                ) : (
                  notifications.slice(0, 8).map(n => (
                    <div key={n._id} style={{padding: '0.7rem 1rem', borderBottom: '1px solid #f5f5f5', background: n.read ? '#f8fafd' : '#e3f2fd', color: n.read ? '#555' : '#1976d2'}}>
                      {n.message}
                      <div style={{fontSize: 12, color: '#888', marginTop: 2}}>{new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
        {userInfo ? (
          <button className="nav-btn logout-btn" onClick={handleLogout}>Logout</button>
        ) : (
          <>
            <Link className="nav-btn" to="/login">Login</Link>
            <Link className="nav-btn" to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
