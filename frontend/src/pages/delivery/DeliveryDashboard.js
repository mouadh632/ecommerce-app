import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { BACKEND_URL } from '../../utils/constants';

const DeliveryDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState({});
  const [imageUrls, setImageUrls] = useState({});

  const handleMarkDelivered = async (orderId) => {
    setMarking(prev => ({ ...prev, [orderId]: true }));
    try {
      await api.put(`/orders/${orderId}/delivered`);
      // Refresh orders
      const res = await api.get('/orders');
      setOrders(res.data);
      setError('');
    } catch (err) {
      setError('Failed to mark as delivered.');
    }
    setMarking(prev => ({ ...prev, [orderId]: false }));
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
        setError('Failed to fetch assigned orders.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
    // Cleanup blob URLs on unmount
    return () => {
      Object.values(imageUrls).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
    // eslint-disable-next-line
  }, []);

  if (loading) return <div style={{padding: 32}}>Loading...</div>;
  if (error) return <div style={{padding: 32, color: 'red'}}>{error}</div>;
  if (orders.length === 0) return <div style={{padding: 32}}>No assigned orders found.</div>;

  return (
    <div style={{maxWidth: 900, margin: '2rem auto', background: '#f8fafd', borderRadius: 16, padding: 32, boxShadow: '0 2px 12px rgba(33,118,199,0.08)'}}>
      <h2 style={{color: '#2176c7', marginBottom: 24}}>My Assigned Orders</h2>
      {orders.map(order => (
        <div key={order._id} style={{background: '#fff', borderRadius: 10, marginBottom: 24, boxShadow: '0 2px 8px rgba(33,118,199,0.06)', padding: 20}}>
          <div style={{marginBottom: 8, color: '#2176c7', fontWeight: 600}}>Order Date: {new Date(order.createdAt).toLocaleString()}</div>
          <div style={{marginBottom: 8, color: '#2e7d32', fontWeight: 600}}>Total: ${order.total.toFixed(2)}</div>
          <div style={{marginBottom: 8, fontWeight: 500}}>User: {order.user ? `${order.user.name} (${order.user.email})` : 'Guest'}</div>
          <div style={{marginBottom: 8, fontWeight: 500}}>Shipping: {order.shipping.name}, {order.shipping.address}, {order.shipping.email}, {order.shipping.phone}</div>
          <div style={{marginBottom: 8, fontWeight: 500}}>Payment Method: {order.paymentMethod}</div>
          {order.paymentMethod === 'Credit Card' && order.card && (
            <div style={{marginBottom: 8, fontWeight: 500, color: '#888'}}>
              Card: **** **** **** {order.card.cardNumber?.slice(-4)} | {order.card.cardHolder} | Exp: {order.card.expiry}
            </div>
          )}
          <div style={{marginBottom: 8, fontWeight: 600}}>Status: <span style={{color: order.status === 'Delivered' ? '#2e7d32' : '#888'}}>{order.status}</span></div>
          <div style={{marginBottom: 8, fontWeight: 600}}>Status History:</div>
          <ul style={{marginBottom: 8, paddingLeft: 20, color: '#555'}}>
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
          {order.status !== 'Delivered' && (
            <button
              onClick={() => handleMarkDelivered(order._id)}
              disabled={marking[order._id]}
              style={{background: '#2e7d32', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 600, cursor: 'pointer', marginTop: 8}}
            >
              {marking[order._id] ? 'Marking...' : 'Mark as Delivered'}
            </button>
          )}
          {/* Rejected button for pending orders */}
          {order.status === 'Pending' && (
            <button
              onClick={() => handleRejectOrder(order._id)}
              style={{background: '#d32f2f', color: '#fff', border: 'none', borderRadius: 6, padding: '0.5rem 1.2rem', fontWeight: 600, cursor: 'pointer', marginTop: 8, marginLeft: 8}}
            >
              Reject
            </button>
          )}
          <div style={{marginBottom: 8, fontWeight: 600}}>Items:</div>
          {order.items.map(item => (
            <div key={item.product} style={{display: 'flex', alignItems: 'center', marginBottom: 6}}>
              <img src={imageUrls[item.product] || 'https://via.placeholder.com/36'} alt={item.name} style={{width: 36, height: 36, borderRadius: 6, marginRight: 10, objectFit: 'cover', background: '#f0f4f8'}} />
              <span style={{flex: 1}}>{item.name} x {item.quantity}</span>
              <span style={{color: '#2e7d32', fontWeight: 500}}>${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default DeliveryDashboard; 