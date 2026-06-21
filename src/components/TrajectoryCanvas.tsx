import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';

interface TrajectoryCanvasProps {
  width: number;
  height: number;
}

export function TrajectoryCanvas({ width, height }: TrajectoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trajectory = useAppStore((s) => s.trajectory);
  const isRecording = useAppStore((s) => s.isRecordingTrajectory);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (trajectory.length < 2) return;

    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < trajectory.length; i++) {
      const t = i / trajectory.length;
      const r = Math.floor(255 * (1 - t) + 139 * t);
      const g = Math.floor(107 * (1 - t) + 0 * t);
      const b = Math.floor(53 * (1 - t) + 255 * t);

      ctx.beginPath();
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.4 + t * 0.6})`;
      ctx.lineWidth = 4 + t * 2;
      ctx.moveTo(trajectory[i - 1].x * width, trajectory[i - 1].y * height);
      ctx.lineTo(trajectory[i].x * width, trajectory[i].y * height);
      ctx.stroke();
    }

    const last = trajectory[trajectory.length - 1];
    ctx.beginPath();
    ctx.arc(last.x * width, last.y * height, isRecording ? 12 : 6, 0, Math.PI * 2);
    ctx.fillStyle = isRecording ? 'rgba(0, 255, 136, 0.9)' : 'rgba(255, 107, 53, 0.8)';
    ctx.fill();
    if (isRecording) {
      ctx.strokeStyle = '#00FF88';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();
  }, [trajectory, width, height, isRecording]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full rounded-xl pointer-events-none"
    />
  );
}
