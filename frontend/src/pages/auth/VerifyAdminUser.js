import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import '../../style/AuthForm.css';

const VerifyAdminUser = () => {
  const [verifying, setVerifying] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { token } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const verifyUser = async () => {
      try {
        const response = await api.get(`/users/verify-admin/${token}`);
        setMessage(response.data.message);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Verification failed');
        setMessage('');
      } finally {
        setVerifying(false);
      }
    };

    if (token) {
      verifyUser();
    }
  }, [token]);

  const handleLogin = () => {
    navigate('/login');
  };

  if (verifying) {
    return (
      <div className="auth-container">
        <div className="auth-form">
          <h2>Verifying Your Email</h2>
          <p>Please wait while we verify your email address...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Email Verification</h2>
        {message && (
          <div className="success-message">
            <p>{message}</p>
            <p>Please check your email for your login credentials.</p>
          </div>
        )}
        {error && (
          <div className="error-message">
            <p>{error}</p>
          </div>
        )}
        <button 
          onClick={handleLogin} 
          className="auth-button"
          style={{ marginTop: '1rem' }}
        >
          Go to Login
        </button>
      </div>
    </div>
  );
};

export default VerifyAdminUser; 