import { Camera, Wifi, Brain, Activity } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { LucideIcon } from 'lucide-react';

interface StatusDotProps {
  active: boolean;
  label: string;
  Icon: LucideIcon;
}

function StatusDot({ active, label, Icon }: StatusDotProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`relative w-2.5 h-2.5 rounded-full transition-all duration-500 ${
          active ? 'bg-emerald-400' : 'bg-slate-600'
        }`}
      >
        {active && (
          <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60" />
        )}
      </div>
      <Icon
        size={16}
        className={active ? 'text-emerald-300' : 'text-slate-500'}
      />
      <span className={`text-sm ${active ? 'text-emerald-300' : 'text-slate-500'}`}>
        {label}
      </span>
    </div>
  );
}

export function StatusBar() {
  const cameraEnabled = useAppStore((s) => s.cameraEnabled);
  const wsConnected = useAppStore((s) => s.websocketConnected);
  const modelLoaded = useAppStore((s) => s.modelLoaded);
  const gestureHistory = useAppStore((s) => s.gestureHistory);

  const recent = gestureHistory.slice(0, 3);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 rounded-xl backdrop-blur-md bg-white/5 border border-white/10">
      <div className="flex flex-wrap items-center gap-6">
        <StatusDot active={cameraEnabled} label="摄像头" Icon={Camera} />
        <StatusDot active={wsConnected} label="WebSocket" Icon={Wifi} />
        <StatusDot active={modelLoaded} label="AI 模型" Icon={Brain} />
      </div>

      <div className="flex items-center gap-2">
        <Activity size={14} className="text-cyan-400" />
        <div className="flex items-center gap-2">
          {recent.length === 0 ? (
            <span className="text-xs text-slate-500">等待手势输入...</span>
          ) : (
            recent.map((h, i) => (
              <span
                key={h.time + i}
                className="px-2 py-0.5 rounded text-xs bg-white/10 text-cyan-300 border border-cyan-400/20"
                style={{ opacity: 1 - i * 0.25 }}
              >
                {h.label}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
