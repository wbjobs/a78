import { create } from 'zustand';
import type {
  HandData,
  StaticGestureType,
  SpatialGestureType,
  PPTState,
  TrajectoryPoint,
} from '../../shared/types';
import { PPT_TOTAL_PAGES, PPT_DIRECTORY_PAGE, PPT_HOME_PAGE } from '../utils/constants';

interface AppState {
  handData: HandData | null;
  staticGesture: StaticGestureType;
  staticGestureConfidence: number;
  spatialGesture: SpatialGestureType;
  spatialGestureConfidence: number;
  trajectory: TrajectoryPoint[];
  isRecordingTrajectory: boolean;
  cameraEnabled: boolean;
  websocketConnected: boolean;
  modelLoaded: boolean;
  lastGestureTime: number;
  pptState: PPTState;
  gestureHistory: Array<{ type: string; label: string; time: number }>;
  lowConfidenceWarning: boolean;

  setHandData: (data: HandData | null) => void;
  setStaticGesture: (g: StaticGestureType, conf: number) => void;
  setSpatialGesture: (g: SpatialGestureType, conf: number) => void;
  addTrajectoryPoint: (p: TrajectoryPoint) => void;
  clearTrajectory: () => void;
  setIsRecordingTrajectory: (v: boolean) => void;
  setCameraEnabled: (v: boolean) => void;
  setWebsocketConnected: (v: boolean) => void;
  setModelLoaded: (v: boolean) => void;
  setLowConfidenceWarning: (v: boolean) => void;

  pptNextPage: () => void;
  pptPrevPage: () => void;
  pptToggleFullscreen: () => void;
  pptGoToDirectory: () => void;
  pptGoToHome: () => void;
  pptGoToPage: (page: number) => void;

  addGestureHistory: (type: string, label: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  handData: null,
  staticGesture: 'unknown',
  staticGestureConfidence: 0,
  spatialGesture: 'unknown',
  spatialGestureConfidence: 0,
  trajectory: [],
  isRecordingTrajectory: false,
  cameraEnabled: false,
  websocketConnected: false,
  modelLoaded: false,
  lastGestureTime: 0,
  gestureHistory: [],
  lowConfidenceWarning: false,
  pptState: {
    currentPage: PPT_HOME_PAGE,
    totalPages: PPT_TOTAL_PAGES,
    isFullscreen: false,
    mode: 'normal',
  },

  setHandData: (data) => set({ handData: data }),
  setStaticGesture: (g, conf) => set({ staticGesture: g, staticGestureConfidence: conf }),
  setSpatialGesture: (g, conf) =>
    set({
      spatialGesture: g,
      spatialGestureConfidence: conf,
      lastGestureTime: Date.now(),
    }),
  addTrajectoryPoint: (p) =>
    set((s) => ({
      trajectory: [...s.trajectory, p].slice(-200),
    })),
  clearTrajectory: () => set({ trajectory: [] }),
  setIsRecordingTrajectory: (v) => set({ isRecordingTrajectory: v }),
  setCameraEnabled: (v) => set({ cameraEnabled: v }),
  setWebsocketConnected: (v) => set({ websocketConnected: v }),
  setModelLoaded: (v) => set({ modelLoaded: v }),
  setLowConfidenceWarning: (v) => set({ lowConfidenceWarning: v }),

  pptNextPage: () =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        mode: 'normal',
        currentPage: Math.min(s.pptState.currentPage + 1, s.pptState.totalPages - 1),
      },
    })),
  pptPrevPage: () =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        mode: 'normal',
        currentPage: Math.max(s.pptState.currentPage - 1, 0),
      },
    })),
  pptToggleFullscreen: () =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        isFullscreen: !s.pptState.isFullscreen,
      },
    })),
  pptGoToDirectory: () =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        mode: 'directory',
        currentPage: PPT_DIRECTORY_PAGE,
      },
    })),
  pptGoToHome: () =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        mode: 'home',
        currentPage: PPT_HOME_PAGE,
      },
    })),
  pptGoToPage: (page) =>
    set((s) => ({
      pptState: {
        ...s.pptState,
        mode: 'normal',
        currentPage: Math.max(0, Math.min(page, s.pptState.totalPages - 1)),
      },
    })),

  addGestureHistory: (type, label) =>
    set((s) => ({
      gestureHistory: [
        { type, label, time: Date.now() },
        ...s.gestureHistory,
      ].slice(0, 10),
    })),
}));
