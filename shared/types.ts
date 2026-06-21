export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  landmarks: HandLandmark[];
  processedLandmarks: HandLandmark[];
  handedness: 'Left' | 'Right';
  timestamp: number;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  timestamp: number;
}

export type StaticGestureType = 'fist' | 'open_palm' | 'point_up' | 'unknown';

export type SpatialGestureType = 'circle' | 'triangle' | 'unknown';

export type PPTMode = 'normal' | 'directory' | 'home';

export interface PPTState {
  currentPage: number;
  totalPages: number;
  isFullscreen: boolean;
  mode: PPTMode;
}

export interface StaticGestureResult {
  gesture: StaticGestureType;
  confidence: number;
}

export interface SpatialGestureResult {
  gesture: SpatialGestureType;
  confidence: number;
  timestamp: number;
}

export interface WSMessage {
  type: 'trajectory' | 'gesture_result' | 'static_gesture' | 'status';
  [key: string]: unknown;
}

export interface TrajectoryMessage extends WSMessage {
  type: 'trajectory';
  points: TrajectoryPoint[];
  isComplete: boolean;
}

export interface GestureResultMessage extends WSMessage {
  type: 'gesture_result';
  gesture: SpatialGestureType;
  confidence: number;
  timestamp: number;
}

export interface StaticGestureMessage extends WSMessage {
  type: 'static_gesture';
  gesture: StaticGestureType;
  confidence: number;
}
