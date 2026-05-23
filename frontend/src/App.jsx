import React, { useState, useEffect } from 'react';
import { ShieldAlert, BarChart3, Database, ShieldAlert as ScanIcon, LogOut, Terminal, User as UserIcon } from 'lucide-react';
import Dashboard from './components/Dashboard';
import ScanCenter from './components/ScanCenter';
import HistoryList from './components/HistoryList';
import Login from './components/Login';
import Signup from './components/Signup';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(localStorage.getItem('username') || '');
  const [currentView, setCurrentView] = useState('DASHBOARD'); // 'DASHBOARD', 'SCANNER', 'HISTORY'
  const [authView, setAuthView] = useState('LOGIN'); // 'LOGIN', 'SIGNUP'

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('username', user);
    } else {
      localStorage.removeItem('username');
    }
  }, [user]);

  const handleLogout = () => {
    setToken('');
    setUser('');
    setCurrentView('DASHBOARD');
    setAuthView('LOGIN');
  };

  // Auth pages wrapper
  if (!token) {
    return authView === 'LOGIN' ? (
      <Login setToken={setToken} setUser={setUser} toggleAuth={() => setAuthView('SIGNUP')} />
    ) : (
      <Signup toggleAuth={() => setAuthView('LOGIN')} />
    );
  }

  return (
    <div className="flex min-h-screen bg-cyber-bg text-gray-200">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-950 border-r border-cyber-border flex flex-col justify-between">
        <div>
          {/* Sidebar Logo */}
          <div className="h-16 border-b border-cyber-border flex items-center gap-3 px-6">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-safe opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyber-safe"></span>
            </div>
            <h1 className="font-orbitron font-extrabold text-lg tracking-wider text-slate-100">
              CYBER<span className="text-cyber-threat">SEC</span> <span className="text-xs font-normal text-cyber-blue font-mono">SOC</span>
            </h1>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-2">
            <button
              onClick={() => setCurrentView('DASHBOARD')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                currentView === 'DASHBOARD'
                  ? 'bg-cyber-blue/15 text-cyber-blue border-l-4 border-cyber-blue'
                  : 'text-gray-400 hover:bg-slate-900 hover:text-gray-200'
              }`}
            >
              <BarChart3 size={18} />
              SOC Analytics
            </button>
            
            <button
              onClick={() => setCurrentView('SCANNER')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                currentView === 'SCANNER'
                  ? 'bg-cyber-blue/15 text-cyber-blue border-l-4 border-cyber-blue'
                  : 'text-gray-400 hover:bg-slate-900 hover:text-gray-200'
              }`}
            >
              <ScanIcon size={18} />
              Investigation Hub
            </button>
            
            <button
              onClick={() => setCurrentView('HISTORY')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                currentView === 'HISTORY'
                  ? 'bg-cyber-blue/15 text-cyber-blue border-l-4 border-cyber-blue'
                  : 'text-gray-400 hover:bg-slate-900 hover:text-gray-200'
              }`}
            >
              <Database size={18} />
              Threat Database
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-cyber-border space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 rounded-full bg-slate-900 border border-cyber-border text-cyber-blue">
              <UserIcon size={16} />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs text-gray-500 font-mono">OPERATOR</p>
              <p className="text-sm font-bold text-gray-200 truncate">{user}</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-cyber-threat/30 text-cyber-threat hover:bg-cyber-threat/10 hover:text-red-300 rounded-lg text-xs font-bold font-orbitron transition-all"
          >
            <LogOut size={14} />
            TERMINATE SESSION
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Header Navbar */}
        <header className="h-16 border-b border-cyber-border flex items-center justify-between px-8 bg-slate-950/40 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Terminal size={16} className="text-cyber-blue animate-pulse" />
            <span className="font-mono text-xs text-gray-400 tracking-wider">
              CORE_SHELL_CONNECTED // ENV: DEVELOPMENT // SQLITE_DB: ACTIVE
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-cyber-border px-3 py-1 rounded bg-slate-950/80">
              <span className="h-2 w-2 rounded-full bg-cyber-safe animate-pulse"></span>
              <span className="text-[10px] font-mono text-cyber-safe uppercase">AI AGENT MODULE: ON</span>
            </div>
          </div>
        </header>

        {/* Dynamic Inner View */}
        <main className="flex-1 p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {currentView === 'DASHBOARD' && <Dashboard token={token} setCurrentView={setCurrentView} />}
          {currentView === 'SCANNER' && <ScanCenter token={token} />}
          {currentView === 'HISTORY' && <HistoryList token={token} />}
        </main>
      </div>
    </div>
  );
}

export default App;
