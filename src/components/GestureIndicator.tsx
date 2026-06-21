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
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { GESTURE_LABELS, COLORS, CONFIDENCE } from '../utils/constants';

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
  const lowConfidenceWarning = useAppStore((s) => s.lowConfidenceWarning);
  const handData = useAppStore((s) => s.handData);

  const showSpatial =
    Date.now() - lastGestureTime < 1800 && spatialGesture !== 'unknown';
  const displayGesture = showSpatial ? spatialGesture : staticGesture;
  const displayConfidence = showSpatial ? spatialConfidence : staticConfidence;

  const isActive = displayGesture !== 'unknown';
  const label = GESTURE_LABELS[displayGesture] || '未知手势';

  const showLowVisionWarning = lowConfidenceWarning && handData;

  return (
    <div
      className={`relative flex flex-col items-center justify-center p-6 rounded-2xl backdrop-blur-md border transition-all duration-500 ${
        isActive
          ? 'bg-white/10 border-cyan-400/50 shadow-[0_0_30px_rgba(0,240,255,0.3)]'
          : showLowVisionWarning
            ? 'bg-yellow-500/10 border-yellow-400/50'
            : 'bg-white/5 border-white/10'
      }`}
    >
      <div
        className={`relative mb-4 transition-all duration-300 ${
          isActive
            ? 'scale-110'
            : showLowVisionWarning
              ? 'animate-pulse'
              : 'scale-100 opacity-60'
        }`}
        style={{
          color: isActive
            ? COLORS.PRIMARY
            : showLowVisionWarning
              ? '#FFD700'
              : '#888',
          filter: isActive
            ? `drop-shadow(0 0 15px ${COLORS.PRIMARY})`
            : showLowVisionWarning
              ? 'drop-shadow(0 0 10px #FFD70080)'
              : 'none',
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

      {showLowVisionWarning && !isActive ? (
        <div className="flex flex-col items-center mb-2">
          <div
            className="text-lg font-bold mb-1 flex items-center gap-2"
            style={{ color: COLORS.WARNING_YELLOW, fontFamily: "'Orbitron', sans-serif" }}
          >
            <AlertTriangle size={20} />
            看不清手势
          </div>
          <div className="text-xs text-yellow-400/80 text-center px-2">
            请调整光线或靠近摄像头
            <br />
            置信度低于 {CONFIDENCE.STATIC_GESTURE_THRESHOLD * 100}% 不会触发操作
          </div>
        </div>
      ) : (
        <div
          className={`text-2xl font-bold mb-2 tracking-wide ${
            isActive ? 'text-cyan-300' : 'text-gray-400'
          }`}
          style={{ fontFamily: "'Orbitron', sans-serif" }}
        >
          {label}
        </div>
      )}

      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${(displayConfidence * 100).toFixed(0)}%`,
            backgroundColor: isActive
              ? COLORS.SUCCESS_GREEN
              : showLowVisionWarning
                ? COLORS.WARNING_YELLOW
                : '#555',
            boxShadow: isActive
              ? `0 0 10px ${COLORS.SUCCESS_GREEN}`
              : showLowVisionWarning
                ? `0 0 10px ${COLORS.WARNING_YELLOW}`
                : 'none',
          }}
        />
      </div>

      <div
        className={`text-sm flex items-center gap-1.5 ${
          isActive
            ? 'text-gray-400'
            : showLowVisionWarning
              ? 'text-yellow-400/80'
              : 'text-gray-500'
        }`}
      >
        {isActive ? <Eye size={14} /> : <EyeOff size={14} />}
        置信度: {(displayConfidence * 100).toFixed(0)}%
        {showLowVisionWarning && (
          <span className="text-yellow-400/60">
            (需≥{CONFIDENCE.STATIC_GESTURE_THRESHOLD * 100}%)
          </span>
        )}
      </div>

      {isRecording && (
        <div
          className="mt-3 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-2"
          style={{
            backgroundColor: COLORS.ACCENT_ORANGE + '30',
            color: COLORS.ACCENT_ORANGE,
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: COLORS.ACCENT_ORANGE }}
          />
          轨迹录制中...
        </div>
      )}
    </div>
  );
}
