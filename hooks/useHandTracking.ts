import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from 'https://esm.sh/@mediapipe/tasks-vision@0.10.9';
import { HandGesture, Point } from '../types';

export const useHandTracking = (videoRef: React.RefObject<HTMLVideoElement>) => {
  const [handGesture, setHandGesture] = useState<HandGesture>({
    cursor: { x: 0.5, y: 0.5 },
    isPinching: false,
    rawPinchDistance: 0
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  useEffect(() => {
    const loadLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm"
        );
        landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        setIsLoaded(true);
      } catch (error) {
        console.error("Failed to load MediaPipe HandLandmarker", error);
      }
    };

    loadLandmarker();

    return () => {
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
  }, []);

  const detect = () => {
    if (videoRef.current && landmarkerRef.current && isLoaded && videoRef.current.readyState >= 2) {
        // Only detect if video has enough data
        const startTimeMs = performance.now();
        const results = landmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
            const landmarks = results.landmarks[0];
            
            // Index finger tip (ID 8)
            const indexTip = landmarks[8];
            // Thumb tip (ID 4)
            const thumbTip = landmarks[4];
            
            // Normalize coordinates (Mirror effect: 1 - x)
            const cursor: Point = {
                x: 1 - indexTip.x, 
                y: indexTip.y
            };

            // Calculate distance for pinch (simple Euclidean)
            const distance = Math.sqrt(
                Math.pow(indexTip.x - thumbTip.x, 2) + 
                Math.pow(indexTip.y - thumbTip.y, 2)
            );

            // Threshold for pinch. This depends on camera distance, but 0.05 is a decent relative start
            const isPinching = distance < 0.06;

            setHandGesture({
                cursor,
                isPinching,
                rawPinchDistance: distance
            });
        }
    }
    requestRef.current = requestAnimationFrame(detect);
  };

  useEffect(() => {
    if (isLoaded) {
      requestRef.current = requestAnimationFrame(detect);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isLoaded]);

  return { isLoaded, handGesture };
};