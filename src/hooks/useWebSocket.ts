import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import type {
  TrajectoryPoint,
  GestureResultMessage,
  StaticGestureMessage,
  RegionActionMessage,
  HandId,
  RegionId,
} from '../../shared/types';
import { WEBSOCKET_CONFIG } from '../utils/constants';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const setConnected = useAppStore((s) => s.setWebsocketConnected);
  const setSpatialGestureForHand = useAppStore((s) => s.setSpatialGestureForHand);

  const connect = useCallback(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname || 'localhost';
      const wsUrl = `${protocol}//${host}:${WEBSOCKET_CONFIG.PORT}/ws`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to server');
        setConnected(true);
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'gesture_result') {
            const result = msg as GestureResultMessage;
            if (result.handId) {
              setSpatialGestureForHand(result.handId, result.gesture, result.confidence);
            }
          } else if (msg.type === 'region_action') {
            const regionMsg = msg as RegionActionMessage;
            console.log('[WS] Region action:', regionMsg);
          } else if (msg.type === 'static_gesture') {
            const _static = msg as StaticGestureMessage;
            console.log('[WS] Static gesture broadcast:', _static.gesture);
          } else if (msg.type === 'status') {
            console.log('[WS] Status:', msg);
          }
        } catch (e) {
          console.error('[WS] Parse error:', e);
        }
      };

      ws.onerror = (err) => {
        console.error('[WS] Error:', err);
        setConnected(false);
      };

      ws.onclose = () => {
        console.log('[WS] Disconnected, will reconnect...');
        setConnected(false);
        wsRef.current = null;
        if (!reconnectTimerRef.current) {
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            connect();
          }, WEBSOCKET_CONFIG.RECONNECT_INTERVAL_MS);
        }
      };
    } catch (err) {
      console.error('[WS] Failed to create connection:', err);
    }
  }, [setConnected, setSpatialGestureForHand]);

  const disconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnected(false);
  }, [setConnected]);

  const sendTrajectory = useCallback(
    (handId: HandId, regionId: RegionId, points: TrajectoryPoint[], isComplete: boolean) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'trajectory',
            handId,
            regionId,
            points,
            isComplete,
          }),
        );
      }
    },
    [],
  );

  const sendStaticGesture = useCallback((handId: HandId, regionId: RegionId, gesture: string, confidence: number) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'static_gesture',
          handId,
          regionId,
          gesture,
          confidence,
        }),
      );
    }
  }, []);

  const sendRegionAction = useCallback(
    (
      handId: HandId,
      regionId: RegionId,
      action: 'next_page' | 'prev_page' | 'toggle_fullscreen' | 'goto_directory' | 'goto_home',
      gestureType: 'static' | 'spatial',
      gesture: string,
      confidence: number,
    ) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'region_action',
            handId,
            regionId,
            action,
            gestureType,
            gesture,
            confidence,
            timestamp: Date.now(),
          }),
        );
      }
    },
    [],
  );

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return { sendTrajectory, sendStaticGesture, sendRegionAction, connect, disconnect };
}
