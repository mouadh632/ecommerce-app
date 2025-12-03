import React, { useEffect, useState } from 'react';
import api from '../../utils/api';

const DeliveryAnalytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await api.get('/analytics/deliveries');
        setStats(res.data);
        setError('');
      } catch (err) {
        setError('Failed to fetch delivery analytics.');
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) return <div style={{padding: 32}}>Loading...</div>;
  if (error) return <div style={{padding: 32, color: 'red'}}>{error}</div>;
  if (!stats) return null;

  return (
    <div className="main-content">
      <div className="product-mgmt-container">
        <h2 className="section-header">Delivery Analytics</h2>
        <div style={{marginBottom: 24}}>
          <strong>Total Delivered Orders:</strong> {stats.totalDelivered}
        </div>
        <div style={{marginBottom: 24}}>
          <strong>Average Delivery Time:</strong> {stats.avgDeliveryTime ? `${stats.avgDeliveryTime} hours` : 'N/A'}
        </div>
        <div>
          <h3 style={{color: '#1976d2'}}>Deliveries Per Person</h3>
          <table style={{width: '100%', background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px rgba(33,118,199,0.06)', marginTop: 12}}>
            <thead>
              <tr>
                <th style={{textAlign: 'left', padding: 8}}>Name</th>
                <th style={{textAlign: 'left', padding: 8}}>Email</th>
                <th style={{textAlign: 'left', padding: 8}}>Deliveries</th>
              </tr>
            </thead>
            <tbody>
              {stats.perPerson.map(p => (
                <tr key={p._id}>
                  <td style={{padding: 8}}>{p.name}</td>
                  <td style={{padding: 8}}>{p.email}</td>
                  <td style={{padding: 8}}>{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DeliveryAnalytics; 