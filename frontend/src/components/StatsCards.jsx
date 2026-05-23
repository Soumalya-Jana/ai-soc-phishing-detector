import React from 'react';
import { Activity, ShieldAlert, AlertTriangle, Percent } from 'lucide-react';

function StatsCards({ stats }) {
  const cards = [
    {
      title: 'TOTAL SEC-SCANS',
      value: stats.total_scans,
      icon: <Activity className="text-cyber-blue" size={20} />,
      borderColor: 'border-l-cyber-blue',
      glow: 'glow-blue',
      desc: 'Overall checks executed by this node'
    },
    {
      title: 'CONFIRMED THREATS',
      value: stats.threats_detected,
      icon: <ShieldAlert className="text-cyber-threat" size={20} />,
      borderColor: 'border-l-cyber-threat',
      glow: 'glow-threat',
      desc: 'Phishing URLs or scam messages'
    },
    {
      title: 'SUSPICIOUS SIGNALINGS',
      value: stats.suspicious_detected,
      icon: <AlertTriangle className="text-cyber-warning" size={20} />,
      borderColor: 'border-l-cyber-warning',
      glow: 'glow-warning',
      desc: 'Anomalous or low-reputation checks'
    },
    {
      title: 'THREAT INDEX RATIO',
      value: `${stats.threat_ratio}%`,
      icon: <Percent className="text-purple-400" size={20} />,
      borderColor: 'border-l-purple-500',
      glow: 'glow-blue',
      desc: 'Ratio of dangerous to total scans'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={`glass border border-cyber-border rounded-xl p-5 border-l-4 ${card.borderColor} ${card.glow} glass-hover`}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold font-orbitron tracking-wider text-gray-500 mb-1.5">
                {card.title}
              </p>
              <h3 className="font-orbitron font-extrabold text-2xl text-slate-100 mb-1">
                {card.value}
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-slate-950 border border-cyber-border">
              {card.icon}
            </div>
          </div>
          <p className="text-[10.5px] text-gray-500 font-mono mt-3">
            // {card.desc}
          </p>
        </div>
      ))}
    </div>
  );
}

export default StatsCards;
