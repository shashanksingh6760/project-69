import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { tasksAPI, projectsAPI, usersAPI } from '../services/api';

/* ── Constants ───────────────────────────────────────────────────────────── */
const STATUSES = ['todo', 'in-progress', 'done'];

const STATUS_META = {
  'todo':        { label: 'To Do',       icon: '📋', col: 'border-t-slate-500',   badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
  'in-progress': { label: 'In Progress', icon: '🔄', col: 'border-t-amber-500',   badge: 'bg-amber-500/15  text-amber-400  border-amber-500/30' },
  'done':        { label: 'Done',        icon: '✅', col: 'border-t-emerald-500', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
};

const PRIORITY_META = {
  high:   { label: 'High',   cls: 'bg-red-500/15    text-red-400    border-red-500/30' },
  medium: { label: 'Medium', cls: 'bg-amber-500/15  text-amber-400  border-amber-500/30' },
  low:    { label: 'Low',    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
};

/* ── Shared input classes ─────────────────────────────────────────────────── */
const inputCls = 'w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all';

/* ── TaskModal ───────────────────────────────────────────────────────────── */
const TaskModal = ({ task, users, projects, onClose, onSave, saving, error }) => {
  const [form, setForm] = useState(
    task
      ? {
          title:       task.title,
          description: task.description || '',
          status:      task.status,
          priority:    task.priority,
          assignedTo:  task.assignedTo?._id || '',
          projectId:   task.project?._id    || '',
          dueDate:     task.dueDate ? task.dueDate.slice(0, 10) : '',
        }
      : { title: '', description: '', status: 'todo', priority: 'medium', assignedTo: '', projectId: '', dueDate: '' }
  );

  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl animate-[slideUp_0.3s_ease]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-base font-bold text-white">
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-all"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); onSave(form); }}
          className="flex flex-col gap-4 p-6"
        >
          {/* Error */}
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Title *</label>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="What needs to be done?"
              required minLength={3} maxLength={150}
              className={inputCls}
            />
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Add more details…"
              rows={3} maxLength={1000}
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Status + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status</label>
              <select value={form.status} onChange={(e) => set('status', e.target.value)} className={`${inputCls} cursor-pointer appearance-none`}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_META[s].label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Priority</label>
              <select value={form.priority} onChange={(e) => set('priority', e.target.value)} className={`${inputCls} cursor-pointer appearance-none`}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* Assign To + Due Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Assign To</label>
              <select value={form.assignedTo} onChange={(e) => set('assignedTo', e.target.value)} className={`${inputCls} cursor-pointer appearance-none`}>
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => set('dueDate', e.target.value)}
                className={`${inputCls} cursor-pointer`}
              />
            </div>
          </div>

          {/* Project */}
          {projects.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Project</label>
              <select value={form.projectId} onChange={(e) => set('projectId', e.target.value)} className={`${inputCls} cursor-pointer appearance-none`}>
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.title}</option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button" onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 transition-all"
            >
              {saving && <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />}
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ── TaskCard ────────────────────────────────────────────────────────────── */
const TaskCard = ({ task, isAdmin, onEdit, onDelete, onStatusChange }) => {
  const pm = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const isOverdue = task.dueDate && task.status !== 'done' && new Date() > new Date(task.dueDate);

  return (
    <div className="group relative rounded-xl border border-slate-800 bg-slate-900/80 p-4 transition-all hover:border-slate-600 hover:shadow-lg hover:shadow-black/30">

      {/* Priority + admin actions */}
      <div className="mb-2.5 flex items-center justify-between">
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pm.cls}`}>
          {pm.label}
        </span>
        {isAdmin && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(task)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-700 hover:text-slate-300 transition-all"
              title="Edit task"
            >
              ✏️
            </button>
            <button
              onClick={() => onDelete(task._id)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400 transition-all"
              title="Delete task"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      {/* Title */}
      <h4 className={`mb-1 text-sm font-semibold leading-snug ${task.status === 'done' ? 'line-through text-slate-500' : 'text-white'}`}>
        {task.title}
      </h4>

      {/* Description */}
      {task.description && (
        <p className="mb-2.5 line-clamp-2 text-xs text-slate-500">{task.description}</p>
      )}

      {/* Project tag */}
      {task.project && (
        <div className="mb-2.5 flex items-center gap-1.5 text-xs text-indigo-400">
          <span>📁</span>
          <span className="truncate">{task.project.title}</span>
        </div>
      )}

      {/* Assignee + Due date */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {task.assignedTo ? (
          <div className="flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-[10px] font-bold text-white">
              {task.assignedTo.name.charAt(0)}
            </span>
            <span className="text-xs text-slate-400">{task.assignedTo.name}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-600 italic">Unassigned</span>
        )}

        {task.dueDate && (
          <span className={`ml-auto flex items-center gap-1 text-xs ${isOverdue ? 'text-red-400 font-semibold' : 'text-slate-500'}`}>
            {isOverdue ? '🔥' : '📅'}
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* Status select */}
      <select
        value={task.status}
        onChange={(e) => onStatusChange(task._id, e.target.value)}
        className="w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 outline-none focus:border-indigo-500 transition-all appearance-none"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_META[s].label}</option>
        ))}
      </select>
    </div>
  );
};

/* ── Tasks Page ──────────────────────────────────────────────────────────── */
const Tasks = () => {
  const { user } = useAuth();

  const [tasks,    setTasks]    = useState([]);
  const [users,    setUsers]    = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [modal,    setModal]    = useState(null);   // null | 'create' | task
  const [apiError, setApiError] = useState('');

  // Filters
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterProject,  setFilterProject]  = useState('all');
  const [search,         setSearch]         = useState('');

  /* ── Data fetching ─────────────────────────────────────────────────────── */
  const fetchTasks = useCallback(async () => {
    try {
      const params = {};
      if (filterPriority !== 'all') params.priority  = filterPriority;
      if (filterProject  !== 'all') params.projectId = filterProject;
      if (search)                   params.search     = search;

      const { data } = await tasksAPI.getAll(params);
      setTasks(data.tasks);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filterPriority, filterProject, search]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useEffect(() => {
    if (user?.role === 'admin') {
      usersAPI.getAll().then(({ data }) => setUsers(data.users)).catch(console.error);
    }
    projectsAPI.getAll().then(({ data }) => setProjects(data.projects)).catch(console.error);
  }, [user]);

  /* ── Handlers ──────────────────────────────────────────────────────────── */
  const handleSave = async (form) => {
    setSaving(true);
    setApiError('');
    try {
      const payload = {
        title:       form.title,
        description: form.description,
        status:      form.status,
        priority:    form.priority,
        dueDate:     form.dueDate || undefined,
        assignedTo:  form.assignedTo || undefined,
        projectId:   form.projectId  || undefined,
      };

      if (modal === 'create') {
        await tasksAPI.create(payload);
      } else {
        await tasksAPI.update(modal._id, payload);
      }
      setModal(null);
      fetchTasks();
    } catch (err) {
      setApiError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    try {
      await tasksAPI.delete(id);
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await tasksAPI.updateStatus(id, status);
      // Optimistic local update for instant feel
      setTasks((prev) => prev.map((t) => t._id === id ? { ...t, status } : t));
    } catch (err) {
      console.error(err);
      fetchTasks(); // revert on error
    }
  };

  /* ── Filtered columns ──────────────────────────────────────────────────── */
  const columnTasks = (status) => tasks.filter((t) => t.status === status);

  const totalShown = tasks.length;
  const overdueCount = tasks.filter(
    (t) => t.dueDate && t.status !== 'done' && new Date() > new Date(t.dueDate)
  ).length;

  if (loading) return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="h-10 w-10 rounded-full border-4 border-slate-700 border-t-indigo-500 animate-spin" />
    </div>
  );

  return (
    <div className="page">

      {/* ── Page header ── */}
      <div className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">
            {user?.role === 'admin' ? 'Manage and assign tasks across all projects.' : 'Your assigned tasks.'}
            {overdueCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-xs font-semibold text-red-400">
                🔥 {overdueCount} overdue
              </span>
            )}
          </p>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => { setApiError(''); setModal('create'); }}
            className="btn-primary"
          >
            + New Task
          </button>
        )}
      </div>

      {/* ── Filters ── */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {/* Priority pills */}
        <div className="flex gap-1.5">
          {['all', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              onClick={() => setFilterPriority(p)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-all ${
                filterPriority === p
                  ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                  : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'
              }`}
            >
              {p === 'all' ? 'All Priority' : p}
            </button>
          ))}
        </div>

        {/* Project filter */}
        {projects.length > 0 && (
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 outline-none focus:border-indigo-500 transition-all cursor-pointer appearance-none"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.title}</option>
            ))}
          </select>
        )}

        {/* Task count */}
        <span className="text-xs text-slate-600">
          {totalShown} task{totalShown !== 1 ? 's' : ''}
        </span>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks…"
          className="ml-auto w-52 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-1.5 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
        />
      </div>

      {/* ── Kanban board ── */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {STATUSES.map((status) => {
          const meta  = STATUS_META[status];
          const cards = columnTasks(status);

          return (
            <div
              key={status}
              className={`flex flex-col rounded-2xl border-t-4 border border-slate-800 bg-slate-900/50 ${meta.col}`}
            >
              {/* Column header */}
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
                <span className="text-base">{meta.icon}</span>
                <h3 className="flex-1 text-sm font-bold text-slate-200">{meta.label}</h3>
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-slate-800 px-1.5 text-xs font-bold text-slate-400">
                  {cards.length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-3 p-3 min-h-[120px]">
                {cards.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-8 text-xs text-slate-700 italic">
                    No tasks
                  </div>
                ) : (
                  cards.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      isAdmin={user?.role === 'admin'}
                      onEdit={(t) => { setApiError(''); setModal(t); }}
                      onDelete={handleDelete}
                      onStatusChange={handleStatusChange}
                    />
                  ))
                )}
              </div>

              {/* Column footer: quick-add hint for admin */}
              {user?.role === 'admin' && (
                <button
                  onClick={() => { setApiError(''); setModal('create'); }}
                  className="mx-3 mb-3 rounded-xl border border-dashed border-slate-800 py-2 text-xs text-slate-700 hover:border-indigo-500/40 hover:text-indigo-500 transition-all"
                >
                  + Add task
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Empty state ── */}
      {tasks.length === 0 && !loading && (
        <div className="mt-8 text-center">
          <div className="mb-3 text-5xl">📭</div>
          <p className="text-slate-500">
            {user?.role === 'admin'
              ? 'No tasks yet. Create your first task!'
              : 'You have no assigned tasks.'}
          </p>
        </div>
      )}

      {/* ── Modal ── */}
      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          users={users}
          projects={projects}
          onClose={() => setModal(null)}
          onSave={handleSave}
          saving={saving}
          error={apiError}
        />
      )}
    </div>
  );
};

export default Tasks;
