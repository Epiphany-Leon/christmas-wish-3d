import React, { useState } from 'react';
import { Camera, Hand, Upload, Loader2, Sparkles } from 'lucide-react';
import { AppMode, GestureType } from '../types';

interface UIOverlayProps {
  isLoading: boolean;
  gesture: GestureType;
  mode: AppMode;
  onPhotoUpload: (file: File) => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ isLoading, gesture, mode, onPhotoUpload }) => {
  const [showControls, setShowControls] = useState(true);

  // Toggle controls with 'H' key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') {
        setShowControls(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onPhotoUpload(e.target.files[0]);
    }
  };

  if (isLoading) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-amber-400">
        <Loader2 className="w-16 h-16 animate-spin mb-4" />
        <h1 className="text-3xl cinzel tracking-widest">Christmas Wish 3D</h1>
        <p className="mt-2 text-sm text-amber-200 opacity-70 animate-pulse">Initializing Experience...</p>
      </div>
    );
  }

  return (
    <div className={`absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-8 transition-opacity duration-500 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
      
      {/* HEADER */}
      <div className="text-center space-y-2 pointer-events-auto">
        <h1 className="text-4xl md:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 cinzel font-bold drop-shadow-[0_2px_10px_rgba(212,175,55,0.5)]">
          Merry Christmas
        </h1>
        <div className="flex justify-center items-center gap-2 text-amber-100/60 text-sm tracking-widest uppercase">
          <Sparkles size={14} />
          <span>Interactive 3D Experience</span>
          <Sparkles size={14} />
        </div>
      </div>

      {/* GESTURE TOAST */}
      {gesture !== GestureType.NONE && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="bg-black/40 backdrop-blur-md border border-amber-500/30 text-amber-400 px-6 py-3 rounded-full flex items-center gap-3 animate-fade-in-up">
            <Hand className="w-5 h-5" />
            <span className="font-bold tracking-wider">{gesture.replace('_', ' ')} DETECTED</span>
          </div>
        </div>
      )}

      {/* BOTTOM CONTROLS */}
      <div className="flex flex-col items-center gap-6 pointer-events-auto">
        
        {/* MODE INDICATOR */}
        <div className="flex gap-4 text-xs font-bold tracking-widest text-amber-500/50">
          <span className={mode === AppMode.TREE ? "text-amber-400 border-b border-amber-400" : ""}>TREE</span>
          <span className={mode === AppMode.SCATTER ? "text-amber-400 border-b border-amber-400" : ""}>SCATTER</span>
          <span className={mode === AppMode.FOCUS ? "text-amber-400 border-b border-amber-400" : ""}>FOCUS</span>
        </div>

        {/* GLASS PANEL */}
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-4 rounded-2xl flex items-center gap-6 shadow-2xl">
          <div className="flex flex-col items-center gap-1 group relative overflow-hidden">
             <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
             />
             <div className="p-3 bg-amber-500/20 rounded-full group-hover:bg-amber-500/40 transition-colors">
                <Upload className="text-amber-300 w-6 h-6" />
             </div>
             <span className="text-[10px] text-amber-200 uppercase tracking-wider">Add Memory</span>
          </div>
          
          <div className="h-8 w-[1px] bg-white/10 mx-2"></div>

          <div className="text-center">
            <p className="text-[10px] text-gray-400 max-w-[200px] leading-tight">
              Use gestures to control the magic.<br/>
              <span className="text-amber-400">Open Hand</span> (Scatter) • <span className="text-amber-400">Fist</span> (Tree) • <span className="text-amber-400">Pinch</span> (Focus)
            </p>
          </div>
        </div>
        
        <p className="text-[10px] text-white/30 tracking-widest">PRESS 'H' TO TOGGLE HUD</p>
      </div>
    </div>
  );
};

export default UIOverlay;
