import React, { useState, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { BACKEND_URL } from '../../utils/constants';
import { useNavigate } from 'react-router-dom';
import '../../style/ProductCard.css';
import api from '../../utils/api';
import { useSelector } from 'react-redux';

const Checkout = () => {
  const { cart, clearCart } = useCart();
  const [shipping, setShipping] = useState({ name: '', address: '', email: '', phone: '' });
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [card, setCard] = useState({ cardNumber: '', cardHolder: '', expiry: '', cvc: '' });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [stockErrorProduct, setStockErrorProduct] = useState('');
  const [imageUrls, setImageUrls] = useState({});
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    const fetchImages = async () => {
      const urls = {};
      await Promise.all(cart.map(async (item) => {
        const p = item.product;
        if (p.image) {
          urls[p._id] = p.image.startsWith('http') ? p.image : `${BACKEND_URL}${p.image}`;
        } else {
          try {
            const res = await fetch(`${BACKEND_URL}/api/products/${p._id}/image`);
            if (res.ok) {
              const blob = await res.blob();
              urls[p._id] = URL.createObjectURL(blob);
            } else {
              urls[p._id] = 'https://via.placeholder.com/44';
            }
          } catch {
            urls[p._id] = 'https://via.placeholder.com/44';
          }
        }
      }));
      setImageUrls(urls);
    };
    fetchImages();
    // Cleanup blob URLs on unmount
    return () => {
      Object.values(imageUrls).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
    // eslint-disable-next-line
  }, [cart]);

  const handleChange = e => {
    setShipping({ ...shipping, [e.target.name]: e.target.value });
  };

  const handleCardChange = e => {
    setCard({ ...card, [e.target.name]: e.target.value });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!shipping.name || !shipping.address || !shipping.email || !shipping.phone) {
      setError('Please fill in all fields.');
      setStockErrorProduct('');
      return;
    }
    if (paymentMethod === 'Credit Card' && (!card.cardNumber || !card.cardHolder || !card.expiry || !card.cvc)) {
      setError('Please fill in all card details.');
      setStockErrorProduct('');
      return;
    }
    setError('');
    setStockErrorProduct('');
    try {
      const response = await api.post('/orders', {
        shipping,
        items: cart.map(item => ({
          product: item.product._id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
          image: item.product.image,
        })),
        total,
        paymentMethod,
        card: paymentMethod === 'Credit Card' ? card : undefined
      }, {
        headers: userInfo ? { Authorization: `Bearer ${userInfo.token}` } : {}
      });
      setSubmitted(true);
      clearCart();
      // Redirect to receipt page with order ID
      if (response.data && response.data._id) {
        navigate(`/receipt/${response.data._id}`);
      } else {
        setTimeout(() => navigate('/'), 2500);
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
        // Try to extract product name from error message
        const match = err.response.data.message.match(/product: (.+)$/i);
        if (match && match[1]) {
          setStockErrorProduct(match[1].trim());
        } else {
          setStockErrorProduct('');
        }
      } else {
      setError('Order failed. Please try again.');
        setStockErrorProduct('');
      }
    }
  };

  if (submitted) {
    return (
      <div className="main-content">
        <div className="user-content-container checkout-success">
          <div className="product-card" style={{textAlign: 'center', maxWidth: 420, width: '100%', padding: '2.5rem 2rem'}}>
            <span role="img" aria-label="thank you" style={{fontSize: 64, color: '#2e7d32', marginBottom: 16}}>🎉</span>
            <h2 style={{marginBottom: 12, color: '#2176c7'}}>Thank you for your order!</h2>
            <p style={{color: '#888', marginBottom: 24}}>Your order has been placed and will be processed soon.</p>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="main-content">
        <div className="user-content-container empty-cart">
          <div className="product-card" style={{textAlign: 'center', maxWidth: 420, width: '100%', padding: '2.5rem 2rem'}}>
            <span role="img" aria-label="empty" style={{fontSize: 64, color: '#e0e7ef', marginBottom: 16}}>🛒</span>
            <h2 style={{marginBottom: 12, color: '#2176c7'}}>Your cart is empty</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="user-content-container checkout-container">
        <h2 style={{marginBottom: 28, color: '#2176c7', fontWeight: 700, fontSize: '2rem'}}>Checkout</h2>
        <form onSubmit={handleSubmit} style={{marginBottom: 32}}>
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={shipping.name}
              onChange={handleChange}
              style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
            />
            <input
              type="text"
              name="address"
              placeholder="Shipping Address"
              value={shipping.address}
              onChange={handleChange}
              style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
            />
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={shipping.email}
              onChange={handleChange}
              style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
            />
            <input
              type="tel"
              name="phone"
              placeholder="Phone Number"
              value={shipping.phone}
              onChange={handleChange}
              style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
            />
            <label style={{fontWeight: 600, color: '#2176c7', marginTop: 8}}>Payment Method</label>
            <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={{padding: '0.7rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}>
              <option value="Credit Card">Credit Card</option>
              <option value="PayPal">PayPal</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
            </select>
            {paymentMethod === 'Credit Card' && (
              <div style={{display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8}}>
                <input
                  type="text"
                  name="cardNumber"
                  placeholder="Card Number"
                  value={card.cardNumber}
                  onChange={handleCardChange}
                  style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
                  maxLength={19}
                />
                <input
                  type="text"
                  name="cardHolder"
                  placeholder="Card Holder Name"
                  value={card.cardHolder}
                  onChange={handleCardChange}
                  style={{width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
                />
                <div style={{display: 'flex', gap: 12}}>
                  <input
                    type="text"
                    name="expiry"
                    placeholder="MM/YY"
                    value={card.expiry}
                    onChange={handleCardChange}
                    style={{flex: 1, padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
                    maxLength={5}
                  />
                  <input
                    type="text"
                    name="cvc"
                    placeholder="CVC"
                    value={card.cvc}
                    onChange={handleCardChange}
                    style={{flex: 1, padding: '0.8rem', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: '1rem', background: '#f8fafd'}}
                    maxLength={4}
                  />
                </div>
              </div>
            )}
          </div>
          {error && <div style={{color: 'red', marginTop: 12, marginBottom: 0, fontWeight: 500}}>{error}</div>}
          <button className="purchase-btn" type="submit" style={{width: '100%', marginTop: 24, padding: '0.9rem 0', fontSize: '1.1rem', borderRadius: 10, fontWeight: 700, background: '#2176c7', color: '#fff', border: 'none', boxShadow: '0 2px 8px rgba(33,118,199,0.10)'}}>Place Order</button>
        </form>
        <div style={{marginBottom: 18, fontWeight: 700, color: '#2176c7', fontSize: '1.15rem'}}>Order Summary</div>
        <div style={{marginBottom: 18}}>
          {cart.map(item => (
            <div key={item.product._id} style={{display: 'flex', alignItems: 'center', marginBottom: 12, background: '#f8fafd', borderRadius: 8, padding: '10px 14px', position: 'relative'}}>
              <img src={imageUrls[item.product._id] || 'https://via.placeholder.com/44'} alt={item.product.name} style={{width: 44, height: 44, borderRadius: 7, marginRight: 14, objectFit: 'cover', background: '#f0f4f8'}} />
              <div style={{flex: 1, fontWeight: 600, color: '#2176c7'}}>{item.product.name} <span style={{color: '#888', fontWeight: 400}}>x {item.quantity}</span></div>
              <div style={{color: '#2e7d32', fontWeight: 600}}>${(item.product.price * item.quantity).toFixed(2)}</div>
              {stockErrorProduct && stockErrorProduct.toLowerCase() === item.product.name.toLowerCase() && (
                <div style={{color: 'red', fontWeight: 500, marginLeft: 12, whiteSpace: 'nowrap'}}>
                  {error}
                </div>
              )}
            </div>
          ))}
        </div>
        <div style={{marginTop: 8, fontWeight: 700, fontSize: '1.2rem', color: '#2176c7', display: 'flex', justifyContent: 'space-between'}}>
          <span>Total:</span>
          <span style={{color: '#2e7d32'}}>${total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
};

export default Checkout; 