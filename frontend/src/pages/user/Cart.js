import React, { useEffect, useState } from 'react';
import { useCart } from '../../context/CartContext';
import { BACKEND_URL } from '../../utils/constants';
import { Link } from 'react-router-dom';
import '../../style/ProductCard.css';
//import '../../style/cart.css';


const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart } = useCart();
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const [imageUrls, setImageUrls] = useState({});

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
              urls[p._id] = 'https://via.placeholder.com/70';
            }
          } catch {
            urls[p._id] = 'https://via.placeholder.com/70';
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

  // Check for stock errors
  const stockErrors = cart.filter(item => item.quantity > item.product.stock);
  const hasStockError = stockErrors.length > 0;

  if (cart.length === 0) {
    return (
      <div className="main-content">
        <div className="user-content-container empty-cart">
          <span role="img" aria-label="empty" style={{fontSize: 64, color: '#e0e7ef', marginBottom: 16}}>🛒</span>
          <h2 style={{marginBottom: 12, color: '#2176c7'}}>Your cart is empty</h2>
          <p style={{color: '#888', marginBottom: 24}}>Looks like you haven't added anything yet.</p>
          <Link to="/products" className="purchase-btn" style={{marginTop: 8, padding: '0.6rem 1.5rem', borderRadius: 8, fontWeight: 600}}>Shop Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="user-content-container cart-container">
        <h2 style={{marginBottom: 28, color: '#2176c7', fontWeight: 700, fontSize: '2rem'}}>Your Cart</h2>
        <div style={{marginBottom: 32}}>
          {cart.map(item => (
            <div key={item.product._id} style={{display: 'flex', alignItems: 'center', marginBottom: 22, borderBottom: '1px solid #e3eaf2', paddingBottom: 16, gap: 18, position: 'relative'}}>
              <img src={imageUrls[item.product._id] || 'https://via.placeholder.com/70'} alt={item.product.name} style={{width: 70, height: 70, borderRadius: 10, objectFit: 'cover', background: '#f0f4f8', boxShadow: '0 2px 8px rgba(33,118,199,0.10)'}} />
              <div style={{flex: 1}}>
                <div style={{fontWeight: 700, color: '#2176c7', fontSize: '1.1rem'}}>{item.product.name}</div>
                <div style={{color: '#2e7d32', fontWeight: 600, fontSize: '1rem', marginTop: 2}}>${item.product.price}</div>
                {item.quantity > item.product.stock && (
                  <div style={{color: 'red', fontWeight: 500, marginTop: 6}}>
                    Not enough stock. Available: {item.product.stock}
                  </div>
                )}
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={e => updateQuantity(item.product._id, Math.max(1, Number(e.target.value)))}
                  style={{width: 54, borderRadius: 7, border: '1px solid #cfd8dc', padding: '0.3rem', fontWeight: 600, textAlign: 'center'}}
                />
                <button onClick={() => removeFromCart(item.product._id)} style={{background: '#ff4d4f', color: '#fff', border: 'none', borderRadius: 7, padding: '0.4rem 1rem', fontWeight: 600, cursor: 'pointer', marginLeft: 4, fontSize: '1rem'}}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 32, borderTop: '2px solid #e3eaf2', paddingTop: 24}}>
          <div style={{fontWeight: 700, fontSize: '1.3rem', color: '#2176c7'}}>Total:</div>
          <div style={{fontWeight: 700, fontSize: '1.3rem', color: '#2e7d32'}}>${total.toFixed(2)}</div>
        </div>
        <button
          className="purchase-btn"
          style={{marginTop: 32, width: '100%', padding: '0.9rem 0', fontSize: '1.1rem', borderRadius: 10, fontWeight: 700, background: hasStockError ? '#ccc' : '#2176c7', color: '#fff', border: 'none', boxShadow: '0 2px 8px rgba(33,118,199,0.10)', cursor: hasStockError ? 'not-allowed' : 'pointer'}}
          disabled={hasStockError}
        >
          {hasStockError ? (
            <span>Fix stock issues to proceed</span>
          ) : (
            <Link to="/checkout" style={{color: 'inherit', textDecoration: 'none', display: 'block', width: '100%'}}>Proceed to Checkout</Link>
          )}
        </button>
      </div>
    </div>
  );
};

export default Cart; 