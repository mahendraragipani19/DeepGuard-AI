import React from 'react';
import {
  Home,
  LayoutDashboard,
  Image,
  Video,
  Camera,
  Layers,
  BarChart3,
  History,
  Info,
  Server,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const navSections = [
    {
      category: 'OVERVIEW',
      items: [
        { id: 'landing', label: 'Home / Overview', icon: Home },
        { id: 'dashboard', label: 'Detection Hub', icon: LayoutDashboard },
      ],
    },
    {
      category: 'INFERENCE MODULES',
      items: [
        { id: 'image-analysis', label: 'Image Forensics', icon: Image },
        { id: 'video-analysis', label: 'Video Frame Analysis', icon: Video, badge: 'Enhance 3' },
        { id: 'webcam-analysis', label: 'Webcam Monitoring', icon: Camera, badge: 'Enhance 1' },
      ],
    },
    {
      category: 'EXPLAINABILITY & METRICS',
      items: [
        { id: 'gradcam', label: 'Grad-CAM XAI', icon: Layers, badge: 'Enhance 2' },
        { id: 'model-comparison', label: 'Model Benchmarks', icon: BarChart3, badge: 'Enhance 4' },
      ],
    },
    {
      category: 'PERSISTENCE & OPS',
      items: [
        { id: 'scan-history', label: 'Scan Audit Log', icon: History },
        { id: 'system-health', label: 'Health & Hardware', icon: Server },
        { id: 'about', label: 'About & Method', icon: Info },
      ],
    },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800/80 bg-navy-900/60 backdrop-blur-md min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4">
      <div className="space-y-6">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            <h3 className="px-3 text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase">
              {section.category}
            </h3>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 shadow-cyan-glow/20'
                        : 'text-slate-400 hover:bg-navy-850 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 transition-colors ${
                          isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="rounded bg-navy-800 px-1.5 py-0.5 text-[9px] font-mono text-cyan-400/80 border border-cyan-500/10">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Info Box */}
      <div className="rounded-lg border border-slate-800/80 bg-navy-950/60 p-3 text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-1.5 text-cyan-400 font-semibold mb-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Integrity Guard</span>
        </div>
        <p className="text-[10px] leading-relaxed text-slate-400">
          Zero simulated metrics. All inference powered by real PyTorch networks.
        </p>
      </div>
    </aside>
  );
};
