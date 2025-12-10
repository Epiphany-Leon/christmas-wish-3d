import React, { useEffect, useRef, useState, useCallback } from 'react';
import Experience from './components/Experience';
import UIOverlay from './components/UIOverlay';
import { initializeVision, detectGesture } from './services/visionService';
import { AppMode, GestureType } from './types';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [currentMode, setCurrentMode] = useState<AppMode>(AppMode.TREE);
  const [detectedGesture, setDetectedGesture] = useState<GestureType>(GestureType.NONE);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(document.createElement('video'));
  const rafRef = useRef<number>(0);

  // Initialize System
  useEffect(() => {
    const init = async () => {
      try {
        await initializeVision();
        
        // Setup Camera
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        videoRef.current.addEventListener('loadeddata', () => {
          setIsLoading(false);
          startDetectionLoop();
        });
      } catch (err) {
        console.error("Initialization Error:", err);
        // Fallback if camera denied, still show scene
        setIsLoading(false);
      }
    };
    init();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (videoRef.current.srcObject) {
         const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
         tracks.forEach(t => t.stop());
      }
    };
  }, []);

  // Gesture Detection Loop
  const startDetectionLoop = () => {
    const loop = () => {
      if (videoRef.current) {
        const { gesture, result } = detectGesture(videoRef.current);
        
        if (gesture !== GestureType.NONE) {
          setDetectedGesture(gesture);
          
          // State Machine
          if (gesture === GestureType.OPEN_HAND && currentMode !== AppMode.SCATTER) {
            setCurrentMode(AppMode.SCATTER);
          } else if (gesture === GestureType.FIST && currentMode !== AppMode.TREE) {
            setCurrentMode(AppMode.TREE);
          } else if (gesture === GestureType.PINCH && currentMode !== AppMode.FOCUS) {
            setCurrentMode(AppMode.FOCUS);
          }
        } else {
           setDetectedGesture(GestureType.NONE);
        }

        // Map Hand Position to Mouse Position (for Parallax)
        if (result && result.landmarks && result.landmarks.length > 0) {
           const hand = result.landmarks[0];
           const wrist = hand[0]; // Normalized 0-1
           // Invert X because camera is mirrored usually, map to -1 to 1
           const x = (1 - wrist.x) * 2 - 1; 
           const y = -(wrist.y * 2 - 1); // Invert Y
           setMousePosition({ x, y });
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const handlePhotoUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setUploadedPhotoUrl(url);
  }, []);

  const handlePhotoAdded = useCallback(() => {
    setUploadedPhotoUrl(null); // Clear trigger
  }, []);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* 3D Scene */}
      <Experience 
        mode={currentMode} 
        mousePosition={mousePosition}
        uploadedPhoto={uploadedPhotoUrl}
        onPhotoAdded={handlePhotoAdded}
      />

      {/* UI & HUD */}
      <UIOverlay 
        isLoading={isLoading} 
        gesture={detectedGesture} 
        mode={currentMode}
        onPhotoUpload={handlePhotoUpload}
      />
    </div>
  );
};

export default App;
