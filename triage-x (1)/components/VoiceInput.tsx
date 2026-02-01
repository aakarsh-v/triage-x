
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, Sparkles, Volume2, VolumeX, AlertCircle } from 'lucide-react';
import { transcribeAudio } from '../services/geminiService';

interface VoiceInputProps {
  onTranscription: (text: string) => void;
  placeholder?: string;
  isProcessing?: boolean;
  language?: string;
}

const VoiceInput: React.FC<VoiceInputProps> = ({ onTranscription, placeholder, isProcessing, language = 'English' }) => {
  const [isListening, setIsListening] = useState(false);
  const [isGeminiProcessing, setIsGeminiProcessing] = useState(false);
  const [volume, setVolume] = useState(0);
  const [noiseDetected, setNoiseDetected] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Setup Visualizer/VAD
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setVolume(average);
        
        // Simple VAD: if volume is high but freq distribution is flat, it might be noise.
        // For now, we flag high average in silence as noise warning.
        if (average > 30 && average < 60) {
          setNoiseDetected(true);
        } else {
          setNoiseDetected(false);
        }
        
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        setIsGeminiProcessing(true);
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          const transcript = await transcribeAudio(base64);
          if (transcript) onTranscription(transcript);
          setIsGeminiProcessing(false);
        };
        stream.getTracks().forEach(t => t.stop());
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        audioCtx.close();
      };

      mediaRecorder.start();
      setIsListening(true);
    } catch (e) { console.error(e); }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  return (
    <div className="relative w-full">
      <div className={`p-6 border-2 rounded-[2rem] transition-all duration-300 ${isListening ? 'border-red-500 bg-red-50/50 shadow-inner' : 'border-slate-100 bg-white'}`}>
        <div className="flex items-center gap-6">
          <div className="relative">
            <button
              onClick={isListening ? stopRecording : startRecording}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all z-10 relative ${isListening ? 'bg-red-600 text-white' : 'bg-blue-600 text-white hover:scale-105'}`}
            >
              {isListening ? <Square size={20} fill="currentColor" /> : <Mic size={24} />}
            </button>
            {isListening && (
              <div 
                className="absolute inset-0 rounded-full bg-red-500/20 animate-ping" 
                style={{ animationDuration: `${Math.max(500, 2000 - volume * 20)}ms` }} 
              />
            )}
          </div>
          
          <div className="flex-1">
             {isGeminiProcessing ? (
               <div className="flex items-center gap-3 text-blue-600 font-black uppercase text-xs tracking-widest animate-pulse">
                 <Loader2 className="animate-spin" size={16} /> Aria Transcribing...
               </div>
             ) : (
               <div className="space-y-2">
                 <p className={`text-slate-500 italic font-medium transition-opacity ${isListening ? 'opacity-100' : 'opacity-60'}`}>
                   {isListening ? (noiseDetected ? 'Noise detected. Speak clearly...' : 'Listening for clinical signals...') : placeholder}
                 </p>
                 {isListening && (
                    <div className="flex items-end gap-1 h-4 w-32 overflow-hidden">
                       {[...Array(12)].map((_, i) => (
                         <div 
                           key={i} 
                           className={`flex-1 rounded-full transition-all duration-75 ${noiseDetected ? 'bg-amber-400' : 'bg-blue-500'}`}
                           style={{ height: `${Math.min(100, (volume * (1 + Math.random() * 0.5)))}%` }}
                         />
                       ))}
                    </div>
                 )}
               </div>
             )}
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 opacity-20">
              <Sparkles size={14} className="text-blue-600" />
              <span className="text-[9px] font-black uppercase tracking-widest">Aria VAD System</span>
            </div>
            {noiseDetected && isListening && (
              <div className="flex items-center gap-1.5 text-amber-600 animate-bounce">
                <AlertCircle size={12} />
                <span className="text-[8px] font-black uppercase tracking-widest">Ambient Noise detected</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceInput;
