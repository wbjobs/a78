import type { RegionId, UserId } from '../../shared/types';

export const GESTURE_THRESHOLDS = {
  FIST_DISTANCE_RATIO: 0.4,
  OPEN_PALM_DISTANCE_RATIO: 0.75,
  FINGER_EXTENDED_ANGLE: 160,
  FINGER_CLOSED_ANGLE: 90,
  POINT_UP_VERTICAL_DIFF: 0.15,
};

export const CONFIDENCE = {
  STATIC_GESTURE_THRESHOLD: 0.7,
  SPATIAL_GESTURE_THRESHOLD: 0.7,
  LOW_CONFIDENCE_WARNING: 0.5,
};

export const TRAJECTORY_CONFIG = {
  MIN_POINTS: 15,
  MAX_POINTS: 200,
  RESAMPLE_SIZE: 64,
  STATIONARY_THRESHOLD: 0.005,
  TRAJECTORY_TIMEOUT_MS: 2000,
  SMOOTHING_WINDOW_SIZE: 5,
};

export const WEBSOCKET_CONFIG = {
  PORT: 8080,
  RECONNECT_INTERVAL_MS: 3000,
  HEARTBEAT_INTERVAL_MS: 15000,
};

export const COLORS = {
  PRIMARY: '#00F0FF',
  SECONDARY: '#0A1628',
  ACCENT_ORANGE: '#FF6B35',
  SUCCESS_GREEN: '#00FF88',
  WARNING_YELLOW: '#FFD700',
  ERROR_RED: '#FF4444',
};

export const MULTI_USER_COLORS: Record<UserId, string> = {
  user_A: '#00F0FF',
  user_B: '#FF6B35',
  user_C: '#A855F7',
  user_D: '#22C55E',
};

export const REGION_COLORS: Record<RegionId, string> = {
  left: '#00F0FF',
  center: '#FF6B35',
  right: '#A855F7',
};

export const USER_DISPLAY_NAMES: Record<UserId, string> = {
  user_A: '用户 A',
  user_B: '用户 B',
  user_C: '用户 C',
  user_D: '用户 D',
};

export const REGION_DISPLAY_NAMES: Record<RegionId, string> = {
  left: '左屏',
  center: '中屏',
  right: '右屏',
};

export const HAND_TRACKING_CONFIG = {
  MAX_NUM_HANDS: 4,
  MODEL_COMPLEXITY: 1,
  MIN_DETECTION_CONFIDENCE: 0.7,
  MIN_TRACKING_CONFIDENCE: 0.55,
};

export const GESTURE_LABELS: Record<string, string> = {
  fist: '握拳',
  open_palm: '张开手掌',
  point_up: '食指指天',
  circle: '画圆圈',
  triangle: '画三角形',
  unknown: '未知手势',
};

export const PPT_TOTAL_PAGES = 8;
export const PPT_DIRECTORY_PAGE = 0;
export const PPT_HOME_PAGE = 1;

export const DEFAULT_USER_ASSIGNMENT: Array<{ userId: UserId; regionId: RegionId; displayName: string; color: string }> = [
  { userId: 'user_A', regionId: 'left', displayName: '用户 A', color: MULTI_USER_COLORS.user_A },
  { userId: 'user_B', regionId: 'center', displayName: '用户 B', color: MULTI_USER_COLORS.user_B },
  { userId: 'user_C', regionId: 'right', displayName: '用户 C', color: MULTI_USER_COLORS.user_C },
];
