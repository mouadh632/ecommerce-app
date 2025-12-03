import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const CategoryManagement = () => {
  const { userInfo } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch categories
  const fetchCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/categories', {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      setCategories(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
    // eslint-disable-next-line
  }, []);

  // Add category
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setActionLoading(true);
    setError('');
    try {
      await api.post('/categories', { name }, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      setName('');
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add category');
    }
    setActionLoading(false);
  };

  // Edit category
  const handleEdit = (cat) => {
    setEditId(cat._id);
    setEditName(cat.name);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setActionLoading(true);
    setError('');
    try {
      await api.put(`/categories/${editId}`, { name: editName }, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      setEditId(null);
      setEditName('');
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update category');
    }
    setActionLoading(false);
  };

  // Delete category
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    setActionLoading(true);
    setError('');
    try {
      await api.delete(`/categories/${id}`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      });
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category');
    }
    setActionLoading(false);
  };

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px #0001', padding: 32 }}>
      <h2 style={{ marginBottom: 24 }}>Category Management</h2>
      {error && <div style={{ color: 'red', marginBottom: 16 }}>{error}</div>}
      <form onSubmit={editId ? handleUpdate : handleAdd} style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <input
          type="text"
          placeholder="Category name"
          value={editId ? editName : name}
          onChange={e => editId ? setEditName(e.target.value) : setName(e.target.value)}
          style={{ flex: 1, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
          disabled={actionLoading}
        />
        <button
          type="submit"
          style={{
            background: '#28a745', color: '#fff', border: 'none', borderRadius: 4, padding: '8px 20px', fontWeight: 600, cursor: 'pointer', minWidth: 90
          }}
          disabled={actionLoading}
        >
          {editId ? 'Update' : 'Add'}
        </button>
        {editId && (
          <button
            type="button"
            onClick={() => { setEditId(null); setEditName(''); }}
            style={{ background: '#6c757d', color: '#fff', border: 'none', borderRadius: 4, padding: '8px 20px', fontWeight: 600, cursor: 'pointer' }}
            disabled={actionLoading}
          >
            Cancel
          </button>
        )}
      </form>
      {loading ? (
        <div>Loading categories...</div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fa' }}>
              <th style={{ textAlign: 'left', padding: 8 }}>Name</th>
              <th style={{ textAlign: 'right', padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat._id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8 }}>{cat.name}</td>
                <td style={{ padding: 8, textAlign: 'right' }}>
                  <button
                    onClick={() => handleEdit(cat)}
                    style={{ background: '#007bff', color: '#fff', border: 'none', borderRadius: 4, padding: '6px 14px', fontWeight: 500, marginRight: 8, cursor: 'pointer' }}
                    disabled={actionLoading}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cat._id)}
                    style={{ background: '#dc3545', color: '#fff', border: 'none', borderRadius: 4, padding: '6px 14px', fontWeight: 500, cursor: 'pointer' }}
                    disabled={actionLoading}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={2} style={{ textAlign: 'center', padding: 16, color: '#888' }}>No categories found.</td></tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default CategoryManagement; 