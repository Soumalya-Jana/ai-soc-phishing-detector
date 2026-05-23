import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert, Terminal } from 'lucide-react';

function Login({ setToken, setUser, toggleAuth }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('Operator username and authorization password required.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Authentication handshake failed.');
      }

      setToken(data.access_token);
      setUser(data.username);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Server connection terminated.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Matrix/Hex Decorators */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-950/20 via-transparent to-transparent pointer-events-none"></div>
      
      {/* Core Glassmorphic Form Card */}
      <div className="w-full max-w-md glass glow-blue rounded-2xl p-8 border border-cyber-border/80 relative z-10">
        
        {/* Glowing Head */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-cyber-blue/10 border border-cyber-blue/40 flex items-center justify-center text-cyber-blue mb-4 shadow-[0_0_15px_rgba(56,189,248,0.2)]">
            <ShieldAlert size={36} className="animate-pulse" />
          </div>
          <h2 className="font-orbitron font-extrabold text-2xl tracking-widest text-slate-100">
            CYBER<span className="text-cyber-threat">SEC</span> AI
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1 tracking-wider">
            OPERATION CONTROL LOGIN
          </p>
        </div>

        {/* Console Error Alerts */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-cyber-threat/10 border border-cyber-threat/30 flex gap-3 text-sm text-red-300">
            <Terminal size={18} className="flex-shrink-0 mt-0.5 text-cyber-threat" />
            <p className="font-mono text-xs">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-2">
              OPERATOR ID (USERNAME)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. secops_analyst"
              className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 focus:ring-1 focus:ring-cyber-blue/20 rounded-lg px-4 py-3 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold font-orbitron tracking-wider text-gray-400 mb-2">
              AUTHORIZATION KEYS (PASSWORD)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 focus:ring-1 focus:ring-cyber-blue/20 rounded-lg px-4 py-3 text-sm outline-none text-gray-200 placeholder-gray-600 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-gray-500 hover:text-gray-300 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold font-orbitron tracking-widest py-3 rounded-lg text-sm shadow-[0_0_20px_rgba(37,99,235,0.2)] disabled:opacity-50 transition-all"
          >
            {loading ? 'INITIATING HANDSHAKE...' : 'ESTABLISH LINK'}
          </button>
        </form>

        {/* Flip Auth Links */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Unregistered node?{' '}
            <button
              onClick={toggleAuth}
              className="text-cyber-blue hover:underline font-semibold font-orbitron text-[11px] tracking-wider ml-1"
            >
              PROVISION NEW KEY (SIGNUP)
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
