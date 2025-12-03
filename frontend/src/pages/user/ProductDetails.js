import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import { BACKEND_URL } from '../../utils/constants';
import { useCart } from '../../context/CartContext';
import '../../style/ProductDetails.css';

const ProductDetails = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [allProducts, setAllProducts] = useState([]);
  const [imageUrl, setImageUrl] = useState(null);
  // Review state (frontend only)
  const [reviews, setReviews] = useState([]);
  const [reviewText, setReviewText] = useState('');

  // --- FIX: Always declare hooks at the top ---
  const images = useMemo(() => {
    if (product) {
      if (product.images && product.images.length > 0) return product.images;
      if (product.image) return [product.image];
    }
    return [];
  }, [product]);
  const [mainImage, setMainImage] = useState(null);
  useEffect(() => {
    if (images[0]) setMainImage(images[0].startsWith('http') ? images[0] : `${BACKEND_URL}${images[0]}`);
    else setMainImage(imageUrl);
    // eslint-disable-next-line
  }, [images, imageUrl]);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/products/${id}`);
        setProduct(res.data);
        setError('');
        // Try to get image URL
        if (res.data.image) {
          setImageUrl(res.data.image.startsWith('http') ? res.data.image : `${BACKEND_URL}${res.data.image}`);
        } else {
          // Try to fetch blob image
          try {
            const imgRes = await fetch(`${BACKEND_URL}/api/products/${id}/image`);
            if (imgRes.ok) {
              const blob = await imgRes.blob();
              const url = URL.createObjectURL(blob);
              setImageUrl(url);
            } else {
              setImageUrl(null);
            }
          } catch {
            setImageUrl(null);
          }
        }
      } catch (err) {
        setError('Product not found.');
      }
      setLoading(false);
    };
    fetchProduct();
    // Cleanup blob URL on unmount
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
    // eslint-disable-next-line
  }, [id]);

  useEffect(() => {
    // Fetch all products for related products
    api.get('/products').then(res => setAllProducts(res.data)).catch(() => {});
  }, []);

  // Related products logic
  const relatedProducts = product && allProducts.length
    ? allProducts.filter(p => p.category && product.category && p.category === product.category && p._id !== product._id).slice(0, 3)
    : [];

  // Add to Cart handler
  const handleAddToCart = () => {
    addToCart(product, quantity);
    alert('Added to cart!');
  };

  // Review submit handler (frontend only)
  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (reviewText.trim()) {
      setReviews(prev => [...prev, { text: reviewText, date: new Date().toISOString() }]);
      setReviewText('');
    }
  };

  if (loading) return <div style={{padding: 32}}>Loading...</div>;
  if (error) return <div style={{padding: 32, color: 'red'}}>{error}</div>;
  if (!product) return null;

  return (
    <div className="main-content">
      <div className="product-details-modern">
        {/* LEFT: Image Gallery */}
        <div className="details-gallery">
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              className="details-main-img"
            />
          ) : (
            <div className="product-card-img-placeholder details-main-img">No Image</div>
          )}
          {images.length > 1 && (
            <div className="details-thumbnails">
              {images.map((img, idx) => (
                <img
                  key={idx}
                  src={img.startsWith('http') ? img : `${BACKEND_URL}${img}`}
                  alt={`thumb-${idx}`}
                  className={`details-thumb ${mainImage === (img.startsWith('http') ? img : `${BACKEND_URL}${img}`) ? 'active' : ''}`}
                  onClick={() => setMainImage(img.startsWith('http') ? img : `${BACKEND_URL}${img}`)}
                />
              ))}
            </div>
          )}
        </div>
        {/* RIGHT: Info & Actions */}
        <div className="details-info-glass">
          <div className="details-header-row">
            <h2 className="details-title">{product.name}</h2>
            {product.brand && (
              <span className="details-brand">{product.brand}</span>
            )}
          </div>
          <div className="details-price-row">
            <span className="details-price-main">{product.price} TND</span>
            <span className="details-tax">TAXE INCLUSE</span>
          </div>
          {/* Feature/specs list if product.features or long description */}
          {product.features ? (
            <ul className="details-specs-list">
              {product.features.map((f, i) => (
                <li key={i} className="details-spec-item">{f}</li>
              ))}
            </ul>
          ) : (
            <div className="details-desc details-specs-list" style={{whiteSpace: 'pre-line'}}>{product.description}</div>
          )}
          {/* Example: highlight RAM, CPU, etc. if present in description */}
          <div className="details-stock" style={{marginTop: 16, color: product.stock > 0 ? 'var(--accent2, #2e7d32)' : '#d32f2f', fontWeight: 600}}>
            {product.stock > 0 ? 'Disponible' : 'Non disponible'}
          </div>
          <div className="details-actions-row">
            <div className="details-qty-row">
              <label htmlFor="quantity-input" className="details-qty-label">Quantité :</label>
              <input
                id="quantity-input"
                type="number"
                min={1}
                max={product.stock}
                value={quantity}
                onChange={e => setQuantity(Math.max(1, Math.min(product.stock, Number(e.target.value))))}
                className="details-qty-input"
                disabled={product.stock === 0}
              />
            </div>
            <button
              className="purchase-btn details-buy-btn"
              onClick={handleAddToCart}
              disabled={product.stock === 0}
            >
              Ajouter au panier
            </button>
          </div>
          <Link to="/products" className="details-back-link">← Retour aux produits</Link>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails; 