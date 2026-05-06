import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../services/api';

/* ─────────────────────────────────────────────────────────────────────────────
 * StatCard — the four primary metric cards
 * ───────────────────────────────────────────────────────────────────────────── */
const StatCard = ({ icon, label, value, sublabel, accent, to }) => (
  <Link
    to={to}
    style={{ '--accent': accent }}
    className="
      group relative flex flex-col justify-between overflow-hidden
      rounded-2xl border border-slate-800 bg-slate-900 p-6
      transition-all duration-300
      hover:-translate-y-1 hover:border-[var(--accent)]/40
      hover:shadow-[0_20px_60px_rgba(0,0,0,0.5)]
      no-underline
    "
  >
    {/* Ambient glow */}
    <div
      className="absolute -right-6 -top-6 h-28 w-28 rounded-full opacity-[0.12] blur-3xl transition-opacity duration-300 group-hover:opacity-25"
      style={{ background: accent }}
    />

    {/* Icon bubble */}
    <div
      className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-xl shadow-lg"
      style={{ background: `${accent}22`, boxShadow: `0 4px 20px ${accent}30` }}
    >
      {icon}
    </div>

    {/* Value */}
    <div className="relative">
      <p
        className="text-4xl font-black tabular-nums leading-none text-white transition-transform duration-300 group-hover:scale-105"
        style={{ textShadow: `0 0 30px ${accent}60` }}
      >
        {value ?? '—'}
      </p>
      <p className="mt-1.5 text-xs font-bold uppercase tracking-widest text-slate-500">
        {label}
      </p>
      {sublabel && (
        <p className="mt-1 text-xs text-slate-600">{sublabel}</p>
      )}
    </div>

    {/* Bottom accent bar */}
    <div
      className="absolute bottom-0 left-0 h-0.5 w-0 rounded-full transition-all duration-500 group-hover:w-full"
      style={{ background: `linear-gradient(to right, ${accent}, transparent)` }}
    />
  </Link>
);

/* ─────────────────────────────────────────────────────────────────────────────
 * ProgressBar
 * ───────────────────────────────────────────────────────────────────────────── */
