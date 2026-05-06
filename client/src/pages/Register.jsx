import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/* ─── Password strength meter ───────────────────────────────────────────── */
const getStrength = (pw) => {
  if (!pw) return { score: 0, label: '', color: '' };
  let score = 0;
  if (pw.length >= 8)              score++;
  if (/[A-Z]/.test(pw))           score++;
  if (/[0-9]/.test(pw))           score++;
  if (/[^A-Za-z0-9]/.test(pw))   score++;
  const map = [
    { label: '',          color: 'bg-slate-700' },
    { label: 'Weak',      color: 'bg-red-500'   },
    { label: 'Fair',      color: 'bg-amber-500'  },
    { label: 'Good',      color: 'bg-blue-500'   },
    { label: 'Strong',    color: 'bg-emerald-500' },
  ];
  return { score, ...map[score] };
};

/* ─── Field ─────────────────────────────────────────────────────────────── */
const Field = ({ id, label, type, name, value, onChange, placeholder, autoFocus, hint }) => (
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
        outline-none transition-all duration-200
        focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
        hover:border-slate-600
      "
    />
    {hint && <p className="text-xs text-slate-600">{hint}</p>}
  </div>
);

/* ─── Register Page ─────────────────────────────────────────────────────── */
const Register = () => {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
  });
  const [error,  setError]  = useState('');
  const [showPw, setShowPw] = useState(false);

  const strength = getStrength(form.password);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6)
      return setError('Password must be at least 6 characters');
    if (form.password !== form.confirmPassword)
      return setError('Passwords do not match');

    /* API call via AuthContext → Axios POST /api/auth/register
       On success: JWT + user stored in localStorage by persist()  */
    const { confirmPassword, ...payload } = form;
    const result = await register(payload);
    if (result.success) navigate('/dashboard');
    else setError(result.message);
  };

  return (
    <div className="
      min-h-screen flex items-center justify-center p-4 font-sans
      bg-slate-950
      bg-[radial-gradient(ellipse_at_top_right,_rgba(168,85,247,0.12)_0%,_transparent_60%),radial-gradient(ellipse_at_bottom_left,_rgba(99,102,241,0.1)_0%,_transparent_60%)]
    ">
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
            rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600
            text-2xl shadow-lg shadow-purple-500/30
          ">
            ✨
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Join your team on TaskFlow — free forever
          </p>
        </div>

        {/* Error */}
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

          {/* Name */}
          <Field
            id="name"
            label="Full Name"
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Jane Doe"
            autoFocus
          />

          {/* Email */}
          <Field
            id="reg-email"
            label="Email address"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
          />

          {/* Password + strength meter */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reg-password" className="text-sm font-medium text-slate-400">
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
              id="reg-password"
              type={showPw ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              required
              className="
                w-full rounded-xl border border-slate-700/60 bg-slate-900/80
                px-4 py-3 text-sm text-slate-100 placeholder-slate-600
                outline-none transition-all duration-200
                focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                hover:border-slate-600
              "
            />

            {/* Strength bar */}
            {form.password && (
              <div className="mt-1.5 flex flex-col gap-1 animate-[fadeIn_0.2s_ease]">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        i <= strength.score ? strength.color : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                {strength.label && (
                  <p className="text-xs text-slate-500">
                    Strength:{' '}
                    <span className={`font-semibold ${
                      strength.score === 1 ? 'text-red-400'
                      : strength.score === 2 ? 'text-amber-400'
                      : strength.score === 3 ? 'text-blue-400'
                      : 'text-emerald-400'
                    }`}>
                      {strength.label}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirmPassword" className="text-sm font-medium text-slate-400">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type={showPw ? 'text' : 'password'}
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
              className={`
                w-full rounded-xl border bg-slate-900/80
                px-4 py-3 text-sm text-slate-100 placeholder-slate-600
                outline-none transition-all duration-200
                focus:ring-2 focus:ring-indigo-500/20
                ${
                  form.confirmPassword && form.password !== form.confirmPassword
                    ? 'border-red-500/60 focus:border-red-500'
                    : form.confirmPassword && form.password === form.confirmPassword
                    ? 'border-emerald-500/60 focus:border-emerald-500'
                    : 'border-slate-700/60 hover:border-slate-600 focus:border-indigo-500'
                }
              `}
            />
            {form.confirmPassword && form.password === form.confirmPassword && (
              <p className="text-xs text-emerald-400 animate-[fadeIn_0.2s_ease]">✓ Passwords match</p>
            )}
          </div>

          {/* Role notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-800/40 p-3">
            <span className="mt-0.5 text-base">🔐</span>
            <p className="text-xs text-slate-500 leading-relaxed">
              All new accounts start as <span className="font-semibold text-slate-400">Member</span>.
              An admin can promote you to Admin from the user management panel.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="
              w-full rounded-xl py-3 text-sm font-semibold text-white
              bg-gradient-to-r from-purple-600 to-indigo-600
              hover:from-purple-500 hover:to-indigo-500
              active:scale-[0.98]
              disabled:opacity-50 disabled:cursor-not-allowed
              shadow-lg shadow-purple-500/25
              transition-all duration-200
              flex items-center justify-center gap-2
            "
          >
            {loading ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Creating account…
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-slate-700">
          🔒 Password hashed with bcrypt · JWT issued on success
        </p>
      </div>
    </div>
  );
};

export default Register;
