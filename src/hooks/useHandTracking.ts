import { useEffect, useRef, useCallback } from 'react';
import { Hands, type Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { useAppStore } from '../store/useAppStore';
import type { HandData, HandLandmark, HandId } from '../../shared/types';
import { MovingAverageFilter, ExponentialSmoothingFilter, normalizeToPalmCenter } from '../utils/gestureMath';
import { TRAJECTORY_CONFIG, HAND_TRACKING_CONFIG } from '../utils/constants';

interface UseHandTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  onResults?: (results: Results) => void;
}

interface PerHandFilters {
  movingAvg: MovingAverageFilter;
  expSmoothing: ExponentialSmoothingFilter;
  lastSeen: number;
  stableId?: HandId;
}

const HAND_STABLE_TIMEOUT = 2000;

function generateHandId(): HandId {
  return `hand_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useHandTracking({ videoRef, onResults }: UseHandTrackingOptions) {
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const upsertHand = useAppStore((s) => s.upsertHand);
  const removeHand = useAppStore((s) => s.removeHand);
  const setModelLoaded = useAppStore((s) => s.setModelLoaded);
  const setCameraEnabled = useAppStore((s) => s.setCameraEnabled);

  const filtersMapRef = useRef<Map<number, PerHandFilters>>(new Map());
  const stableIdIndexRef = useRef(0);
  const lastReportedIdsRef = useRef<Set<HandId>>(new Set());

  const handleResults = useCallback(
    (results: Results) => {
      const now = Date.now();

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const seenHandFingers = new Set<number>();
        const newHandIds: HandId[] = [];

        results.multiHandLandmarks.forEach((rawLandmarks, idx) => {
          const handedness =
            results.multiHandedness?.[idx]?.label === 'Left' ? 'Left' : 'Right';
          const rawLm = rawLandmarks as HandLandmark[];

          const indexTip = rawLm[8];
          const fingerKey = Math.round(indexTip.x * 1000) * 1000 + Math.round(indexTip.y * 1000);
          seenHandFingers.add(fingerKey);

          let filters = filtersMapRef.current.get(fingerKey);
          if (!filters) {
            filters = {
              movingAvg: new MovingAverageFilter(TRAJECTORY_CONFIG.SMOOTHING_WINDOW_SIZE),
              expSmoothing: new ExponentialSmoothingFilter(0.35),
              lastSeen: now,
              stableId: `hand_${++stableIdIndexRef.current}`,
            };
            filtersMapRef.current.set(fingerKey, filters);
          }
          filters.lastSeen = now;

          const smoothed1 = filters.movingAvg.apply(rawLm);
          const smoothed2 = filters.expSmoothing.apply(smoothed1);
          const processedLandmarks = normalizeToPalmCenter(smoothed2);

          const handId = filters.stableId!;
          const handData: HandData = {
            handId,
            landmarks: rawLm,
            processedLandmarks,
            handedness,
            timestamp: now,
          };
          upsertHand(handData);
          newHandIds.push(handId);
        });

        const deadKeys: number[] = [];
        filtersMapRef.current.forEach((filters, key) => {
          if (!seenHandFingers.has(key) && now - filters.lastSeen > HAND_STABLE_TIMEOUT) {
            deadKeys.push(key);
            if (filters.stableId) {
              removeHand(filters.stableId);
            }
          }
        });
        deadKeys.forEach((k) => filtersMapRef.current.delete(k));

        const newSet = new Set(newHandIds);
        lastReportedIdsRef.current.forEach((id) => {
          if (!newSet.has(id)) {
            removeHand(id);
          }
        });
        lastReportedIdsRef.current = newSet;
      } else {
        filtersMapRef.current.forEach((f) => {
          f.movingAvg.reset();
          f.expSmoothing.reset();
        });
        filtersMapRef.current.clear();
        lastReportedIdsRef.current.forEach((id) => removeHand(id));
        lastReportedIdsRef.current.clear();
      }

      if (onResults) onResults(results);
    },
    [upsertHand, removeHand, onResults],
  );

  const start = useCallback(async () => {
    if (!videoRef.current) return;

    filtersMapRef.current.forEach((f) => {
      f.movingAvg.reset();
      f.expSmoothing.reset();
    });
    filtersMapRef.current.clear();
    stableIdIndexRef.current = 0;

    try {
      const hands = new Hands({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      hands.setOptions({
        maxNumHands: HAND_TRACKING_CONFIG.MAX_NUM_HANDS,
        modelComplexity: HAND_TRACKING_CONFIG.MODEL_COMPLEXITY as 0 | 1,
        minDetectionConfidence: HAND_TRACKING_CONFIG.MIN_DETECTION_CONFIDENCE,
        minTrackingConfidence: HAND_TRACKING_CONFIG.MIN_TRACKING_CONFIDENCE,
      });

      hands.onResults(handleResults);
      handsRef.current = hands;

      await hands.initialize();
      setModelLoaded(true);

      const camera = new Camera(videoRef.current, {
        onFrame: async () => {
          if (handsRef.current && videoRef.current) {
            await handsRef.current.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      cameraRef.current = camera;
      await camera.start();
      setCameraEnabled(true);
    } catch (err) {
      console.error('Failed to start hand tracking:', err);
      setCameraEnabled(false);
      setModelLoaded(false);
    }
  }, [videoRef, handleResults, setCameraEnabled, setModelLoaded]);

  const stop = useCallback(() => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
    if (handsRef.current) {
      handsRef.current.close();
      handsRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    filtersMapRef.current.forEach((f) => {
      f.movingAvg.reset();
      f.expSmoothing.reset();
    });
    filtersMapRef.current.clear();
    lastReportedIdsRef.current.forEach((id) => removeHand(id));
    lastReportedIdsRef.current.clear();
    setCameraEnabled(false);
  }, [videoRef, setCameraEnabled, removeHand]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return { start, stop };
}
