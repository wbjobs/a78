export const GESTURE_THRESHOLDS = {
  FIST_DISTANCE_RATIO: 0.4,
  OPEN_PALM_DISTANCE_RATIO: 0.75,
  FINGER_EXTENDED_ANGLE: 160,
  FINGER_CLOSED_ANGLE: 90,
  POINT_UP_VERTICAL_DIFF: 0.15,
};

export const TRAJECTORY_CONFIG = {
  MIN_POINTS: 15,
  MAX_POINTS: 200,
  RESAMPLE_SIZE: 64,
  STATIONARY_THRESHOLD: 0.005,
  TRAJECTORY_TIMEOUT_MS: 2000,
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
