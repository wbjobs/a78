import { useEffect, useRef, useCallback } from 'react';
import { Hands, type Results } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { useAppStore } from '../store/useAppStore';
import type { HandData, HandLandmark } from '../../shared/types';

interface UseHandTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  onResults?: (results: Results) => void;
}

export function useHandTracking({ videoRef, onResults }: UseHandTrackingOptions) {
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const setHandData = useAppStore((s) => s.setHandData);
  const setModelLoaded = useAppStore((s) => s.setModelLoaded);
  const setCameraEnabled = useAppStore((s) => s.setCameraEnabled);

  const handleResults = useCallback(
    (results: Results) => {
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0] as HandLandmark[];
        const handedness =
          results.multiHandedness?.[0]?.label === 'Left' ? 'Left' : 'Right';
        const handData: HandData = {
          landmarks,
          handedness,
          timestamp: Date.now(),
        };
        setHandData(handData);
      } else {
        setHandData(null);
      }
      if (onResults) onResults(results);
    },
    [setHandData, onResults],
  );

  const start = useCallback(async () => {
    if (!videoRef.current) return;

    try {
      const hands = new Hands({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5,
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
    setCameraEnabled(false);
    setHandData(null);
  }, [videoRef, setCameraEnabled, setHandData]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return { start, stop };
}
