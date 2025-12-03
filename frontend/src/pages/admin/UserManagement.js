// ✅ src/pages/admin/UserManagement.js
import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../style/UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addForm, setAddForm] = useState({ name: '', email: '', role: 'user' });
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user', password: '' });
  const currentUser = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await api.get('/users');
        setUsers(res.data);
        setError('');
      } catch (err) {
        setError('Failed to fetch users');
      }
      setLoading(false);
    };
    fetchUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await api.delete(`/users/${id}`);
      setUsers(users.filter(u => u._id !== id));
    } catch (err) {
      setError('Failed to delete user');
    }
  };

  const handleAddChange = (e) => {
    setAddForm({ ...addForm, [e.target.name]: e.target.value });
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const response = await api.post('/users', addForm);
      setAddForm({ name: '', email: '', role: 'user' });
      setError('');
      // Show success message
      alert(response.data.message || 'User created successfully. Verification email sent.');
      // Refresh user list
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add user');
    }
    setAdding(false);
  };

  const handleEditClick = (user) => {
    setEditId(user._id);
    setEditForm({ name: user.name, email: user.email, role: user.role, password: '' });
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleEditSave = async (id) => {
    try {
      const updateData = { ...editForm };
      if (!updateData.password) delete updateData.password;
      await api.put(`/users/${id}`, updateData);
      setEditId(null);
      setEditForm({ name: '', email: '', role: 'user', password: '' });
      // Refresh user list
      const res = await api.get('/users');
      setUsers(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    }
  };

  const handleEditCancel = () => {
    setEditId(null);
    setEditForm({ name: '', email: '', role: 'user', password: '' });
  };

  return (
    <div className="product-mgmt-container">
      <h2>Manage Users</h2>
      <p>Admins can manage user accounts here. When adding a user, a verification email will be sent to their email address.</p>
      <form className="product-form" onSubmit={handleAddUser} style={{marginBottom: '2rem'}}>
        <input name="name" value={addForm.name} onChange={handleAddChange} placeholder="Name" required />
        <input name="email" value={addForm.email} onChange={handleAddChange} placeholder="Email" type="email" required />
        <select name="role" value={addForm.role} onChange={handleAddChange} required>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="delivery">Delivery Person</option>
        </select>
        <button type="submit" disabled={adding}>{adding ? 'Adding...' : 'Add User'}</button>
      </form>
      {loading ? (
        <div className="product-loading">Loading users...</div>
      ) : error ? (
        <div className="product-error">{error}</div>
      ) : users.length === 0 ? (
        <div>No users found.</div>
      ) : (
        <table className="product-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user._id}>
                {editId === user._id ? (
                  <>
                    <td><input name="name" value={editForm.name} onChange={handleEditChange} required /></td>
                    <td><input name="email" value={editForm.email} onChange={handleEditChange} required /></td>
                    <td>
                      <select name="role" value={editForm.role} onChange={handleEditChange} required>
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                        <option value="delivery">Delivery Person</option>
                      </select>
                    </td>
                    <td>
                      <span style={{ 
                        color: user.emailVerified ? '#2e7d32' : '#c62828',
                        fontWeight: 'bold'
                      }}>
                        {user.emailVerified ? '✓ Verified' : '✗ Unverified'}
                      </span>
                    </td>
                    <td>
                      <input name="password" value={editForm.password} onChange={handleEditChange} placeholder="New Password (optional)" type="password" style={{marginBottom: '0.5rem'}} />
                      <div style={{display:'flex',gap:'0.5rem'}}>
                        <button type="button" className="modify-btn" onClick={() => handleEditSave(user._id)}>Save</button>
                        <button type="button" className="delete-btn" onClick={handleEditCancel}>Cancel</button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>
                      <span style={{ 
                        color: user.emailVerified ? '#2e7d32' : '#c62828',
                        fontWeight: 'bold'
                      }}>
                        {user.emailVerified ? '✓ Verified' : '✗ Unverified'}
                      </span>
                      {user.adminCreated && !user.emailVerified && (
                        <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.2rem' }}>
                          Admin-created
                        </div>
                      )}
                    </td>
                    <td>
                      {user.role === 'admin' ? null : (
                        currentUser && user._id === currentUser._id ? (
                          <button disabled className="delete-btn" style={{cursor: 'not-allowed'}}>Delete</button>
                        ) : (
                          <>
                            <button onClick={() => handleEditClick(user)} className="modify-btn" style={{marginRight:'0.5rem'}}>Modify</button>
                            <button onClick={() => handleDelete(user._id)} className="delete-btn">Delete</button>
                          </>
                        )
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default UserManagement;
