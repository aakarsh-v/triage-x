
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality, Type, LiveServerMessage } from '@google/genai';
import { Patient, UrgencyLevel } from '../types';
import { URGENCY_COLORS } from '../constants';
import { Activity, Clock, Users, X, HeartPulse, Volume2, ShieldAlert, CheckCircle2, MonitorDot, Mic, MicOff, BrainCircuit, Loader2, Sparkles, Clipboard, Info } from 'lucide-react';
import { decode, decodePcmData, createPcmBlob } from '../services/audioUtils';

interface MonitorViewProps {
  patients: Patient[];
  onExit: () => void;
  onAction: (id: string, action: 'start' | 'complete') => void;
}

const MonitorView: React.FC<MonitorViewProps> = ({ patients, onExit, onAction }) => {
  const [time, setTime] = useState(new Date());
  const [scanPulse, setScanPulse] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [hoveredPatientId, setHoveredPatientId] = useState<string | null>(null);
  
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    const pulseTimer = setInterval(() => setScanPulse(p => (p + 1) % 100), 50);
    return () => {
      clearInterval(timer);
      clearInterval(pulseTimer);
      stopVoiceControl();
    };
  }, []);

  const startVoiceControl = async () => {
    setIsVoiceActive(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const ctxIn = new AudioContext({ sampleRate: 16000 });
      const ctxOut = new AudioContext({ sampleRate: 24000 });
      audioContextInRef.current = ctxIn;
      audioContextOutRef.current = ctxOut;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } },
          tools: [{
            functionDeclarations: [
              {
                name: 'assign_patient',
                description: 'Assigns a patient to a room by ID and room number.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    patient_id: { type: Type.STRING, description: 'ID like TX-1001' },
                    room: { type: Type.STRING, description: 'Room like 1, 2, or 3' }
                  },
                  required: ['patient_id', 'room']
                }
              },
              {
                name: 'complete_patient',
                description: 'Discharges a patient by ID.',
                parameters: {
                  type: Type.OBJECT,
                  properties: { patient_id: { type: Type.STRING } },
                  required: ['patient_id']
                }
              },
              {
                name: 'summarize_alerts',
                description: 'Lists all critical alerts and high-priority wait times.',
                parameters: { type: Type.OBJECT, properties: {} }
              }
            ]
          }],
          systemInstruction: "You are the TRIAGE-X System Controller. Help staff manage the queue via voice. Confirm actions verbally."
        },
        callbacks: {
          onopen: () => {
            const source = ctxIn.createMediaStreamSource(stream);
            const scriptProcessor = ctxIn.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              sessionPromise.then(s => s.sendRealtimeInput({ media: createPcmBlob(inputData) }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(ctxIn.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts?.find(p => p.inlineData)?.inlineData?.data;
            if (audioData && audioContextOutRef.current) {
              const buffer = await decodePcmData(decode(audioData), audioContextOutRef.current, 24000, 1);
              const source = audioContextOutRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioContextOutRef.current.destination);
              const startAt = Math.max(nextStartTimeRef.current, audioContextOutRef.current.currentTime);
              source.start(startAt);
              nextStartTimeRef.current = startAt + buffer.duration;
            }
            if (msg.toolCall) {
              msg.toolCall.functionCalls.forEach(fc => {
                let response = "Action processed.";
                if (fc.name === 'assign_patient') {
                  const args = fc.args as any;
                  onAction(args.patient_id, 'start');
                  response = `Assigned ${args.patient_id} to room ${args.room}.`;
                } else if (fc.name === 'complete_patient') {
                  onAction((fc.args as any).patient_id, 'complete');
                  response = `Patient ${ (fc.args as any).patient_id} has been discharged.`;
                } else if (fc.name === 'summarize_alerts') {
                  const critical = patients.filter(p => p.urgency === UrgencyLevel.CRITICAL).length;
                  response = `Currently there are ${critical} critical patients awaiting triage.`;
                }
                sessionPromise.then(s => s.sendToolResponse({
                  functionResponses: { id: fc.id, name: fc.name, response: { result: response } }
                }));
              });
            }
          },
          onerror: () => setIsVoiceActive(false),
          onclose: () => setIsVoiceActive(false)
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (e) {
      console.error(e);
      setIsVoiceActive(false);
    }
  };

  const stopVoiceControl = () => {
    sessionRef.current?.close();
    audioContextInRef.current?.close();
    audioContextOutRef.current?.close();
    setIsVoiceActive(false);
  };

  const activeQueue = patients
    .filter(p => p.status !== 'completed')
    .sort((a, b) => b.score - a.score);

  const currentlyServing = activeQueue.filter(p => p.status === 'in-progress');
  const waitingQueue = activeQueue.filter(p => p.status === 'waiting').slice(0, 5);

  return (
    <div className="fixed inset-0 bg-[#020617] text-white z-[60] flex flex-col overflow-hidden font-inter select-none">
      <div className="absolute inset-0 pointer-events-none opacity-20">
         <div className="absolute inset-x-0 h-[1px] bg-blue-500 shadow-[0_0_15px_blue] transition-all" style={{ top: `${scanPulse}%` }} />
      </div>

      <header className="px-12 py-8 bg-slate-900/90 backdrop-blur-xl border-b-2 border-slate-800 flex justify-between items-center relative z-20">
        <div className="flex items-center gap-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(37,99,235,0.4)] animate-pulse">
            <HeartPulse size={36} />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tight uppercase">TRIAGE-X MONITOR</h1>
            <div className="flex items-center gap-4 mt-1 text-slate-500 text-xs font-bold uppercase tracking-widest">
              <span className="flex items-center gap-2"><MonitorDot size={14} className="text-emerald-500" /> Active HUD</span>
              <span className="flex items-center gap-2"><Users size={14} /> Queue Size: {activeQueue.length}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={isVoiceActive ? stopVoiceControl : startVoiceControl}
            className={`px-8 py-4 rounded-2xl flex items-center gap-4 transition-all ${isVoiceActive ? 'bg-red-600 border-red-500' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'} border-2`}
          >
            {isVoiceActive ? <MicOff size={24} /> : <Mic size={24} />}
            <div className="text-left">
              <p className="text-[10px] font-black uppercase tracking-widest leading-none text-white/60">Command Engine</p>
              <p className="text-xs font-bold">{isVoiceActive ? 'Listening...' : 'Voice Control'}</p>
            </div>
            {isVoiceActive && <Loader2 className="animate-spin" size={18} />}
          </button>

          <div className="text-right min-w-[150px]">
            <span className="text-5xl font-black tabular-nums tracking-tighter">
              {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
            </span>
          </div>
          <button onClick={onExit} className="p-4 bg-slate-800 hover:bg-red-600 rounded-2xl transition-all border border-slate-700">
            <X size={28} />
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-12 overflow-hidden relative">
        <section className="col-span-8 p-12 flex flex-col border-r border-slate-800 bg-slate-950/20">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-6xl font-black uppercase tracking-tighter flex items-center gap-8">
               <div className="p-4 bg-emerald-600 rounded-3xl shadow-lg"><Volume2 size={48} /></div>
               Now Serving
            </h2>
            {isVoiceActive && (
              <div className="flex items-center gap-4 px-6 py-3 bg-blue-600/10 border border-blue-500/20 rounded-2xl animate-in fade-in">
                <BrainCircuit className="text-blue-500" size={20} />
                <span className="text-xs font-black uppercase tracking-widest text-blue-400">Aria Voice Sync Active</span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-10 overflow-y-auto pr-6 no-scrollbar">
            {currentlyServing.map(patient => (
                <div 
                  key={patient.id} 
                  onMouseEnter={() => setHoveredPatientId(patient.id)}
                  onMouseLeave={() => setHoveredPatientId(null)}
                  className="bg-slate-900 border-2 border-blue-600/30 rounded-[3rem] p-12 flex items-center justify-between shadow-2xl relative group transition-transform hover:scale-[1.01]"
                >
                  <div className="flex items-center gap-12">
                    <div className="w-40 h-40 bg-blue-600 rounded-[3rem] flex items-center justify-center text-8xl font-black shadow-inner">{patient.name.charAt(0)}</div>
                    <div>
                        <h3 className="text-8xl font-black tracking-tighter leading-none mb-4 text-white group-hover:text-blue-400 transition-colors">{patient.name.split(' ')[0]}</h3>
                        <div className="flex items-center gap-8">
                          <span className="px-8 py-3 bg-white/10 rounded-2xl text-4xl font-mono font-black border border-white/5">{patient.id}</span>
                          <span className="text-6xl text-blue-400 font-black tracking-tighter">{patient.room || 'EXAM 1'}</span>
                        </div>
                    </div>
                  </div>
                  
                  {/* Hover Detail Tooltip for Serving */}
                  {hoveredPatientId === patient.id && (
                    <div className="absolute right-12 top-full mt-4 z-50 w-96 bg-slate-800 border-2 border-blue-500/30 rounded-3xl p-8 shadow-3xl animate-in slide-in-from-top-4 duration-300">
                      <div className="flex items-center gap-4 mb-4 pb-4 border-b border-white/5">
                        <Info size={20} className="text-blue-400" />
                        <h4 className="text-xs font-black uppercase tracking-widest">Diagnostic Preview</h4>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] font-black uppercase text-slate-500 mb-1">Symptoms</p>
                          <p className="text-sm text-slate-200 line-clamp-3 leading-relaxed">{patient.symptoms}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase text-slate-500 mb-1">Triage Protocol</p>
                          <p className="text-[11px] text-blue-300 italic leading-relaxed">{patient.triageNotes}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
            ))}
            {currentlyServing.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-20">
                <Activity size={120} className="mb-8" />
                <p className="text-4xl font-black uppercase tracking-widest">No Active Sessions</p>
              </div>
            )}
          </div>
        </section>

        <section className="col-span-4 p-12 bg-slate-900/40 backdrop-blur-md flex flex-col border-l border-slate-800">
          <div className="mb-12 flex items-center justify-between">
            <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-500 flex items-center gap-4">
              <Clock size={32} /> Priority Queue
            </h2>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_emerald]" />
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar">
            {waitingQueue.map((patient, idx) => (
                <div 
                  key={patient.id} 
                  onMouseEnter={() => setHoveredPatientId(patient.id)}
                  onMouseLeave={() => setHoveredPatientId(null)}
                  className="bg-slate-800/40 border border-white/5 rounded-3xl p-6 flex items-center justify-between group relative transition-colors hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-8">
                    <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center text-3xl font-black text-slate-500 border border-white/5">{idx + 1}</div>
                    <div>
                      <h4 className="text-2xl font-black text-slate-200 group-hover:text-white transition-colors">{patient.name}</h4>
                      <p className="text-[10px] font-mono font-black text-blue-500 uppercase mt-1 tracking-widest">{patient.id} • {patient.gender}</p>
                    </div>
                  </div>
                  <div className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase border ${URGENCY_COLORS[patient.urgency]}`}>{patient.urgency}</div>

                  {/* Tooltip for Upcoming Queue */}
                  {hoveredPatientId === patient.id && (
                    <div className="absolute right-full mr-4 top-0 z-50 w-80 bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 shadow-3xl animate-in slide-in-from-right-4 duration-200">
                      <div className="flex items-center gap-3 mb-4 opacity-60">
                         <Clipboard size={14} />
                         <span className="text-[9px] font-black uppercase tracking-widest">Patient Summary</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed italic mb-4">"{patient.symptoms}"</p>
                      <div className="p-3 bg-blue-600/10 rounded-xl border border-blue-500/20">
                         <p className="text-[10px] text-blue-400 font-bold leading-relaxed">{patient.triageNotes}</p>
                      </div>
                    </div>
                  )}
                </div>
            ))}
          </div>
          
          <div className="mt-12 p-8 bg-red-600/10 border-2 border-red-600/40 rounded-[3rem] flex items-center gap-6 shadow-xl">
            <ShieldAlert size={40} className="text-red-600 animate-bounce shrink-0" />
            <div>
              <p className="text-white text-lg font-black uppercase tracking-tight">System Protocol</p>
              <p className="text-red-500/80 text-[10px] font-bold uppercase tracking-widest mt-1">Life-Threatening Alerts Preempt All Operations</p>
            </div>
          </div>
        </section>
      </main>
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none; }` }} />
    </div>
  );
};

export default MonitorView;
