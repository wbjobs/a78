import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { HAND_CONNECTIONS } from '@mediapipe/hands';
import { COLORS } from '../utils/constants';

interface HandOverlayProps {
  width: number;
  height: number;
}

export function HandOverlay({ width, height }: HandOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handData = useAppStore((s) => s.handData);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (handData && handData.landmarks) {
      ctx.save();
      ctx.translate(width, 0);
      ctx.scale(-1, 1);

      drawConnectors(ctx, handData.landmarks, HAND_CONNECTIONS, {
        color: COLORS.PRIMARY,
        lineWidth: 3,
      });

      drawLandmarks(ctx, handData.landmarks, {
        color: COLORS.ACCENT_ORANGE,
        fillColor: COLORS.ACCENT_ORANGE,
        lineWidth: 1,
        radius: 4,
      });

      const indexTip = handData.landmarks[8];
      ctx.beginPath();
      ctx.arc(indexTip.x * width, indexTip.y * height, 10, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.SUCCESS_GREEN + '80';
      ctx.fill();
      ctx.strokeStyle = COLORS.SUCCESS_GREEN;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }
  }, [handData, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full rounded-xl pointer-events-none"
    />
  );
}
