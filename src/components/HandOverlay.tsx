import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { HAND_CONNECTIONS } from '@mediapipe/hands';

interface HandOverlayProps {
  width: number;
  height: number;
}

export function HandOverlay({ width, height }: HandOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const hands = useAppStore((s) => s.hands);
  const getHandColor = useAppStore((s) => s.getHandColor);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);

    activeHandIds.forEach((handId) => {
      const handEntry = hands[handId];
      const handData = handEntry?.handData;
      if (!handData?.landmarks) return;

      const color = getHandColor(handId);
      const displayName = getHandDisplayName(handId);

      drawConnectors(ctx, handData.landmarks, HAND_CONNECTIONS, {
        color: color,
        lineWidth: 3,
      });

      drawLandmarks(ctx, handData.landmarks, {
        color: '#ffffff',
        fillColor: color,
        lineWidth: 1,
        radius: 4,
      });

      const indexTip = handData.landmarks[8];
      const ix = indexTip.x * width;
      const iy = indexTip.y * height;

      ctx.beginPath();
      ctx.arc(ix, iy, 12, 0, Math.PI * 2);
      ctx.fillStyle = color + '40';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ix, iy, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.save();
      ctx.translate(ix, iy - 28);
      ctx.scale(-1, 1);
      const label = displayName;
      ctx.font = 'bold 11px sans-serif';
      const textMetrics = ctx.measureText(label);
      const labelWidth = textMetrics.width + 14;
      ctx.fillStyle = color + 'CC';
      ctx.beginPath();
      ctx.roundRect(-labelWidth / 2, -12, labelWidth, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });

    ctx.restore();
  }, [activeHandIds, hands, width, height, getHandColor, getHandDisplayName]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full rounded-xl pointer-events-none z-10"
    />
  );
}
