// app/face-detection/page.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import * as faceapi from "face-api.js";
import { 
  FiCamera, 
  FiCameraOff, 
  FiVideo, 
  FiVideoOff, 
  FiUser, 
  FiUsers,
  FiEye,
  FiEyeOff,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiSettings,
  FiSmile,
  FiFrown,
  FiMeh
} from "react-icons/fi";

interface DetectionResult {
  faceCount: number;
  detectionScore: number;
  isLookingAway: boolean;
  expressions: {
    neutral: number;
    happy: number;
    sad: number;
    angry: number;
    fearful: number;
    disgusted: number;
    surprised: number;
  };
  dominantExpression: string;
  landmarks: faceapi.FaceLandmarks68 | null;
}

export default function FaceDetectionTest() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [detectionInterval, setDetectionInterval] = useState(1000);
  const [stats, setStats] = useState({
    totalDetections: 0,
    faceDetections: 0,
    noFaceDetections: 0,
    multipleFaces: 0
  });

  // Load face-api.js models
  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        console.log('🔄 Loading face detection models...');
        
        // Load all required models
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models')
        ]);

        setModelsLoaded(true);
        console.log('✅ Face detection models loaded successfully');
      } catch (err) {
        console.error('❌ Error loading models:', err);
        setError('Failed to load face detection models. Please check if model files are in /public/models/');
      } finally {
        setIsLoading(false);
      }
    };

    loadModels();
  }, []);

  // Start camera
  const startCamera = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 640, 
          height: 480,
          frameRate: { ideal: 30, max: 30 }
        }, 
        audio: false 
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraOn(true);
      }
    } catch (err) {
      console.error('❌ Error accessing camera:', err);
      setError('Failed to access camera. Please ensure camera permissions are granted.');
    } finally {
      setIsLoading(false);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setDetectionResult(null);
  };

  // Detect faces
  const detectFaces = async () => {
    if (!videoRef.current || !canvasRef.current || !modelsLoaded) return;

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Detect faces with landmarks and expressions
      const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ 
          inputSize: 320, 
          scoreThreshold: 0.5 
        }))
        .withFaceLandmarks()
        .withFaceExpressions();

      // Update stats
      setStats(prev => ({
        totalDetections: prev.totalDetections + 1,
        faceDetections: prev.faceDetections + (detections.length > 0 ? 1 : 0),
        noFaceDetections: prev.noFaceDetections + (detections.length === 0 ? 1 : 0),
        multipleFaces: prev.multipleFaces + (detections.length > 1 ? 1 : 0)
      }));

      if (detections.length > 0) {
        const detection = detections[0];
        const landmarks = detection.landmarks;
        const expressions = detection.expressions;
        
        // Determine if looking away based on face position
        const box = detection.detection.box;
        const videoCenterX = video.videoWidth / 2;
        const faceCenterX = box.x + box.width / 2;
        const distanceFromCenter = Math.abs(faceCenterX - videoCenterX) / (video.videoWidth / 2);
        const isLookingAway = distanceFromCenter > 0.4 || box.width < video.videoWidth * 0.15;

        // Get dominant expression
        const dominantExpression = Object.entries(expressions)
          .reduce((max, [key, value]) => value > max.value ? { key, value } : max, { key: 'neutral', value: 0 });

        setDetectionResult({
          faceCount: detections.length,
          detectionScore: detection.detection.score,
          isLookingAway,
          expressions,
          dominantExpression: dominantExpression.key,
          landmarks
        });

        // Draw detections on canvas
        const context = canvas.getContext('2d');
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
          
          // Draw face detection box
          const resizedDetections = faceapi.resizeResults(detections, { width: video.videoWidth, height: video.videoHeight });
          faceapi.draw.drawDetections(canvas, resizedDetections);
          
          // Draw landmarks if enabled
          if (showLandmarks) {
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
          }

          // Draw expression text
          resizedDetections.forEach((result, i) => {
            const { expressions } = result;
            const minProbability = 0.05;
            const expressionText = Object.entries(expressions)
              .filter(([_, probability]) => probability > minProbability)
              .map(([expression, probability]) => `${expression}: ${(probability * 100).toFixed(1)}%`)
              .join('\n');

            if (expressionText) {
              const text = new faceapi.draw.DrawTextField(
                expressionText.split('\n'),
                result.detection.box.bottomLeft,
                { fontSize: 14 }
              );
              text.draw(canvas);
            }
          });
        }
      } else {
        setDetectionResult(null);
        // Clear canvas
        const context = canvas.getContext('2d');
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    } catch (err) {
      console.error('❌ Error detecting faces:', err);
      setError('Face detection failed');
    }
  };

  // Start detection loop when camera is on
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (isCameraOn && modelsLoaded) {
      intervalId = setInterval(detectFaces, detectionInterval);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isCameraOn, modelsLoaded, detectionInterval, showLandmarks]);

  const getExpressionIcon = (expression: string) => {
    switch (expression) {
      case 'happy': return <FiSmile className="text-green-400" />;
      case 'sad': return <FiFrown className="text-blue-400" />;
      case 'angry': return <FiFrown className="text-red-400" />;
      default: return <FiMeh className="text-gray-400" />;
    }
  };

  const resetStats = () => {
    setStats({
      totalDetections: 0,
      faceDetections: 0,
      noFaceDetections: 0,
      multipleFaces: 0
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Face Detection Test
          </h1>
          <p className="text-gray-400">
            Test face detection, landmarks, and expression recognition using face-api.js
          </p>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera & Detection Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Camera Control */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-gray-800 rounded-2xl p-6 border border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Camera Feed</h2>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setShowLandmarks(!showLandmarks)}
                    className={`px-3 py-2 rounded-lg flex items-center space-x-2 text-sm ${
                      showLandmarks 
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' 
                        : 'bg-gray-700/50 text-gray-400 border border-gray-600/50'
                    }`}
                  >
                    <FiEye className={showLandmarks ? "text-purple-400" : "text-gray-400"} />
                    <span>Landmarks</span>
                  </button>
                  
                  {!isCameraOn ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={startCamera}
                      disabled={isLoading || !modelsLoaded}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center space-x-2 font-medium disabled:opacity-50"
                    >
                      <FiVideo className="text-lg" />
                      <span>{isLoading ? "Starting..." : "Start Camera"}</span>
                    </motion.button>
                  ) : (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={stopCamera}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center space-x-2 font-medium"
                    >
                      <FiVideoOff className="text-lg" />
                      <span>Stop Camera</span>
                    </motion.button>
                  )}
                </div>
              </div>

              {/* Camera Feed */}
              <div className="relative bg-black rounded-xl aspect-video overflow-hidden border border-gray-700">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
                
                {!isCameraOn && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                    <div className="text-center">
                      <FiCameraOff className="text-6xl text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400">Camera is off</p>
                      <p className="text-gray-500 text-sm mt-2">
                        Click "Start Camera" to begin detection
                      </p>
                    </div>
                  </div>
                )}

                {/* Detection Overlay */}
                {detectionResult && (
                  <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-sm rounded-lg p-3 border border-gray-600">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <FiUsers className="text-blue-400" />
                        <span className="text-sm">
                          Faces: <strong>{detectionResult.faceCount}</strong>
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FiEye className={detectionResult.isLookingAway ? "text-red-400" : "text-green-400"} />
                        <span className="text-sm">
                          Focus: <strong>{detectionResult.isLookingAway ? "Away" : "Centered"}</strong>
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getExpressionIcon(detectionResult.dominantExpression)}
                        <span className="text-sm capitalize">
                          {detectionResult.dominantExpression}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Error Display */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300"
                >
                  <div className="flex items-center space-x-2">
                    <FiAlertTriangle className="text-red-400" />
                    <span className="font-medium">Error:</span>
                    <span>{error}</span>
                  </div>
                </motion.div>
              )}

              {/* Model Status */}
              <div className="mt-4 p-3 bg-gray-700/50 rounded-lg border border-gray-600/50">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">Model Status:</span>
                  <div className="flex items-center space-x-2">
                    {modelsLoaded ? (
                      <>
                        <FiCheckCircle className="text-green-400" />
                        <span className="text-green-400">Models Loaded</span>
                      </>
                    ) : (
                      <>
                        <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                        <span className="text-yellow-400">
                          {isLoading ? "Loading Models..." : "Models Not Loaded"}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Detection Settings */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-gray-800 rounded-2xl p-6 border border-gray-700"
            >
              <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                <FiSettings className="text-gray-400" />
                <span>Detection Settings</span>
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Detection Interval: {detectionInterval}ms
                  </label>
                  <input
                    type="range"
                    min="200"
                    max="2000"
                    step="100"
                    value={detectionInterval}
                    onChange={(e) => setDetectionInterval(Number(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Fast (200ms)</span>
                    <span>Slow (2000ms)</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Results Panel */}
          <div className="space-y-6">
            {/* Real-time Results */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-gray-800 rounded-2xl p-6 border border-gray-700"
            >
              <h3 className="text-lg font-semibold mb-4">Detection Results</h3>
              
              {detectionResult ? (
                <div className="space-y-4">
                  {/* Face Count */}
                  <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <FiUser className="text-blue-400" />
                      <span>Face Count</span>
                    </div>
                    <div className={`text-lg font-bold ${
                      detectionResult.faceCount === 1 ? 'text-green-400' : 
                      detectionResult.faceCount > 1 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {detectionResult.faceCount}
                    </div>
                  </div>

                  {/* Detection Score */}
                  <div className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <FiCheckCircle className="text-purple-400" />
                      <span>Confidence</span>
                    </div>
                    <div className="text-lg font-bold text-purple-400">
                      {(detectionResult.detectionScore * 100).toFixed(1)}%
                    </div>
                  </div>

                  {/* Focus Status */}
                  <div className={`p-3 rounded-lg border ${
                    detectionResult.isLookingAway 
                      ? 'bg-red-500/20 border-red-500/30 text-red-300' 
                      : 'bg-green-500/20 border-green-500/30 text-green-300'
                  }`}>
                    <div className="flex items-center space-x-2">
                      <FiEye className={detectionResult.isLookingAway ? "text-red-400" : "text-green-400"} />
                      <span>
                        {detectionResult.isLookingAway ? "Looking Away" : "Focused on Camera"}
                      </span>
                    </div>
                  </div>

                  {/* Dominant Expression */}
                  <div className="p-3 bg-gray-700/50 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      {getExpressionIcon(detectionResult.dominantExpression)}
                      <span className="font-medium">Dominant Expression</span>
                    </div>
                    <div className="text-center text-lg font-bold capitalize text-amber-400">
                      {detectionResult.dominantExpression}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiUser className="text-4xl mx-auto mb-3 opacity-50" />
                  <p>No face detected</p>
                  <p className="text-sm mt-2">Face detection results will appear here</p>
                </div>
              )}
            </motion.div>

            {/* Statistics */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gray-800 rounded-2xl p-6 border border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Statistics</h3>
                <button
                  onClick={resetStats}
                  className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                  title="Reset Statistics"
                >
                  <FiRefreshCw className="text-gray-400" />
                </button>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2">
                  <span className="text-gray-400">Total Detections:</span>
                  <span className="font-bold text-blue-400">{stats.totalDetections}</span>
                </div>
                <div className="flex justify-between items-center p-2">
                  <span className="text-gray-400">Face Detections:</span>
                  <span className="font-bold text-green-400">{stats.faceDetections}</span>
                </div>
                <div className="flex justify-between items-center p-2">
                  <span className="text-gray-400">No Face Detections:</span>
                  <span className="font-bold text-red-400">{stats.noFaceDetections}</span>
                </div>
                <div className="flex justify-between items-center p-2">
                  <span className="text-gray-400">Multiple Faces:</span>
                  <span className="font-bold text-yellow-400">{stats.multipleFaces}</span>
                </div>
                
                {stats.totalDetections > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <div className="flex justify-between items-center p-2">
                      <span className="text-gray-400">Face Detection Rate:</span>
                      <span className="font-bold text-purple-400">
                        {((stats.faceDetections / stats.totalDetections) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Instructions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-blue-500/10 rounded-2xl p-6 border border-blue-500/20"
            >
              <h3 className="text-lg font-semibold mb-3 text-blue-300">How to Test</h3>
              <ul className="space-y-2 text-sm text-blue-200/80">
                <li className="flex items-start space-x-2">
                  <FiCheckCircle className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <span>Ensure good lighting on your face</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FiCheckCircle className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <span>Look directly at the camera for best results</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FiCheckCircle className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <span>Try different facial expressions</span>
                </li>
                <li className="flex items-start space-x-2">
                  <FiCheckCircle className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <span>Test with multiple people in frame</span>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Custom slider styles */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #8b5cf6;
          cursor: pointer;
          border: 2px solid #374151;
        }
        
        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #8b5cf6;
          cursor: pointer;
          border: 2px solid #374151;
        }
      `}</style>
    </div>
  );
}