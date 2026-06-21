import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  getPalmCenter,
  distance,
  isFingerExtended,
  isThumbExtended,
  getPalmSize,
} from '../utils/gestureMath';
import { GESTURE_THRESHOLDS, CONFIDENCE } from '../utils/constants';
import type { StaticGestureType, StaticGestureResult } from '../../shared/types';

export function classifyStaticGesture(): StaticGestureResult {
  const handData = useAppStore.getState().handData;
  if (!handData) return { gesture: 'unknown', confidence: 0 };

  const { processedLandmarks: landmarks } = handData;
  const palmCenter = getPalmCenter(landmarks);
  const palmSize = getPalmSize(landmarks);

  if (palmSize === 0) return { gesture: 'unknown', confidence: 0 };

  const fingertipIndices = [8, 12, 16, 20];
  const pipIndices = [6, 10, 14, 18];
  const mcpIndices = [5, 9, 13, 17];

  const extendedFingers: boolean[] = [];
  const fingerAngles: number[] = [];
  let totalFingerDistance = 0;
  let angleConfidence = 0;

  for (let i = 0; i < 4; i++) {
    const tip = landmarks[fingertipIndices[i]];
    const distToPalm = distance(tip, palmCenter) / palmSize;
    totalFingerDistance += distToPalm;
    const isExt = isFingerExtended(landmarks, fingertipIndices[i], pipIndices[i], mcpIndices[i]);
    extendedFingers.push(isExt);

    const angle = angleBetweenPoints(landmarks[fingertipIndices[i]], landmarks[pipIndices[i]], landmarks[mcpIndices[i]]);
    fingerAngles.push(angle);
    if (isExt) {
      angleConfidence += Math.min(1, (angle - 160) / 20 + 0.5);
    } else {
      angleConfidence += Math.min(1, (90 - angle) / 20 + 0.5);
    }
  }

  const thumbExtended = isThumbExtended(landmarks);
  const avgDistRatio = totalFingerDistance / 4;
  const extendedCount = extendedFingers.filter(Boolean).length;
  angleConfidence = angleConfidence / 4;

  if (extendedCount === 0 && avgDistRatio < GESTURE_THRESHOLDS.FIST_DISTANCE_RATIO) {
    const confidence = 0.75 + 0.15 * angleConfidence;
    return { gesture: 'fist', confidence: Math.min(1, confidence) };
  }

  if (
    extendedCount === 4 &&
    thumbExtended &&
    avgDistRatio > GESTURE_THRESHOLDS.OPEN_PALM_DISTANCE_RATIO
  ) {
    const confidence = 0.75 + 0.15 * angleConfidence;
    return { gesture: 'open_palm', confidence: Math.min(1, confidence) };
  }

  if (extendedCount === 1 && extendedFingers[0] && !extendedFingers[1] && !extendedFingers[2] && !extendedFingers[3]) {
    const indexTip = landmarks[8];
    const otherTips = [12, 16, 20].map((i) => landmarks[i]);
    const avgOtherY = otherTips.reduce((a, t) => a + t.y, 0) / 3;
    const verticalDiff = avgOtherY - indexTip.y;

    if (verticalDiff > GESTURE_THRESHOLDS.POINT_UP_VERTICAL_DIFF) {
      const verticalConfidence = Math.min(1, (verticalDiff - 0.15) / 0.15 + 0.7);
      const confidence = 0.65 + 0.2 * angleConfidence + 0.15 * verticalConfidence;
      return { gesture: 'point_up', confidence: Math.min(1, confidence) };
    }
  }

  return { gesture: 'unknown', confidence: 0.3 };
}

function angleBetweenPoints(
  p1: { x: number; y: number; z: number },
  p2: { x: number; y: number; z: number },
  p3: { x: number; y: number; z: number }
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

export function useStaticGesture() {
  const handData = useAppStore((s) => s.handData);
  const setStaticGesture = useAppStore((s) => s.setStaticGesture);
  const addGestureHistory = useAppStore((s) => s.addGestureHistory);
  const pptNextPage = useAppStore((s) => s.pptNextPage);
  const pptPrevPage = useAppStore((s) => s.pptPrevPage);
  const pptToggleFullscreen = useAppStore((s) => s.pptToggleFullscreen);
  const lastGestureTime = useAppStore((s) => s.lastGestureTime);
  const setLowConfidenceWarning = useAppStore((s) => s.setLowConfidenceWarning);

  const triggerPPTAction = useCallback(
    (gesture: StaticGestureType) => {
      const now = Date.now();
      if (now - lastGestureTime < 700) return;

      switch (gesture) {
        case 'fist':
          pptNextPage();
          addGestureHistory('fist', '握拳 → 下一页');
          break;
        case 'open_palm':
          pptPrevPage();
          addGestureHistory('open_palm', '张开手掌 → 上一页');
          break;
        case 'point_up':
          pptToggleFullscreen();
          addGestureHistory('point_up', '食指指天 → 全屏切换');
          break;
      }
    },
    [lastGestureTime, pptNextPage, pptPrevPage, pptToggleFullscreen, addGestureHistory],
  );

  useEffect(() => {
    if (!handData) {
      setLowConfidenceWarning(false);
      return;
    }

    const result = classifyStaticGesture();
    setStaticGesture(result.gesture, result.confidence);

    if (result.gesture === 'unknown') {
      if (result.confidence < CONFIDENCE.LOW_CONFIDENCE_WARNING && handData) {
        setLowConfidenceWarning(true);
      } else {
        setLowConfidenceWarning(false);
      }
    } else if (result.confidence < CONFIDENCE.STATIC_GESTURE_THRESHOLD) {
      setLowConfidenceWarning(true);
    } else {
      setLowConfidenceWarning(false);
      triggerPPTAction(result.gesture);
    }
  }, [handData, setStaticGesture, setLowConfidenceWarning, triggerPPTAction]);
}
