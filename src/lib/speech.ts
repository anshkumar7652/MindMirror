import { useState, useEffect, useRef, useCallback } from 'react';

// Web Speech API interface declarations for TypeScript compatibility
interface IWindow extends Window {
  webkitSpeechRecognition?: any;
  SpeechRecognition?: any;
}

export interface SpeechRecognitionHookOptions {
  onFinalTranscript?: (text: string) => void;
  onInterimTranscript?: (text: string) => void;
}

export function useSpeechRecognition(options: SpeechRecognitionHookOptions = {}) {
  const { onFinalTranscript, onInterimTranscript } = options;
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const recognitionRef = useRef<any>(null);
  const interimRef = useRef<string>('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Keep callback refs fresh
  const onFinalTranscriptRef = useRef(onFinalTranscript);
  onFinalTranscriptRef.current = onFinalTranscript;
  const onInterimTranscriptRef = useRef(onInterimTranscript);
  onInterimTranscriptRef.current = onInterimTranscript;

  useEffect(() => {
    const win = window as unknown as IWindow;
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      setIsSupported(true);
      try {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = navigator.language || 'en-US';

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: any) => {
          let newlyFinal = '';
          let currentInterim = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res[0]?.transcript || '';
            if (res.isFinal) {
              newlyFinal += text + ' ';
            } else {
              currentInterim += text;
            }
          }

          if (newlyFinal) {
            const cleanFinal = newlyFinal.trim();
            setTranscript((prev) => {
              const updated = prev ? `${prev} ${cleanFinal}` : cleanFinal;
              if (onFinalTranscriptRef.current) {
                onFinalTranscriptRef.current(cleanFinal);
              }
              return updated;
            });
            interimRef.current = '';
            setInterimTranscript('');
          }

          if (currentInterim) {
            interimRef.current = currentInterim;
            setInterimTranscript(currentInterim);
            if (onInterimTranscriptRef.current) {
              onInterimTranscriptRef.current(currentInterim);
            }
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition error event:', event.error);
          if (event.error === 'not-allowed') {
            setError(
              'Microphone permission was not granted. Please allow microphone access in your browser or iframe settings to dictate.'
            );
          } else if (event.error === 'network') {
            setError('Speech service network error. Check your connection or retry.');
          } else if (event.error === 'no-speech') {
            // harmless timeout when quiet
          } else if (event.error !== 'aborted') {
            setError(`Speech dictation notice: ${event.error}`);
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          // If stopped with pending interim transcript, commit it so words aren't lost
          if (interimRef.current.trim()) {
            const remaining = interimRef.current.trim();
            setTranscript((prev) => {
              const updated = prev ? `${prev} ${remaining}` : remaining;
              if (onFinalTranscriptRef.current) {
                onFinalTranscriptRef.current(remaining);
              }
              return updated;
            });
            interimRef.current = '';
            setInterimTranscript('');
          }
          setIsListening(false);
          stopAudioAnalysis();
        };

        recognitionRef.current = recognition;
      } catch (err) {
        console.error('Failed to initialize speech recognition:', err);
        setIsSupported(false);
      }
    } else {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopAudioAnalysis();
    };
  }, []);

  const stopAudioAnalysis = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  };

  const startAudioAnalysis = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkVolume = () => {
        if (!mediaStreamRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
        animFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err: any) {
      console.warn('Microphone stream initialization error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone access was denied. Please allow microphone permissions.');
      }
    }
  };

  const startListening = useCallback(async () => {
    setError(null);
    interimRef.current = '';
    setInterimTranscript('');

    // Pre-request user media if supported to prompt for permissions
    try {
      await startAudioAnalysis();
    } catch {
      // ignore
    }

    if (!recognitionRef.current) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (err: any) {
      console.warn('Recognition start exception:', err);
      // If already started, ignore
      if (err.name === 'InvalidStateError') {
        setIsListening(true);
      } else {
        setError('Could not start speech recognition. Please check your microphone.');
        setIsListening(false);
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn('Recognition stop exception:', err);
      }
    }
    setIsListening(false);
    stopAudioAnalysis();
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    interimRef.current = '';
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    audioLevel,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
