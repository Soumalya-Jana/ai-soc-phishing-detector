import React, { useState, useEffect } from 'react';
import { BarChart3, ShieldAlert, Plus, RefreshCw, Terminal, Eye } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import StatsCards from './StatsCards';

const COLORS = ['#10b981', '#f59e0b', '#ef4444']; // Safe, Suspicious, Phishing/Scams

function Dashboard({ token, setCurrentView }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://127.0.0.1:8000/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch security operations stats.');
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <RefreshCw className="animate-spin text-cyber-blue" size={32} />
        <p className="text-sm font-mono text-gray-500">POLLING SOC METRICS...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-cyber-threat font-mono glass border border-cyber-border rounded-xl">
        <ShieldAlert className="mx-auto mb-3" size={36} />
        <p className="text-sm font-bold">METRICS ACQUISITION FAILED: {error}</p>
        <button
          onClick={fetchStats}
          className="mt-4 px-4 py-2 border border-cyber-threat/30 rounded bg-cyber-threat/10 text-xs font-bold font-orbitron"
        >
          RETRY LINK
        </button>
      </div>
    );
  }

  // Handle case with no scans yet
  const hasData = stats && stats.total_scans > 0;

  return (
    <div className="space-y-8">
      {/* Welcome & Sync controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-orbitron font-extrabold text-2xl tracking-wider text-slate-100 flex items-center gap-2">
            <BarChart3 className="text-cyber-blue" />
            SECURITY OPERATIONS CENTER (SOC)
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1">
            // TELEMETRY MONITOR FOR REAL-TIME PHISHING & SOCIAL ENGINEERING MITIGATION
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setCurrentView('SCANNER')}
            className="flex items-center gap-1.5 bg-cyber-blue hover:bg-sky-500 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold font-orbitron shadow-[0_0_15px_rgba(56,189,248,0.2)] transition-all"
          >
            <Plus size={14} />
            LAUNCH INVESTIGATION
          </button>
          
          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 border border-cyber-border bg-slate-950/80 hover:bg-slate-900 px-4 py-2 rounded-lg text-xs font-semibold font-orbitron transition-all"
          >
            <RefreshCw size={14} />
            SYNCHRONIZE
          </button>
        </div>
      </div>

      {/* Numerical Stats Widgets */}
      {stats && <StatsCards stats={stats} />}

      {/* Analytics Charts Grid */}
      {hasData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Trend Area Chart (Cols 1 & 2) */}
          <div className="lg:col-span-2 glass border border-cyber-border rounded-xl p-5 shadow-lg">
            <h4 className="font-orbitron font-bold text-xs text-cyber-blue border-b border-cyber-border pb-2 mb-4">
              THREAT INTENSITY TRENDS (PAST 7 DAYS)
            </h4>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.trends}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorThreats" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="date" stroke="#64748b" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                  <YAxis stroke="#64748b" style={{ fontSize: '10px', fontFamily: 'monospace' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#1f2937', color: '#e2e8f0', fontFamily: 'monospace', fontSize: '11px' }}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: '10px', fontFamily: 'Orbitron', fontWeight: 'bold' }} 
                  />
                  <Area type="monotone" dataKey="scans" name="TOTAL SCANS" stroke="#38bdf8" fillOpacity={1} fill="url(#colorScans)" strokeWidth={2} />
                  <Area type="monotone" dataKey="threats" name="THREATS BLOCKED" stroke="#ef4444" fillOpacity={1} fill="url(#colorThreats)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Risk Pie Chart (Col 3) */}
          <div className="lg:col-span-1 glass border border-cyber-border rounded-xl p-5 shadow-lg flex flex-col">
            <h4 className="font-orbitron font-bold text-xs text-cyber-blue border-b border-cyber-border pb-2 mb-4">
              SEVERITY RISK DISTRIBUTION
            </h4>
            <div className="flex-1 h-56 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.risk_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.risk_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#1f2937', color: '#e2e8f0', fontFamily: 'monospace', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Pie Chart Legend */}
            <div className="grid grid-cols-3 gap-2 border-t border-cyber-border/40 pt-4 font-mono text-[10px] text-center">
              <div>
                <span className="inline-block w-2.5 h-2.5 bg-cyber-safe rounded-full mr-1.5 align-middle"></span>
                <span className="text-gray-400">Safe: {stats.safe_scans}</span>
              </div>
              <div>
                <span className="inline-block w-2.5 h-2.5 bg-cyber-warning rounded-full mr-1.5 align-middle"></span>
                <span className="text-gray-400">Warn: {stats.suspicious_detected}</span>
              </div>
              <div>
                <span className="inline-block w-2.5 h-2.5 bg-cyber-threat rounded-full mr-1.5 align-middle"></span>
                <span className="text-gray-400">Threat: {stats.threats_detected}</span>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="glass border border-cyber-border rounded-xl p-12 text-center text-gray-500 font-mono shadow-lg">
          <Terminal className="mx-auto mb-3 text-gray-700 animate-pulse" size={36} />
          <p className="text-sm font-bold">NO SCAN LOGS FOUND FOR THE ACTIVE NODE</p>
          <p className="text-[10px] text-gray-600 mt-1 mb-4">// Run your first scan to initiate charting telemetry.</p>
          <button
            onClick={() => setCurrentView('SCANNER')}
            className="bg-cyber-blue hover:bg-sky-500 text-slate-950 font-orbitron font-extrabold text-xs tracking-widest px-6 py-2.5 rounded-lg transition-all"
          >
            EXECUTE FIRST INVESTIGATION
          </button>
        </div>
      )}

      {/* Recent Scans Table */}
      {stats && stats.recent_activity.length > 0 && (
        <div className="glass border border-cyber-border rounded-xl p-5 shadow-lg">
          <div className="flex justify-between items-center border-b border-cyber-border pb-3 mb-4">
            <h4 className="font-orbitron font-bold text-xs text-cyber-blue">
              RECENT THREAT MONITOR LOGS
            </h4>
            <button
              onClick={() => setCurrentView('HISTORY')}
              className="text-[10px] font-bold font-orbitron text-cyber-blue hover:underline flex items-center gap-1"
            >
              <Eye size={12} />
              EXPAND COMPLETE LOG DATABASE
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-cyber-border/40 text-[9px] font-bold font-orbitron text-gray-500 pb-2">
                  <th className="py-2 w-16">TYPE</th>
                  <th className="py-2">TARGET SPECIMEN</th>
                  <th className="py-2 w-24 text-center">RISK INDEX</th>
                  <th className="py-2 w-24 text-center">STATUS</th>
                  <th className="py-2 w-32 text-center">DATETIME LOGGED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/20">
                {stats.recent_activity.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/20">
                    <td className="py-3 font-bold text-gray-400 font-orbitron text-[10px]">{item.type}</td>
                    <td className="py-3 text-gray-300 truncate max-w-sm" title={item.target}>
                      {item.target}
                    </td>
                    <td className="py-3 text-center">
                      <span className={`font-orbitron font-extrabold ${item.score >= 75 ? 'text-cyber-threat' : item.score >= 40 ? 'text-cyber-warning' : 'text-cyber-safe'}`}>
                        {item.score}%
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                        item.result === 'PHISHING' || item.result === 'SCAM'
                          ? 'bg-red-950/20 border-red-500/20 text-red-400'
                          : item.result === 'SUSPICIOUS'
                          ? 'bg-yellow-950/20 border-yellow-500/20 text-yellow-400'
                          : 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400'
                      }`}>
                        {item.result}
                      </span>
                    </td>
                    <td className="py-3 text-center text-gray-500 text-[10px]">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
