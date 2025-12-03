import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';

const BACKEND_URL = 'http://localhost:5000';

const ResetPassword = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setSuccess(false);
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();
      setMessage(data.message);
      setSuccess(res.ok && data.message && data.message.toLowerCase().includes('success'));
    } catch {
      setMessage('Failed to reset password.');
      setSuccess(false);
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', background: '#fff', borderRadius: 12, boxShadow: '0 2px 12px #0001', padding: 32, textAlign: 'center' }}>
      <h2>Reset Password</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        <input
          type="email"
          placeholder="Your email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          style={{ width: '100%', marginBottom: 12, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <input
          type="text"
          placeholder="Reset code"
          value={code}
          onChange={e => setCode(e.target.value)}
          required
          style={{ width: '100%', marginBottom: 12, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <input
          type="password"
          placeholder="New password"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          required
          style={{ width: '100%', marginBottom: 12, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <button
          type="submit"
          style={{ background: '#2176c7', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', fontWeight: 600, cursor: 'pointer', width: '100%' }}
          disabled={loading}
        >
          Reset Password
        </button>
      </form>
      {message && (
        <div style={{ color: success ? 'green' : 'red', margin: '24px 0', fontWeight: 500 }}>{message}</div>
      )}
      <a href="/login" style={{ color: '#2176c7', textDecoration: 'underline', fontWeight: 500 }}>Go to Login</a>
    </div>
  );
};

export default ResetPassword; 