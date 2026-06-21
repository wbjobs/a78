import type { TrajectoryPoint } from '../../shared/types';
import { TRAJECTORY_CONFIG } from '../../src/utils/constants';

export function normalizeTrajectory(points: TrajectoryPoint[]): Array<{ x: number; y: number }> {
  if (points.length === 0) return [];

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  points.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });

  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const scale = Math.max(rangeX, rangeY);

  return points.map((p) => ({
    x: (p.x - minX) / scale,
    y: (p.y - minY) / scale,
  }));
}

export function resampleTrajectory(
  points: Array<{ x: number; y: number }>,
  targetSize: number = TRAJECTORY_CONFIG.RESAMPLE_SIZE
): Array<{ x: number; y: number }> {
  if (points.length < 2) return points;

  let totalDist = 0;
  for (let i = 1; i < points.length; i++) {
    totalDist += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }

  if (totalDist === 0) {
    return Array(targetSize).fill(null).map(() => ({ ...points[0] }));
  }

  const interval = totalDist / (targetSize - 1);
  const result: Array<{ x: number; y: number }> = [{ ...points[0] }];
  let currentDist = 0;

  for (let i = 1; i < points.length; i++) {
    const segDist = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);

    while (currentDist + segDist >= interval && result.length < targetSize) {
      const ratio = (interval - currentDist) / segDist;
      result.push({
        x: points[i - 1].x + ratio * (points[i].x - points[i - 1].x),
        y: points[i - 1].y + ratio * (points[i].y - points[i - 1].y),
      });
      currentDist = 0;
    }
    currentDist += segDist;
  }

  while (result.length < targetSize) {
    result.push({ ...points[points.length - 1] });
  }

  return result;
}

export function gaussianSmooth(
  points: Array<{ x: number; y: number }>,
  sigma: number = 2
): Array<{ x: number; y: number }> {
  const n = points.length;
  if (n < 3) return points;

  const kernelSize = Math.ceil(sigma * 3) * 2 + 1;
  const half = Math.floor(kernelSize / 2);
  const kernel: number[] = [];
  let kernelSum = 0;

  for (let i = -half; i <= half; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(v);
    kernelSum += v;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= kernelSum;

  return points.map((_, i) => {
    let sx = 0,
      sy = 0;
    for (let j = -half; j <= half; j++) {
      const idx = Math.min(n - 1, Math.max(0, i + j));
      sx += points[idx].x * kernel[j + half];
      sy += points[idx].y * kernel[j + half];
    }
    return { x: sx, y: sy };
  });
}

export function processTrajectory(points: TrajectoryPoint[]) {
  const normalized = normalizeTrajectory(points);
  const resampled = resampleTrajectory(normalized);
  const smoothed = gaussianSmooth(resampled);
  return smoothed;
}
