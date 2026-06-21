import type { HandLandmark } from '../../shared/types';
import { GESTURE_THRESHOLDS } from './constants';

export function distance(a: HandLandmark, b: HandLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function distance2D(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleBetweenPoints(
  p1: HandLandmark,
  p2: HandLandmark,
  p3: HandLandmark
): number {
  const v1x = p1.x - p2.x;
  const v1y = p1.y - p2.y;
  const v1z = p1.z - p2.z;
  const v2x = p3.x - p2.x;
  const v2y = p3.y - p2.y;
  const v2z = p3.z - p2.z;

  const dot = v1x * v2x + v1y * v2y + v1z * v2z;
  const mag1 = Math.sqrt(v1x * v1x + v1y * v1y + v1z * v1z);
  const mag2 = Math.sqrt(v2x * v2x + v2y * v2y + v2z * v2z);

  if (mag1 === 0 || mag2 === 0) return 0;

  const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

export function getPalmCenter(landmarks: HandLandmark[]): HandLandmark {
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  const pinkyMcp = landmarks[17];
  return {
    x: (wrist.x + indexMcp.x + pinkyMcp.x) / 3,
    y: (wrist.y + indexMcp.y + pinkyMcp.y) / 3,
    z: (wrist.z + indexMcp.z + pinkyMcp.z) / 3,
  };
}

export function isFingerExtended(
  landmarks: HandLandmark[],
  tipIdx: number,
  pipIdx: number,
  mcpIdx: number
): boolean {
  const angle = angleBetweenPoints(landmarks[tipIdx], landmarks[pipIdx], landmarks[mcpIdx]);
  return angle > GESTURE_THRESHOLDS.FINGER_EXTENDED_ANGLE;
}

export function isThumbExtended(landmarks: HandLandmark[]): boolean {
  const angle = angleBetweenPoints(landmarks[4], landmarks[3], landmarks[2]);
  return angle > 150;
}

export function getPalmSize(landmarks: HandLandmark[]): number {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  return distance(wrist, middleMcp);
}

export function normalizeToPalmCenter(landmarks: HandLandmark[]): HandLandmark[] {
  const palmCenter = getPalmCenter(landmarks);
  const palmSize = getPalmSize(landmarks) || 1;

  return landmarks.map((lm) => ({
    x: (lm.x - palmCenter.x) / palmSize,
    y: (lm.y - palmCenter.y) / palmSize,
    z: (lm.z - palmCenter.z) / palmSize,
  }));
}

export class MovingAverageFilter {
  private windowSize: number;
  private history: HandLandmark[][];

  constructor(windowSize: number = 5) {
    this.windowSize = windowSize;
    this.history = [];
  }

  apply(landmarks: HandLandmark[]): HandLandmark[] {
    this.history.push([...landmarks.map((lm) => ({ ...lm }))]);

    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const n = this.history.length;
    if (n === 0) return landmarks;

    const smoothed: HandLandmark[] = [];
    const numPoints = landmarks.length;

    for (let i = 0; i < numPoints; i++) {
      let sumX = 0,
        sumY = 0,
        sumZ = 0;
      let weightSum = 0;

      for (let j = 0; j < n; j++) {
        const weight = (j + 1) / (n * (n + 1) * 0.5);
        sumX += this.history[j][i].x * weight;
        sumY += this.history[j][i].y * weight;
        sumZ += this.history[j][i].z * weight;
        weightSum += weight;
      }

      smoothed.push({
        x: sumX / weightSum,
        y: sumY / weightSum,
        z: sumZ / weightSum,
      });
    }

    return smoothed;
  }

  reset() {
    this.history = [];
  }
}

export class ExponentialSmoothingFilter {
  private alpha: number;
  private last: HandLandmark[] | null = null;

  constructor(alpha: number = 0.4) {
    this.alpha = alpha;
  }

  apply(landmarks: HandLandmark[]): HandLandmark[] {
    if (!this.last) {
      this.last = landmarks.map((lm) => ({ ...lm }));
      return landmarks;
    }

    const smoothed: HandLandmark[] = [];
    for (let i = 0; i < landmarks.length; i++) {
      smoothed.push({
        x: this.alpha * landmarks[i].x + (1 - this.alpha) * this.last[i].x,
        y: this.alpha * landmarks[i].y + (1 - this.alpha) * this.last[i].y,
        z: this.alpha * landmarks[i].z + (1 - this.alpha) * this.last[i].z,
      });
    }

    this.last = smoothed.map((lm) => ({ ...lm }));
    return smoothed;
  }

  reset() {
    this.last = null;
  }
}
