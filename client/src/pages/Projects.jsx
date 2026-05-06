import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectsAPI, usersAPI } from '../services/api';

/* ─── Status badge ──────────────────────────────────────────────────────── */
const StatusBadge = ({ status }) => {
  const map = {
    active:    'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    archived:  'bg-slate-500/15   text-slate-400   border-slate-500/30',
    completed: 'bg-blue-500/15    text-blue-400    border-blue-500/30',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${map[status] || ''}`}>
      {status}
    </span>
  );
};

/* ─── Project Modal ─────────────────────────────────────────────────────── */
const ProjectModal = ({ project, users, onClose, onSave, saving }) => {
  const [form, setForm] = useState(
    project
      ? {
          title:       project.title,
          description: project.description,
          status:      project.status || 'active',
          members:     project.members.map((m) => m._id),
        }
      : { title: '', description: '', status: 'active', members: [] }
  );

  const toggleMember = (id) =>
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(id)
        ? prev.members.filter((m) => m !== id)
        : [...prev.members, id],
    }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl animate-[slideUp_0.3s_ease]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-5 text-lg font-bold text-white">
          {project ? 'Edit Project' : 'New Project'}
        </h2>

        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="flex flex-col gap-4">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-400">Project Title *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Website Redesign"
              required
              minLength={3}
              maxLength={100}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-400">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="What is this project about?"
              rows={3}
              maxLength={500}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none resize-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-400">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all appearance-none cursor-pointer"
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {/* Members */}
          {users.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-slate-400">
                Members <span className="text-slate-600">({form.members.length} selected)</span>
              </label>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                {users.map((u) => {
                  const selected = form.members.includes(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => toggleMember(u._id)}
                      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all ${
                        selected
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        {u.name.charAt(0)}
                      </span>
                      {u.name}
                      {selected && <span className="text-indigo-400">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-all"
            >
              {saving && <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
              {project ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─── Projects Page ─────────────────────────────────────────────────────── */
const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [modal,    setModal]    = useState(null);   // null | 'create' | project
  const [filter,   setFilter]   = useState('all');  // 'all' | 'active' | 'archived' | 'completed'
  const [search,   setSearch]   = useState('');
  const [error,    setError]    = useState('');

  const fetchProjects = async () => {
    try {
      const req = user?.role === 'admin'
        ? projectsAPI.getAll({ status: filter !== 'all' ? filter : undefined, search: search || undefined })
        : projectsAPI.getMy();
      const { data } = await req;
      setProjects(data.projects);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, [filter, search]);

  useEffect(() => {
    if (user?.role === 'admin') {
      usersAPI.getAll().then(({ data }) => setUsers(data.users)).catch(console.error);
    }
  }, [user]);

  const handleSave = async (form) => {
    setSaving(true);
    setError('');
    try {
      if (modal === 'create') {
        await projectsAPI.create(form);
      } else {
        await projectsAPI.update(modal._id, {
          title:       form.title,
          description: form.description,
          status:      form.status,
        });
        const currentIds = modal.members.map((m) => m._id);
        const add    = form.members.filter((id) => !currentIds.includes(id));
        const remove = currentIds.filter((id) => !form.members.includes(id));
        if (add.length || remove.length) {
          await projectsAPI.bulkMembers(modal._id, { add, remove });
        }
      }
      setModal(null);
      fetchProjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    try {
      await projectsAPI.delete(project._id);
      fetchProjects();
    } catch (err) {
      console.error(err);
    }
  };

  const statusColors = {
    active:    'from-emerald-500/20 to-transparent border-emerald-500/30',
    archived:  'from-slate-500/20   to-transparent border-slate-500/30',
    completed: 'from-blue-500/20    to-transparent border-blue-500/30',
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="h-10 w-10 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin" />
    </div>
  );

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Projects</h1>
          <p className="page-subtitle">
            {user?.role === 'admin' ? 'Manage all team projects.' : 'Projects you are a member of.'}
          </p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn-primary" onClick={() => setModal('create')}>
            + New Project
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Filters (admin only) */}
      {user?.role === 'admin' && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {/* Status filter pills */}
          <div className="flex gap-2">
            {['all', 'active', 'completed', 'archived'].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-all ${
                  filter === s
                    ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                    : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="ml-auto rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-1.5 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 w-56 transition-all"
          />
        </div>
      )}

      {/* Empty state */}
      {projects.length === 0 ? (
        <div className="empty-state">
          <span>📁</span>
          <p>No projects found.</p>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div
              key={project._id}
              className={`relative rounded-2xl border bg-gradient-to-b ${statusColors[project.status] || 'border-slate-800'} bg-slate-900 p-5 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40`}
            >
              {/* Card header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-lg font-black text-white shadow-lg shadow-indigo-500/25">
                  {project.title.charAt(0).toUpperCase()}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={project.status} />
                  {user?.role === 'admin' && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => setModal(project)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-700/60 hover:text-slate-300 transition-all"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(project)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400 transition-all"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Title + description */}
              <h3 className="mb-1 font-bold text-white">{project.title}</h3>
              {project.description && (
                <p className="mb-3 text-sm text-slate-400 line-clamp-2">{project.description}</p>
              )}

              {/* Task count */}
              {project.taskCount !== undefined && (
                <div className="mb-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <span>📋</span>
                  <span>{project.taskCount} task{project.taskCount !== 1 ? 's' : ''}</span>
                </div>
              )}

              {/* Members */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex -space-x-2">
                  {project.members.slice(0, 5).map((m) => (
                    <span
                      key={m._id}
                      title={m.name}
                      className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-900 bg-gradient-to-br from-indigo-400 to-purple-500 text-xs font-bold text-white"
                    >
                      {m.name.charAt(0).toUpperCase()}
                    </span>
                  ))}
                  {project.members.length > 5 && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-900 bg-slate-700 text-xs font-bold text-slate-300">
                      +{project.members.length - 5}
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  {project.members.length} member{project.members.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Footer */}
              <div className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-600">
                Created {new Date(project.createdAt).toLocaleDateString()}
                {project.createdBy && (
                  <span className="ml-1">by {project.createdBy.name}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <ProjectModal
          project={modal === 'create' ? null : modal}
          users={users}
          onClose={() => setModal(null)}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </div>
  );
};

export default Projects;
