
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, Type, LiveServerMessage } from '@google/genai';
import { Phone, Activity, AlertCircle, ClipboardList, CheckCircle2, Ticket, X, Zap, Loader2, Camera, Mic, Globe, HeartPulse, Sparkles, User, Calendar, Clock, ChevronRight, Star } from 'lucide-react';
import { decode, decodePcmData, createPcmBlob } from '../services/audioUtils';
import { performTriage } from '../services/geminiService';
import { Patient, CallMode } from '../types';

interface LiveCallInterfaceProps {
  mode: CallMode;
  onPatientScheduled: (patient: Patient) => void;
  onClose: () => void;
  isOnlineAvailable: boolean;
  initialLanguage?: string;
}

type VoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

interface CapturedData {
  name: string;
  age: string;
  symptoms: string;
  department: string;
}

interface Doctor {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  availability: string[];
}

const DOCTORS: Doctor[] = [
  { id: 'd1', name: 'Dr. Sarah Connor', specialty: 'Cardiology', rating: 4.9, availability: ['09:00 AM', '10:30 AM', '01:00 PM', '03:30 PM'] },
  { id: 'd2', name: 'Dr. James Wilson', specialty: 'General Medicine', rating: 4.8, availability: ['11:00 AM', '12:30 PM', '02:00 PM', '04:00 PM'] },
  { id: 'd3', name: 'Dr. Lisa Cuddy', specialty: 'Pediatrics', rating: 5.0, availability: ['09:30 AM', '11:30 AM', '02:30 PM', '05:00 PM'] },
  { id: 'd4', name: 'Dr. Eric Foreman', specialty: 'Neurology', rating: 4.7, availability: ['10:00 AM', '01:30 PM', '03:00 PM', '04:30 PM'] },
  { id: 'd5', name: 'Dr. Robert Chase', specialty: 'Emergency', rating: 4.9, availability: ['ASAP', '10:45 AM', '01:15 PM'] },
];

const CALL_LANGUAGES = [
  { id: 'English', label: 'English', greeting: 'Hello, I am Aria. How can I help you today?' },
  { id: 'Hindi', label: 'हिन्दी', greeting: 'नमस्ते, मैं आर्या हूँ। मैं आज आपकी कैसे मदद कर सकती हूँ?' },
  { id: 'Spanish', label: 'Español', greeting: 'Hola, soy Aria. ¿Cómo puedo ayudarte hoy?' },
];

const DEPARTMENTS = [
  'General Medicine', 'Cardiology', 'Pediatrics', 'Ophthalmology', 
  'Psychiatry', 'Neurology', 'Orthopedics', 'Oncology', 
  'ENT Specialist', 'Pulmonology', 'Gynecology', 'Dermatology', 
  'Urology', 'Physiotherapy', 'Emergency'
];

const generateTokenId = () => `TX-${Math.floor(1000 + Math.random() * 9000)}`;

