// hooks/useVapi.ts - FIXED VERSION
import { useState, useCallback, useRef, useEffect } from 'react';
import Vapi from '@vapi-ai/web';
import { InterviewData } from '@/types/interview';

export const useVapi = (
  interview: InterviewData | null,
  onCallStart: () => void,
  onCallEnd: () => void,
  onCallIdUpdate: (callId: string) => void,
  onError: (error: string) => void
) => {
  const [isVapiReady, setIsVapiReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'starting' | 'active' | 'ending'>('idle');
  const vapiRef = useRef<Vapi | null>(null);
  const currentCallIdRef = useRef<string | null>(null);
  const webCallDataRef = useRef<any>(null);

  // Initialize Vapi exactly as per docs
  useEffect(() => {
    const initializeVapi = async () => {
      if (vapiRef.current || isInitializing) return;

      try {
        setIsInitializing(true);
        console.log('🔧 Initializing Vapi...');

        const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
        
        if (!publicKey) {
          throw new Error('Vapi public key not found in environment variables');
        }

        console.log('🔑 Using Vapi public key');

        // Create Vapi instance exactly as per docs
        const vapi = new Vapi(publicKey);
        vapiRef.current = vapi;

        // Set up event listeners exactly as per docs
        vapi.on('call-start', () => {
          console.log('✅ Vapi call started successfully');
          setCallStatus('active');
          onCallStart();
        });

        vapi.on('call-end', () => {
          console.log('🛑 Vapi call ended');
          console.log('📞 Current call ID at call-end:', currentCallIdRef.current);
          setCallStatus('idle');
          onCallEnd();
        });

        vapi.on('speech-start', () => {
          console.log('🎤 Speech started');
        });

        vapi.on('speech-end', () => {
          console.log('🔇 Speech ended');
        });

        vapi.on('volume-level', (volume) => {
          console.log(`🔊 Assistant volume level: ${volume}`);
        });

        // Function calls and transcripts will be sent via messages
        vapi.on('message', (message) => {
          console.log('📨 Vapi message:', message);
          
          // Capture call ID from any message that contains it
          if (message.call?.id && message.call.id !== currentCallIdRef.current) {
            currentCallIdRef.current = message.call.id;
            onCallIdUpdate(message.call.id);
            console.log('📞 Call ID captured from message:', message.call.id);
          }
        });

        // ADDED: Listen for call.created event which contains the call ID
        vapi.on('call-created', (call) => {
          console.log('📞 Call created event:', call);
          if (call?.id && call.id !== currentCallIdRef.current) {
            currentCallIdRef.current = call.id;
            onCallIdUpdate(call.id);
            console.log('📞 Call ID captured from call-created:', call.id);
          }
        });

        vapi.on('error', (e) => {
          console.error('❌ Vapi error:', e);
          let errorMessage = 'Unknown Vapi error';
          
          if (e?.message) {
            errorMessage = e.message;
          } else if (typeof e === 'string') {
            errorMessage = e;
          }
          
          setCallStatus('idle');
          onError(errorMessage);
        });

        setIsVapiReady(true);
        console.log('✅ Vapi initialized successfully');

      } catch (error) {
        console.error('❌ Failed to initialize Vapi:', error);
        onError('Failed to initialize voice assistant');
        setIsVapiReady(false);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeVapi();
  }, [onCallStart, onCallEnd, onCallIdUpdate, onError]);

  const startInterview = useCallback(async () => {
    try {
      if (!interview) {
        throw new Error('No interview data available');
      }

      // Ensure Vapi is ready
      if (!isVapiReady || !vapiRef.current) {
        throw new Error('Voice assistant is not ready. Please wait for initialization.');
      }

      setCallStatus('starting');
      console.log('🚀 Starting Vapi interview...');

      const vapi = vapiRef.current;

      // Extract interview data
      const candidateName = interview.candidate?.name || interview.candidateName || 'Candidate';
      const position = interview.position || interview.jobRole || 'Data Scientist';
      const company = interview.company || 'Our Company';

      // Create assistant configuration EXACTLY as per Vapi docs
      const assistantConfig = {
        model: {
          provider: "openai",
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: `You are a professional interviewer conducting a technical interview for ${candidateName} for the ${position} position at ${company}. 
              Keep questions technical and relevant to the role. Be professional but friendly.`,
            },
          ],
        },
        voice: {
          provider: "11labs",
          voiceId: "burt",
        },
        firstMessage: `Hello ${candidateName}, thank you for joining this interview for the ${position} position at ${company}. Let's get started.`,
      };

      console.log('🎯 Starting Vapi call with config:', assistantConfig);

      // IMPORTANT: Reset call ID before starting new call
      currentCallIdRef.current = null;
      console.log('🔄 Reset call ID before starting');

      // Start the call EXACTLY as per docs
      const call = await vapi.start(assistantConfig);
      
      console.log('✅ Vapi start method completed, call object:', call);
      
      // CAPTURE CALL ID FROM THE RETURN VALUE
      if (call?.id && !currentCallIdRef.current) {
        currentCallIdRef.current = call.id;
        onCallIdUpdate(call.id);
        console.log('📞 Call ID captured from start return:', call.id);
      }

    } catch (error) {
      console.error('❌ Error starting Vapi interview:', error);
      setCallStatus('idle');
      
      let errorMessage = 'Failed to start interview';
      if (error instanceof Error) {
        errorMessage = error.message;
        console.error('🔍 Error details:', error);
      }
      
      onError(errorMessage);
      throw error;
    }
  }, [interview, isVapiReady, onError, onCallIdUpdate]);

  const stopInterview = useCallback(async () => {
    try {
      setCallStatus('ending');
      console.log('🛑 Stopping Vapi interview...');
      console.log('📞 Current call ID before stop:', currentCallIdRef.current);

      if (vapiRef.current) {
        // Stop the call EXACTLY as per docs
        await vapiRef.current.stop();
        console.log('✅ Vapi interview stopped successfully');
      } else {
        console.log('⚠️ No active Vapi instance to stop');
      }
    } catch (error) {
      console.error('❌ Error stopping Vapi interview:', error);
      onError(error instanceof Error ? error.message : 'Failed to stop interview');
    } finally {
      setCallStatus('idle');
    }
  }, [onError]);

  // FIXED: Get current call ID - always return the ref value
  const getCurrentCallId = useCallback(() => {
    console.log('🔍 Getting current call ID from hook:', currentCallIdRef.current);
    return currentCallIdRef.current;
  }, []);

  // NEW: Get web call data for fallback
  const getWebCallData = useCallback(() => {
    return webCallDataRef.current;
  }, []);

  const checkMicrophoneStatus = useCallback(async (): Promise<boolean> => {
    try {
      console.log('🎤 Checking microphone permissions...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true,
        video: false 
      });
      
      stream.getTracks().forEach(track => track.stop());
      
      console.log('✅ Microphone access granted');
      return true;
    } catch (error) {
      console.error('❌ Microphone access denied:', error);
      return false;
    }
  }, []);

  const setMuted = useCallback((muted: boolean) => {
    if (vapiRef.current) {
      vapiRef.current.setMuted(muted);
      console.log(muted ? '🔇 Muted' : '🔊 Unmuted');
    }
  }, []);

  const isMuted = useCallback((): boolean => {
    return vapiRef.current ? vapiRef.current.isMuted() : false;
  }, []);

  const say = useCallback(async (message: string, endCallAfterSpoken: boolean = false) => {
    if (vapiRef.current) {
      await vapiRef.current.say(message, endCallAfterSpoken);
      console.log('💬 Said:', message);
    }
  }, []);

  const sendMessage = useCallback(async (message: { role: string; content: string }) => {
    if (vapiRef.current) {
      await vapiRef.current.send({
        type: 'add-message',
        message: message,
      });
      console.log('📤 Sent message:', message);
    }
  }, []);

  return {
    startInterview,
    stopInterview,
    getCurrentCallId,
    getWebCallData, // Add this to return
    isVapiReady,
    isInitializing,
    callStatus,
    checkMicrophoneStatus,
    setMuted,
    isMuted,
    say,
    sendMessage,
  };
};