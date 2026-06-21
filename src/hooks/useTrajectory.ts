import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { TRAJECTORY_CONFIG, CONFIDENCE } from '../utils/constants';
import type { TrajectoryPoint, HandId, RegionId } from '../../shared/types';
import { distance2D } from '../utils/gestureMath';

interface UseTrajectoryOptions {
  sendTrajectory: (handId: HandId, regionId: RegionId, points: TrajectoryPoint[], isComplete: boolean) => void;
}

interface PerHandRecording {
  lastPoint: { x: number; y: number } | null;
  isRecording: boolean;
  stationaryFrames: number;
  lastSpatialTime: number;
  lastSpatialGesture: string;
}

const perHandState: Partial<Record<HandId, PerHandRecording>> = {};

function getHandState(handId: HandId): PerHandRecording {
  if (!perHandState[handId]) {
    perHandState[handId] = {
      lastPoint: null,
      isRecording: false,
      stationaryFrames: 0,
      lastSpatialTime: 0,
      lastSpatialGesture: 'unknown',
    };
  }
  return perHandState[handId]!;
}

export function useTrajectory({ sendTrajectory }: UseTrajectoryOptions) {
  const hands = useAppStore((s) => s.hands);
  const activeHandIds = useAppStore((s) => s.activeHandIds);
  const getHandRegion = useAppStore((s) => s.getHandRegion);
  const getHandColor = useAppStore((s) => s.getHandColor);
  const getHandDisplayName = useAppStore((s) => s.getHandDisplayName);
  const addTrajectoryPointForHand = useAppStore((s) => s.addTrajectoryPointForHand);
  const clearTrajectoryForHand = useAppStore((s) => s.clearTrajectoryForHand);
  const setIsRecordingForHand = useAppStore((s) => s.setIsRecordingForHand);
  const pptGoToDirectory = useAppStore((s) => s.pptGoToDirectory);
  const pptGoToHome = useAppStore((s) => s.pptGoToHome);
  const addGestureHistory = useAppStore((s) => s.addGestureHistory);
  const setLowConfidenceWarning = useAppStore((s) => s.setLowConfidenceWarning);
  const setSpatialGestureForHand = useAppStore((s) => s.setSpatialGestureForHand);

  const stopRecordingForHand = useCallback(
    (handId: HandId) => {
      const st = getHandState(handId);
      if (st.isRecording) {
        const currentTraj = useAppStore.getState().hands[handId]?.trajectory || [];
        const regionId = useAppStore.getState().getHandRegion(handId);
        if (currentTraj.length >= TRAJECTORY_CONFIG.MIN_POINTS) {
          sendTrajectory(handId, regionId, currentTraj, true);
        }
        st.isRecording = false;
        setIsRecordingForHand(handId, false);
        st.lastPoint = null;
        st.stationaryFrames = 0;
        const hid = handId;
        setTimeout(() => {
          clearTrajectoryForHand(hid);
        }, 1200);
      }
    },
    [sendTrajectory, clearTrajectoryForHand, setIsRecordingForHand],
  );

  useEffect(() => {
    activeHandIds.forEach((handId) => {
      const handState = getHandState(handId);
      const handEntry = hands[handId];
      const handData = handEntry?.handData;
      const staticGesture = handEntry?.staticGesture;
      const trajectory = handEntry?.trajectory || [];
      const spatialGesture = handEntry?.spatialGesture;
      const spatialConfidence = handEntry?.spatialGestureConfidence;

      const regionId = getHandRegion(handId);
      const displayName = getHandDisplayName(handId);

      if (
        spatialGesture !== 'unknown' &&
        spatialGesture !== handState.lastSpatialGesture
      ) {
        handState.lastSpatialGesture = spatialGesture;
        if (spatialConfidence >= CONFIDENCE.SPATIAL_GESTURE_THRESHOLD) {
          const now = Date.now();
          if (now - handState.lastSpatialTime > 2000) {
            if (spatialGesture === 'circle') {
              pptGoToDirectory(regionId);
              addGestureHistory(handId, 'circle', `${displayName} 画圆圈 → ${regionId}目录页`, spatialConfidence);
            } else if (spatialGesture === 'triangle') {
              pptGoToHome(regionId);
              addGestureHistory(handId, 'triangle', `${displayName} 画三角形 → ${regionId}首页`, spatialConfidence);
            }
            handState.lastSpatialTime = now;
            setLowConfidenceWarning(false);
            setSpatialGestureForHand(handId, spatialGesture, spatialConfidence);
          }
        } else if (
          spatialConfidence >= CONFIDENCE.LOW_CONFIDENCE_WARNING &&
          spatialConfidence < CONFIDENCE.SPATIAL_GESTURE_THRESHOLD
        ) {
          setLowConfidenceWarning(true);
        }
      }

      if (!handData) {
        if (handState.isRecording) {
          handState.stationaryFrames++;
          if (handState.stationaryFrames > 15) {
            stopRecordingForHand(handId);
          }
        }
        return;
      }

      const indexTip = handData.landmarks[8];
      const currentX = indexTip.x;
      const currentY = indexTip.y;

      if (staticGesture === 'point_up') {
        if (handState.lastPoint) {
          const dist = distance2D(
            handState.lastPoint.x,
            handState.lastPoint.y,
            currentX,
            currentY,
          );

          if (dist > TRAJECTORY_CONFIG.STATIONARY_THRESHOLD) {
            handState.stationaryFrames = 0;
            if (!handState.isRecording) {
              handState.isRecording = true;
              setIsRecordingForHand(handId, true);
              clearTrajectoryForHand(handId);
            }
            const point: TrajectoryPoint = {
              x: currentX,
              y: currentY,
              timestamp: Date.now(),
            };
            addTrajectoryPointForHand(handId, point);

            const rId = getHandRegion(handId);
            if (trajectory.length > 0 && trajectory.length % 20 === 0) {
              sendTrajectory(handId, rId, [...trajectory, point], false);
            }
          } else {
            handState.stationaryFrames++;
            if (handState.stationaryFrames > 25 && handState.isRecording) {
              stopRecordingForHand(handId);
            }
          }
        }
        handState.lastPoint = { x: currentX, y: currentY };
      } else {
        if (handState.isRecording) {
          handState.stationaryFrames++;
          if (handState.stationaryFrames > 10) {
            stopRecordingForHand(handId);
          }
        } else {
          handState.lastPoint = null;
        }
      }
    });
  }, [
    activeHandIds,
    hands,
    getHandRegion,
    getHandDisplayName,
    addTrajectoryPointForHand,
    clearTrajectoryForHand,
    setIsRecordingForHand,
    sendTrajectory,
    pptGoToDirectory,
    pptGoToHome,
    addGestureHistory,
    setLowConfidenceWarning,
    setSpatialGestureForHand,
    stopRecordingForHand,
    getHandColor,
  ]);

  return { stopRecordingForHand };
}
