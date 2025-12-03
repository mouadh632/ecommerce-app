import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../style/ProductCard.css';
import { getProductImage } from '../utils/imageCache';
import { useCart } from '../context/CartContext';

const BACKEND_URL = "http://localhost:5000";
const imageCache = new Map();

const ProductCard = ({ product }) => {
  const [blobUrl, setBlobUrl] = useState(null);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    let url = null;
    if (product._id) {
      getProductImage(product._id, BACKEND_URL, '/placeholder.png').then(resultUrl => {
        if (isMounted) setBlobUrl(resultUrl);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [product._id]);

  const handleBuy = (e) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleDetails = (e) => {
    e.stopPropagation();
    navigate(`/products/${product._id}`);
  };

  return (
    <div className="product-card">
      <img
        src={blobUrl || '/placeholder.png'}
        alt={product.name}
        onError={e => { e.target.onerror = null; e.target.src = '/placeholder.png'; }}
      />
      <div className="product-name">{product.name}</div>
      {product.category && (
        <div className="product-category">
          {typeof product.category === 'object' ? product.category.name : product.category}
        </div>
      )}
      <div className="product-card-price">${product.price}</div>
      <p className="product-card-desc" style={{ WebkitLineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis', minHeight: '2.2em' }}>{product.description}</p>
      <div className="button-group">
        <button className="purchase-btn" onClick={handleBuy}>Buy</button>
        <button className="details-btn" onClick={handleDetails}>Details</button>
      </div>
    </div>
  );
};

export default ProductCard;