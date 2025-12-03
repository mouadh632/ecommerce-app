import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useSelector } from 'react-redux';
import { BACKEND_URL } from '../../utils/constants';

const MyOrders = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageUrls, setImageUrls] = useState({});

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/orders?mine=true', {
          headers: { Authorization: `Bearer ${userInfo.token}` }
        });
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
    if (userInfo) fetchOrders();
    // Cleanup blob URLs on unmount
    return () => {
      Object.values(imageUrls).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
    // eslint-disable-next-line
  }, [userInfo]);

  if (!userInfo) return <div className="main-content">Please log in to view your orders.</div>;
  if (loading) return <div className="main-content">Loading...</div>;
  if (error) return <div className="main-content" style={{color: 'red'}}>{error}</div>;
  if (orders.length === 0) return <div className="main-content">You have no orders yet.</div>;

  return (
    <div className="main-content">
      <div className="user-content-container my-orders-container">
        <h2 className="section-header">My Orders</h2>
        {orders.map(order => (
          <div key={order._id} className="dashboard-analytics-card" style={{marginBottom: 24, background: '#1a1a2e', color: '#fff', border: '1px solid #00ffc3', borderRadius: 12, boxShadow: '0 0 8px #00ffc366', padding: 20}}>
            <div style={{marginBottom: 8, color: '#1976d2', fontWeight: 600}}>Order Date: {new Date(order.createdAt).toLocaleString()}</div>
            <div style={{marginBottom: 8, color: '#2e7d32', fontWeight: 600}}>Total: ${order.total.toFixed(2)}</div>
            <div style={{marginBottom: 8, fontWeight: 500}}>Shipping: {order.shipping.name}, {order.shipping.address}, {order.shipping.email}, {order.shipping.phone}</div>
            <div style={{marginBottom: 8, fontWeight: 600}}>Items:</div>
            {order.items.map(item => (
              <div key={item.product} style={{display: 'flex', alignItems: 'center', marginBottom: 6}}>
                <img src={imageUrls[item.product] || 'https://via.placeholder.com/36'} alt={item.name} style={{width: 36, height: 36, borderRadius: 6, marginRight: 10, objectFit: 'cover', background: '#23233a'}} />
                <span style={{flex: 1}}>{item.name} x {item.quantity}</span>
                <span style={{color: '#66ffcc', fontWeight: 500}}>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyOrders; 