import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';

interface TrajectoryCanvasProps {
  width: number;
  height: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  if (h.length === 3) {
    return {
      r: parseInt(h[0] + h[0], 16),
      g: parseInt(h[1] + h[1], 16),
      b: parseInt(h[2] + h[2], 16),
    };
  }
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

export function TrajectoryCanvas({ width, height }: TrajectoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const hands = useAppStore((s) => s.hands);
  const getHandColor = useAppStore((s) => s.getHandColor);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    activeHandIds.forEach((handId) => {
      const handEntry = hands[handId];
      const trajectory = handEntry?.trajectory || [];
      const isRecording = handEntry?.isRecordingTrajectory || false;
      if (trajectory.length < 2) return;

      const color = getHandColor(handId);
      const { r, g, b } = hexToRgb(color);

      for (let i = 1; i < trajectory.length; i++) {
        const t = i / trajectory.length;
        const alpha = 0.35 + t * 0.55;
        const lineW = 3 + t * 3;

        ctx.beginPath();
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.lineWidth = lineW;
        ctx.moveTo(trajectory[i - 1].x * width, trajectory[i - 1].y * height);
        ctx.lineTo(trajectory[i].x * width, trajectory[i].y * height);
        ctx.stroke();
      }

      const last = trajectory[trajectory.length - 1];
      const radius = isRecording ? 14 : 8;
      ctx.beginPath();
      ctx.arc(last.x * width, last.y * height, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${isRecording ? 0.95 : 0.85})`;
      ctx.fill();
      if (isRecording) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(last.x * width, last.y * height, radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    ctx.restore();
  }, [activeHandIds, hands, width, height, getHandColor]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full rounded-xl pointer-events-none z-20"
    />
  );
}
