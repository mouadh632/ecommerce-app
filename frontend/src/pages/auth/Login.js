// ✅ src/pages/auth/Login.js
import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../slices/authSlice';
import api from '../../utils/api';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await api.post('/auth/login', { email, password });
      const user = res.data.user;

      // Save user in Redux
      dispatch(loginSuccess(user));

      // ✅ Save user to localStorage for AdminRoute
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('userInfo', JSON.stringify(user));
      // ✅ Save token for authenticated API requests
      localStorage.setItem('token', res.data.token);

      // Check if user needs to change password
      if (res.data.needsPasswordChange) {
        navigate('/change-password');
        return;
      }

      // ✅ Redirect by role
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <form onSubmit={handleSubmit} className="auth-form">
      <h2>Login</h2>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        required
      />
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
        
        {error && (
          <div className="error-message">
            <p>{error}</p>
          </div>
        )}
    </form>
      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <a href="/forgot-password" style={{ color: '#2176c7', textDecoration: 'underline', fontWeight: 500 }}>Forgot password?</a>
      </div>
    </>
  );
};

export default Login;
