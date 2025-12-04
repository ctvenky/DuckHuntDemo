import React, { useEffect, useState, useRef } from 'react';
import { DogSVG } from '../constants';
import { generateDogCommentary, generateDogSpeech, playAudioBuffer } from '../services/geminiService';
import { RoundStats } from '../types';

interface DogCompanionProps {
  isVisible: boolean;
  stats: RoundStats;
  onFinished: () => void;
}

export const DogCompanion: React.FC<DogCompanionProps> = ({ isVisible, stats, onFinished }) => {
  const [mood, setMood] = useState<'neutral' | 'laughing' | 'alert'>('neutral');
  const [message, setMessage] = useState("Sniffing...");
  const [loading, setLoading] = useState(false);
  const hasActedRef = useRef(false);

  useEffect(() => {
    // Reset the guard if we are hidden
    if (!isVisible) {
      hasActedRef.current = false;
      return;
    }

    // Only proceed if visible and we haven't acted yet for this instance
    if (hasActedRef.current) return;
    hasActedRef.current = true;

    const performRoutine = async () => {
      setLoading(true);
      setMood(stats.ducksShot === stats.ducksSpawned ? 'alert' : 'laughing');
      
      // 1. Get Text Commentary
      const text = await generateDogCommentary(stats.ducksShot, stats.ducksSpawned);
      // Ensure we are still visible before updating state
      if (!hasActedRef.current) return;
      setMessage(text);

      // 2. Get Audio (in background)
      try {
        const buffer = await generateDogSpeech(text);
        if (buffer && hasActedRef.current) {
             playAudioBuffer(buffer);
        }
      } catch (e) {
        console.error("Audio failed", e);
      }

      setLoading(false);

      // Finish after a few seconds
      setTimeout(() => {
          if (hasActedRef.current) {
              onFinished();
          }
      }, 6000);
    };

    performRoutine();

  }, [isVisible, stats, onFinished]);

  if (!isVisible) return null;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-50 animate-in fade-in duration-300">
      <div className="bg-white text-black border-4 border-black p-6 rounded-lg max-w-md text-center mb-8 relative">
        {/* Speech Bubble Tail */}
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-t-[15px] border-t-black border-r-[10px] border-r-transparent"></div>
        <div className="absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-l-transparent border-t-[12px] border-t-white border-r-[8px] border-r-transparent"></div>
        
        <p className="text-lg md:text-xl leading-relaxed">
          {loading ? "Thinking..." : message}
        </p>
      </div>

      <div className={`transition-transform duration-500 ${mood === 'laughing' ? 'animate-bounce' : ''}`}>
        <DogSVG mood={mood} />
      </div>
    </div>
  );
};