import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/* ─── Reusable field component ─────────────────────────────────────────── */
const Field = ({ id, label, type = 'text', name, value, onChange, placeholder, autoFocus }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-sm font-medium text-slate-400">
      {label}
    </label>
    <input
      id={id}
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoFocus={autoFocus}
      required
      className="
        w-full rounded-xl border border-slate-700/60 bg-slate-900/80
        px-4 py-3 text-sm text-slate-100 placeholder-slate-600
        outline-none ring-0
        transition-all duration-200
        focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
        hover:border-slate-600
      "
    />
  </div>
);

/* ─── Login Page ────────────────────────────────────────────────────────── */
const Login = () => {
  const { login, authLoading } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || '/dashboard';

  const [form,  setForm]  = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await login(form);
    if (result.success) navigate(from, { replace: true });
    else setError(result.message);
  };

  return (
    <div className="
      min-h-screen flex items-center justify-center p-4 font-sans
      bg-slate-950
      bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.15)_0%,_transparent_65%)]
    ">
      {/* Card */}
      <div className="
        w-full max-w-md animate-[slideUp_0.45s_ease_both]
        rounded-2xl border border-slate-800
        bg-slate-900/90 backdrop-blur-xl
        shadow-[0_24px_80px_rgba(0,0,0,0.6)]
        p-8 sm:p-10
      ">

        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="
            mx-auto mb-4 flex h-14 w-14 items-center justify-center
            rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600
            text-2xl shadow-lg shadow-indigo-500/30
          ">
            ⚡
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to your TaskFlow workspace
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="
            mb-5 flex items-center gap-2.5 rounded-xl
            border border-red-500/30 bg-red-500/10
            px-4 py-3 text-sm text-red-400
            animate-[fadeIn_0.3s_ease]
          ">
            <span className="text-base">⚠️</span>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field
            id="email"
            label="Email address"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            autoFocus
          />

          {/* Password with show/hide toggle */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-slate-400">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
              className="
                w-full rounded-xl border border-slate-700/60 bg-slate-900/80
                px-4 py-3 text-sm text-slate-100 placeholder-slate-600
                outline-none ring-0
                transition-all duration-200
                focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                hover:border-slate-600
              "
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={authLoading}
            className="
              mt-2 w-full rounded-xl py-3 text-sm font-semibold text-white
              bg-gradient-to-r from-indigo-600 to-purple-600
              hover:from-indigo-500 hover:to-purple-500
              active:scale-[0.98]
              disabled:opacity-50 disabled:cursor-not-allowed
              shadow-lg shadow-indigo-500/25
              transition-all duration-200
              flex items-center justify-center gap-2
            "
          >
            {authLoading ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Signing in…
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-800" />
          <span className="text-xs text-slate-600">OR</span>
          <div className="h-px flex-1 bg-slate-800" />
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-slate-500">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Create one free
          </Link>
        </p>

        {/* JWT notice */}
        <p className="mt-4 text-center text-xs text-slate-700">
          🔒 Secured with JWT · token stored in localStorage
        </p>
      </div>
    </div>
  );
};

export default Login;
