import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { TRAJECTORY_CONFIG, CONFIDENCE } from '../utils/constants';
import type { TrajectoryPoint } from '../../shared/types';
import { distance2D } from '../utils/gestureMath';

interface UseTrajectoryOptions {
  sendTrajectory: (points: TrajectoryPoint[], isComplete: boolean) => void;
}

export function useTrajectory({ sendTrajectory }: UseTrajectoryOptions) {
  const handData = useAppStore((s) => s.handData);
  const staticGesture = useAppStore((s) => s.staticGesture);
  const addTrajectoryPoint = useAppStore((s) => s.addTrajectoryPoint);
  const clearTrajectory = useAppStore((s) => s.clearTrajectory);
  const trajectory = useAppStore((s) => s.trajectory);
  const setIsRecording = useAppStore((s) => s.setIsRecordingTrajectory);
  const pptGoToDirectory = useAppStore((s) => s.pptGoToDirectory);
  const pptGoToHome = useAppStore((s) => s.pptGoToHome);
  const addGestureHistory = useAppStore((s) => s.addGestureHistory);
  const spatialGesture = useAppStore((s) => s.spatialGesture);
  const spatialConfidence = useAppStore((s) => s.spatialGestureConfidence);
  const setLowConfidenceWarning = useAppStore((s) => s.setLowConfidenceWarning);

  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const isRecordingRef = useRef(false);
  const stationaryFramesRef = useRef(0);
  const lastGestureRef = useRef(spatialGesture);
  const lastSpatialGestureTimeRef = useRef(0);

  useEffect(() => {
    if (
      spatialGesture !== 'unknown' &&
      spatialGesture !== lastGestureRef.current
    ) {
      if (spatialConfidence >= CONFIDENCE.SPATIAL_GESTURE_THRESHOLD) {
        const now = Date.now();
        if (now - lastSpatialGestureTimeRef.current > 2000) {
          if (spatialGesture === 'circle') {
            pptGoToDirectory();
            addGestureHistory('circle', '画圆圈 → 目录页');
          } else if (spatialGesture === 'triangle') {
            pptGoToHome();
            addGestureHistory('triangle', '画三角形 → 首页');
          }
          lastSpatialGestureTimeRef.current = now;
          setLowConfidenceWarning(false);
        }
      } else if (
        spatialConfidence >= CONFIDENCE.LOW_CONFIDENCE_WARNING &&
        spatialConfidence < CONFIDENCE.SPATIAL_GESTURE_THRESHOLD
      ) {
        setLowConfidenceWarning(true);
      }
    } else if (
      spatialGesture === 'unknown' &&
      spatialConfidence > 0 &&
      spatialConfidence < CONFIDENCE.LOW_CONFIDENCE_WARNING
    ) {
      setLowConfidenceWarning(true);
    }
    lastGestureRef.current = spatialGesture;
  }, [
    spatialGesture,
    spatialConfidence,
    pptGoToDirectory,
    pptGoToHome,
    addGestureHistory,
    setLowConfidenceWarning,
  ]);

  const stopRecording = useCallback(() => {
    if (isRecordingRef.current) {
      const currentTraj = useAppStore.getState().trajectory;
      if (currentTraj.length >= TRAJECTORY_CONFIG.MIN_POINTS) {
        sendTrajectory(currentTraj, true);
      }
      isRecordingRef.current = false;
      setIsRecording(false);
      lastPointRef.current = null;
      stationaryFramesRef.current = 0;
      setTimeout(() => {
        clearTrajectory();
      }, 1200);
    }
  }, [sendTrajectory, clearTrajectory, setIsRecording]);

  useEffect(() => {
    if (!handData) {
      if (isRecordingRef.current) {
        stationaryFramesRef.current++;
        if (stationaryFramesRef.current > 15) {
          stopRecording();
        }
      }
      return;
    }

    const indexTip = handData.landmarks[8];
    const currentX = indexTip.x;
    const currentY = indexTip.y;

    if (staticGesture === 'point_up') {
      if (lastPointRef.current) {
        const dist = distance2D(
          lastPointRef.current.x,
          lastPointRef.current.y,
          currentX,
          currentY,
        );

        if (dist > TRAJECTORY_CONFIG.STATIONARY_THRESHOLD) {
          stationaryFramesRef.current = 0;
          if (!isRecordingRef.current) {
            isRecordingRef.current = true;
            setIsRecording(true);
            clearTrajectory();
          }
          const point: TrajectoryPoint = {
            x: currentX,
            y: currentY,
            timestamp: Date.now(),
          };
          addTrajectoryPoint(point);

          if (trajectory.length > 0 && trajectory.length % 20 === 0) {
            sendTrajectory([...trajectory, point], false);
          }
        } else {
          stationaryFramesRef.current++;
          if (stationaryFramesRef.current > 25 && isRecordingRef.current) {
            stopRecording();
          }
        }
      }
      lastPointRef.current = { x: currentX, y: currentY };
    } else {
      if (isRecordingRef.current) {
        stationaryFramesRef.current++;
        if (stationaryFramesRef.current > 10) {
          stopRecording();
        }
      } else {
        lastPointRef.current = null;
      }
    }
  }, [
    handData,
    staticGesture,
    trajectory,
    addTrajectoryPoint,
    clearTrajectory,
    sendTrajectory,
    setIsRecording,
    stopRecording,
  ]);

  return { stopRecording };
}
