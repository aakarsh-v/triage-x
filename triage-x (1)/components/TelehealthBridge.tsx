
import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, X, User, ShieldCheck, HeartPulse, Stethoscope, Zap, Camera, Globe, ChevronDown, Ticket, MessageSquare, Activity, ClipboardList, Info, Sparkles, Send, LayoutGrid, AlertCircle } from 'lucide-react';
import { Patient, UserRole } from '../types';
// Fix: Import URGENCY_COLORS from constants to resolve the reference error in the patient summary panel.
import { URGENCY_COLORS } from '../constants';

interface TelehealthBridgeProps {
  patient: Patient;
  role: UserRole;
  onClose: () => void;
  onSessionComplete?: (id: string) => void;
}

const CALL_LANGUAGES = [
  { id: 'English', label: 'English', connected: 'Connected', leave: 'Leave Session' },
  { id: 'Hindi', label: 'हिन्दी (Hindi)', connected: 'जुड़े हुए (Connected)', leave: 'सत्र छोड़ें (Leave)' },
  { id: 'Spanish', label: 'Español (Spanish)', connected: 'Conectado', leave: 'Salir de la sesión' },
  { id: 'French', label: 'Français (French)', connected: 'Connecté', leave: 'Quitter la session' },
];

const TelehealthBridge: React.FC<TelehealthBridgeProps> = ({ patient, role, onClose, onSessionComplete }) => {
  const [callStatus, setCallStatus] = useState<'lobby' | 'ringing' | 'connected' | 'ended'>('lobby');
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [sessionTime, setSessionTime] = useState(0);
  const [selectedLangId, setSelectedLangId] = useState('English');
  const [activePanel, setActivePanel] = useState<'notes' | 'vitals' | 'chat'>('notes');
  
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const currentLang = CALL_LANGUAGES.find(l => l.id === selectedLangId) || CALL_LANGUAGES[0];

  useEffect(() => {
    let timer: number;
    if (callStatus === 'connected') {
      timer = window.setInterval(() => setSessionTime(t => t + 1), 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [callStatus]);

  const startConnection = async () => {
    setCallStatus('ringing');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      
      setTimeout(() => {
        setCallStatus('connected');
        // In a real app, this would be the remote peer's stream
        // For demo, we just ensure local video stays assigned and simulate remote later
      }, 2500);
    } catch (err) {
      console.error("Camera access failed", err);
      alert("Please enable camera/microphone access to proceed.");
      setCallStatus('lobby');
    }
  };

  useEffect(() => {
    if (callStatus === 'connected' && remoteVideoRef.current && streamRef.current) {
        remoteVideoRef.current.srcObject = streamRef.current;
    }
  }, [callStatus]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    setCallStatus('ended');
    setTimeout(() => {
      onClose();
      if (onSessionComplete) onSessionComplete(patient.id);
    }, 500);
  };

  if (callStatus === 'lobby') {
    return (
      <div className="fixed inset-0 bg-[#020617] z-[2000] flex items-center justify-center p-0 lg:p-12 font-inter overflow-hidden">
        <div className="bg-[#0f172a] w-full max-w-6xl h-full lg:h-[85vh] lg:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col border border-white/5 animate-in zoom-in-95 duration-500">
          <div className="px-10 py-8 flex items-center justify-between z-20">
            <div className="flex items-center gap-6">
              <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-blue-400 border border-white/5">
                 <Video size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight uppercase leading-none">Telehealth Entry Lobby</h2>
                <div className="flex items-center gap-2 mt-2">
                   <ShieldCheck size={12} className="text-emerald-500" />
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">End-to-End Encrypted Tunnel</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-3 text-slate-400 hover:text-white transition-colors"><X size={28} /></button>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row p-12 gap-12 relative overflow-y-auto no-scrollbar">
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="w-full max-w-lg aspect-video bg-slate-900 rounded-[2.5rem] border-4 border-slate-800 flex flex-col items-center justify-center text-slate-700 relative group overflow-hidden shadow-inner">
                <Camera size={64} className="mb-4 opacity-10 group-hover:opacity-20 transition-opacity" />
                <p className="font-black text-xs uppercase tracking-widest opacity-20">Video Preview Placeholder</p>
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
              </div>
            </div>

            <div className="w-full lg:w-[400px] space-y-8 flex flex-col justify-center">
              <div className="space-y-4">
                <h3 className="text-4xl font-black text-white tracking-tighter leading-none">Clinical Consult Ready</h3>
                <p className="text-slate-500 font-medium">Verify your session details and select your primary communication language before joining the secure room.</p>
              </div>

              <div className="p-6 bg-slate-900/50 border border-white/5 rounded-3xl space-y-4">
                <div className="flex justify-between items-center text-sm font-bold">
                   <span className="text-slate-500 uppercase tracking-widest text-[10px]">Patient Name</span>
                   <span className="text-white">{patient.name}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-bold">
                   <span className="text-slate-500 uppercase tracking-widest text-[10px]">Clinical Wing</span>
                   <span className="text-blue-400">{patient.department}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Globe className="absolute left-5 top-1/2 -translate-y-1/2 text-purple-500" size={18} />
                  <select 
                    value={selectedLangId} 
                    onChange={(e) => setSelectedLangId(e.target.value)}
                    className="w-full h-14 bg-slate-900 border border-white/5 rounded-2xl px-14 text-white font-bold text-xs uppercase tracking-widest appearance-none outline-none focus:ring-2 focus:ring-purple-500 transition-all cursor-pointer"
                  >
                    {CALL_LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                  </select>
                  <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                </div>

                <button onClick={startConnection} className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 shadow-xl shadow-blue-900/20 transition-all active:scale-95">
                  Begin Consultation <Zap size={20} fill="currentColor" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#020617] z-[2000] flex flex-col font-inter overflow-hidden text-white">
      {/* Top Professional HUD */}
      <div className="h-20 px-10 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl flex items-center justify-between shrink-0 relative z-50">
        <div className="flex items-center gap-8">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                 <HeartPulse size={24} />
              </div>
              <div>
                <h1 className="text-lg font-black tracking-tighter leading-none">TRIAGE-X TELEHEALTH</h1>
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-1">Room Secure • Session ID: {patient.id}</p>
              </div>
           </div>
           <div className="h-8 w-[1px] bg-white/10" />
           <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]" />
              <span className="text-sm font-black tabular-nums">{formatTime(sessionTime)}</span>
           </div>
        </div>

        <div className="flex items-center gap-6">
           <div className="text-right">
              <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest leading-none mb-1">Physician Contact</p>
              <p className="text-sm font-bold text-white">Dr. Attending Physician</p>
           </div>
           <button onClick={onClose} className="p-2 text-slate-500 hover:text-white transition-colors"><X size={28}/></button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Interaction Stage */}
        <div className="flex-1 relative bg-black flex items-center justify-center">
           {!isVideoOn && (
              <div className="absolute inset-0 z-20 bg-slate-900/90 backdrop-blur-3xl flex flex-col items-center justify-center">
                 <VideoOff size={80} className="mb-6 opacity-10" />
                 <p className="text-2xl font-black uppercase tracking-widest text-slate-600">Video Feed Paused</p>
              </div>
           )}
           <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
           
           {/* PIP (Self View) */}
           <div className="absolute bottom-10 right-10 w-48 lg:w-64 aspect-[4/5] bg-slate-900 rounded-[2.5rem] border-4 border-white/10 overflow-hidden shadow-2xl z-40">
              <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
              <div className="absolute top-4 left-4 px-2 py-1 bg-black/40 backdrop-blur-md rounded-lg text-[8px] font-black uppercase text-white tracking-widest">Local Feed</div>
           </div>

           {/* Biometric Overlay (Cinematic) */}
           <div className="absolute left-10 top-1/2 -translate-y-1/2 space-y-6 z-30 pointer-events-none">
              <div className="p-6 bg-slate-950/40 backdrop-blur-md border border-white/5 rounded-[2rem] space-y-4 w-48 shadow-2xl">
                 <div>
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Heart Rate</p>
                    <div className="flex items-end gap-2">
                       <span className="text-3xl font-black text-emerald-400 tabular-nums">72</span>
                       <span className="text-[10px] text-emerald-600 font-bold uppercase mb-1">BPM</span>
                    </div>
                 </div>
                 <div className="h-12 flex items-end gap-0.5 overflow-hidden">
                    {[...Array(20)].map((_, i) => (
                      <div key={i} className="flex-1 bg-emerald-500/30 rounded-full" style={{ height: `${20 + Math.random() * 80}%` }} />
                    ))}
                 </div>
              </div>
              <div className="p-6 bg-slate-950/40 backdrop-blur-md border border-white/5 rounded-[2rem] space-y-4 w-48 shadow-2xl">
                 <div>
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Blood Oxygen</p>
                    <div className="flex items-end gap-2">
                       <span className="text-3xl font-black text-blue-400 tabular-nums">98</span>
                       <span className="text-[10px] text-blue-600 font-bold uppercase mb-1">%</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* Clinical Command Sidebar */}
        <div className="w-[400px] bg-slate-900/50 border-l border-white/5 flex flex-col shrink-0 animate-in slide-in-from-right-4 duration-500">
          <div className="flex border-b border-white/5">
             <button onClick={() => setActivePanel('notes')} className={`flex-1 py-5 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activePanel === 'notes' ? 'border-blue-600 text-white bg-white/5' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>Patient Summary</button>
             <button onClick={() => setActivePanel('chat')} className={`flex-1 py-5 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activePanel === 'chat' ? 'border-blue-600 text-white bg-white/5' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>Aria Transcribe</button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 no-scrollbar">
             {activePanel === 'notes' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-2">
                   <div className="space-y-4">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-blue-600/20 text-blue-400 rounded-lg flex items-center justify-center"><Activity size={18}/></div>
                         <h4 className="text-xs font-black uppercase tracking-widest text-slate-200">Clinical Background</h4>
                      </div>
                      <div className="p-6 bg-slate-800/50 rounded-3xl border border-white/5 space-y-4">
                         <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Pre-Intake Symptoms</p>
                            <p className="text-sm font-medium text-slate-300 leading-relaxed italic">"{patient.symptoms}"</p>
                         </div>
                         <div className="h-[1px] bg-white/5" />
                         <div>
                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">AI Triage Conclusion</p>
                            <div className="flex items-center gap-2 mb-2">
                               <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border ${URGENCY_COLORS[patient.urgency]}`}>{patient.urgency}</div>
                               <span className="text-xs font-bold text-slate-400">Score: {patient.score}%</span>
                            </div>
                            <p className="text-xs text-blue-400/80 leading-relaxed font-bold">"{patient.triageNotes}"</p>
                         </div>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-emerald-600/20 text-emerald-400 rounded-lg flex items-center justify-center"><ClipboardList size={18}/></div>
                         <h4 className="text-xs font-black uppercase tracking-widest text-slate-200">Consultation Form</h4>
                      </div>
                      <textarea className="w-full h-40 bg-slate-800 border border-white/5 rounded-2xl p-6 text-sm font-medium text-slate-300 focus:outline-none focus:border-blue-600 transition-all resize-none placeholder:text-slate-600" placeholder="Type physician notes here during consult..." />
                   </div>
                </div>
             )}

             {activePanel === 'chat' && (
                <div className="h-full flex flex-col animate-in fade-in">
                   <div className="flex-1 space-y-6">
                      <div className="p-6 bg-blue-600/10 border border-blue-500/20 rounded-3xl">
                         <div className="flex items-center gap-2 mb-3">
                            <Sparkles size={14} className="text-blue-400" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-blue-400">Aria Clinical Translation</span>
                         </div>
                         <p className="text-xs text-slate-300 leading-relaxed italic">"Session monitoring in progress. Capturing symptoms and clinical signals from the audio feed..."</p>
                      </div>
                      <div className="py-10 text-center opacity-20">
                         <Activity size={64} className="mx-auto mb-4" />
                         <p className="text-[9px] font-black uppercase tracking-[0.3em]">Listening...</p>
                      </div>
                   </div>
                   <div className="relative mt-auto">
                      <input className="w-full pl-6 pr-14 py-4 bg-slate-800 border border-white/5 rounded-2xl text-xs font-bold placeholder:text-slate-600 outline-none focus:border-blue-600" placeholder="Ask Aria Pro..." />
                      <button className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center"><Send size={16}/></button>
                   </div>
                </div>
             )}
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="h-32 bg-slate-950 border-t border-white/5 flex items-center justify-center px-12 relative z-50">
        <div className="flex items-center gap-12">
           <button onClick={() => setIsMicOn(!isMicOn)} className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isMicOn ? 'bg-slate-900 border border-white/5 text-slate-400 hover:text-white' : 'bg-red-600 text-white shadow-xl shadow-red-900/20'}`}>
              {isMicOn ? <Mic size={28}/> : <MicOff size={28}/>}
           </button>
           <button onClick={() => setIsVideoOn(!isVideoOn)} className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isVideoOn ? 'bg-slate-900 border border-white/5 text-slate-400 hover:text-white' : 'bg-red-600 text-white shadow-xl shadow-red-900/20'}`}>
              {isVideoOn ? <Video size={28}/> : <VideoOff size={28}/>}
           </button>

           <div className="w-[1px] h-10 bg-white/10" />

           <button onClick={handleEndCall} className="px-12 h-16 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-4 shadow-xl shadow-red-900/20 transition-all active:scale-95">
              <PhoneOff size={24} /> End Session
           </button>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none; }` }} />
    </div>
  );
};

export default TelehealthBridge;
