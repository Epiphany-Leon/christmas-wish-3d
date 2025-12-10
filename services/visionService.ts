import { FilesetResolver, HandLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";
import { GestureType } from "../types";

let handLandmarker: HandLandmarker | null = null;
let lastVideoTime = -1;

export const initializeVision = async (): Promise<void> => {
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
    );
    
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
  } catch (error) {
    console.error("Failed to initialize vision:", error);
    throw error;
  }
};

export const detectGesture = (video: HTMLVideoElement): { gesture: GestureType, result: any } => {
  if (!handLandmarker || !video.videoWidth) return { gesture: GestureType.NONE, result: null };

  let startTimeMs = performance.now();
  if (lastVideoTime !== video.currentTime) {
    lastVideoTime = video.currentTime;
    const result = handLandmarker.detectForVideo(video, startTimeMs);

    if (result.landmarks && result.landmarks.length > 0) {
      const landmarks = result.landmarks[0];
      
      // Gesture Logic
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const middleTip = landmarks[12];
      const ringTip = landmarks[16];
      const pinkyTip = landmarks[20];
      const wrist = landmarks[0];

      // Distance helpers
      const dist = (p1: any, p2: any) => Math.sqrt(
        Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2)
      );

      const pinchDist = dist(thumbTip, indexTip);
      const indexToWrist = dist(indexTip, wrist);
      const middleToWrist = dist(middleTip, wrist);
      const ringToWrist = dist(ringTip, wrist);
      const pinkyToWrist = dist(pinkyTip, wrist);
      
      // PINCH: Thumb and index close together
      if (pinchDist < 0.05) {
        return { gesture: GestureType.PINCH, result };
      }

      // FIST: Fingers curled towards wrist (average distance is small)
      const avgDistToWrist = (indexToWrist + middleToWrist + ringToWrist + pinkyToWrist) / 4;
      if (avgDistToWrist < 0.35) { // Threshold might need tuning based on coordinate space
         // Actually, let's use tip to base logic or tip to wrist comparison vs knuckle to wrist
         // Simpler check: are tips below knuckles? (Y-axis is down in screen coords usually, but MediaPipe 3D is normalized)
         // Let's stick to compactness.
         return { gesture: GestureType.FIST, result };
      }

      // OPEN HAND: Fingers extended
      // If we are not pinching or making a fist, assume open if fingers are spread
      // A simple fallback for "Presence" is often treated as Open Hand in simple demos
      if (avgDistToWrist > 0.4) {
         return { gesture: GestureType.OPEN_HAND, result };
      }
      
      return { gesture: GestureType.NONE, result };
    }
    return { gesture: GestureType.NONE, result };
  }
  return { gesture: GestureType.NONE, result: null };
};
