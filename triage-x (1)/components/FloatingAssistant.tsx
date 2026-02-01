
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Languages, X, Mic, BrainCircuit, MessageSquare, HeartPulse, Zap, Send, Loader2, MapPin, Globe, Search, AlertTriangle, ShieldAlert, RefreshCw } from 'lucide-react';
import { clinicalAssistantChat, findNearbyClinics } from '../services/geminiService';

interface FloatingAssistantProps {
  onStartAssistant: (lang: string) => void;
}

const FloatingAssistant: React.FC<FloatingAssistantProps> = ({ onStartAssistant }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<{role: 'user'|'ai'|'error', text: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async () => {
    if (!query.trim()) return;
    const userMsg = query;
    setQuery('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const chatHistory = messages
        .filter(m => m.role !== 'error')
        .map(m => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] }));
      
      const response = await clinicalAssistantChat(userMsg, chatHistory);
      
      if (!response.text) {
        setMessages(prev => [...prev, { 
          role: 'error', 
          text: "System response blocked by safety filters. Please refine your query for clinical relevance." 
        }]);
      } else {
        setMessages(prev => [...prev, { role: 'ai', text: response.text }]);
      }
    } catch (e: any) {
      console.error("Assistant Error:", e);
      let errorMsg = "I encountered a neural synchronization error. Please try again.";
      
      if (e.message?.includes('429')) {
        errorMsg = "System quota exceeded. Please wait a moment before sending more queries.";
      } else if (e.message?.includes('403') || e.message?.includes('401')) {
        errorMsg = "Authentication failed. Please verify the medical security key (API Key).";
      } else if (!navigator.onLine) {
        errorMsg = "Network connection lost. Please check your connectivity to the clinical hub.";
      }
      
      setMessages(prev => [...prev, { role: 'error', text: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        setIsLoading(true);
        try {
          const clinics = await findNearbyClinics(pos.coords.latitude, pos.coords.longitude);
          setMessages(prev => [...prev, { role: 'ai', text: clinics.text }]);
        } catch (e) {
          setMessages(prev => [...prev, { role: 'error', text: "I couldn't access Maps grounding at this moment. Geolocation services might be restricted." }]);
        }
        setIsLoading(false);
      }, (err) => {
        setMessages(prev => [...prev, { role: 'error', text: "Location access denied. Please enable GPS to find nearby clinics." }]);
      });
    }
  };

  const clearHistory = () => {
    setMessages([]);
    setQuery('');
  };

  return (
    <div className="fixed bottom-8 right-8 z-[5000] flex flex-col items-end gap-4">
      {isChatOpen && (
        <div className="mb-4 bg-white/95 backdrop-blur-3xl border border-slate-200 rounded-[3rem] shadow-[0_20px_100px_rgba(0,0,0,0.25)] w-[26rem] flex flex-col h-[36rem] overflow-hidden animate-in slide-in-from-bottom-10">
          <div className="p-8 bg-[#0f172a] text-white flex justify-between items-center relative overflow-hidden shrink-0">
             <div className="absolute top-0 right-0 p-4 opacity-10"><BrainCircuit size={80} /></div>
             <div className="flex items-center gap-4 relative z-10">
               <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg"><Sparkles /></div>
               <div>
                  <h4 className="text-sm font-black uppercase tracking-widest leading-none mb-1">Aria Pro Engine</h4>
                  <div className="flex items-center gap-2 text-[8px] font-bold text-blue-400 uppercase tracking-widest">
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
                    Neural Link Active
                  </div>
               </div>
             </div>
             <div className="flex items-center gap-2 relative z-10">
                <button onClick={clearHistory} className="p-2 text-slate-400 hover:text-white transition-colors" title="Clear Chat">
                  <RefreshCw size={18} />
                </button>
                <button onClick={() => setIsChatOpen(false)} className="p-2 text-slate-400 hover:text-white transition-colors"><X size={20}/></button>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar">
             {messages.length === 0 && (
               <div className="h-full flex flex-col items-center justify-center text-center py-10 opacity-40">
                  <HeartPulse className="text-blue-500 mb-6" size={64} />
                  <p className="text-slate-900 text-sm font-black uppercase tracking-widest mb-2">Diagnostic Terminal Ready</p>
                  <p className="text-slate-500 text-xs font-medium max-w-[200px] leading-relaxed">Ask about patient history, clinical wings, or nearby specialty clinics.</p>
               </div>
             )}
             {messages.map((m, i) => (
               <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                 <div className={`max-w-[90%] p-5 rounded-[2rem] text-sm font-medium leading-relaxed shadow-sm ${
                   m.role === 'user' 
                     ? 'bg-blue-600 text-white rounded-tr-none shadow-blue-100' 
                     : m.role === 'error'
                       ? 'bg-red-50 text-red-600 rounded-tl-none border border-red-100 flex items-start gap-3'
                       : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/50'
                 }`}>
                   {m.role === 'error' && <AlertTriangle size={16} className="shrink-0 mt-0.5" />}
                   {m.text}
                 </div>
               </div>
             ))}
             {isLoading && (
               <div className="flex justify-start">
                 <div className="bg-slate-100 p-5 rounded-[2rem] rounded-tl-none border border-slate-200/50">
                    <Loader2 className="animate-spin text-blue-600" size={18} />
                 </div>
               </div>
             )}
             <div ref={chatEndRef} />
          </div>

          <div className="p-6 border-t border-slate-100 bg-white shrink-0">
             <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar pb-1">
                <button onClick={handleGetLocation} className="whitespace-nowrap px-4 py-2 bg-slate-50 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-50 hover:text-blue-600 transition-all border border-slate-100">
                  <MapPin size={14}/> Find Nearby
                </button>
                <button className="whitespace-nowrap px-4 py-2 bg-slate-50 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-50 hover:text-blue-600 transition-all border border-slate-100">
                  <Globe size={14}/> Search Web
                </button>
                <button className="whitespace-nowrap px-4 py-2 bg-slate-50 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-blue-50 hover:text-blue-600 transition-all border border-slate-100">
                  <Search size={14}/> DB Query
                </button>
             </div>
             <div className="relative">
                <input 
                  value={query} 
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Ask Aria..." 
                  className="w-full pl-6 pr-14 py-5 bg-slate-50 border border-slate-100 rounded-[1.8rem] text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:text-slate-300 shadow-inner"
                />
                <button 
                  onClick={handleSend} 
                  disabled={!query.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 bg-[#0f172a] text-white rounded-2xl flex items-center justify-center hover:bg-blue-600 transition-all shadow-lg disabled:opacity-20"
                >
                  <Send size={18}/>
                </button>
             </div>
          </div>
        </div>
      )}

      {!isChatOpen && isOpen && (
        <div className="mb-4 bg-white/95 backdrop-blur-3xl border border-slate-200 rounded-[3rem] p-8 shadow-2xl w-80 animate-in slide-in-from-bottom-10 duration-500">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg"><BrainCircuit size={20} /></div>
              <h4 className="text-xs font-black text-slate-900 leading-none uppercase tracking-widest">ARIA CLINICAL</h4>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-900 transition-colors"><X size={20} /></button>
          </div>
          <div className="space-y-3">
            <button onClick={() => setIsChatOpen(true)} className="w-full py-4 bg-[#0f172a] text-white rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase flex items-center justify-center gap-3 hover:bg-blue-600 transition-all shadow-xl group">
              <MessageSquare size={14} className="group-hover:scale-110 transition-transform" /> Open Assistant Chat
            </button>
            <div className="grid grid-cols-2 gap-2">
              {['English', 'Hindi', 'Spanish', 'French'].map(l => (
                <button 
                  key={l} 
                  onClick={() => { onStartAssistant(l); setIsOpen(false); }} 
                  className="p-3 border border-slate-100 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-blue-600 hover:bg-blue-50 transition-all text-slate-500 hover:text-blue-600"
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className={`relative w-20 h-20 rounded-full flex items-center justify-center shadow-[0_15px_50px_rgba(0,0,0,0.15)] transition-all duration-500 active:scale-90 ${
          isOpen ? 'bg-[#0f172a] text-white rotate-90 shadow-none' : 'bg-blue-600 text-white hover:scale-105'
        }`}
      >
        {!isOpen && <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-10" />}
        {isOpen ? <X size={32}/> : <Sparkles size={32}/>}
      </button>
    </div>
  );
};

export default FloatingAssistant;
