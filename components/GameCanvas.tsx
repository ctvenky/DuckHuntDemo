import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameState, Duck, HandGesture, RoundStats } from '../types';
import { DuckSVG, DeadDuckSVG } from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  handGesture: HandGesture;
  onRoundComplete: (stats: RoundStats) => void;
  usingMouse: boolean; 
  setScore: React.Dispatch<React.SetStateAction<number>>;
  score: number;
  onPauseToggle: () => void;
  roundNumber: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ 
  gameState, 
  setGameState, 
  handGesture, 
  onRoundComplete,
  usingMouse,
  setScore,
  score,
  onPauseToggle,
  roundNumber
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Game Logic State
  const [ducks, setDucks] = useState<Duck[]>([]);
  const [bullets, setBullets] = useState(3);
  const [ducksShotInRound, setDucksShotInRound] = useState(0);
  const [ducksSpawnedInRound, setDucksSpawnedInRound] = useState(0);
  
  // Refs for loop
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const lastShotTime = useRef<number>(0);
  const wasPinching = useRef<boolean>(false);
  const MAX_DUCKS_PER_ROUND = 5;

  const spawnDuck = useCallback(() => {
    const id = Date.now();
    const direction = Math.random() > 0.5 ? 'right' : 'left';
    const y = Math.random() * 60 + 10; // 10% to 70% height
    
    // Speed is now in percentage of screen width per second (approx 20-50% per sec)
    // Increases slightly with rounds
    const difficultyMultiplier = 1 + (roundNumber * 0.1);
    const speed = (Math.random() * 20 + 15) * difficultyMultiplier * (direction === 'right' ? 1 : -1);

    const newDuck: Duck = {
      id,
      x: direction === 'right' ? -15 : 115,
      y,
      speedX: speed,
      speedY: (Math.random() - 0.5) * 20, // Vertical wobble speed
      isDead: false,
      type: Math.random() > 0.8 ? 'red' : Math.random() > 0.5 ? 'blue' : 'green',
      direction,
      deathTimer: 0
    };
    setDucks(prev => [...prev, newDuck]);
    setDucksSpawnedInRound(prev => prev + 1);
    setBullets(3); 
  }, [roundNumber]);

  // 1. Round Reset Effect
  useEffect(() => {
    // Whenever round number updates, reset counters
    setDucks([]);
    setBullets(3);
    setDucksShotInRound(0);
    setDucksSpawnedInRound(0);
  }, [roundNumber]);

  // 2. Initial Duck Spawn Effect
  useEffect(() => {
    // If we are in PLAYING state and NO ducks have spawned yet for this round,
    // trigger the first spawn. This covers Game Start and Next Round transitions.
    if (gameState === GameState.PLAYING && ducksSpawnedInRound === 0) {
        const timer = setTimeout(() => {
            // Double check strict equality to ensure we don't double spawn
            setDucksSpawnedInRound(prev => {
                if (prev === 0) {
                    spawnDuck();
                    return prev; // spawnDuck increments it via its own state update, so we return prev here to avoid conflict or relying on return value
                }
                return prev;
            });
        }, 1500);
        return () => clearTimeout(timer);
    }
  }, [gameState, roundNumber, ducksSpawnedInRound, spawnDuck]);

  // Handle Shooting
  const attemptShoot = useCallback((x: number, y: number) => {
    if (bullets <= 0 || gameState !== GameState.PLAYING) return;
    
    setBullets(b => Math.max(0, b - 1));

    let hit = false;
    setDucks(currentDucks => {
      return currentDucks.map(duck => {
        if (duck.isDead) return duck;
        
        const dx = Math.abs(duck.x - x);
        const dy = Math.abs(duck.y - y);
        
        // Hitbox tolerance
        if (dx < 6 && dy < 9) {
          hit = true;
          setDucksShotInRound(prev => prev + 1);
          setScore(s => s + (duck.type === 'red' ? 1500 : duck.type === 'blue' ? 1000 : 500));
          return { ...duck, isDead: true, deathTimer: 30 }; // 0.5s death anim at 60fps
        }
        return duck;
      });
    });

  }, [bullets, setScore, gameState]);

  // Main Game Loop
  const update = useCallback((time: number) => {
    if (gameState !== GameState.PLAYING) {
        lastTimeRef.current = time;
        requestRef.current = requestAnimationFrame(update);
        return;
    }

    const deltaTime = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    // Cap delta time to prevent huge jumps if tab was inactive
    const dt = Math.min(deltaTime, 0.1); 

    // 1. Handle Input (Gesture)
    const now = Date.now();
    
    // Pinch Trigger (Debounced)
    if (handGesture.isPinching && !wasPinching.current && (now - lastShotTime.current > 400)) {
       const aimX = handGesture.cursor.x * 100;
       const aimY = handGesture.cursor.y * 100;
       attemptShoot(aimX, aimY);
       lastShotTime.current = now;
    }
    wasPinching.current = handGesture.isPinching;

    // 2. Update Ducks (Time-Based Movement)
    setDucks(prevDucks => {
      const nextDucks = prevDucks.map(d => {
        if (d.isDead) {
            // Death fall is faster
            return { ...d, y: d.y + (60 * dt), deathTimer: d.deathTimer - 1 };
        }
        
        let nextX = d.x + (d.speedX * dt);
        let nextY = d.y + (d.speedY * dt);

        // Bounce off top/bottom
        let nextSpeedY = d.speedY;
        if (nextY < 5 || nextY > 80) nextSpeedY *= -1;

        return { ...d, x: nextX, y: nextY, speedY: nextSpeedY };
      }).filter(d => {
        // Remove ducks that flew off screen or finished death anim
        if (d.isDead && d.deathTimer <= 0) return false;
        if (!d.isDead && (d.x < -20 || d.x > 120)) return false; 
        return true;
      });
      return nextDucks;
    });

    // 3. Spawn Logic (Only if not maxed out)
    if (ducks.length === 0 && ducksSpawnedInRound < MAX_DUCKS_PER_ROUND && ducksSpawnedInRound > 0) {
       // Using random chance based on dt to space them out naturally
       // This handles ducks 2 through 5
       if (Math.random() < (0.05 * (dt * 60))) spawnDuck(); 
    }

    // 4. Check Round End
    if (ducksSpawnedInRound === MAX_DUCKS_PER_ROUND && ducks.length === 0) {
        onRoundComplete({
            round: roundNumber, 
            ducksSpawned: MAX_DUCKS_PER_ROUND,
            ducksShot: ducksShotInRound,
            score: score
        });
        setGameState(GameState.ROUND_OVER);
    }

    requestRef.current = requestAnimationFrame(update);
  }, [gameState, handGesture, ducks, ducksSpawnedInRound, ducksShotInRound, score, attemptShoot, spawnDuck, onRoundComplete, setGameState, roundNumber]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);

  // Click handler for mouse fallback
  const handleMouseClick = (e: React.MouseEvent) => {
      if (!usingMouse) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      attemptShoot(x, y);
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none ${usingMouse ? 'cursor-crosshair' : ''}`}
      onClick={handleMouseClick}
    >
      {/* Ducks */}
      {ducks.map(duck => (
        <div 
          key={duck.id}
          style={{ 
            position: 'absolute', 
            left: `${duck.x}%`, 
            top: `${duck.y}%`,
            transition: 'none', // Critical for smooth requestAnimationFrame movement
            willChange: 'left, top'
          }}
        >
          {duck.isDead ? <DeadDuckSVG type={duck.type} /> : <DuckSVG type={duck.type} frame={Math.floor(Date.now() / 100)} direction={duck.direction} />}
        </div>
      ))}

      {/* Crosshair */}
      {!usingMouse && (
        <div 
            style={{
                position: 'absolute',
                left: `${handGesture.cursor.x * 100}%`,
                top: `${handGesture.cursor.y * 100}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
                zIndex: 40
            }}
        >
            <div className={`w-12 h-12 border-4 rounded-full flex items-center justify-center transition-colors ${handGesture.isPinching ? 'border-red-500 bg-red-500/20' : 'border-green-400'}`}>
                <div className="w-1 h-4 bg-white/50 absolute"></div>
                <div className="w-4 h-1 bg-white/50 absolute"></div>
            </div>
             <div className="absolute top-14 left-1/2 -translate-x-1/2 w-16 h-2 bg-gray-700 rounded overflow-hidden">
                <div 
                  className={`h-full ${handGesture.isPinching ? 'bg-red-500' : 'bg-blue-400'}`} 
                  style={{ width: `${Math.max(0, Math.min(100, (0.2 - handGesture.rawPinchDistance) * 500))}%` }} 
                ></div>
             </div>
        </div>
      )}
      
      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-30 pointer-events-none">
        {/* Pause Button (Clickable) */}
        <button 
            onClick={(e) => { e.stopPropagation(); onPauseToggle(); }}
            className="pointer-events-auto bg-gray-800/80 hover:bg-gray-700 text-white border-2 border-white p-2 rounded font-mono text-xs md:text-sm"
        >
            II PAUSE
        </button>
        <div className="bg-black/50 p-2 rounded text-white text-xs">ROUND {roundNumber}</div>
      </div>

      <div className="absolute bottom-0 w-full bg-black/80 p-4 border-t-4 border-green-700 flex justify-between items-center font-mono text-sm md:text-xl z-20">
        <div className="text-green-400 w-1/3">SHOTS: {bullets > 0 ? 'I'.repeat(bullets) : <span className="text-red-500 animate-pulse">RELOAD</span>}</div>
        <div className="text-white w-1/3 text-center">SCORE: {score.toString().padStart(6, '0')}</div>
        <div className="text-blue-400 w-1/3 text-right">DUCKS: {ducksShotInRound}/{MAX_DUCKS_PER_ROUND}</div>
      </div>
      
    </div>
  );
};