const ProgressBar = ({ label, value, max, color }) => {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-semibold text-slate-300">
          {value} <span className="text-slate-600">({pct}%)</span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full ${color} transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
 * Status + Priority badges
 * ───────────────────────────────────────────────────────────────────────────── */
const StatusBadge = ({ status }) => {
  const styles = {
    'todo':        'bg-slate-500/15 text-slate-400  border-slate-500/30',
    'in-progress': 'bg-amber-500/15 text-amber-400  border-amber-500/30',
    'done':        'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };
  const labels = { todo: 'To Do', 'in-progress': 'In Progress', done: 'Done' };
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[status] || ''}`}>
      {labels[status] || status}
    </span>
  );
};

const PriorityDot = ({ priority }) => {
  const cls = { high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-emerald-500' }[priority] || 'bg-slate-500';
  return <span className={`h-2 w-2 shrink-0 rounded-full ${cls}`} />;
};

/* ─────────────────────────────────────────────────────────────────────────────
 * Dashboard page
 * ───────────────────────────────────────────────────────────────────────────── */
const Dashboard = () => {
  const { user } = useAuth();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    dashboardAPI.stats()
      .then(({ data: res }) => setData(res.data))
      .catch(() => setError('Could not load dashboard. Make sure the server is running.'))
      .finally(() => setLoading(false));
  }, []);

  /* Loading */
  if (loading) return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="relative">
        <div className="h-14 w-14 rounded-full border-4 border-slate-800" />
        <div className="absolute inset-0 h-14 w-14 animate-spin rounded-full border-4 border-transparent border-t-indigo-500" />
      </div>
    </div>
  );

  /* Error */
  if (error) return (
    <div className="page flex h-[60vh] items-center justify-center">
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
        <p className="mb-1 text-lg">⚠️</p>
        <p className="text-sm text-red-400">{error}</p>
      </div>
    </div>
  );

  const {
    totalTasks       = 0,
    completedTasks   = 0,
    inProgressTasks  = 0,
    todoTasks        = 0,
    overdueTasks     = 0,
    tasksDueThisWeek = 0,
    completionRate   = 0,
    tasksByPriority  = {},
    totalProjects    = 0,
    totalUsers,
    recentTasks      = [],
  } = data || {};

  // "Pending" = todo + in-progress
  const pendingTasks = todoTasks + inProgressTasks;

  /* Conic-gradient stops */
  const donePct = totalTasks > 0 ? Math.round((completedTasks  / totalTasks) * 100) : 0;
  const inpPct  = totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0;
  const ringStyle = {
    background: `conic-gradient(
      #22c55e 0% ${donePct}%,
      #f59e0b ${donePct}% ${donePct + inpPct}%,
      #1e293b ${donePct + inpPct}% 100%
    )`,
  };

  return (
    <div className="page">

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">
            Here's your task overview for today,{' '}
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.
          </p>
        </div>
        {user?.role === 'admin' && (
          <Link to="/tasks" className="btn-primary">+ New Task</Link>
        )}
      </div>

      {/* ── Four primary stat cards ──────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="📋"
          label="Total Tasks"
          value={totalTasks}
          sublabel="across all projects"
          accent="#6366f1"
          to="/tasks"
        />
        <StatCard
          icon="✅"
          label="Completed"
          value={completedTasks}
          sublabel={`${completionRate}% completion rate`}
          accent="#22c55e"
          to="/tasks"
        />
        <StatCard
          icon="⏳"
          label="Pending"
          value={pendingTasks}
          sublabel={`${todoTasks} to-do · ${inProgressTasks} in progress`}
          accent="#f59e0b"
          to="/tasks"
        />
        <StatCard
          icon="🔥"
          label="Overdue"
          value={overdueTasks}
          sublabel={overdueTasks > 0 ? 'needs immediate attention' : 'all tasks on schedule'}
          accent={overdueTasks > 0 ? '#ef4444' : '#22c55e'}
          to="/tasks"
        />
      </div>

      {/* ── Alerts row ──────────────────────────────────────────────────── */}
      {(overdueTasks > 0 || tasksDueThisWeek > 0) && (
        <div className="mb-6 flex flex-wrap gap-3">
          {overdueTasks > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm">
              <span className="text-lg">🔥</span>
              <div>
                <span className="font-semibold text-red-400">
                  {overdueTasks} task{overdueTasks !== 1 ? 's' : ''} overdue
                </span>
                <span className="ml-2 text-red-500/70 text-xs">— past due date and not completed</span>
              </div>
              <Link to="/tasks" className="ml-auto shrink-0 rounded-lg border border-red-500/30 px-3 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-all">
                View →
              </Link>
            </div>
          )}
          {tasksDueThisWeek > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
              <span className="text-lg">📅</span>
              <span className="font-semibold text-amber-400">
                {tasksDueThisWeek} task{tasksDueThisWeek !== 1 ? 's' : ''} due this week
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Secondary panels ────────────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* Completion ring + progress bars */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="mb-5 text-sm font-bold text-slate-300">Task Breakdown</h3>

          <div className="mb-5 flex justify-center">
            <div
              className="relative flex h-32 w-32 items-center justify-center rounded-full"
              style={ringStyle}
            >
              <div className="flex h-[88px] w-[88px] flex-col items-center justify-center rounded-full bg-slate-900">
                <span className="text-2xl font-black text-white">{completionRate}%</span>
                <span className="text-[10px] uppercase tracking-widest text-slate-500">done</span>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mb-4 flex justify-center gap-4 text-xs">
            {[
              { color: 'bg-emerald-500', label: 'Done' },
              { color: 'bg-amber-500',   label: 'In Progress' },
              { color: 'bg-slate-600',   label: 'To Do' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5 text-slate-500">
                <span className={`h-2 w-2 rounded-full ${color}`} />
                {label}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <ProgressBar label="Completed"   value={completedTasks}  max={totalTasks} color="bg-emerald-500" />
            <ProgressBar label="In Progress" value={inProgressTasks} max={totalTasks} color="bg-amber-500"  />
            <ProgressBar label="To Do"       value={todoTasks}       max={totalTasks} color="bg-slate-500"  />
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="mb-5 text-sm font-bold text-slate-300">By Priority</h3>

          <div className="mb-5 flex flex-col gap-4">
            {[
              { key: 'high',   label: 'High Priority',   color: 'bg-red-500',     dot: 'bg-red-500',     icon: '🚨' },
              { key: 'medium', label: 'Medium Priority',  color: 'bg-amber-500',   dot: 'bg-amber-500',   icon: '⚡' },
              { key: 'low',    label: 'Low Priority',     color: 'bg-emerald-500', dot: 'bg-emerald-500', icon: '📌' },
            ].map(({ key, label, color, dot, icon }) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-base w-6 text-center">{icon}</span>
                <div className="flex-1">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-semibold text-slate-300">{tasksByPriority[key] || 0}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${color} transition-all duration-700`}
                      style={{ width: totalTasks > 0 ? `${Math.round(((tasksByPriority[key] || 0) / totalTasks) * 100)}%` : '0%' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Projects + Users */}
          <div className="mt-2 grid grid-cols-2 gap-3">
            <Link to="/projects" className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-800/50 p-3 hover:border-purple-500/40 transition-all no-underline">
              <span className="text-xl">📁</span>
              <span className="mt-1 text-lg font-black text-purple-400">{totalProjects}</span>
              <span className="text-[10px] text-slate-600 uppercase tracking-wider">Projects</span>
            </Link>
            {user?.role === 'admin' && (
              <Link to="/users" className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-800/50 p-3 hover:border-indigo-500/40 transition-all no-underline">
                <span className="text-xl">👥</span>
                <span className="mt-1 text-lg font-black text-indigo-400">{totalUsers ?? '—'}</span>
                <span className="text-[10px] text-slate-600 uppercase tracking-wider">Members</span>
              </Link>
            )}
          </div>
        </div>

        {/* Status summary quick-links */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="mb-5 text-sm font-bold text-slate-300">Quick Status</h3>
          <div className="flex flex-col gap-3">
            {[
              {
                label:    'Total Tasks',
                value:    totalTasks,
                sublabel: 'all tasks',
                iconBg:   'bg-indigo-500/15',
                icon:     '📋',
                bar:      'bg-indigo-500',
              },
              {
                label:    'Completed',
                value:    completedTasks,
                sublabel: `${completionRate}% done`,
                iconBg:   'bg-emerald-500/15',
                icon:     '✅',
                bar:      'bg-emerald-500',
              },
              {
                label:    'Pending',
                value:    pendingTasks,
                sublabel: 'todo + in-progress',
                iconBg:   'bg-amber-500/15',
                icon:     '⏳',
                bar:      'bg-amber-500',
              },
              {
                label:    'Overdue',
                value:    overdueTasks,
                sublabel: overdueTasks > 0 ? 'needs attention' : 'on schedule',
                iconBg:   overdueTasks > 0 ? 'bg-red-500/15' : 'bg-emerald-500/15',
                icon:     overdueTasks > 0 ? '🔥' : '🎉',
                bar:      overdueTasks > 0 ? 'bg-red-500' : 'bg-emerald-500',
              },
            ].map(({ label, value, sublabel, iconBg, icon, bar }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/40 px-3 py-3 transition-all hover:border-slate-600"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base ${iconBg}`}>
                  {icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-500">{label}</span>
                    <span className="text-base font-black text-white">{value}</span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-700">
                    <div
                      className={`h-full rounded-full ${bar} transition-all duration-700`}
                      style={{ width: totalTasks > 0 ? `${Math.round((value / totalTasks) * 100)}%` : value > 0 ? '100%' : '0%' }}
                    />
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-600">{sublabel}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recent Tasks ────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-300">Recent Tasks</h3>
          <Link to="/tasks" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            View all →
          </Link>
        </div>

        {recentTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="mb-3 text-5xl">📭</span>
            <p className="text-sm text-slate-500">
              {user?.role === 'admin'
                ? 'No tasks yet — create your first task to get started.'
                : 'You have no assigned tasks yet.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {recentTasks.map((task) => {
              const isOverdue = task.dueDate && task.status !== 'done' && new Date() > new Date(task.dueDate);
              return (
                <div key={task._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <PriorityDot priority={task.priority} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${task.status === 'done' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                      {task.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {task.assignedTo?.name || 'Unassigned'}
                      {task.project && ` · ${task.project.title}`}
                      {isOverdue && <span className="ml-1 font-semibold text-red-500">· Overdue</span>}
                    </p>
                  </div>
                  {task.dueDate && (
                    <span className={`hidden shrink-0 text-xs sm:block ${isOverdue ? 'font-semibold text-red-400' : 'text-slate-600'}`}>
                      {isOverdue && '🔥 '}
                      {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                  <StatusBadge status={task.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