const LiveCallInterface: React.FC<LiveCallInterfaceProps> = ({ mode, onPatientScheduled, onClose, isOnlineAvailable, initialLanguage = 'English' }) => {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'booking' | 'scheduled' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTokenId] = useState(generateTokenId());
  const [language, setLanguage] = useState(initialLanguage);
  const [voiceName, setVoiceName] = useState<VoiceName>('Kore');
  const isVideoMode = mode === 'video';
  
  const [isAiTalking, setIsAiTalking] = useState(false);
  const [captured, setCaptured] = useState<CapturedData>({ name: '', age: '', symptoms: '', department: '' });
  const [triageResult, setTriageResult] = useState<any>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [lastAssignedId, setLastAssignedId] = useState('');
  
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameIntervalRef = useRef<number | null>(null);

  const themeBg = isVideoMode ? 'bg-indigo-600' : 'bg-blue-600';
  const themeText = isVideoMode ? 'text-indigo-600' : 'text-blue-600';

  useEffect(() => {
    if (initialLanguage !== 'English') {
      setLanguage(initialLanguage);
    }
  }, [initialLanguage]);

  const startCall = async () => {
    if (!isOnlineAvailable) {
      setErrorMessage("Registration services are offline.");
      setStatus('error');
      return;
    }
    
    setStatus('connecting');
    setErrorMessage(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const ctxIn = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const ctxOut = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      audioContextInRef.current = ctxIn;
      audioContextOutRef.current = ctxOut;
      
      await ctxOut.resume();
      await ctxIn.resume();

      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: true,
        video: isVideoMode ? { width: { ideal: 640 }, height: { ideal: 480 } } : false
      });
      streamRef.current = mediaStream;

      if (isVideoMode && videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
          },
          tools: [{
            functionDeclarations: [{
              name: 'register_patient',
              parameters: {
                type: Type.OBJECT,
                description: 'Registers the patient and triggers the final scheduling UI.',
                properties: {
                  name: { type: Type.STRING },
                  age: { type: Type.NUMBER },
                  symptoms: { type: Type.STRING },
                  department: { type: Type.STRING },
                },
                required: ['name', 'age', 'symptoms', 'department'],
              },
            }]
          }],
          systemInstruction: `You are Aria, the Professional AI Medical Receptionist.
          POLICY: Speak ONLY in ${language}. 
          MISSION: Interview the patient for registration.
          1. Get NAME. 2. Get AGE. 3. Suggest WING [${DEPARTMENTS.join(', ')}]. 4. Get SYMPTOMS.
          Call 'register_patient' once done.`,
        },
        callbacks: {
          onopen: () => {
            setStatus('active');
            const source = ctxIn.createMediaStreamSource(mediaStream);
            const scriptProcessor = ctxIn.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              sessionPromise.then(session => session.sendRealtimeInput({ media: createPcmBlob(inputData) }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(ctxIn.destination);

            if (isVideoMode) {
              frameIntervalRef.current = window.setInterval(() => {
                if (videoRef.current && canvasRef.current) {
                  const canvas = canvasRef.current;
                  canvas.width = 320; canvas.height = 240;
                  canvas.getContext('2d')?.drawImage(videoRef.current!, 0, 0, 320, 240);
                  const base64Data = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
                  sessionPromise.then(session => session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } }));
                }
              }, 1000);
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.find(p => p.inlineData)?.inlineData?.data;
            if (base64Audio && audioContextOutRef.current) {
              setIsAiTalking(true);
              const buffer = await decodePcmData(decode(base64Audio), audioContextOutRef.current, 24000, 1);
              const source = audioContextOutRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioContextOutRef.current.destination);
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioContextOutRef.current.currentTime);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              source.onended = () => setIsAiTalking(false);
            }
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'register_patient') {
                  const args = fc.args as any;
                  setCaptured({ name: args.name, age: args.age.toString(), symptoms: args.symptoms, department: args.department });
                  
                  const triage = await performTriage(args.symptoms, Number(args.age), 'Other', language);
                  setTriageResult(triage);
                  
                  sessionPromise.then(session => {
                    session.sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: "Captured. Now moving to appointment selection." },
                      }
                    });
                  });

                  setStatus('booking');
                }
              }
            }
          },
          onerror: (e) => {
            console.error("Live Error:", e);
            setStatus('error');
          },
          onclose: () => console.log('Session closed')
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  };

  const finalizeBooking = () => {
    if (!selectedDoctor || !selectedTime) return;
    
    onPatientScheduled({
      id: currentTokenId, 
      name: captured.name, 
      age: Number(captured.age), 
      gender: 'Other', 
      preferredLanguage: language,
      symptoms: captured.symptoms, 
      department: captured.department, 
      arrivalTime: new Date(), 
      urgency: triageResult.urgency,
      score: triageResult.score, 
      status: 'waiting', 
      triageNotes: triageResult.reasoning, 
      bookingType: 'ONLINE',
      doctorName: selectedDoctor.name,
      appointmentTime: selectedTime,
      callType: mode === 'video' ? 'video' : 'voice',
      callLanguage: language
    });
    setLastAssignedId(currentTokenId);
    setStatus('scheduled');
    
    // Clean up streams
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    sessionRef.current?.close();
  };

  const endCall = () => {
    sessionRef.current?.close();
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioContextInRef.current?.close();
    audioContextOutRef.current?.close();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[1000] flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-6xl h-[85vh] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-300">
        
        <div className="px-10 py-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg ${(status === 'active' || status === 'booking') ? themeBg : 'bg-slate-200'}`}>
               {isVideoMode ? <Activity size={24} /> : <Phone size={24} />}
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase leading-none">
                {status === 'booking' ? 'Appointment Scheduler' : (isVideoMode ? 'Online Clinical Vision' : 'Aria Clinical Assistant')}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <Globe size={12} className={themeText} />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Active in: {language}
                </p>
              </div>
            </div>
          </div>
          <button onClick={endCall} className="p-3 text-slate-400 hover:text-slate-900 transition-colors">
             <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-12">
          <div className="col-span-12 lg:col-span-8 bg-slate-50 relative p-8 flex flex-col items-center justify-center overflow-y-auto">
            {status === 'connecting' && (
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="relative">
                  <Loader2 className="animate-spin text-blue-600" size={64} />
                  <HeartPulse className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-400 animate-pulse" size={24} />
                </div>
                <p className="font-black text-slate-800 uppercase tracking-widest text-sm">Initializing Aria Engine...</p>
              </div>
            )}

            {status === 'idle' && (
              <div className="text-center space-y-8 max-w-sm">
                 <div className={`w-24 h-24 ${isVideoMode ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'} rounded-3xl flex items-center justify-center mx-auto relative`}>
                    <div className="absolute inset-0 bg-current opacity-10 rounded-3xl animate-ping" />
                    {isVideoMode ? <Camera size={40} /> : <Mic size={40} />}
                 </div>
                 <div className="space-y-2">
                    <h3 className="text-3xl font-black text-slate-900 leading-tight">Digital Registration</h3>
                    <p className="text-slate-500 font-medium">Interview with Aria to schedule your specialist consult.</p>
                 </div>
                 <div className="space-y-4">
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full p-4 bg-white border-2 border-slate-200 rounded-2xl font-black text-sm outline-none focus:border-blue-600 appearance-none">
                      {CALL_LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                    </select>
                    <button onClick={startCall} className={`w-full py-5 ${themeBg} text-white rounded-2xl font-black text-lg hover:opacity-90 shadow-xl transition-all flex items-center justify-center gap-3`}>
                       Connect to Aria <Sparkles size={20} />
                    </button>
                 </div>
              </div>
            )}

            {status === 'active' && (
              <div className="w-full h-full flex flex-col space-y-6">
                <div className="flex-1 rounded-[2.5rem] overflow-hidden bg-slate-900 relative shadow-2xl border-4 border-slate-800">
                   {isVideoMode ? (
                        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center space-y-6">
                        <Activity size={120} className={`${themeText} opacity-20 animate-pulse`} />
                        <div className="px-6 py-2 bg-white/10 rounded-full border border-white/10 text-[10px] font-black text-white uppercase tracking-widest">
                          Secured Bio-Link Active
                        </div>
                     </div>
                   )}
                   <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex items-center gap-4">
                        <div className={`${themeBg} px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3`}>
                           <div className={`w-3 h-3 rounded-full bg-white ${isAiTalking ? 'animate-pulse' : ''}`} />
                           <p className="text-white font-black text-sm">
                             {isAiTalking ? "ARIA SPEAKING" : "ARIA LISTENING"}
                           </p>
                        </div>
                      </div>
                   </div>
                </div>
              </div>
            )}

            {status === 'booking' && (
              <div className="w-full max-w-2xl space-y-8 animate-in slide-in-from-bottom-10 duration-500">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl font-black text-slate-900">Select Physician</h3>
                  <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                    <User size={14}/> {captured.department}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DOCTORS.filter(d => d.specialty === captured.department || captured.department === 'General Medicine').map(doc => (
                    <button 
                      key={doc.id}
                      onClick={() => { setSelectedDoctor(doc); setSelectedTime(null); }}
                      className={`p-6 rounded-[2rem] border-2 transition-all text-left relative ${selectedDoctor?.id === doc.id ? 'border-blue-600 bg-blue-50 shadow-xl' : 'border-slate-100 bg-white hover:border-blue-200'}`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                           <User size={24} />
                        </div>
                        <div className="flex items-center gap-1 text-amber-500 font-black text-[10px]">
                           <Star size={12} fill="currentColor" /> {doc.rating}
                        </div>
                      </div>
                      <h4 className="font-black text-slate-900 text-lg leading-tight">{doc.name}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{doc.specialty}</p>
                    </button>
                  ))}
                </div>

                {selectedDoctor && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                       <Clock size={14} /> Available Time Slots
                    </h4>
                    <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                      {selectedDoctor.availability.map(time => (
                        <button
                          key={time}
                          onClick={() => setSelectedTime(time)}
                          className={`px-6 py-4 rounded-2xl font-black text-sm whitespace-nowrap transition-all border-2 ${selectedTime === time ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-blue-200'}`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={finalizeBooking}
                  disabled={!selectedDoctor || !selectedTime}
                  className={`w-full py-6 rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 transition-all shadow-2xl ${
                    !selectedDoctor || !selectedTime 
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                  }`}
                >
                  Confirm Appointment <ChevronRight size={24} />
                </button>
              </div>
            )}

            {status === 'scheduled' && (
              <div className="text-center space-y-8 animate-in zoom-in-95 duration-500">
                 <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-xl">
                   <CheckCircle2 size={56} />
                 </div>
                 <div className="space-y-4">
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Booking Confirmed</h3>
                    <p className="text-slate-500 font-medium">Your session with {selectedDoctor?.name} is set.</p>
                 </div>
                 <div className="bg-slate-900 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl max-w-sm mx-auto">
                    <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Patient ID & Time</p>
                    <p className="text-5xl font-mono font-black text-white mb-2">{lastAssignedId}</p>
                    <div className="flex items-center justify-center gap-2 text-blue-400 font-black text-xs uppercase tracking-widest mt-4">
                       <Clock size={14} /> {selectedTime} Today
                    </div>
                 </div>
                 <button onClick={onClose} className="px-12 py-6 bg-slate-900 text-white rounded-2xl font-black text-lg transition-all shadow-xl hover:scale-105 active:scale-95">
                   Return to Dashboard
                 </button>
              </div>
            )}
          </div>

          <div className="col-span-12 lg:col-span-4 bg-white p-8 flex flex-col border-l border-slate-100 relative">
            <div className="flex items-center gap-3 mb-8">
              <ClipboardList className={themeText} size={20} />
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Patient Records</h3>
            </div>
            
            <div className="space-y-4 overflow-y-auto pr-2 no-scrollbar">
               {[
                 { id: 'name', label: 'Patient Name', value: captured.name },
                 { id: 'age', label: 'Age', value: captured.age },
                 { id: 'department', label: 'Clinical Wing', value: captured.department },
                 { id: 'symptoms', label: 'Symptoms', value: captured.symptoms },
                 { id: 'triage', label: 'AI Triage', value: triageResult?.urgency }
               ].map((field) => (
                 <div key={field.id} className={`p-6 rounded-[1.5rem] border-2 transition-all duration-500 ${field.value ? 'bg-blue-50 border-blue-100 shadow-sm' : 'bg-slate-50 border-slate-100'}`}>
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{field.label}</span>
                       {field.value && <CheckCircle2 size={12} className="text-blue-600" />}
                    </div>
                    <p className={`text-md font-bold leading-tight ${field.value ? 'text-slate-900' : 'text-slate-200 italic font-medium'}`}>
                      {field.value || 'Interviewing...'}
                    </p>
                 </div>
               ))}
            </div>

            <div className="mt-auto pt-8 border-t border-slate-100">
               <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-4">
                  <div className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center">
                    <HeartPulse size={20} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Network Secure</p>
                    <p className="text-[11px] font-bold text-slate-700">End-to-End Encrypted</p>
                  </div>
               </div>
            </div>
          </div>
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
};

export default LiveCallInterface;
