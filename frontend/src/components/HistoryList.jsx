import React, { useState, useEffect } from 'react';
import { Database, Link2, MessageSquare, QrCode, Search, ShieldAlert, ShieldCheck, ShieldAlert as WarningIcon, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

function HistoryList({ token }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL', 'URL', 'MESSAGE', 'QR'
  const [filterResult, setFilterResult] = useState('ALL'); // 'ALL', 'SAFE', 'SUSPICIOUS', 'PHISHING', 'SCAM'
  const [expandedId, setExpandedId] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://127.0.0.1:8000/history', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to synchronize logs from threat database.');
      }

      const data = await response.json();
      setHistory(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [token]);

  const toggleExpand = (id) => {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'URL':
        return <Link2 size={16} className="text-blue-400" />;
      case 'MESSAGE':
        return <MessageSquare size={16} className="text-purple-400" />;
      case 'QR':
        return <QrCode size={16} className="text-yellow-400" />;
      default:
        return <Database size={16} className="text-gray-400" />;
    }
  };

  const getResultBadge = (result) => {
    switch (result) {
      case 'PHISHING':
      case 'SCAM':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-bold font-orbitron tracking-wider">
            <WarningIcon size={12} />
            CRITICAL
          </span>
        );
      case 'SUSPICIOUS':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-yellow-950/50 border border-yellow-500/30 text-yellow-400 text-xs font-bold font-orbitron tracking-wider">
            <WarningIcon size={12} />
            WARNING
          </span>
        );
      case 'SAFE':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-orbitron tracking-wider">
            <ShieldCheck size={12} />
            SECURE
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-400 text-xs font-bold">
            UNRATED
          </span>
        );
    }
  };

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-cyber-threat';
    if (score >= 40) return 'text-cyber-warning';
    return 'text-cyber-safe';
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // Filter & Search Logic
  const filteredHistory = history.filter((item) => {
    const matchesSearch =
      item.target.toLowerCase().includes(search.toLowerCase()) ||
      item.result.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'ALL' || item.type === filterType;
    
    // Normalize result matches
    let matchesResult = true;
    if (filterResult !== 'ALL') {
      if (filterResult === 'PHISHING' || filterResult === 'SCAM') {
        matchesResult = item.result === 'PHISHING' || item.result === 'SCAM';
      } else {
        matchesResult = item.result === filterResult;
      }
    }

    return matchesSearch && matchesType && matchesResult;
  });

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-orbitron font-extrabold text-2xl tracking-wider text-slate-100 flex items-center gap-2">
            <Database className="text-cyber-blue" />
            THREAT LOG SYSTEM
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-1">
            // HISTORICAL AUDIT LOGS FOR THE CURRENT OPERATIONAL NODE
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="flex items-center gap-2 border border-cyber-border bg-slate-950/80 hover:bg-slate-900 px-4 py-2 rounded-lg text-xs font-semibold font-orbitron transition-all"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          SYNCHRONIZE
        </button>
      </div>

      {/* Filter and Search Panel */}
      <div className="glass border border-cyber-border rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3.5 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search target URLs/messages..."
            className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none text-gray-300 placeholder-gray-600 transition-all font-mono"
          />
        </div>

        {/* Filter Type */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold font-orbitron tracking-wider text-gray-500 min-w-16">
            SCAN TYPE:
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="flex-1 bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 rounded-lg px-3 py-2.5 text-xs font-bold font-orbitron text-gray-300 outline-none cursor-pointer"
          >
            <option value="ALL">ALL TYPES</option>
            <option value="URL">WEB URL</option>
            <option value="MESSAGE">SMS/MSG TEXT</option>
            <option value="QR">QR CODES</option>
          </select>
        </div>

        {/* Filter Result */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold font-orbitron tracking-wider text-gray-500 min-w-20">
            SEVERITY:
          </label>
          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="flex-1 bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 rounded-lg px-3 py-2.5 text-xs font-bold font-orbitron text-gray-300 outline-none cursor-pointer"
          >
            <option value="ALL">ALL RISK LEVELS</option>
            <option value="SAFE">SECURE / SAFE</option>
            <option value="SUSPICIOUS">WARNING / SUSPICIOUS</option>
            <option value="PHISHING">CRITICAL (PHISHING/SCAM)</option>
          </select>
        </div>
      </div>

      {/* Main Datatable */}
      <div className="glass border border-cyber-border rounded-xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <RefreshCw className="animate-spin text-cyber-blue" size={32} />
            <p className="text-sm font-mono text-gray-500">SYNCHRONIZING SEC_LOGS...</p>
          </div>
        ) : error ? (
          <div className="py-12 px-6 text-center text-cyber-threat font-mono">
            <ShieldAlert className="mx-auto mb-3" size={36} />
            <p className="text-sm font-bold">DATABASE CONNECT ERROR: {error}</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-20 text-center text-gray-600 font-mono">
            <Database className="mx-auto mb-3" size={36} />
            <p className="text-sm font-bold">NO SEC_LOG ENTRIES MATCHED SELECTED FILTERS</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-cyber-border text-[10px] font-bold font-orbitron tracking-wider text-gray-500">
                  <th className="px-6 py-4 w-12 text-center">TYPE</th>
                  <th className="px-6 py-4">TARGET SPECIMEN</th>
                  <th className="px-6 py-4 w-28 text-center">RISK INDEX</th>
                  <th className="px-6 py-4 w-36 text-center">STATUS</th>
                  <th className="px-6 py-4 w-40 text-center">DATETIME LOGGED</th>
                  <th className="px-6 py-4 w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border bg-slate-950/20">
                {filteredHistory.map((item) => (
                  <React.Fragment key={item.id}>
                    <tr
                      onClick={() => toggleExpand(item.id)}
                      className={`hover:bg-slate-900/40 cursor-pointer transition-colors ${
                        expandedId === item.id ? 'bg-slate-900/20' : ''
                      }`}
                    >
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center p-2 rounded bg-slate-950 border border-cyber-border w-9 mx-auto">
                          {getTypeIcon(item.type)}
                        </div>
                      </td>
                      <td className="px-6 py-4 max-w-md">
                        <div className="text-sm font-semibold text-gray-200 truncate font-mono">
                          {item.target}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`font-orbitron font-extrabold text-base ${getScoreColor(item.score)}`}>
                          {item.score}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center">{getResultBadge(item.result)}</div>
                      </td>
                      <td className="px-6 py-4 text-center font-mono text-[11px] text-gray-500">
                        {formatDate(item.created_at)}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-500">
                        {expandedId === item.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </td>
                    </tr>

                    {/* Accordion Detail Drawer */}
                    {expandedId === item.id && (
                      <tr className="bg-slate-950/60 border-t-0">
                        <td colSpan={6} className="px-8 py-5 border-b border-cyber-border">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs font-mono">
                            
                            {/* Lexical indicators / Reasons */}
                            <div className="space-y-4">
                              <h4 className="font-orbitron text-xs font-bold text-cyber-blue border-b border-cyber-border pb-1">
                                DETECTION MARKERS & INDICATORS
                              </h4>
                              {item.details.reasons && item.details.reasons.length > 0 ? (
                                <ul className="space-y-2">
                                  {item.details.reasons.map((reason, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-gray-400">
                                      <span className="text-cyber-threat mt-0.5">▪</span>
                                      <span>{reason}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-gray-600">// No structural or keyword warnings detected.</p>
                              )}
                            </div>

                            {/* Threat API Analysis */}
                            <div className="space-y-4">
                              <h4 className="font-orbitron text-xs font-bold text-cyber-blue border-b border-cyber-border pb-1">
                                ADVANCED ANALYTICAL ATTRIBUTES
                              </h4>
                              <div className="space-y-2.5 text-gray-400">
                                <div className="flex justify-between">
                                  <span className="text-gray-500">Inference Core:</span>
                                  <span className="text-gray-300 font-bold">
                                    RandomForest (ML Score: {item.details.ml_score || item.score}%)
                                  </span>
                                </div>

                                {item.type === 'URL' || item.type === 'QR' ? (
                                  <>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">TLS Encryption (HTTPS):</span>
                                      <span className={item.details.is_https ? 'text-cyber-safe' : 'text-cyber-threat'}>
                                        {item.details.is_https ? 'ACTIVE (SECURE)' : 'INACTIVE (UNENCRYPTED)'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">VirusTotal Detection:</span>
                                      <span>
                                        {item.details.virustotal?.scanned 
                                          ? `FLAGGED (${item.details.virustotal.positives}/${item.details.virustotal.total})`
                                          : 'NOT RATED / CLEAN'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-gray-500">Google Safe Browsing:</span>
                                      <span className={item.details.safebrowsing?.flagged ? 'text-cyber-threat' : 'text-gray-300'}>
                                        {item.details.safebrowsing?.flagged 
                                          ? `DANGEROUS (${item.details.safebrowsing.threat_type})` 
                                          : 'REPUTATION SAFE'}
                                      </span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="flex justify-between">
                                    <span className="text-gray-500">Urgency Heuristics:</span>
                                    <span>
                                      {item.details.flag_count > 0 
                                        ? `FLAGGED (${item.details.flag_count} violations)` 
                                        : 'CLEAN'}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryList;
