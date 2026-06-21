import { processTrajectory } from './trajectoryProcessor';
import type { TrajectoryPoint, SpatialGestureType } from '../../shared/types';
import { TRAJECTORY_CONFIG } from '../../src/utils/constants';

export function detectCircle(points: Array<{ x: number; y: number }>): number {
  if (points.length < 10) return 0;

  let cx = 0,
    cy = 0;
  points.forEach((p) => {
    cx += p.x;
    cy += p.y;
  });
  cx /= points.length;
  cy /= points.length;

  const distances = points.map((p) => Math.hypot(p.x - cx, p.y - cy));
  const meanR = distances.reduce((a, b) => a + b, 0) / distances.length;
  const variance =
    distances.reduce((a, b) => a + (b - meanR) * (b - meanR), 0) / distances.length;
  const stdDev = Math.sqrt(variance);
  const radiusVariance = stdDev / (meanR || 1);

  const start = points[0];
  const end = points[points.length - 1];
  const closureDist = Math.hypot(start.x - end.x, start.y - end.y);

  let directionChanges = 0;
  for (let i = 2; i < points.length; i++) {
    const a1 = Math.atan2(points[i - 1].y - cy, points[i - 1].x - cx);
    const a2 = Math.atan2(points[i].y - cy, points[i].x - cx);
    if (Math.abs(a2 - a1) > 0.1) directionChanges++;
  }

  const closureScore = Math.max(0, 1 - closureDist * 3);
  const radiusScore = Math.max(0, 1 - radiusVariance * 4);
  const coverageScore = Math.min(1, directionChanges / (points.length * 0.3));

  return closureScore * 0.35 + radiusScore * 0.4 + coverageScore * 0.25;
}

export function detectTriangle(points: Array<{ x: number; y: number }>): number {
  if (points.length < 10) return 0;

  const corners: number[] = [];
  const step = Math.max(2, Math.floor(points.length / 50));

  for (let i = step; i < points.length - step; i += step) {
    const p1 = points[i - step];
    const p2 = points[i];
    const p3 = points[i + step];

    const v1x = p2.x - p1.x;
    const v1y = p2.y - p1.y;
    const v2x = p3.x - p2.x;
    const v2y = p3.y - p2.y;

    const dot = v1x * v2x + v1y * v2y;
    const m1 = Math.hypot(v1x, v1y);
    const m2 = Math.hypot(v2x, v2y);
    if (m1 === 0 || m2 === 0) continue;

    const cos = Math.max(-1, Math.min(1, dot / (m1 * m2)));
    const angle = (Math.acos(cos) * 180) / Math.PI;

    if (angle > 30 && angle < 150) {
      let isNewCorner = true;
      for (const c of corners) {
        if (Math.abs(c - i) < step * 2) {
          isNewCorner = false;
          break;
        }
      }
      if (isNewCorner) corners.push(i);
    }
  }

  const start = points[0];
  const end = points[points.length - 1];
  const closureDist = Math.hypot(start.x - end.x, start.y - end.y);

  const cornerScore = corners.length >= 3 ? 1 : corners.length / 3;
  const closureScore = Math.max(0, 1 - closureDist * 3);

  return cornerScore * 0.65 + closureScore * 0.35;
}

export function recognizeGesture(
  rawPoints: TrajectoryPoint[]
): { gesture: SpatialGestureType; confidence: number } {
  if (rawPoints.length < TRAJECTORY_CONFIG.MIN_POINTS) {
    return { gesture: 'unknown', confidence: 0 };
  }

  const processed = processTrajectory(rawPoints);

  const circleScore = detectCircle(processed);
  const triangleScore = detectTriangle(processed);

  const threshold = 0.55;

  if (circleScore > triangleScore && circleScore > threshold) {
    return { gesture: 'circle', confidence: circleScore };
  }
  if (triangleScore > circleScore && triangleScore > threshold) {
    return { gesture: 'triangle', confidence: triangleScore };
  }
  return {
    gesture: 'unknown',
    confidence: Math.max(circleScore, triangleScore),
  };
}
