import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = 'http://localhost:5000';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/request-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message);
      if (res.ok) {
        // Redirect to reset-password page with email in state
        navigate('/reset-password', { state: { email } });
      }
    } catch {
      setMessage('Failed to send reset code.');
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', background: '#fff', borderRadius: 12, boxShadow: '0 2px 12px #0001', padding: 32, textAlign: 'center' }}>
      <h2>Forgot Password</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        <input
          type="email"
          placeholder="Your email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          style={{ width: '100%', marginBottom: 12, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <button
          type="submit"
          style={{ background: '#2176c7', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', fontWeight: 600, cursor: 'pointer', width: '100%' }}
          disabled={loading}
        >
          Send Reset Code
        </button>
      </form>
      {message && (
        <div style={{ color: 'green', margin: '24px 0', fontWeight: 500 }}>{message}</div>
      )}
      <a href="/reset-password" style={{ color: '#2176c7', textDecoration: 'underline', fontWeight: 500 }}>Already have a code?</a>
    </div>
  );
};

export default ForgotPassword; 