import React, { useState, useRef, useEffect } from 'react';
import { useHandTracking } from './hooks/useHandTracking';
import { GameCanvas } from './components/GameCanvas';
import { DogCompanion } from './components/DogCompanion';
import { GameState, RoundStats } from './types';
import { DogSVG } from './constants';

const App = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [roundStats, setRoundStats] = useState<RoundStats>({ round: 0, ducksSpawned: 0, ducksShot: 0, score: 0 });
  const [inputMode, setInputMode] = useState<'hand' | 'mouse'>('hand');
  const [roundNumber, setRoundNumber] = useState(0); // Start at 0 so Round 1 is a change

  // Load Hand Tracking
  const { isLoaded, handGesture } = useHandTracking(videoRef);

  // Setup Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 640 },
                height: { ideal: 480 }
            } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setInputMode('mouse'); // Fallback if camera fails
      }
    };
    startCamera();
  }, []);

  const startGame = () => {
    setScore(0);
    setRoundNumber(1);
    setGameState(GameState.PLAYING);
  };

  const togglePause = () => {
    if (gameState === GameState.PLAYING) setGameState(GameState.PAUSED);
    else if (gameState === GameState.PAUSED) setGameState(GameState.PLAYING);
  };

  const quitGame = () => {
      setScore(0);
      setGameState(GameState.MENU);
      setRoundNumber(0); // Reset round logic
  };

  const handleRoundComplete = (stats: RoundStats) => {
    setRoundStats(stats);
  };

  const nextRound = () => {
      setRoundNumber(prev => prev + 1);
      setGameState(GameState.PLAYING);
  };

  return (
    <div className="relative w-screen h-screen flex flex-col items-center justify-center bg-gray-900 overflow-hidden">
      
      {/* Background Video (AR Effect) */}
      <video 
        ref={videoRef}
        autoPlay 
        playsInline 
        muted
        className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none transform -scale-x-100" 
      />

      {/* Main Game Layer */}
      <div className="relative w-full h-full max-w-5xl aspect-video border-8 border-gray-800 bg-transparent z-10 shadow-2xl overflow-hidden">
        
        {/* Menu Screen */}
        {gameState === GameState.MENU && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 text-center p-4">
            <h1 className="text-4xl md:text-6xl text-green-400 mb-8 drop-shadow-[4px_4px_0_rgba(0,0,0,1)]">GEMINI HUNT</h1>
            <div className="flex gap-4 mb-8">
                <DogSVG mood="alert" />
            </div>
            
            <div className="bg-gray-800 p-6 rounded border-2 border-white mb-8 max-w-lg">
                <p className="mb-4 text-yellow-400 text-sm md:text-base">Instructions:</p>
                <ul className="text-left text-xs md:text-sm space-y-2 list-disc pl-4">
                    <li>Use your INDEX FINGER to aim.</li>
                    <li>PINCH (Thumb + Index) to shoot!</li>
                    <li>Or toggle Mouse Mode below.</li>
                </ul>
            </div>

            <button 
                onClick={startGame}
                disabled={inputMode === 'hand' && !isLoaded}
                className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white font-bold text-xl rounded shadow-[4px_4px_0_black] active:translate-y-1 active:shadow-none disabled:opacity-50 disabled:cursor-wait"
            >
                {inputMode === 'hand' && !isLoaded ? 'LOADING VISION...' : 'START GAME'}
            </button>

            <div className="mt-8 flex gap-4 text-xs">
                <button 
                    onClick={() => setInputMode('hand')} 
                    className={`p-2 border ${inputMode === 'hand' ? 'bg-green-700 text-white' : 'bg-gray-700 text-gray-400'}`}
                >
                    HAND MODE
                </button>
                <button 
                    onClick={() => setInputMode('mouse')} 
                    className={`p-2 border ${inputMode === 'mouse' ? 'bg-green-700 text-white' : 'bg-gray-700 text-gray-400'}`}
                >
                    MOUSE MODE
                </button>
            </div>
          </div>
        )}

        {/* Pause Menu Overlay */}
        {gameState === GameState.PAUSED && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[60] flex flex-col items-center justify-center">
                <h2 className="text-4xl text-white font-mono mb-8 tracking-widest">PAUSED</h2>
                <div className="flex flex-col gap-4 w-48">
                    <button 
                        onClick={togglePause}
                        className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-bold border-2 border-white shadow-[4px_4px_0_rgba(0,0,0,0.5)] active:translate-y-1 active:shadow-none"
                    >
                        RESUME
                    </button>
                    <button 
                        onClick={quitGame}
                        className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold border-2 border-white shadow-[4px_4px_0_rgba(0,0,0,0.5)] active:translate-y-1 active:shadow-none"
                    >
                        QUIT
                    </button>
                </div>
            </div>
        )}

        {/* Game Canvas */}
        <GameCanvas 
          gameState={gameState} 
          setGameState={setGameState}
          handGesture={handGesture}
          onRoundComplete={handleRoundComplete}
          usingMouse={inputMode === 'mouse'}
          score={score}
          setScore={setScore}
          onPauseToggle={togglePause}
          roundNumber={roundNumber}
        />

        {/* Dog Commentary Overlay */}
        <DogCompanion 
            isVisible={gameState === GameState.ROUND_OVER}
            stats={roundStats}
            onFinished={nextRound}
        />

        {/* Loading Indicator for Vision */}
        {inputMode === 'hand' && !isLoaded && gameState !== GameState.MENU && (
             <div className="absolute top-4 left-4 text-xs text-yellow-400 bg-black/50 p-2">Initializing Vision AI...</div>
        )}
      </div>

      {/* Debug Info */}
      <div className="absolute bottom-2 left-2 text-[10px] text-gray-500 pointer-events-none">
         {inputMode === 'hand' ? `Pinch Dist: ${handGesture.rawPinchDistance.toFixed(3)} | Pinching: ${handGesture.isPinching}` : 'Mouse Mode'}
      </div>
    </div>
  );
};

export default App;