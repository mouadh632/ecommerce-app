// ✅ src/pages/user/ProductList.js
import React, { useEffect, useState } from 'react';
import api from '../../utils/publicApi';
import ProductCard from '../../components/ProductCard';
import '../../style/ProductCard.css';
import '../../style/ProductList.css';

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/products');
        setProducts(res.data);
      } catch (err) {
        setError('Failed to load products');
      }
      setLoading(false);
    };
    const fetchCategories = async () => {
      try {
        const res = await api.get('/categories/public');
        setCategories(res.data);
      } catch (err) {}
    };
    fetchProducts();
    fetchCategories();
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory ? (p.category && (p.category._id === selectedCategory || p.category === selectedCategory)) : true;
    const matchesSearch = search.trim() === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()));
    const matchesMin = minPrice === '' || p.price >= parseFloat(minPrice);
    const matchesMax = maxPrice === '' || p.price <= parseFloat(maxPrice);
    return matchesCategory && matchesSearch && matchesMin && matchesMax;
  });

  return (
    <div className="product-list">
      <h2 className="product-list-header">Products</h2>
      <div className="product-list-filters">
        <label htmlFor="category-filter">Filter by Category:</label>
        <select
          id="category-filter"
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat._id} value={cat._id}>{cat.name}</option>
          ))}
        </select>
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
        <div>Loading products...</div>
      ) : error ? (
        <div className="product-list-error">{error}</div>
      ) : (
        <div className="products" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2.5rem' }}>
          {filteredProducts.map(product => (
            <ProductCard key={product._id} product={product} />
          ))}
          {filteredProducts.length === 0 && <div className="product-list-empty">No products found.</div>}
        </div>
      )}
    </div>
  );
};

export default ProductList;