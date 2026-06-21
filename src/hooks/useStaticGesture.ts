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
import type { StaticGestureType, StaticGestureResult, HandId, HandLandmark, RegionId } from '../../shared/types';

export function classifyStaticGestureFromLandmarks(
  landmarks: HandLandmark[],
): StaticGestureResult {
  if (!landmarks || landmarks.length < 21) return { gesture: 'unknown', confidence: 0 };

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
  p3: { x: number; y: number; z: number },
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

export function classifyStaticGesture(): StaticGestureResult {
  const state = useAppStore.getState();
  const firstHand = state.activeHandIds[0];
  if (!firstHand) return { gesture: 'unknown', confidence: 0 };
  const handData = state.hands[firstHand]?.handData;
  if (!handData) return { gesture: 'unknown', confidence: 0 };
  return classifyStaticGestureFromLandmarks(handData.processedLandmarks);
}

interface GestureDebounceMap {
  lastTriggered: number;
  lastProcessed: number;
}

const gestureDebounceRef: Partial<Record<HandId, GestureDebounceMap>> = {};

export function useStaticGesture() {
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const hands = useAppStore((s) => s.hands);
  const setStaticGestureForHand = useAppStore((s) => s.setStaticGestureForHand);
  const addGestureHistory = useAppStore((s) => s.addGestureHistory);
  const pptNextPage = useAppStore((s) => s.pptNextPage);
  const pptPrevPage = useAppStore((s) => s.pptPrevPage);
  const pptToggleFullscreen = useAppStore((s) => s.pptToggleFullscreen);
  const setLowConfidenceWarning = useAppStore((s) => s.setLowConfidenceWarning);
  const getHandRegion = useAppStore((s) => s.getHandRegion);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);

  const triggerPPTAction = useCallback(
    (handId: HandId, gesture: StaticGestureType, regionId: RegionId) => {
      const now = Date.now();
      const deb = gestureDebounceRef[handId] || { lastTriggered: 0, lastProcessed: 0 };
      if (now - deb.lastTriggered < 700) return;
      gestureDebounceRef[handId] = { ...deb, lastTriggered: now };

      const displayName = getHandDisplayName(handId);

      switch (gesture) {
        case 'fist':
          pptNextPage(regionId);
          addGestureHistory(handId, 'fist', `${displayName} 握拳 → ${regionId}下一页`, 0.85);
          break;
        case 'open_palm':
          pptPrevPage(regionId);
          addGestureHistory(handId, 'open_palm', `${displayName} 张开手掌 → ${regionId}上一页`, 0.85);
          break;
        case 'point_up':
          pptToggleFullscreen(regionId);
          addGestureHistory(handId, 'point_up', `${displayName} 食指指天 → ${regionId}全屏`, 0.85);
          break;
      }
    },
    [pptNextPage, pptPrevPage, pptToggleFullscreen, addGestureHistory, getHandDisplayName],
  );

  useEffect(() => {
    let anyLowConfidence = false;
    let anyActive = false;

    activeHandIds.forEach((handId) => {
      const hand = hands[handId]?.handData;
      if (!hand) return;

      const now = Date.now();
      const deb = gestureDebounceRef[handId] || { lastTriggered: 0, lastProcessed: 0 };
      if (now - deb.lastProcessed < 80) return;
      gestureDebounceRef[handId] = { ...deb, lastProcessed: now };

      const result = classifyStaticGestureFromLandmarks(hand.processedLandmarks);
      setStaticGestureForHand(handId, result.gesture, result.confidence);

      if (result.gesture !== 'unknown') {
        anyActive = true;
        if (result.confidence < CONFIDENCE.STATIC_GESTURE_THRESHOLD) {
          anyLowConfidence = true;
        } else {
          const regionId = getHandRegion(handId);
          triggerPPTAction(handId, result.gesture, regionId);
        }
      } else {
        if (result.confidence < CONFIDENCE.LOW_CONFIDENCE_WARNING) {
          anyLowConfidence = true;
        }
      }
    });

    if (anyActive) {
      setLowConfidenceWarning(anyLowConfidence);
    } else {
      setLowConfidenceWarning(activeHandIds.length > 0 ? anyLowConfidence : false);
    }
  }, [
    activeHandIds,
    hands,
    setStaticGestureForHand,
    triggerPPTAction,
    setLowConfidenceWarning,
    getHandRegion,
  ]);
}
