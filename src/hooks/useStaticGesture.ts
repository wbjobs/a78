import { useEffect, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  getPalmCenter,
  distance,
  isFingerExtended,
  isThumbExtended,
  getPalmSize,
} from '../utils/gestureMath';
import { GESTURE_THRESHOLDS } from '../utils/constants';
import type { StaticGestureType, StaticGestureResult } from '../../shared/types';

export function classifyStaticGesture(): StaticGestureResult {
  const handData = useAppStore.getState().handData;
  if (!handData) return { gesture: 'unknown', confidence: 0 };

  const { landmarks } = handData;
  const palmCenter = getPalmCenter(landmarks);
  const palmSize = getPalmSize(landmarks);

  if (palmSize === 0) return { gesture: 'unknown', confidence: 0 };

  const fingertipIndices = [8, 12, 16, 20];
  const pipIndices = [6, 10, 14, 18];
  const mcpIndices = [5, 9, 13, 17];

  const extendedFingers: boolean[] = [];
  let totalFingerDistance = 0;

  for (let i = 0; i < 4; i++) {
    const tip = landmarks[fingertipIndices[i]];
    const distToPalm = distance(tip, palmCenter) / palmSize;
    totalFingerDistance += distToPalm;
    extendedFingers.push(
      isFingerExtended(landmarks, fingertipIndices[i], pipIndices[i], mcpIndices[i]),
    );
  }

  const thumbExtended = isThumbExtended(landmarks);
  const avgDistRatio = totalFingerDistance / 4;
  const extendedCount = extendedFingers.filter(Boolean).length;

  if (extendedCount === 0 && avgDistRatio < GESTURE_THRESHOLDS.FIST_DISTANCE_RATIO) {
    return { gesture: 'fist', confidence: 0.85 };
  }

  if (
    extendedCount === 4 &&
    thumbExtended &&
    avgDistRatio > GESTURE_THRESHOLDS.OPEN_PALM_DISTANCE_RATIO
  ) {
    return { gesture: 'open_palm', confidence: 0.9 };
  }

  if (extendedCount === 1 && extendedFingers[0] && !extendedFingers[1] && !extendedFingers[2] && !extendedFingers[3]) {
    const indexTip = landmarks[8];
    const otherTips = [12, 16, 20].map((i) => landmarks[i]);
    const avgOtherY = otherTips.reduce((a, t) => a + t.y, 0) / 3;
    const verticalDiff = avgOtherY - indexTip.y;

    if (verticalDiff > GESTURE_THRESHOLDS.POINT_UP_VERTICAL_DIFF) {
      return { gesture: 'point_up', confidence: 0.8 };
    }
  }

  return { gesture: 'unknown', confidence: 0.3 };
}

export function useStaticGesture() {
  const handData = useAppStore((s) => s.handData);
  const setStaticGesture = useAppStore((s) => s.setStaticGesture);
  const addGestureHistory = useAppStore((s) => s.addGestureHistory);
  const pptNextPage = useAppStore((s) => s.pptNextPage);
  const pptPrevPage = useAppStore((s) => s.pptPrevPage);
  const pptToggleFullscreen = useAppStore((s) => s.pptToggleFullscreen);
  const lastGestureTime = useAppStore((s) => s.lastGestureTime);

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
    if (!handData) return;

    const result = classifyStaticGesture();
    setStaticGesture(result.gesture, result.confidence);

    if (result.gesture !== 'unknown' && result.confidence > 0.6) {
      triggerPPTAction(result.gesture);
    }
  }, [handData, setStaticGesture, triggerPPTAction]);
}
