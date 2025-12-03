import React, { useEffect, useState, useMemo } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import placeholderImg from '../../assets/placeholder.png';
import { getProductImage } from '../../utils/imageCache';
import '../../style/ProductManagement.css';

const ProductManagement = () => {
  const { userInfo } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    price: '',
    stock: '',
    category: '',
    description: '',
    cost: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [editId, setEditId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Bulk update state
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkPriceType, setBulkPriceType] = useState('');
  const [bulkPriceValue, setBulkPriceValue] = useState('');
  const [bulkStockType, setBulkStockType] = useState('');
  const [bulkStockValue, setBulkStockValue] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Add stock modal state
  const [addStockModalOpen, setAddStockModalOpen] = useState(false);
  const [addStockProduct, setAddStockProduct] = useState(null);
  const [addStockAmount, setAddStockAmount] = useState('');

  // Removed darkMode state and effect

  // Fetch products
  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      setProducts(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    }
    setLoading(false);
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      setCategories(res.data);
    } catch (err) {
      // Optionally handle error
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    // eslint-disable-next-line
  }, []);

  // Handle form input
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Handle image file input
  const handleImageChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  // Add or update product
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('handleSubmit: start', { editId, form });
    setActionLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('price', form.price);
      formData.append('stock', form.stock);
      formData.append('category', form.category);
      formData.append('description', form.description);
      formData.append('cost', form.cost);
      if (imageFile) {
        formData.append('image', imageFile);
      }
      if (editId) {
        console.log('handleSubmit: sending PUT /products/' + editId);
        await api.put(`/products/${editId}`, formData, {
          headers: { Authorization: `Bearer ${userInfo.token}` },
        });
        console.log('handleSubmit: PUT success');
      } else {
        console.log('handleSubmit: sending POST /products');
        await api.post('/products', formData, {
          headers: { Authorization: `Bearer ${userInfo.token}` },
        });
        console.log('handleSubmit: POST success');
      }
      setForm({ name: '', price: '', stock: '', category: '', description: '', cost: '' });
      setImageFile(null);
      setEditId(null);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
      console.error('handleSubmit: error', err);
    }
    setActionLoading(false);
    console.log('handleSubmit: end');
  };

  // Edit product
  const handleEdit = (prod) => {
    console.log('handleEdit: start', prod);
    setEditId(prod._id);
    setForm({
      name: prod.name,
      price: prod.price,
      stock: prod.stock,
      category: prod.category?._id || prod.category || '',
      description: prod.description || '',
      cost: prod.cost || '',
    });
    setImageFile(null);
    console.log('handleEdit: end');
  };

  // Delete product
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    setActionLoading(true);
    setError('');
    try {
      await api.delete(`/products/${id}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    }
    setActionLoading(false);
  };

  const handleBulkUpdate = async (e) => {
    e.preventDefault();
    setBulkLoading(true);
    setError('');
    try {
      await api.put('/products/bulk-update', {
        categoryId: bulkCategory,
        priceChangeType: bulkPriceType,
        priceValue: bulkPriceValue !== '' ? parseFloat(bulkPriceValue) : undefined,
        stockChangeType: bulkStockType,
        stockValue: bulkStockValue !== '' ? parseInt(bulkStockValue) : undefined,
      }, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      fetchProducts();
      setBulkCategory('');
      setBulkPriceType('');
      setBulkPriceValue('');
      setBulkStockType('');
      setBulkStockValue('');
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk update failed');
    }
    setBulkLoading(false);
  };

  // Add stock for a product (open modal)
  const handleAddStock = (prod) => {
    setAddStockProduct(prod);
    setAddStockAmount('');
    setAddStockModalOpen(true);
  };

  // Confirm add stock from modal
  const handleConfirmAddStock = async () => {
    const amount = parseInt(addStockAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid positive number.');
      return;
    }
    console.log('handleConfirmAddStock: start', { addStockProduct, amount });
    setActionLoading(true);
    setError('');
    try {
      const newStock = (addStockProduct.stock || 0) + amount;
      console.log('handleConfirmAddStock: sending PUT /products/' + addStockProduct._id);
      await api.put(`/products/${addStockProduct._id}`, { stock: newStock }, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      console.log('handleConfirmAddStock: PUT success');
      setAddStockModalOpen(false);
      setAddStockProduct(null);
      setAddStockAmount('');
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add stock');
      console.error('handleConfirmAddStock: error', err);
    }
    setActionLoading(false);
    console.log('handleConfirmAddStock: end');
  };

  // Cancel modal
  const handleCancelAddStock = () => {
    setAddStockModalOpen(false);
    setAddStockProduct(null);
    setAddStockAmount('');
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = search.trim() === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()));
    const matchesMin = minPrice === '' || p.price >= parseFloat(minPrice);
    const matchesMax = maxPrice === '' || p.price <= parseFloat(maxPrice);
    return matchesSearch && matchesMin && matchesMax;
  });

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  const [imageUrls, setImageUrls] = useState({});

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.ceil(filteredProducts.length / pageSize);
  const paginatedProducts = useMemo(() =>
    filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredProducts, currentPage]
  );

  /*
  useEffect(() => {
    let isMounted = true;
    const fetchImages = async () => {
      const urls = {};
      // Limit concurrent fetches to 10 at a time
      const concurrency = 10;
      let i = 0;
      while (i < paginatedProducts.length) {
        const batch = paginatedProducts.slice(i, i + concurrency);
        await Promise.all(batch.map(async (prod) => {
          if (prod.image && (prod.image.startsWith('http') || prod.image.startsWith('/uploads'))) {
            urls[prod._id] = prod.image.startsWith('http')
              ? prod.image
              : `${BACKEND_URL}${prod.image}`;
          } else {
            urls[prod._id] = await getProductImage(prod._id, BACKEND_URL, placeholderImg);
          }
        }));
        i += concurrency;
      }
      if (isMounted) setImageUrls(urls);
    };
    fetchImages();
    // Cleanup blob URLs on unmount
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line
  }, [paginatedProducts]);
  */

  // Add ProductCard component inside ProductManagement.js
  const ProductCard = ({ prod, placeholderImg, BACKEND_URL, handleEdit, handleDelete, handleAddStock, actionLoading }) => {
    const [imgUrl, setImgUrl] = useState(placeholderImg);

    useEffect(() => {
      let isMounted = true;
      const loadImage = async () => {
        if (prod.image && (prod.image.startsWith('http') || prod.image.startsWith('/uploads'))) {
          setImgUrl(prod.image.startsWith('http') ? prod.image : `${BACKEND_URL}${prod.image}`);
        } else {
          try {
            const url = await getProductImage(prod._id, BACKEND_URL, placeholderImg);
            if (isMounted) setImgUrl(url);
          } catch {
            if (isMounted) setImgUrl(placeholderImg);
          }
        }
      };
      loadImage();
      return () => { isMounted = false; };
    }, [prod, BACKEND_URL, placeholderImg]);

    return (
      <div className="product-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <img
            src={imgUrl}
            alt={prod.name}
            style={{
              width: 70,
              height: 70,
              borderRadius: '50%',
              objectFit: 'cover',
              boxShadow: '0 2px 8px #1976d220',
              border: '2.5px solid #e3eaf2',
              background: '#f7fafc'
            }}
            onError={e => { e.target.onerror = null; e.target.src = placeholderImg; }}
          />
          <div style={{ flex: 1 }}>
            <div className="product-card-title">{prod.name}</div>
            <div className="product-card-category">{prod.category?.name || prod.category || '-'}</div>
            <div className="product-card-row"><span>Price:</span> <span>${prod.price}</span></div>
            <div className="product-card-row"><span>Cost:</span> <span>{prod.cost ?? '-'}</span></div>
            <div className="product-card-row"><span>Stock:</span> <span>{prod.stock}</span></div>
          </div>
        </div>
        <div className="product-card-actions">
          <button
            onClick={() => handleEdit(prod)}
            className="action-btn"
            disabled={actionLoading}
            title="Edit"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19.5 3 21l1.5-4L16.5 3.5z"/></svg>
            Edit
          </button>
          <button
            onClick={() => handleDelete(prod._id)}
            className="action-btn delete"
            disabled={actionLoading}
            title="Delete"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>
            Delete
          </button>
          <button
            onClick={() => handleAddStock(prod)}
            className="action-btn add-stock"
            disabled={actionLoading}
            title="Add Stock"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Stock
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="main-content">
      {/* Loading overlay for actions */}
      {actionLoading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(255,255,255,0.7)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            border: '6px solid #e3eaf2',
            borderTop: '6px solid #1976d2',
            borderRadius: '50%',
            width: 60,
            height: 60,
            animation: 'spin 1s linear infinite',
          }} />
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}
      <div className="product-mgmt-container" style={{ position: 'relative' }}>
        <h2 className="section-header">Product Management</h2>
        {error && <div className="product-error">{error}</div>}
        <form onSubmit={handleSubmit} className="product-form" encType="multipart/form-data">
          <input
            type="text"
            name="name"
            placeholder="Product name"
            value={form.name}
            onChange={handleChange}
            required
            disabled={actionLoading}
          />
          <input
            type="number"
            name="price"
            placeholder="Price"
            value={form.price}
            onChange={handleChange}
            required
            disabled={actionLoading}
          />
          <input
            type="number"
            name="stock"
            placeholder="Stock"
            value={form.stock}
            onChange={handleChange}
            required
            disabled={actionLoading}
          />
          <input
            type="number"
            name="cost"
            placeholder="Cost"
            value={form.cost}
            onChange={handleChange}
            required
            disabled={actionLoading}
          />
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            required
            disabled={actionLoading}
          >
            <option value="">Select category</option>
            {categories.map(cat => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>
          <input
            type="file"
            name="image"
            accept="image/*"
            onChange={handleImageChange}
            disabled={actionLoading}
          />
          <input
            type="text"
            name="description"
            placeholder="Description"
            value={form.description}
            onChange={handleChange}
            disabled={actionLoading}
          />
          <button
            type="submit"
            className="add-btn"
            disabled={actionLoading}
          >
            {editId ? 'Update' : 'Add'}
          </button>
          {editId && (
            <button
              type="button"
              className="cancel-btn"
              onClick={() => { setEditId(null); setForm({ name: '', price: '', stock: '', category: '', description: '', cost: '' }); setImageFile(null); }}
              disabled={actionLoading}
            >
              Cancel
            </button>
          )}
        </form>
        {/* Bulk update section */}
        <form onSubmit={handleBulkUpdate} className="bulk-update-form">
          <span className="bulk-label">Bulk Update:</span>
          <select
            value={bulkCategory}
            onChange={e => setBulkCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>
            {categories.map(cat => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>
          <span>Price:</span>
          <select
            value={bulkPriceType}
            onChange={e => setBulkPriceType(e.target.value)}
          >
            <option value="">No change</option>
            <option value="percent">% Change</option>
            <option value="set">Set</option>
          </select>
          <input
            type="number"
            placeholder={bulkPriceType === 'percent' ? '% (e.g. -10 for 10% off)' : 'New price'}
            value={bulkPriceValue}
            onChange={e => setBulkPriceValue(e.target.value)}
            disabled={!bulkPriceType}
          />
          <span>Stock:</span>
          <select
            value={bulkStockType}
            onChange={e => setBulkStockType(e.target.value)}
          >
            <option value="">No change</option>
            <option value="add">Add</option>
            <option value="set">Set</option>
          </select>
          <input
            type="number"
            placeholder={bulkStockType === 'add' ? 'Add amount' : 'New stock'}
            value={bulkStockValue}
            onChange={e => setBulkStockValue(e.target.value)}
            disabled={!bulkStockType}
          />
          <button
            type="submit"
            className="apply-btn"
            disabled={bulkLoading}
          >
            Apply
          </button>
        </form>
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <input
            type="number"
            placeholder="Min price"
            value={minPrice}
            onChange={e => setMinPrice(e.target.value)}
            min={0}
          />
          <input
            type="number"
            placeholder="Max price"
            value={maxPrice}
            onChange={e => setMaxPrice(e.target.value)}
            min={0}
          />
        </div>
        {loading ? (
          <div className="product-loading">Loading products...</div>
        ) : (
          <div className="product-table product-table-grid-2">
            {paginatedProducts.map(prod => (
              <ProductCard
                key={prod._id}
                prod={prod}
                placeholderImg={placeholderImg}
                BACKEND_URL={BACKEND_URL}
                handleEdit={handleEdit}
                handleDelete={handleDelete}
                handleAddStock={handleAddStock}
                actionLoading={actionLoading}
              />
            ))}
            {paginatedProducts.length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 16, color: '#888', fontSize: '1.1rem', background: '#f8fafd', borderRadius: 12 }}>
                No products found.
              </div>
            )}
          </div>
        )}
        {/* Pagination controls */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '24px 0' }}>
          <button
            className="action-btn"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            style={{ marginRight: 12 }}
          >
            Previous
          </button>
          <span style={{ fontWeight: 600, color: '#1976d2', fontSize: '1.1rem' }}>
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="action-btn"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            style={{ marginLeft: 12 }}
          >
            Next
          </button>
        </div>
        {addStockModalOpen && (
          <div className="add-stock-modal-backdrop">
            <div className="add-stock-modal">
              <button className="modal-close" onClick={handleCancelAddStock} title="Close">×</button>
              <div className="modal-icon">➕</div>
              <h3>Add Stock</h3>
              <div>Product: <b>{addStockProduct?.name}</b></div>
              <div>Current Stock: <b>{addStockProduct?.stock}</b></div>
              <div className="floating-label-group">
                <input
                  type="number"
                  min={1}
                  value={addStockAmount}
                  onChange={e => setAddStockAmount(e.target.value)}
                  placeholder=" "
                  disabled={actionLoading}
                  autoFocus
                  id="add-stock-amount-input"
                />
                <label htmlFor="add-stock-amount-input">Amount to add</label>
              </div>
              <div className="modal-btn-row">
                <button
                  onClick={handleConfirmAddStock}
                  disabled={actionLoading}
                  className="action-btn add-stock"
                >
                  {actionLoading ? 'Updating...' : 'Confirm'}
                </button>
                <button
                  onClick={handleCancelAddStock}
                  className="action-btn cancel-btn"
                  disabled={actionLoading}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductManagement;
