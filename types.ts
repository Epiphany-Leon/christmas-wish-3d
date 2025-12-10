import { HandLandmarkerResult } from "@mediapipe/tasks-vision";

export enum AppMode {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  FOCUS = 'FOCUS'
}

export enum GestureType {
  NONE = 'NONE',
  OPEN_HAND = 'OPEN_HAND',
  FIST = 'FIST',
  PINCH = 'PINCH'
}

export interface ParticleData {
  id: number;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  color: [number, number, number];
  type: 'box' | 'sphere' | 'capsule';
}

export interface VisionState {
  isInitialized: boolean;
  error: string | null;
  gesture: GestureType;
  landmarkerResult: HandLandmarkerResult | null;
}

export interface PhotoData {
  id: string;
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
}
