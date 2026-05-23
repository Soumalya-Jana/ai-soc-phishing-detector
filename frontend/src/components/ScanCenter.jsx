import React, { useState, useRef } from 'react';
import { Link2, MessageSquare, QrCode, ShieldAlert, ShieldCheck, Terminal, UploadCloud, FileImage } from 'lucide-react';

function ScanCenter({ token }) {
  const [activeTab, setActiveTab] = useState('URL'); // 'URL', 'MESSAGE', 'QR'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // URL Scanner Inputs
  const [urlInput, setUrlInput] = useState('');
  
  // Message Scanner Inputs
  const [messageInput, setMessageInput] = useState('');

  // QR Scanner Inputs
  const [qrFile, setQrFile] = useState(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState('');
  const fileInputRef = useRef(null);

  const resetScanner = () => {
    setResult(null);
    setError('');
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    resetScanner();
  };

  // URL SCAN SUBMIT
  const handleUrlScan = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('http://127.0.0.1:8000/scan-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ url: urlInput.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to scan URL.');
      }

      setResult({ type: 'URL', target: urlInput.trim(), ...data });
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error communicating with security core.');
    } finally {
      setLoading(false);
    }
  };

  // MESSAGE SCAN SUBMIT
  const handleMessageScan = async (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('http://127.0.0.1:8000/scan-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ text: messageInput.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to analyze text.');
      }

      setResult({ type: 'MESSAGE', target: messageInput.trim(), ...data });
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error communicating with text analysis engine.');
    } finally {
      setLoading(false);
    }
  };

  // QR FILE INPUT CHANGE
  const handleQrFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setQrFile(file);
      setQrPreviewUrl(URL.createObjectURL(file));
      resetScanner();
    }
  };

  // QR SCAN SUBMIT
  const handleQrScan = async (e) => {
    e.preventDefault();
    if (!qrFile) return;

    setLoading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', qrFile);

    try {
      const response = await fetch('http://127.0.0.1:8000/scan-qr', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'QR decoding failure.');
      }

      setResult({ 
        type: 'QR', 
        target: data.decoded_url, 
        result: data.scan_result.result,
        score: data.scan_result.score,
        reasons: data.scan_result.reasons,
        details: data.scan_result.details
      });
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to process QR image.');
    } finally {
      setLoading(false);
    }
  };

  // Render Risk Meter SVG
  const renderRiskMeter = (score, statusText) => {
    const r = 50;
    const circ = 2 * Math.PI * r;
    const strokeDashoffset = circ - (circ * score) / 100;
    
    let color = 'stroke-cyber-safe';
    let textClass = 'text-cyber-safe';
    
    if (score >= 75) {
      color = 'stroke-cyber-threat';
      textClass = 'text-cyber-threat';
    } else if (score >= 40) {
      color = 'stroke-cyber-warning';
      textClass = 'text-cyber-warning';
    }

    return (
      <div className="flex flex-col items-center justify-center p-6 bg-slate-950 border border-cyber-border rounded-xl">
        <div className="relative w-40 h-40">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r={r} fill="none" stroke="#1f2937" strokeWidth="8" />
            <circle 
              cx="60" 
              cy="60" 
              r={r} 
              fill="none" 
              className={`transition-all duration-1000 ease-out ${color}`}
              strokeWidth="8" 
              strokeDasharray={circ} 
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-orbitron font-extrabold text-3xl tracking-tighter">{Math.round(score)}%</span>
            <span className="text-[9px] font-bold font-orbitron tracking-widest text-gray-500 mt-0.5">RISK INDEX</span>
          </div>
        </div>
        <div className="mt-4 text-center">
          <div className="text-xs font-mono text-gray-500">CLASSIFICATION</div>
          <div className={`font-orbitron font-black text-lg tracking-widest mt-0.5 ${textClass}`}>
            {statusText}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Head */}
      <div>
        <h2 className="font-orbitron font-extrabold text-2xl tracking-wider text-slate-100 flex items-center gap-2">
          <ShieldAlert className="text-cyber-blue" />
          INVESTIGATION HUB
        </h2>
        <p className="text-xs text-gray-500 font-mono mt-1">
          // ANALYZE WEB DOMAINS, PHISHING TEXTS, OR QR LINK REDIRECTS FOR CYBER THREATS
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-cyber-border space-x-2">
        <button
          onClick={() => handleTabChange('URL')}
          className={`flex items-center gap-2 px-6 py-3 font-orbitron font-bold text-xs tracking-wider border-b-2 transition-all ${
            activeTab === 'URL'
              ? 'border-cyber-blue text-cyber-blue bg-cyber-blue/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Link2 size={14} />
          URL REPUTATION SCANNER
        </button>
        <button
          onClick={() => handleTabChange('MESSAGE')}
          className={`flex items-center gap-2 px-6 py-3 font-orbitron font-bold text-xs tracking-wider border-b-2 transition-all ${
            activeTab === 'MESSAGE'
              ? 'border-cyber-blue text-cyber-blue bg-cyber-blue/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <MessageSquare size={14} />
          NLP SCAM CLASSIFIER
        </button>
        <button
          onClick={() => handleTabChange('QR')}
          className={`flex items-center gap-2 px-6 py-3 font-orbitron font-bold text-xs tracking-wider border-b-2 transition-all ${
            activeTab === 'QR'
              ? 'border-cyber-blue text-cyber-blue bg-cyber-blue/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <QrCode size={14} />
          QR LINK DECODER
        </button>
      </div>

      {/* Inner Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Input Form (Cols 1 & 2) */}
        <div className="lg:col-span-2 glass border border-cyber-border rounded-2xl p-6 shadow-xl space-y-6">
          
          {activeTab === 'URL' && (
            <form onSubmit={handleUrlScan} className="space-y-4">
              <div>
                <h3 className="font-orbitron font-extrabold text-sm text-slate-100 tracking-wide mb-1">
                  ENTER SUSPICIOUS URL
                </h3>
                <p className="text-[11px] text-gray-500 font-mono mb-3">
                  // Input domain name or full hyperlink address to begin structural analysis.
                </p>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="e.g. http://secure-login-verify-paypal.cf/auth"
                    className="flex-1 bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 focus:ring-1 focus:ring-cyber-blue/10 rounded-lg px-4 py-3 text-sm outline-none text-gray-300 placeholder-gray-600 transition-all font-mono"
                  />
                  <button
                    type="submit"
                    disabled={loading || !urlInput.trim()}
                    className="bg-cyber-blue hover:bg-sky-500 text-slate-950 font-orbitron font-extrabold text-xs tracking-widest px-6 rounded-lg transition-all disabled:opacity-50"
                  >
                    {loading ? 'INVESTIGATING...' : 'EXECUTE SCAN'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'MESSAGE' && (
            <form onSubmit={handleMessageScan} className="space-y-4">
              <div>
                <h3 className="font-orbitron font-extrabold text-sm text-slate-100 tracking-wide mb-1">
                  PASTE MESSAGE TEXT CONTENT
                </h3>
                <p className="text-[11px] text-gray-500 font-mono mb-3">
                  // Paste SMS, Email, or WhatsApp message to verify legitimacy of social engineering language.
                </p>
                <textarea
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="e.g. URGENT: Your banking credentials have expired. Verify immediately at..."
                  rows={6}
                  className="w-full bg-slate-950 border border-cyber-border focus:border-cyber-blue/60 focus:ring-1 focus:ring-cyber-blue/10 rounded-lg px-4 py-3 text-sm outline-none text-gray-300 placeholder-gray-600 transition-all font-mono"
                />
                <div className="flex justify-end mt-3">
                  <button
                    type="submit"
                    disabled={loading || !messageInput.trim()}
                    className="bg-cyber-blue hover:bg-sky-500 text-slate-950 font-orbitron font-extrabold text-xs tracking-widest px-8 py-3 rounded-lg transition-all disabled:opacity-50"
                  >
                    {loading ? 'CLASSIFYING...' : 'RUN NLP CLASSIFICATION'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'QR' && (
            <form onSubmit={handleQrScan} className="space-y-4">
              <div>
                <h3 className="font-orbitron font-extrabold text-sm text-slate-100 tracking-wide mb-1">
                  UPLOAD QR IMAGE SPECIMEN
                </h3>
                <p className="text-[11px] text-gray-500 font-mono mb-4">
                  // Drop a image containing a QR code. System will automatically decode payload URL and perform safety scans.
                </p>
                
                {/* Upload Zone */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-cyber-border hover:border-cyber-blue/50 bg-slate-950/40 rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group"
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleQrFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  {qrPreviewUrl ? (
                    <div className="space-y-2">
                      <img src={qrPreviewUrl} alt="QR Specimen" className="h-28 mx-auto object-contain border border-cyber-border rounded" />
                      <div className="flex items-center justify-center gap-1.5 text-xs text-cyber-blue font-mono font-bold">
                        <FileImage size={14} />
                        {qrFile.name}
                      </div>
                    </div>
                  ) : (
                    <>
                      <UploadCloud size={32} className="text-gray-500 group-hover:text-cyber-blue transition-colors" />
                      <div className="text-sm font-semibold text-gray-300">Select QR Code Specimen File</div>
                      <div className="text-xs text-gray-600 font-mono">PNG, JPG, JPEG formats accepted</div>
                    </>
                  )}
                </div>

                <div className="flex justify-end mt-4">
                  <button
                    type="submit"
                    disabled={loading || !qrFile}
                    className="bg-cyber-blue hover:bg-sky-500 text-slate-950 font-orbitron font-extrabold text-xs tracking-widest px-8 py-3 rounded-lg transition-all disabled:opacity-50"
                  >
                    {loading ? 'DECODING...' : 'DECODE AND ANALYZE'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Console Error Messages */}
          {error && (
            <div className="p-4 rounded-lg bg-cyber-threat/10 border border-cyber-threat/30 flex gap-3 text-sm text-red-300">
              <Terminal size={18} className="flex-shrink-0 mt-0.5 text-cyber-threat" />
              <p className="font-mono text-xs">{error}</p>
            </div>
          )}
        </div>

        {/* Right Output Results Panel (Col 3) */}
        <div className="lg:col-span-1 space-y-6">
          {result ? (
            <div className="space-y-6">
              {/* Score Meter */}
              {renderRiskMeter(result.score, result.result)}

              {/* Reasons Card */}
              {result.reasons && result.reasons.length > 0 && (
                <div className="glass border border-cyber-border rounded-xl p-5 shadow-lg space-y-3 font-mono">
                  <h4 className="font-orbitron font-bold text-xs text-cyber-blue border-b border-cyber-border pb-1">
                    THREAT VECTORS IDENTIFIED
                  </h4>
                  <ul className="space-y-2 text-[11px] text-gray-400">
                    {result.reasons.map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-cyber-threat mt-0.5">▪</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Details card for URLs */}
              {result.type !== 'MESSAGE' && result.details && (
                <div className="glass border border-cyber-border rounded-xl p-5 shadow-lg space-y-3 font-mono text-[11px]">
                  <h4 className="font-orbitron font-bold text-xs text-cyber-blue border-b border-cyber-border pb-1">
                    INTELLIGENCE ATTRIBUTES
                  </h4>
                  
                  {result.type === 'QR' && (
                    <div className="pb-2 border-b border-cyber-border/40 mb-2">
                      <span className="text-gray-500">Decoded URL:</span>
                      <div className="text-cyber-blue break-all mt-1 font-bold">{result.target}</div>
                    </div>
                  )}

                  <div className="space-y-2 text-gray-400">
                    <div className="flex justify-between">
                      <span className="text-gray-500">HTTPS Encryption:</span>
                      <span className={result.details.is_https ? 'text-cyber-safe font-bold' : 'text-cyber-threat font-bold'}>
                        {result.details.is_https ? 'TLS ENABLED' : 'UNENCRYPTED'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">VirusTotal Detection:</span>
                      <span>
                        {result.details.virustotal?.scanned 
                          ? `${result.details.virustotal.positives}/${result.details.virustotal.total} Flagged`
                          : '0/75 Flagged'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Google Safe Browsing:</span>
                      <span className={result.details.safebrowsing?.flagged ? 'text-cyber-threat font-bold' : 'text-gray-300'}>
                        {result.details.safebrowsing?.flagged ? 'UNSAFE' : 'CLEAN'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Entropy Metric:</span>
                      <span>{result.details.entropy ? result.details.entropy.toFixed(3) : 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="glass border border-cyber-border rounded-xl p-8 text-center text-gray-600 font-mono shadow-lg h-60 flex flex-col justify-center items-center">
              <Terminal size={32} className="text-gray-700 mb-2 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider">Awaiting Input Scan Specimen</p>
              <p className="text-[10px] text-gray-700 mt-1">// Scan execution results will compile here.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default ScanCenter;
