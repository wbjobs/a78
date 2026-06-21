import { create } from 'zustand';
import type {
  HandData,
  HandId,
  StaticGestureType,
  SpatialGestureType,
  PPTState,
  RegionPPTState,
  TrajectoryPoint,
  HandRegionAssignment,
  RegionId,
  UserId,
} from '../../shared/types';
import {
  PPT_TOTAL_PAGES,
  PPT_DIRECTORY_PAGE,
  PPT_HOME_PAGE,
  DEFAULT_USER_ASSIGNMENT,
  USER_DISPLAY_NAMES,
} from '../utils/constants';

interface PerHandState {
  handData: HandData | null;
  staticGesture: StaticGestureType;
  staticGestureConfidence: number;
  spatialGesture: SpatialGestureType;
  spatialGestureConfidence: number;
  trajectory: TrajectoryPoint[];
  isRecordingTrajectory: boolean;
  lastGestureTime: number;
  lastSpatialGestureTime: number;
  userId?: UserId;
}

interface GestureHistoryItem {
  id: string;
  handId: HandId;
  userId?: UserId;
  regionId?: RegionId;
  type: string;
  label: string;
  gestureLabel: string;
  confidence: number;
  time: number;
  userDisplayName: string;
  color: string;
}

function createInitialPerHandState(): PerHandState {
  return {
    handData: null,
    staticGesture: 'unknown',
    staticGestureConfidence: 0,
    spatialGesture: 'unknown',
    spatialGestureConfidence: 0,
    trajectory: [],
    isRecordingTrajectory: false,
    lastGestureTime: 0,
    lastSpatialGestureTime: 0,
    userId: undefined,
  };
}

function createInitialRegionPPTState(): RegionPPTState {
  return {
    currentPage: PPT_HOME_PAGE,
    totalPages: PPT_TOTAL_PAGES,
    isFullscreen: false,
    mode: 'normal',
  };
}

function createInitialHandRegionAssignment(): HandRegionAssignment {
  const assignment: HandRegionAssignment = {};
  DEFAULT_USER_ASSIGNMENT.forEach((cfg, index) => {
    const pseudoHandId = `hand_${index}`;
    assignment[pseudoHandId] = {
      handId: pseudoHandId,
      userId: cfg.userId,
      regionId: cfg.regionId,
      color: cfg.color,
      displayName: cfg.displayName,
    };
  });
  return assignment;
}

const AVAILABLE_USER_SLOTS: UserId[] = ['user_A', 'user_B', 'user_C', 'user_D'];

interface AppState {
  hands: Record<HandId, PerHandState>;
  activeHandIds: HandId[];
  handRegionAssignment: HandRegionAssignment;
  availableUserSlots: UserId[];
  userIdToHandIdMap: Partial<Record<UserId, HandId>>;

  cameraEnabled: boolean;
  websocketConnected: boolean;
  modelLoaded: boolean;
  lowConfidenceWarning: boolean;

  pptState: PPTState;

  gestureHistory: GestureHistoryItem[];

  upsertHand: (data: HandData) => void;
  removeHand: (handId: HandId) => void;
  setStaticGestureForHand: (handId: HandId, g: StaticGestureType, conf: number) => void;
  setSpatialGestureForHand: (handId: HandId, g: SpatialGestureType, conf: number) => void;
  addTrajectoryPointForHand: (handId: HandId, p: TrajectoryPoint) => void;
  clearTrajectoryForHand: (handId: HandId) => void;
  setIsRecordingForHand: (handId: HandId, v: boolean) => void;

  assignHandToRegion: (handId: HandId, userId: UserId, regionId: RegionId) => void;
  unassignHand: (handId: HandId) => void;

  setCameraEnabled: (v: boolean) => void;
  setWebsocketConnected: (v: boolean) => void;
  setModelLoaded: (v: boolean) => void;
  setLowConfidenceWarning: (v: boolean) => void;
  setActiveRegion: (region: RegionId) => void;

  pptNextPage: (regionId: RegionId) => void;
  pptPrevPage: (regionId: RegionId) => void;
  pptToggleFullscreen: (regionId: RegionId) => void;
  pptGoToDirectory: (regionId: RegionId) => void;
  pptGoToHome: (regionId: RegionId) => void;
  pptGoToPage: (regionId: RegionId, page: number) => void;

  addGestureHistory: (handId: HandId, gesture: string, label: string, confidence: number) => void;

  getHandColor: (handId: HandId) => string;
  getHandDisplayName: (handId: HandId) => string;
  getHandRegion: (handId: HandId) => RegionId;
  getHandUserId: (handId: HandId) => UserId | undefined;
}

