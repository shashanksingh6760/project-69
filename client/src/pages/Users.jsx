import { useEffect, useState } from 'react';
import api from '../services/api';

const Users = () => {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleToggle = async (u) => {
    const newRole = u.role === 'admin' ? 'member' : 'admin';
    if (!window.confirm(`Change ${u.name}'s role to ${newRole}?`)) return;
    try {
      await api.put(`/users/${u._id}`, { role: newRole });
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete user ${u.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${u._id}`);
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="page-loading"><span className="spinner-lg" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>User Management</h1>
          <p className="page-subtitle">Manage team members and their roles.</p>
        </div>
        <div className="header-badge">
          <span className="admin-badge">Admin Only</span>
          <span className="user-count">{users.length} user{users.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>
                  <div className="user-cell">
                    <span className="table-avatar">{u.name.charAt(0).toUpperCase()}</span>
                    <span className="user-name">{u.name}</span>
                  </div>
                </td>
                <td className="email-cell">{u.email}</td>
                <td>
                  <span className={`role-badge role-${u.role}`}>{u.role}</span>
                </td>
                <td className="date-cell">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td>
                  <div className="table-actions">
                    <button
                      onClick={() => handleRoleToggle(u)}
                      className="btn-sm btn-secondary"
                      title={u.role === 'admin' ? 'Demote to Member' : 'Promote to Admin'}
                    >
                      {u.role === 'admin' ? '⬇ Demote' : '⬆ Promote'}
                    </button>
                    <button
                      onClick={() => handleDelete(u)}
                      className="btn-sm btn-danger"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Users;
