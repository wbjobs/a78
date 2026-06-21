import { Camera, Wifi, Brain, Activity, Users } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { LucideIcon } from 'lucide-react';
import type { HandId } from '../../shared/types';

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
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const getHandColor = useAppStore((s) => s.getHandColor);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);
  const getHandRegion = useAppStore((s) => s.getHandRegion);
  const hands = useAppStore((s) => s.hands);

  const recent = gestureHistory.slice(0, 3);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 rounded-xl backdrop-blur-md bg-white/5 border border-white/10">
      <div className="flex flex-wrap items-center gap-6">
        <StatusDot active={cameraEnabled} label="摄像头" Icon={Camera} />
        <StatusDot active={wsConnected} label="WebSocket" Icon={Wifi} />
        <StatusDot active={modelLoaded} label="AI 模型" Icon={Brain} />
        <div className="h-6 w-px bg-white/10" />
        <div className="flex items-center gap-2">
          <Users size={16} className={activeHandIds.length > 0 ? 'text-cyan-300' : 'text-slate-500'} />
          <span className={`text-sm ${activeHandIds.length > 0 ? 'text-cyan-300' : 'text-slate-500'}`}>
            在线: {activeHandIds.length}/4
          </span>
          <div className="flex items-center gap-1.5 ml-1">
            {activeHandIds.length === 0 ? (
              <span className="text-xs text-slate-500">等待用户...</span>
            ) : (
              activeHandIds.map((hid: HandId) => {
                const color = getHandColor(hid);
                const name = getHandDisplayName(hid);
                const region = getHandRegion(hid);
                const gesture = hands[hid]?.staticGesture;
                return (
                  <div
                    key={hid}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium"
                    style={{ backgroundColor: color + '25', color, border: `1px solid ${color}55` }}
                    title={`${name} → ${region}${gesture ? ' - ' + gesture : ''}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                    {name}·{region}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 max-w-md overflow-hidden">
        <Activity size={14} className="text-cyan-400 flex-shrink-0" />
        <div className="flex items-center gap-2 overflow-hidden">
          {recent.length === 0 ? (
            <span className="text-xs text-slate-500 whitespace-nowrap">等待手势输入...</span>
          ) : (
            recent.map((h, i) => (
              <span
                key={h.id + i}
                className="px-2 py-0.5 rounded text-xs whitespace-nowrap border flex items-center gap-1 overflow-hidden text-ellipsis"
                style={{
                  opacity: 1 - i * 0.25,
                  backgroundColor: h.color + '20',
                  color: h.color,
                  borderColor: h.color + '40',
                  maxWidth: 200,
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: h.color }} />
                <span className="overflow-hidden text-ellipsis">{h.label}</span>
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
