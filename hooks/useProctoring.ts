// hooks/useProctoring.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import * as faceapi from 'face-api.js';

export interface ProctoringState {
  isFaceDetected: boolean;
  faceCount: number;
  detectionScore: number;
  isLookingAway: boolean;
  isMultipleFaces: boolean;
  dominantExpression: string;
  lastDetectionTime: number | null;
  alerts: string[];
  totalViolations: number;
  violations: string[];
  isTabActive: boolean;
  isWindowFocused: boolean;
  isFullScreen: boolean;
  warnings: number; // NEW: Track warnings separately
  lastWarningTime: number | null; // NEW: Track when last warning was given
}

export const useProctoring = (videoElement: HTMLVideoElement | null, isActive: boolean) => {
  const [state, setState] = useState<ProctoringState>({
    isFaceDetected: false,
    faceCount: 0,
    detectionScore: 0,
    isLookingAway: false,
    isMultipleFaces: false,
    dominantExpression: 'neutral',
    lastDetectionTime: null,
    alerts: [],
    totalViolations: 0,
    violations: [],
    isTabActive: true,
    isWindowFocused: true,
    isFullScreen: false,
    warnings: 0, // NEW
    lastWarningTime: null, // NEW
  });
  
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modelsLoaded = useRef(false);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentDetections = useRef<faceapi.WithFaceExpressions<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection; }, faceapi.FaceLandmarks68>>[]>([]);
  
  // Use refs for state that changes frequently
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load face-api.js models
  useEffect(() => {
    const loadModels = async () => {
      try {
        console.log('🔄 Loading proctoring models...');
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models')
        ]);

        modelsLoaded.current = true;
        setIsReady(true);
        setError(null);
        console.log('✅ Proctoring models loaded successfully');
      } catch (err) {
        console.error('❌ Error loading proctoring models:', err);
        setError('Failed to load proctoring models');
        setIsReady(false);
      }
    };

    loadModels();
  }, []);

  // Reset violations function
  const resetViolations = useCallback(() => {
    setState(prev => ({
      ...prev,
      totalViolations: 0,
      violations: [],
      alerts: [],
      warnings: 0,
      lastWarningTime: null
    }));
  }, []);

  // Add warning function - NEW
  const addWarning = useCallback((warningType: string, message: string) => {
    setState(prev => {
      const currentTime = Date.now();
      const timeSinceLastWarning = prev.lastWarningTime ? currentTime - prev.lastWarningTime : Infinity;
      
      // Only add warning if it's been more than 30 seconds since last warning
      if (timeSinceLastWarning < 30000) {
        return prev;
      }

      const newWarnings = prev.warnings + 1;
      
      return {
        ...prev,
        warnings: newWarnings,
        lastWarningTime: currentTime,
        alerts: [...prev.alerts.filter(alert => !alert.includes(message)), `⚠️ Warning ${newWarnings}/5: ${message}`]
      };
    });
  }, []);

  // Add violation function - UPDATED
  const addViolation = useCallback((violationType: string, message: string) => {
    setState(prev => {
      if (prev.violations.includes(violationType)) {
        return prev;
      }
      
      const newViolations = [...prev.violations, violationType];
      const newAlerts = [...prev.alerts, `🚨 Violation: ${message}`];
      
      return {
        ...prev,
        violations: newViolations,
        alerts: newAlerts,
        totalViolations: prev.totalViolations + 1
      };
    });
  }, []);

  // Detect faces function
  const detectFaces = useCallback(async () => {
    if (!videoElement || !modelsLoaded.current || !isActive) {
      return;
    }

    if (videoElement.readyState !== 4 || videoElement.videoWidth === 0) {
      return;
    }

    try {
      const detections = await faceapi
        .detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ 
          inputSize: 128,
          scoreThreshold: 0.3
        }))
        .withFaceLandmarks()
        .withFaceExpressions();

      currentDetections.current = detections;
      const currentTime = Date.now();
      const currentState = stateRef.current;

      if (detections.length > 0) {
        const detection = detections[0];
        const expressions = detection.expressions;
        
        const box = detection.detection.box;
        const videoCenterX = videoElement.videoWidth / 2;
        const faceCenterX = box.x + box.width / 2;
        const distanceFromCenter = Math.abs(faceCenterX - videoCenterX) / (videoElement.videoWidth / 2);
        const isLookingAway = distanceFromCenter > 0.4 || box.width < videoElement.videoWidth * 0.15;

        const dominantExpression = Object.entries(expressions)
          .reduce((max, [key, value]) => value > max.value ? { key, value } : max, { key: 'neutral', value: 0 });

        // Generate warnings instead of immediate violations
        if (detections.length > 1 && !currentState.violations.includes('multiple_faces')) {
          addWarning('multiple_faces', 'Multiple faces detected');
        }
        
        if (isLookingAway && !currentState.violations.includes('looking_away')) {
          addWarning('looking_away', 'Please look at the camera');
        }

        setState(prev => ({
          ...prev,
          isFaceDetected: true,
          faceCount: detections.length,
          detectionScore: detection.detection.score,
          isLookingAway,
          isMultipleFaces: detections.length > 1,
          dominantExpression: dominantExpression.key,
          lastDetectionTime: currentTime,
        }));
      } else {
        // No face detected - give warning first
        if (!currentState.violations.includes('no_face')) {
          addWarning('no_face', 'No face detected');
        }

        setState(prev => ({
          ...prev,
          isFaceDetected: false,
          faceCount: 0,
          detectionScore: 0,
          isLookingAway: false,
          isMultipleFaces: false,
          dominantExpression: 'neutral',
          lastDetectionTime: prev.lastDetectionTime,
        }));
      }
    } catch (err) {
      console.error('❌ Error in face detection:', err);
    }
  }, [videoElement, isActive, addWarning]);

  // Tab visibility detection - UPDATED with warning system
  useEffect(() => {
    if (!isActive) return;

    let tabSwitchTimeout: NodeJS.Timeout | null = null;
    let windowBlurTimeout: NodeJS.Timeout | null = null;

    const handleVisibilityChange = () => {
      const isTabActive = !document.hidden;
      setState(prev => ({
        ...prev,
        isTabActive
      }));

      if (!isTabActive) {
        // Give warning first, then violation after 10 seconds
        addWarning('tab_switch', 'Please return to the interview tab');
        
        tabSwitchTimeout = setTimeout(() => {
          if (!document.hidden) return; // If user returned, don't add violation
          if (!stateRef.current.violations.includes('tab_switch')) {
            addViolation('tab_switch', 'Tab switched for extended period');
          }
        }, 10000); // 10 seconds grace period
      } else {
        // User returned to tab - clear timeout and remove warning
        if (tabSwitchTimeout) {
          clearTimeout(tabSwitchTimeout);
          tabSwitchTimeout = null;
        }
        setState(prev => ({
          ...prev,
          alerts: prev.alerts.filter(alert => !alert.includes('tab'))
        }));
      }
    };

    const handleBlur = () => {
      setState(prev => ({
        ...prev,
        isWindowFocused: false
      }));

      // Give warning first, then violation after 10 seconds
      addWarning('window_blur', 'Please focus on the interview window');
      
      windowBlurTimeout = setTimeout(() => {
        if (document.hasFocus()) return; // If user refocused, don't add violation
        if (!stateRef.current.violations.includes('window_blur')) {
          addViolation('window_blur', 'Window lost focus for extended period');
        }
      }, 10000); // 10 seconds grace period
    };

    const handleFocus = () => {
      setState(prev => ({
        ...prev,
        isWindowFocused: true
      }));

      // User refocused window - clear timeout and remove warning
      if (windowBlurTimeout) {
        clearTimeout(windowBlurTimeout);
        windowBlurTimeout = null;
      }
      setState(prev => ({
        ...prev,
        alerts: prev.alerts.filter(alert => !alert.includes('focus'))
      }));
    };

    const handleFullScreenChange = () => {
      const isFullScreen = !!document.fullscreenElement;
      setState(prev => ({
        ...prev,
        isFullScreen
      }));
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('fullscreenchange', handleFullScreenChange);

    if (isActive) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(err => {
          console.log('Fullscreen not supported:', err);
        });
      }
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('fullscreenchange', handleFullScreenChange);

      if (tabSwitchTimeout) clearTimeout(tabSwitchTimeout);
      if (windowBlurTimeout) clearTimeout(windowBlurTimeout);

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => {
          console.log('Error exiting fullscreen:', err);
        });
      }
    };
  }, [isActive, addWarning, addViolation]);

  // Convert warnings to violations after 5 warnings - NEW
  useEffect(() => {
    if (state.warnings >= 5 && isActive) {
      console.log('🚨 5 warnings reached, converting to violations');
      
      // Convert the most recent warnings to violations
      const recentWarnings = state.alerts
        .filter(alert => alert.includes('⚠️ Warning'))
        .slice(-2); // Convert last 2 warnings to violations

      recentWarnings.forEach(warning => {
        if (warning.includes('tab') && !state.violations.includes('tab_switch')) {
          addViolation('tab_switch', 'Multiple tab switch warnings');
        }
        if (warning.includes('face') && !state.violations.includes('no_face')) {
          addViolation('no_face', 'Multiple face detection warnings');
        }
        if (warning.includes('look') && !state.violations.includes('looking_away')) {
          addViolation('looking_away', 'Multiple looking away warnings');
        }
        if (warning.includes('Multiple faces') && !state.violations.includes('multiple_faces')) {
          addViolation('multiple_faces', 'Multiple faces detected repeatedly');
        }
      });

      // Reset warnings after converting
      setState(prev => ({
        ...prev,
        warnings: 0,
        alerts: prev.alerts.filter(alert => !alert.includes('⚠️ Warning'))
      }));
    }
  }, [state.warnings, state.alerts, state.violations, isActive, addViolation]);

  // Draw detections on canvas
  const drawDetections = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas || !videoElement || currentDetections.current.length === 0) return;

    try {
      const context = canvas.getContext('2d');
      if (!context) return;

      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;

      context.clearRect(0, 0, canvas.width, canvas.height);
      
      const resizedDetections = faceapi.resizeResults(currentDetections.current, { 
        width: videoElement.videoWidth, 
        height: videoElement.videoHeight 
      });
      
      faceapi.draw.drawDetections(canvas, resizedDetections);
      
    } catch (err) {
      console.error('❌ Error drawing detections:', err);
    }
  }, [videoElement]);

  // Start/stop detection
  useEffect(() => {
    if (isActive && isReady && videoElement) {
      const startDetection = setTimeout(() => {
        detectionIntervalRef.current = setInterval(detectFaces, 8000);
        detectFaces();
        console.log('🎯 Proctoring started with warning system');
      }, 3000);

      return () => clearTimeout(startDetection);
    } else {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isActive, isReady, videoElement, detectFaces]);

  return {
    state,
    isReady,
    error,
    drawDetections,
    resetViolations,
    addViolation,
    addWarning
  };
};