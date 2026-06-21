import {
  Hand,
  HandMetal,
  Circle,
  Triangle,
  HelpCircle,
  ArrowUp,
  Eye,
  EyeOff,
  AlertTriangle,
  Users,
  MapPin,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { GESTURE_LABELS, COLORS, CONFIDENCE, REGION_DISPLAY_NAMES } from '../utils/constants';
import type { HandId, StaticGestureType } from '../../shared/types';

function GestureIcon({ type, size = 48 }: { type: string; size?: number }) {
  switch (type) {
    case 'fist':
      return <HandMetal size={size} />;
    case 'open_palm':
      return <Hand size={size} />;
    case 'point_up':
      return <ArrowUp size={size} />;
    case 'circle':
      return <Circle size={size} />;
    case 'triangle':
      return <Triangle size={size} />;
    default:
      return <HelpCircle size={size} />;
  }
}

interface HandCardProps {
  handId: HandId;
}

function HandCard({ handId }: HandCardProps) {
  const hands = useAppStore((s) => s.hands);
  const getHandColor = useAppStore((s) => s.getHandColor);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);
  const getHandRegion = useAppStore((s) => s.getHandRegion);
  const lowConfidenceWarning = useAppStore((s) => s.lowConfidenceWarning);

  const hand = hands[handId];
  if (!hand?.handData) return null;

  const staticGesture = hand.staticGesture as StaticGestureType;
  const staticConfidence = hand.staticGestureConfidence;
  const spatialGesture = hand.spatialGesture;
  const spatialConfidence = hand.spatialGestureConfidence;
  const isRecording = hand.isRecordingTrajectory;
  const lastSpatialTime = hand.lastSpatialGestureTime;

  const showSpatial = Date.now() - lastSpatialTime < 1800 && spatialGesture !== 'unknown';
  const displayGesture = showSpatial ? spatialGesture : staticGesture;
  const displayConfidence = showSpatial ? spatialConfidence : staticConfidence;

  const isActive = displayGesture !== 'unknown';
  const label = GESTURE_LABELS[displayGesture] || '未知手势';
  const color = getHandColor(handId);
  const displayName = getHandDisplayName(handId);
  const region = getHandRegion(handId);

  return (
    <div
      className={`relative flex flex-col items-center justify-center p-4 rounded-xl backdrop-blur-md border-2 transition-all duration-500 flex-1 min-w-0 ${
        isActive
          ? 'bg-white/10 border-cyan-400/50 shadow-[0_0_25px_rgba(0,240,255,0.25)]'
          : lowConfidenceWarning
            ? 'bg-yellow-500/10 border-yellow-400/50'
            : 'bg-white/5 border-white/10'
      }`}
      style={{
        borderColor: isActive ? color + '70' : lowConfidenceWarning ? undefined : color + '20',
        boxShadow: isActive ? `0 0 25px ${color}40` : undefined,
      }}
    >
      <div className="flex items-center gap-2 mb-2 w-full justify-center text-xs">
        <span
          className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: color }}
        />
        <span style={{ color, fontWeight: 600 }}>{displayName}</span>
        <span className="text-slate-500 text-[10px] flex items-center gap-0.5">
          <MapPin size={10} /> {REGION_DISPLAY_NAMES[region]}
        </span>
      </div>

      <div
        className={`relative mb-2 transition-all duration-300 ${
          isActive
            ? 'scale-110'
            : lowConfidenceWarning
              ? 'animate-pulse'
              : 'scale-100 opacity-60'
        }`}
        style={{
          color: isActive ? color : lowConfidenceWarning ? '#FFD700' : '#888',
          filter: isActive ? `drop-shadow(0 0 10px ${color})` : lowConfidenceWarning ? 'drop-shadow(0 0 8px #FFD70080)' : 'none',
        }}
      >
        <GestureIcon type={displayGesture} size={44} />
        {isActive && (
          <div
            className="absolute inset-0 rounded-full animate-ping"
            style={{ backgroundColor: color + '20', transform: 'scale(1.3)' }}
          />
        )}
      </div>

      {lowConfidenceWarning && !isActive ? (
        <div className="flex flex-col items-center mb-1">
          <div
            className="text-[11px] font-bold flex items-center gap-1 mb-0.5"
            style={{ color: COLORS.WARNING_YELLOW, fontFamily: "'Orbitron', sans-serif" }}
          >
            <AlertTriangle size={12} /> 看不清
          </div>
          <div className="text-[9px] text-yellow-400/80 text-center leading-tight px-1">
            调光线或靠近
          </div>
        </div>
      ) : (
        <div
          className={`text-sm font-bold mb-1 tracking-wide ${
            isActive ? 'text-cyan-300' : 'text-gray-400'
          }`}
          style={{ fontFamily: "'Orbitron', sans-serif", color: isActive ? color : undefined }}
        >
          {label}
        </div>
      )}

      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mb-1">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${(displayConfidence * 100).toFixed(0)}%`,
            backgroundColor: isActive
              ? COLORS.SUCCESS_GREEN
              : lowConfidenceWarning
                ? COLORS.WARNING_YELLOW
                : '#555',
          }}
        />
      </div>

      <div
        className={`text-[10px] flex items-center gap-0.5 ${
          isActive
            ? 'text-gray-400'
            : lowConfidenceWarning
              ? 'text-yellow-400/80'
              : 'text-gray-500'
        }`}
      >
        {isActive ? <Eye size={10} /> : <EyeOff size={10} />}
        {(displayConfidence * 100).toFixed(0)}%
      </div>

      {isRecording && (
        <div
          className="mt-2 px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1"
          style={{
            backgroundColor: COLORS.ACCENT_ORANGE + '30',
            color: COLORS.ACCENT_ORANGE,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: COLORS.ACCENT_ORANGE }}
          />
          轨迹录制中
        </div>
      )}
    </div>
  );
}

export function GestureIndicator() {
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const lowConfidenceWarning = useAppStore((s) => s.lowConfidenceWarning);

  if (activeHandIds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 rounded-2xl backdrop-blur-md bg-white/5 border border-white/10">
        <div className="flex flex-col items-center gap-3 mb-2">
          <Users size={40} className="text-slate-500" />
          <div className="text-slate-400 text-sm">等待用户加入...</div>
          <div className="text-xs text-slate-500 text-center">
            将手伸入摄像头范围即可加入<br />最多支持 4 人同时控制
          </div>
        </div>
        <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-500">
          <span className="w-2 h-2 rounded-full bg-cyan-400" /> A·左屏
          <span className="w-2 h-2 rounded-full bg-orange-400" /> B·中屏
          <span className="w-2 h-2 rounded-full bg-purple-400" /> C·右屏
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 w-full">
      {activeHandIds.map((hid) => (
        <HandCard key={hid} handId={hid} />
      ))}
      {Array.from({ length: Math.max(0, 2 - activeHandIds.length) }).map((_, i) => (
        <div
          key={`empty-${i}`}
          className="flex-1 min-w-0 p-4 rounded-xl backdrop-blur-md bg-white/5 border border-dashed border-white/10 flex flex-col items-center justify-center"
        >
          <Users size={20} className="text-slate-600 mb-1" />
          <span className="text-[10px] text-slate-600">空位</span>
        </div>
      ))}
      {lowConfidenceWarning && (
        <div className="fixed top-6 right-6 z-50 animate-bounce" style={{ display: 'none' }} />
      )}
    </div>
  );
}
