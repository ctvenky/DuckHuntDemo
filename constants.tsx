import React from 'react';

// Using functional components for SVGs to allow Tailwind classes
export const DuckSVG = ({ type, frame, direction }: { type: 'green' | 'red' | 'blue', frame: number, direction: 'left' | 'right' }) => {
  const colors = {
    green: '#4ade80',
    red: '#f87171',
    blue: '#60a5fa'
  };
  
  const transform = direction === 'left' ? 'scale(-1, 1)' : 'scale(1, 1)';
  const wingY = frame % 20 < 10 ? 0 : -5;

  return (
    <svg width="60" height="60" viewBox="0 0 100 100" style={{ transform, overflow: 'visible' }}>
      {/* Body */}
      <path d="M20,60 Q10,50 30,40 L60,30 L80,40 L90,50 Q80,70 50,70 Z" fill={colors[type]} stroke="black" strokeWidth="2" />
      {/* Wing */}
      <path d={`M40,50 Q50,${20 + wingY} 70,${40 + wingY} Q60,60 40,50`} fill="#fbbf24" stroke="black" strokeWidth="2" />
      {/* Head */}
      <circle cx="75" cy="35" r="15" fill={colors[type]} stroke="black" strokeWidth="2" />
      {/* Beak */}
      <path d="M85,30 L100,35 L85,40 Z" fill="orange" stroke="black" strokeWidth="2" />
      {/* Eye */}
      <circle cx="80" cy="30" r="2" fill="white" />
      <circle cx="81" cy="30" r="1" fill="black" />
    </svg>
  );
};

export const DeadDuckSVG = ({ type }: { type: 'green' | 'red' | 'blue' }) => {
  const colors = {
    green: '#4ade80',
    red: '#f87171',
    blue: '#60a5fa'
  };
  return (
    <svg width="60" height="60" viewBox="0 0 100 100">
       <path d="M30,80 Q20,70 40,60 L70,50 L90,60 L95,70 Q80,90 50,90 Z" fill={colors[type]} stroke="black" strokeWidth="2" />
       {/* Upside down head */}
       <circle cx="50" cy="85" r="12" fill={colors[type]} stroke="black" strokeWidth="2" />
       <path d="M40,30 L60,30" stroke="black" strokeWidth="2" /> 
       <text x="30" y="30" fontSize="20" fill="white">POW!</text>
    </svg>
  );
};

export const DogSVG = ({ mood }: { mood: 'neutral' | 'laughing' | 'alert' }) => {
  return (
    <svg width="120" height="120" viewBox="0 0 100 100">
      {/* Head */}
      <path d="M30,50 L30,20 L50,10 L70,20 L70,50 L50,60 Z" fill="#b45309" stroke="black" strokeWidth="2" />
      {/* Ears */}
      <path d="M30,20 L20,40 L30,50" fill="#78350f" stroke="black" strokeWidth="2" />
      <path d="M70,20 L80,40 L70,50" fill="#78350f" stroke="black" strokeWidth="2" />
      {/* Nose */}
      <circle cx="50" cy="45" r="5" fill="black" />
      {/* Eyes */}
      {mood === 'laughing' ? (
        <>
          <path d="M40,30 L45,35 L40,40" fill="none" stroke="black" strokeWidth="2" />
          <path d="M60,30 L55,35 L60,40" fill="none" stroke="black" strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="42" cy="35" r="3" fill="white" />
          <circle cx="58" cy="35" r="3" fill="white" />
          <circle cx="42" cy="35" r="1" fill="black" />
          <circle cx="58" cy="35" r="1" fill="black" />
        </>
      )}
      {/* Mouth */}
      {mood === 'laughing' ? (
        <path d="M40,55 Q50,65 60,55" fill="none" stroke="black" strokeWidth="2" />
      ) : (
        <path d="M45,55 L55,55" fill="none" stroke="black" strokeWidth="2" />
      )}
      {/* Paws if alert */}
      {mood === 'alert' && (
        <path d="M30,80 L30,60 L70,60 L70,80" fill="#b45309" stroke="black" strokeWidth="2" />
      )}
    </svg>
  );
};