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
