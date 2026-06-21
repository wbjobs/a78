export type HandId = string;
export type RegionId = 'left' | 'center' | 'right';
export type UserId = 'user_A' | 'user_B' | 'user_C' | 'user_D';

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  handId: HandId;
  userId?: UserId;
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

export interface LabeledTrajectoryPoint extends TrajectoryPoint {
  handId: HandId;
  color: string;
}

export type StaticGestureType = 'fist' | 'open_palm' | 'point_up' | 'unknown';

export type SpatialGestureType = 'circle' | 'triangle' | 'unknown';

export type PPTMode = 'normal' | 'directory' | 'home';

export interface RegionPPTState {
  currentPage: number;
  totalPages: number;
  isFullscreen: boolean;
  mode: PPTMode;
}

export interface PPTState {
  regions: Record<RegionId, RegionPPTState>;
  activeRegion: RegionId;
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

export interface HandToRegionMapping {
  handId: HandId;
  userId?: UserId;
  regionId: RegionId;
  color: string;
  displayName: string;
}

export interface HandRegionAssignment {
  [handId: string]: HandToRegionMapping;
}

export interface UserAssignment {
  userId: UserId;
  handId?: HandId;
  regionId: RegionId;
  color: string;
  displayName: string;
}

export interface WSMessage {
  type: 'trajectory' | 'gesture_result' | 'static_gesture' | 'status' | 'hand_mapping' | 'region_action';
  [key: string]: unknown;
}

export interface TrajectoryMessage extends WSMessage {
  type: 'trajectory';
  handId: HandId;
  regionId?: RegionId;
  points: TrajectoryPoint[];
  isComplete: boolean;
}

export interface GestureResultMessage extends WSMessage {
  type: 'gesture_result';
  handId: HandId;
  regionId?: RegionId;
  gesture: SpatialGestureType;
  confidence: number;
  timestamp: number;
}

export interface StaticGestureMessage extends WSMessage {
  type: 'static_gesture';
  handId: HandId;
  regionId?: RegionId;
  gesture: StaticGestureType;
  confidence: number;
}

export interface RegionActionMessage extends WSMessage {
  type: 'region_action';
  handId: HandId;
  regionId: RegionId;
  action: 'next_page' | 'prev_page' | 'toggle_fullscreen' | 'goto_directory' | 'goto_home';
  gestureType: 'static' | 'spatial';
  gesture: StaticGestureType | SpatialGestureType;
  confidence: number;
  timestamp: number;
}

export interface HandMappingMessage extends WSMessage {
  type: 'hand_mapping';
  assignments: HandRegionAssignment;
}
