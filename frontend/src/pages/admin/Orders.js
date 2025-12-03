import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useSelector } from 'react-redux';
import { BACKEND_URL } from '../../utils/constants';
import '../../style/orders.css';

const Orders = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deliveryUsers, setDeliveryUsers] = useState([]);
  const [assigning, setAssigning] = useState({});
  const [selectedDelivery, setSelectedDelivery] = useState({});
  const [imageUrls, setImageUrls] = useState({});

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders');
        setOrders(res.data);
        // Fetch images for all items in all orders
        const urls = {};
        await Promise.all(res.data.flatMap(order => order.items.map(async (item) => {
          if (item.image) {
            urls[item.product] = item.image.startsWith('http') ? item.image : `${BACKEND_URL}${item.image}`;
          } else {
            try {
              const resImg = await fetch(`${BACKEND_URL}/api/products/${item.product}/image`);
              if (resImg.ok) {
                const blob = await resImg.blob();
                urls[item.product] = URL.createObjectURL(blob);
              } else {
                urls[item.product] = 'https://via.placeholder.com/36';
              }
            } catch {
              urls[item.product] = 'https://via.placeholder.com/36';
            }
          }
        })));
        setImageUrls(urls);
      } catch (err) {
        setError('Failed to fetch orders.');
      } finally {
        setLoading(false);
      }
    };
    const fetchDeliveryUsers = async () => {
      try {
        const res = await api.get('/users');
        setDeliveryUsers(res.data.filter(u => u.role === 'delivery'));
      } catch {}
    };
    if (userInfo && userInfo.role === 'admin') {
      fetchOrders();
      fetchDeliveryUsers();
    }
    // Cleanup blob URLs on unmount
    return () => {
      Object.values(imageUrls).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
    // eslint-disable-next-line
  }, [userInfo]);

  const handleAssign = async (orderId) => {
    setAssigning(prev => ({ ...prev, [orderId]: true }));
    try {
      await api.put(`/orders/${orderId}/assign`, { deliveryPerson: selectedDelivery[orderId] });
      // Refresh orders
      const res = await api.get('/orders');
      setOrders(res.data);
      setError('');
    } catch (err) {
      setError('Failed to assign delivery person.');
    }
    setAssigning(prev => ({ ...prev, [orderId]: false }));
  };

  // Add this function inside the Orders component
  const handleDownloadReceipt = async (orderId) => {
    const token = localStorage.getItem('token');
    const response = await fetch(`${BACKEND_URL}/api/orders/${orderId}/receipt-pdf`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      alert('Failed to fetch receipt PDF');
      return;
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  // Add handler for rejecting an order
  const handleRejectOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to mark this order as REJECTED?')) return;
    try {
      await api.put(`/orders/${orderId}/status`, { status: 'rejected' });
      // Refresh orders
      const res = await api.get('/orders');
      setOrders(res.data);
      setError('');
    } catch (err) {
      setError('Failed to reject order.');
    }
  };

  if (!userInfo || userInfo.role !== 'admin') return <div className="main-content">Admin access required.</div>;
  if (loading) return <div className="main-content">Loading...</div>;
  if (error) return <div className="main-content" style={{color: 'red'}}>{error}</div>;
  if (orders.length === 0) return <div className="main-content">No orders found.</div>;

  return (
    <div className="main-content">
      <div className="product-mgmt-container">
        <h2 className="section-header">All Orders</h2>
        {orders.map(order => (
          <div key={order._id} className="dashboard-analytics-card" style={{marginBottom: 24, background: '#1a1a2e', color: '#fff', border: '1px solid #00ffc3', borderRadius: 12, boxShadow: '0 0 8px #00ffc366', padding: 20}}>
            <div style={{marginBottom: 8, color: '#1976d2', fontWeight: 600}}>Order Date: {new Date(order.createdAt).toLocaleString()}</div>
            <div style={{marginBottom: 8, color: '#2e7d32', fontWeight: 600}}>Total: ${order.total.toFixed(2)}</div>
            <div style={{marginBottom: 8, fontWeight: 500}}>User: {order.user ? `${order.user.name} (${order.user.email})` : 'Guest'}</div>
            <div style={{marginBottom: 8, fontWeight: 500}}>Shipping: {order.shipping.name}, {order.shipping.address}, {order.shipping.email}, {order.shipping.phone}</div>
            <div style={{marginBottom: 8, fontWeight: 500}}>Payment Method: {order.paymentMethod}</div>
            {order.paymentMethod === 'Credit Card' && order.card && (
              <div style={{marginBottom: 8, fontWeight: 500, color: '#888'}}>
                Card: **** **** **** {order.card.cardNumber?.slice(-4)} | {order.card.cardHolder} | Exp: {order.card.expiry}
              </div>
            )}
            <div style={{marginBottom: 8, fontWeight: 600}}>Items:</div>
            {order.items.map(item => (
              <div key={item.product} style={{display: 'flex', alignItems: 'center', marginBottom: 6}}>
                <img src={imageUrls[item.product] || 'https://via.placeholder.com/36'} alt={item.name} style={{width: 36, height: 36, borderRadius: 6, marginRight: 10, objectFit: 'cover', background: '#23233a'}} />
                <span style={{flex: 1}}>{item.name} x {item.quantity}</span>
                <span style={{color: '#66ffcc', fontWeight: 500}}>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div style={{marginTop: 12, fontWeight: 500}}>
              Delivery Person: {order.deliveryPerson ? (
                <span style={{color: '#00ffc3'}}>{order.deliveryPerson.name || order.deliveryPerson.email}</span>
              ) : (
                <span style={{color: '#888'}}>Not assigned</span>
              )}
            </div>
            <div style={{marginTop: 8, display: 'flex', alignItems: 'center', gap: 8}}>
              <select
                value={selectedDelivery[order._id] || ''}
                onChange={e => setSelectedDelivery(prev => ({ ...prev, [order._id]: e.target.value }))}
                style={{padding: '0.4rem 1rem', borderRadius: 6, border: '1px solid #39395a', background: '#1f1f2a', color: '#fff'}}
                disabled={order.status === 'Delivered'}
              >
                <option value="">Select Delivery Person</option>
                {deliveryUsers.map(u => (
                  <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                ))}
              </select>
              <button
                onClick={() => handleAssign(order._id)}
                disabled={order.status === 'Delivered' || !selectedDelivery[order._id] || assigning[order._id]}
                style={{background: order.status === 'Delivered' ? '#39395a' : '#1976d2', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 600, cursor: order.status === 'Delivered' ? 'not-allowed' : 'pointer'}}>
                {order.status === 'Delivered' ? 'Delivered' : (assigning[order._id] ? 'Assigning...' : 'Reassign')}
              </button>
              <button
                onClick={() => handleDownloadReceipt(order._id)}
                style={{background: '#10b981', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 600, cursor: 'pointer'}}>
                Print/Download Receipt
              </button>
              {/* Rejected button for pending orders */}
              {order.status === 'Pending' && (
                <button
                  onClick={() => handleRejectOrder(order._id)}
                  style={{background: '#d32f2f', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 600, cursor: 'pointer'}}>
                  Reject
                </button>
              )}
            </div>
            <div style={{marginBottom: 8, fontWeight: 600, marginTop: 16}}>Status History:</div>
            <ul style={{marginBottom: 8, paddingLeft: 20, color: '#aaa'}}>
              {order.statusHistory && order.statusHistory.length > 0 ? (
                order.statusHistory.map((h, idx) => (
                  <li key={idx}>
                    {h.status} by {h.user?.name || h.user?.email || 'System'} at {new Date(h.timestamp).toLocaleString()}
                  </li>
                ))
              ) : (
                <li>No status history</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Orders; 