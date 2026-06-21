import { Hand, HandMetal, Circle, Triangle, HelpCircle, ArrowUp } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { GESTURE_LABELS, COLORS } from '../utils/constants';

function GestureIcon({ type }: { type: string }) {
  const size = 56;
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

export function GestureIndicator() {
  const staticGesture = useAppStore((s) => s.staticGesture);
  const staticConfidence = useAppStore((s) => s.staticGestureConfidence);
  const spatialGesture = useAppStore((s) => s.spatialGesture);
  const spatialConfidence = useAppStore((s) => s.spatialGestureConfidence);
  const isRecording = useAppStore((s) => s.isRecordingTrajectory);
  const lastGestureTime = useAppStore((s) => s.lastGestureTime);

  const displayGesture =
    Date.now() - lastGestureTime < 1800 && spatialGesture !== 'unknown'
      ? spatialGesture
      : staticGesture;
  const displayConfidence =
    Date.now() - lastGestureTime < 1800 && spatialGesture !== 'unknown'
      ? spatialConfidence
      : staticConfidence;

  const isActive = displayGesture !== 'unknown';
  const label = GESTURE_LABELS[displayGesture] || '未知手势';

  return (
    <div
      className={`relative flex flex-col items-center justify-center p-6 rounded-2xl backdrop-blur-md border transition-all duration-500 ${
        isActive
          ? 'bg-white/10 border-cyan-400/50 shadow-[0_0_30px_rgba(0,240,255,0.3)]'
          : 'bg-white/5 border-white/10'
      }`}
    >
      <div
        className={`relative mb-4 transition-all duration-300 ${
          isActive ? 'scale-110' : 'scale-100 opacity-60'
        }`}
        style={{
          color: isActive ? COLORS.PRIMARY : '#888',
          filter: isActive ? `drop-shadow(0 0 15px ${COLORS.PRIMARY})` : 'none',
        }}
      >
        <GestureIcon type={displayGesture} />
        {isActive && (
          <div
            className="absolute inset-0 rounded-full animate-ping"
            style={{
              backgroundColor: COLORS.PRIMARY + '20',
              transform: 'scale(1.3)',
            }}
          />
        )}
      </div>

      <div
        className={`text-2xl font-bold mb-2 tracking-wide ${
          isActive ? 'text-cyan-300' : 'text-gray-400'
        }`}
        style={{ fontFamily: "'Orbitron', sans-serif" }}
      >
        {label}
      </div>

      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${(displayConfidence * 100).toFixed(0)}%`,
            backgroundColor: isActive ? COLORS.SUCCESS_GREEN : '#555',
            boxShadow: isActive ? `0 0 10px ${COLORS.SUCCESS_GREEN}` : 'none',
          }}
        />
      </div>

      <div className="text-sm text-gray-400">
        置信度: {(displayConfidence * 100).toFixed(0)}%
      </div>

      {isRecording && (
        <div className="mt-3 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2"
          style={{ backgroundColor: COLORS.ACCENT_ORANGE + '30', color: COLORS.ACCENT_ORANGE }}>
          <span className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: COLORS.ACCENT_ORANGE }} />
          轨迹录制中...
        </div>
      )}
    </div>
  );
}
