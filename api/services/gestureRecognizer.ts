import { processTrajectory } from './trajectoryProcessor';
import type { TrajectoryPoint, SpatialGestureType } from '../../shared/types';
import { TRAJECTORY_CONFIG, CONFIDENCE } from '../../src/utils/constants';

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

  let totalAngleChange = 0;
  let prevAngle = Math.atan2(points[1].y - cy, points[1].x - cx);
  for (let i = 2; i < points.length; i++) {
    const angle = Math.atan2(points[i].y - cy, points[i].x - cx);
    let diff = angle - prevAngle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    totalAngleChange += Math.abs(diff);
    prevAngle = angle;
  }

  const closureScore = Math.max(0, 1 - closureDist * 3);
  const radiusScore = Math.max(0, 1 - radiusVariance * 4);
  const coverageScore = Math.min(1, totalAngleChange / (2 * Math.PI * 0.8));

  return closureScore * 0.3 + radiusScore * 0.45 + coverageScore * 0.25;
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

    if (angle > 40 && angle < 140) {
      let isNewCorner = true;
      for (const c of corners) {
        if (Math.abs(c - i) < step * 3) {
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

  let straightLineScore = 0;
  const segments = Math.min(corners.length + 1, 6);
  if (corners.length >= 2) {
    const allPoints = [0, ...corners, points.length - 1];
    let straightRatioSum = 0;
    for (let i = 0; i < allPoints.length - 1 && i < segments; i++) {
      const segStart = allPoints[i];
      const segEnd = allPoints[i + 1];
      if (segEnd - segStart < 3) continue;

      const segPoints = points.slice(segStart, segEnd + 1);
      const lineDist = Math.hypot(
        segPoints[segPoints.length - 1].x - segPoints[0].x,
        segPoints[segPoints.length - 1].y - segPoints[0].y,
      );

      let pathDist = 0;
      for (let j = 1; j < segPoints.length; j++) {
        pathDist += Math.hypot(
          segPoints[j].x - segPoints[j - 1].x,
          segPoints[j].y - segPoints[j - 1].y,
        );
      }

      if (pathDist > 0) {
        straightRatioSum += lineDist / pathDist;
      }
    }
    straightLineScore = straightRatioSum / Math.max(1, allPoints.length - 1);
  }

  const cornerScore = corners.length >= 3 ? 1 : corners.length / 3;
  const closureScore = Math.max(0, 1 - closureDist * 3);

  return cornerScore * 0.45 + closureScore * 0.2 + straightLineScore * 0.35;
}

export function recognizeGesture(
  rawPoints: TrajectoryPoint[],
): { gesture: SpatialGestureType; confidence: number } {
  if (rawPoints.length < TRAJECTORY_CONFIG.MIN_POINTS) {
    return { gesture: 'unknown', confidence: 0 };
  }

  const processed = processTrajectory(rawPoints);

  const circleScore = detectCircle(processed);
  const triangleScore = detectTriangle(processed);

  const threshold = CONFIDENCE.SPATIAL_GESTURE_THRESHOLD;

  const scoreGap = Math.abs(circleScore - triangleScore);

  if (circleScore > triangleScore && circleScore > threshold && scoreGap > 0.05) {
    return { gesture: 'circle', confidence: circleScore };
  }
  if (triangleScore > circleScore && triangleScore > threshold && scoreGap > 0.05) {
    return { gesture: 'triangle', confidence: triangleScore };
  }
  return {
    gesture: 'unknown',
    confidence: Math.max(circleScore, triangleScore),
  };
}