function genHistoryId() {
  return `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useAppStore = create<AppState>((set, get) => ({
  hands: {},
  activeHandIds: [],
  handRegionAssignment: createInitialHandRegionAssignment(),
  availableUserSlots: AVAILABLE_USER_SLOTS.slice(),
  userIdToHandIdMap: {},

  cameraEnabled: false,
  websocketConnected: false,
  modelLoaded: false,
  lowConfidenceWarning: false,

  pptState: {
    regions: {
      left: createInitialRegionPPTState(),
      center: createInitialRegionPPTState(),
      right: createInitialRegionPPTState(),
    },
    activeRegion: 'center',
  },

  gestureHistory: [],

  upsertHand: (data) =>
    set((s) => {
      const existing = s.hands[data.handId];
      const state: PerHandState = existing
        ? { ...existing, handData: data }
        : { ...createInitialPerHandState(), handData: data };

      if (!existing) {
        if (s.availableUserSlots.length > 0 && !data.userId) {
          const nextUserId = s.availableUserSlots[0];
          state.userId = nextUserId;
        }
      }

      const newHands = { ...s.hands, [data.handId]: state };
      const newActiveIds = Array.from(new Set([...s.activeHandIds, data.handId]));

      const newAssignments = { ...s.handRegionAssignment };
      let newUserSlotMap = { ...s.userIdToHandIdMap };
      let newAvailable = s.availableUserSlots;

      if (!existing && state.userId) {
        newAvailable = s.availableUserSlots.filter((u) => u !== state.userId);
        const existingConfig = Object.values(s.handRegionAssignment).find(
          (c) => c.userId === state.userId,
        );
        if (existingConfig) {
          delete newAssignments[existingConfig.handId];
          newAssignments[data.handId] = {
            ...existingConfig,
            handId: data.handId,
          };
          newUserSlotMap[state.userId] = data.handId;
        }
      }

      return {
        hands: newHands,
        activeHandIds: newActiveIds,
        handRegionAssignment: newAssignments,
        userIdToHandIdMap: newUserSlotMap,
        availableUserSlots: newAvailable,
      };
    }),

  removeHand: (handId) =>
    set((s) => {
      const hand = s.hands[handId];
      const newHands = { ...s.hands };
      delete newHands[handId];
      const newActiveIds = s.activeHandIds.filter((id) => id !== handId);

      let newAvailable = s.availableUserSlots;
      const newAssignments = { ...s.handRegionAssignment };
      const newUserSlotMap = { ...s.userIdToHandIdMap };

      if (hand?.userId) {
        newAvailable = Array.from(new Set([...s.availableUserSlots, hand.userId]));
      }
      if (newAssignments[handId]) {
        delete newAssignments[handId];
      }
      if (hand?.userId && newUserSlotMap[hand.userId] === handId) {
        delete newUserSlotMap[hand.userId];
      }

      return {
        hands: newHands,
        activeHandIds: newActiveIds,
        handRegionAssignment: newAssignments,
        userIdToHandIdMap: newUserSlotMap,
        availableUserSlots: newAvailable,
      };
    }),

  setStaticGestureForHand: (handId, g, conf) =>
    set((s) => {
      const existing = s.hands[handId] || createInitialPerHandState();
      return {
        hands: {
          ...s.hands,
          [handId]: {
            ...existing,
            staticGesture: g,
            staticGestureConfidence: conf,
            lastGestureTime: Date.now(),
          },
        },
      };
    }),

  setSpatialGestureForHand: (handId, g, conf) =>
    set((s) => {
      const existing = s.hands[handId] || createInitialPerHandState();
      return {
        hands: {
          ...s.hands,
          [handId]: {
            ...existing,
            spatialGesture: g,
            spatialGestureConfidence: conf,
            lastSpatialGestureTime: Date.now(),
          },
        },
      };
    }),

  addTrajectoryPointForHand: (handId, p) =>
    set((s) => {
      const existing = s.hands[handId] || createInitialPerHandState();
      return {
        hands: {
          ...s.hands,
          [handId]: {
            ...existing,
            trajectory: [...existing.trajectory, p].slice(-200),
          },
        },
      };
    }),

  clearTrajectoryForHand: (handId) =>
    set((s) => {
      const existing = s.hands[handId] || createInitialPerHandState();
      return {
        hands: {
          ...s.hands,
          [handId]: {
            ...existing,
            trajectory: [],
          },
        },
      };
    }),

  setIsRecordingForHand: (handId, v) =>
    set((s) => {
      const existing = s.hands[handId] || createInitialPerHandState();
      return {
        hands: {
          ...s.hands,
          [handId]: {
            ...existing,
            isRecordingTrajectory: v,
          },
        },
      };
    }),

  assignHandToRegion: (handId, userId, regionId) =>
    set((s) => {
      const state = get();
      const color = state.getHandColor(handId);
      const displayName = USER_DISPLAY_NAMES[userId];
      const newAssignments = {
        ...s.handRegionAssignment,
        [handId]: {
          handId,
          userId,
          regionId,
          color,
          displayName,
        },
      };

      const newHands = { ...s.hands };
      if (newHands[handId]) {
        newHands[handId] = { ...newHands[handId], userId };
      }

      const newUserSlotMap = { ...s.userIdToHandIdMap, [userId]: handId };
      Object.keys(newUserSlotMap).forEach((key) => {
        if (key !== userId && newUserSlotMap[key as UserId] === handId) {
          delete newUserSlotMap[key as UserId];
        }
      });

      let newAvailable = s.availableUserSlots.filter((u) => u !== userId);

      Object.values(newAssignments).forEach((cfg) => {
        if (cfg.handId !== handId && cfg.userId === userId) {
          delete newAssignments[cfg.handId];
        }
      });

      return {
        handRegionAssignment: newAssignments,
        hands: newHands,
        userIdToHandIdMap: newUserSlotMap,
        availableUserSlots: newAvailable,
      };
    }),

  unassignHand: (handId) =>
    set((s) => {
      const hand = s.hands[handId];
      const newAssignments = { ...s.handRegionAssignment };
      delete newAssignments[handId];
      let newAvailable = s.availableUserSlots;
      const newUserSlotMap = { ...s.userIdToHandIdMap };
      if (hand?.userId) {
        newAvailable = Array.from(new Set([...newAvailable, hand.userId]));
        if (newUserSlotMap[hand.userId] === handId) {
          delete newUserSlotMap[hand.userId];
        }
      }
      return {
        handRegionAssignment: newAssignments,
        availableUserSlots: newAvailable,
        userIdToHandIdMap: newUserSlotMap,
      };
    }),

  setCameraEnabled: (v) => set({ cameraEnabled: v }),
  setWebsocketConnected: (v) => set({ websocketConnected: v }),
  setModelLoaded: (v) => set({ modelLoaded: v }),
  setLowConfidenceWarning: (v) => set({ lowConfidenceWarning: v }),
  setActiveRegion: (region) =>
    set((s) => ({
      pptState: { ...s.pptState, activeRegion: region },
    })),

  pptNextPage: (regionId) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              mode: 'normal',
              currentPage: Math.min(region.currentPage + 1, region.totalPages - 1),
            },
          },
        },
      };
    }),
  pptPrevPage: (regionId) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              mode: 'normal',
              currentPage: Math.max(region.currentPage - 1, 0),
            },
          },
        },
      };
    }),
  pptToggleFullscreen: (regionId) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              isFullscreen: !region.isFullscreen,
            },
          },
        },
      };
    }),
  pptGoToDirectory: (regionId) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              mode: 'directory',
              currentPage: PPT_DIRECTORY_PAGE,
            },
          },
        },
      };
    }),
  pptGoToHome: (regionId) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              mode: 'home',
              currentPage: PPT_HOME_PAGE,
            },
          },
        },
      };
    }),
  pptGoToPage: (regionId, page) =>
    set((s) => {
      const region = s.pptState.regions[regionId];
      return {
        pptState: {
          ...s.pptState,
          regions: {
            ...s.pptState.regions,
            [regionId]: {
              ...region,
              mode: 'normal',
              currentPage: Math.max(0, Math.min(page, region.totalPages - 1)),
            },
          },
        },
      };
    }),

  addGestureHistory: (handId, gesture, label, confidence) => {
    const state = get();
    const userId = state.getHandUserId(handId);
    const displayName = state.getHandDisplayName(handId);
    const color = state.getHandColor(handId);
    const regionId = state.getHandRegion(handId);

    set((s) => ({
      gestureHistory: [
        {
          id: genHistoryId(),
          handId,
          userId,
          regionId,
          type: gesture,
          gestureLabel: GESTURE_LABEL_FALLBACK(gesture),
          label,
          confidence,
          time: Date.now(),
          userDisplayName: displayName,
          color,
        },
        ...s.gestureHistory,
      ].slice(0, 20),
    }));
  },

  getHandColor: (handId) => {
    const s = get();
    const cfg = s.handRegionAssignment[handId];
    if (cfg) return cfg.color;
    const hand = s.hands[handId];
    const userId = hand?.userId;
    if (userId) {
      const defaultConfig = DEFAULT_USER_ASSIGNMENT.find((c) => c.userId === userId);
      if (defaultConfig) return defaultConfig.color;
    }
    return '#888888';
  },

  getHandDisplayName: (handId) => {
    const s = get();
    const cfg = s.handRegionAssignment[handId];
    if (cfg?.displayName) return cfg.displayName;
    const hand = s.hands[handId];
    if (hand?.userId) return USER_DISPLAY_NAMES[hand.userId];
    return handId;
  },

  getHandRegion: (handId) => {
    const s = get();
    const cfg = s.handRegionAssignment[handId];
    if (cfg) return cfg.regionId;
    const hand = s.hands[handId];
    const userId = hand?.userId;
    if (userId) {
      const defaultConfig = DEFAULT_USER_ASSIGNMENT.find((c) => c.userId === userId);
      if (defaultConfig) return defaultConfig.regionId;
    }
    return 'center';
  },

  getHandUserId: (handId) => {
    const s = get();
    const cfg = s.handRegionAssignment[handId];
    if (cfg?.userId) return cfg.userId;
    return s.hands[handId]?.userId;
  },
}));

function GESTURE_LABEL_FALLBACK(type: string): string {
  const map: Record<string, string> = {
    fist: '握拳',
    open_palm: '张开手掌',
    point_up: '食指指天',
    circle: '画圆圈',
    triangle: '画三角形',
    unknown: '未知手势',
  };
  return map[type] || type;
}
