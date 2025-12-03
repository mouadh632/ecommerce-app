import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';

const Receipt = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const receiptRef = useRef();

  useEffect(() => {
    const fetchOrder = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/orders/${orderId}`);
        setOrder(res.data);
      } catch (err) {
        setError('Failed to fetch order details');
      }
      setLoading(false);
    };
    fetchOrder();
  }, [orderId]);

  const handlePrint = () => {
    const printContents = receiptRef.current.innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload(); // To restore event listeners and state
  };

  if (loading) return <div style={{ textAlign: 'center', marginTop: 40 }}>Loading receipt...</div>;
  if (error) return <div style={{ color: 'red', textAlign: 'center', marginTop: 40 }}>{error}</div>;
  if (!order) return null;

  const orderDate = new Date(order.createdAt).toLocaleString();
  const items = Array.isArray(order.items) ? order.items : [];
  const total = items.reduce((sum, p) => sum + p.price * p.quantity, 0);

  return (
    <div>
      <div ref={receiptRef} className="print-receipt" style={{ maxWidth: 500, margin: '40px auto', background: '#fff', borderRadius: 12, boxShadow: '0 2px 12px #0001', padding: 32 }}>
      <h2 style={{ textAlign: 'center', marginBottom: 16 }}>Receipt</h2>
      <div style={{ marginBottom: 12 }}><b>Order ID:</b> {order._id}</div>
      <div style={{ marginBottom: 12 }}><b>Date:</b> {orderDate}</div>
      <div style={{ marginBottom: 18 }}><b>Name:</b> {order.user?.name || '-'}</div>
      <table style={{ width: '100%', marginBottom: 18, borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f8f9fa' }}>
            <th style={{ textAlign: 'left', padding: 8 }}>Product</th>
            <th style={{ textAlign: 'center', padding: 8 }}>Qty</th>
            <th style={{ textAlign: 'right', padding: 8 }}>Price</th>
            <th style={{ textAlign: 'right', padding: 8 }}>Total</th>
          </tr>
        </thead>
        <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={4} style={{textAlign: 'center', color: '#888'}}>No products in this order.</td></tr>
            ) : (
              items.map((p, idx) => (
            <tr key={idx}>
              <td style={{ padding: 8 }}>{p.name}</td>
              <td style={{ padding: 8, textAlign: 'center' }}>{p.quantity}</td>
              <td style={{ padding: 8, textAlign: 'right' }}>${p.price}</td>
              <td style={{ padding: 8, textAlign: 'right' }}>${(p.price * p.quantity).toFixed(2)}</td>
            </tr>
              ))
            )}
        </tbody>
      </table>
      <div style={{ textAlign: 'right', fontWeight: 700, fontSize: '1.2rem', marginBottom: 24 }}>
        Total: ${total.toFixed(2)}
        </div>
      </div>
      <div style={{ textAlign: 'right', margin: '20px 0 10px 0' }}>
        <button onClick={() => window.print()} style={{ background: '#2176c7', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', fontWeight: 600, cursor: 'pointer' }}>
          Imprimer
        </button>
      </div>
      <div style={{ textAlign: 'center' }}>
        <Link to="/products" className="no-print" style={{ color: '#2176c7', textDecoration: 'underline', fontWeight: 500 }}>Continue Shopping</Link>
      </div>
    </div>
  );
};

export default Receipt; 