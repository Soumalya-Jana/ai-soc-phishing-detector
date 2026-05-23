import React, { useState } from 'react';
import { ShieldCheck, Terminal } from 'lucide-react';

function Signup({ toggleAuth }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username || !email || !password) {
      setError('All parameters are required to build a security node.');
      return;
    }

    if (password.length < 6) {
      setError('Authorization keys must contain at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Confirmation password mismatch.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to register security node.');
      }

      setSuccess('Node credentials registered successfully! Re-routing to auth.');
      setTimeout(() => {
        toggleAuth();
      }, 2000);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Server connection terminated.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-950/20 via-transparent to-transparent pointer-events-none"></div>

      <div className="w-full max-w-md glass glow-safe rounded-2xl p-8 border border-cyber-border/80 relative z-10">
        
        {/* Head */}
        <div className="flex flex-col items-center mb-6">
          <div className="h-16 w-16 rounded-2xl bg-cyber-safe/10 border border-cyber-safe/40 flex items-center justify-center text-cyber-safe mb-4 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <ShieldCheck size={36} className="animate-pulse" />
          </div>
          <h2 className="font-orbitron font-extrabold text-2xl tracking-widest text-slate-100">
            PROVISION NODE
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1 tracking-wider">
            REGISTER NEW OPERATOR ACCOUNT
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 p-4 rounded-lg bg-cyber-threat/10 border border-cyber-threat/30 flex gap-3 text-sm text-red-300">
            <Terminal size={18} className="flex-shrink-0 mt-0.5 text-cyber-threat" />
            <p className="font-mono text-xs">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 rounded-lg bg-cyber-safe/10 border border-cyber-safe/30 flex gap-3 text-sm text-emerald-300">
            <Terminal size={18} className="flex-shrink-0 mt-0.5 text-cyber-safe" />
            <p className="font-mono text-xs">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-1.5">
              OPERATOR ID (USERNAME)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. analyst_charlie"
              className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-safe/60 focus:ring-1 focus:ring-cyber-safe/25 rounded-lg px-4 py-2.5 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-1.5">
              SECURE NET EMAIL
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@company.com"
              className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-safe/60 focus:ring-1 focus:ring-cyber-safe/25 rounded-lg px-4 py-2.5 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-1.5">
              AUTHORIZATION KEYS (PASSWORD)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-safe/60 focus:ring-1 focus:ring-cyber-safe/25 rounded-lg px-4 py-2.5 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-1.5">
              CONFIRM AUTHORIZATION KEYS
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter security keys"
              className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-safe/60 focus:ring-1 focus:ring-cyber-safe/25 rounded-lg px-4 py-2.5 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold font-orbitron tracking-widest py-3 rounded-lg text-sm shadow-[0_0_20px_rgba(16,185,129,0.2)] disabled:opacity-50 transition-all"
          >
            {loading ? 'REGISTRATION PROGRESSING...' : 'REGISTER NODE'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <p className="text-xs text-gray-500">
            Already registered?{' '}
            <button
              onClick={toggleAuth}
              className="text-cyber-safe hover:underline font-semibold font-orbitron text-[11px] tracking-wider ml-1"
            >
              OPERATOR SIGN IN
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
