
import React, { useMemo, useState } from 'react';
import { Patient, UrgencyLevel, BookingType } from '../types';
import { URGENCY_COLORS, URGENCY_LABELS } from '../constants';
import { Activity, Stethoscope, Clock, Users, ShieldAlert, CheckCircle2, Building2, UserCheck, Search, BellRing, Video, ChevronRight, PlusCircle, MapPin, VideoOff, MoreHorizontal, UserPlus, Info, CalendarClock, PhoneOutgoing, UserMinus, Zap, ExternalLink, ClipboardList, Thermometer, BrainCircuit } from 'lucide-react';
import PatientForm from './PatientForm';

interface DoctorDashboardProps {
  patients: Patient[];
  onAction: (id: string, action: 'start' | 'complete' | 'telehealth') => void;
  onUpdatePatient: (patient: Patient) => void;
  onAddPatient?: (patient: Patient) => void;
}

const DoctorDashboard: React.FC<DoctorDashboardProps> = ({ patients, onAction, onUpdatePatient, onAddPatient }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'online' | 'offline'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const currentlySeeing = useMemo(() => 
    patients.find(p => p.status === 'in-progress' || p.status === 'telehealth'), 
    [patients]
  );
  
  const filteredQueue = useMemo(() => {
    return patients
      .filter(p => p.status === 'waiting')
      .filter(p => {
        if (activeTab === 'online') return p.bookingType === 'ONLINE';
        if (activeTab === 'offline') return p.bookingType === 'OFFLINE';
        return true;
      })
      .filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.id.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => b.score - a.score);
  }, [patients, activeTab, searchQuery]);

  const stats = useMemo(() => {
    const waiting = patients.filter(p => p.status === 'waiting');
    const online = waiting.filter(p => p.bookingType === 'ONLINE').length;
    const offline = waiting.filter(p => p.bookingType === 'OFFLINE').length;
    const critical = waiting.filter(p => p.urgency === UrgencyLevel.CRITICAL).length;
    return { total: waiting.length, online, offline, critical };
  }, [patients]);

  const handleManualAdd = (newPatient: Patient) => {
    if (onAddPatient) onAddPatient(newPatient);
    setShowAddForm(false);
  };

  if (showAddForm) {
    return (
      <div className="animate-in fade-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between mb-8 px-4">
          <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Manual Triage Intake</h2>
          <button onClick={() => setShowAddForm(false)} className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs uppercase hover:bg-slate-200 transition-all flex items-center gap-2">
            <UserMinus size={14} /> Close
          </button>
        </div>
        <PatientForm 
          onPatientAdded={handleManualAdd} 
          isOnlineAvailable={true} 
          isOfflineAvailable={true} 
          onExit={() => setShowAddForm(false)} 
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-8 animate-in fade-in duration-700">
      
      {/* HUD Stats */}
      <div className="col-span-12 grid grid-cols-4 gap-6">
        <div className="bg-[#0f172a] rounded-[2.5rem] p-8 text-white flex items-center justify-between shadow-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform"><Stethoscope size={64} /></div>
           <div className="relative z-10">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 mb-2">NETWORK STATUS</p>
              <h3 className="text-3xl font-black tracking-tighter">Bio-Link Active</h3>
           </div>
           <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center">
              <Activity size={24} />
           </div>
        </div>
        
        <div onClick={() => setActiveTab('offline')} className={`cursor-pointer rounded-[2.5rem] p-8 flex items-center justify-between border transition-all hover:scale-[1.02] active:scale-95 ${activeTab === 'offline' ? 'bg-white border-blue-600 shadow-xl' : 'bg-white border-slate-50 shadow-sm'}`}>
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">IN-PERSON QUEUE</p>
              <h3 className="text-3xl font-black text-slate-900 tracking-tighter">{stats.offline} Patients</h3>
           </div>
           <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${activeTab === 'offline' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>
              <MapPin size={24} />
           </div>
        </div>

        <div onClick={() => setActiveTab('online')} className={`cursor-pointer rounded-[2.5rem] p-8 flex items-center justify-between border transition-all hover:scale-[1.02] active:scale-95 ${activeTab === 'online' ? 'bg-white border-blue-600 shadow-xl' : 'bg-white border-slate-50 shadow-sm'}`}>
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">TELEHEALTH SLOTS</p>
              <h3 className="text-3xl font-black text-slate-900 tracking-tighter">{stats.online} Pending</h3>
           </div>
           <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${activeTab === 'online' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>
              <Video size={24} />
           </div>
        </div>

        <div className="bg-red-600 rounded-[2.5rem] p-8 flex items-center justify-between shadow-2xl shadow-red-100">
           <div>
              <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.3em] mb-2">URGENT ALERTS</p>
              <h3 className="text-3xl font-black text-white tracking-tighter">{stats.critical} Critical</h3>
           </div>
           <div className="w-12 h-12 bg-white/10 text-white rounded-2xl flex items-center justify-center border border-white/20">
              <ShieldAlert size={24} />
           </div>
        </div>
      </div>

      {/* Primary Dashboard Body */}
      <div className="col-span-12 lg:col-span-8 space-y-8">
        
        {/* CURRENT CLINICAL SESSION - Redesigned */}
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden animate-in slide-in-from-top-4 duration-500">
           <div className="px-10 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_emerald]" />
                 <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Current Clinical Session</h3>
              </div>
              <div className="flex items-center gap-2">
                 <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-blue-600 uppercase tracking-widest">
                    HIPAA Secure Channel
                 </div>
              </div>
           </div>

           <div className="p-10">
              {currentlySeeing ? (
                <div className="flex flex-col md:flex-row gap-10">
                   <div className="flex-1 space-y-8">
                      <div className="flex items-center gap-8">
                         <div className={`w-24 h-24 rounded-[2rem] flex items-center justify-center text-white text-4xl font-black shadow-2xl ${currentlySeeing.urgency === UrgencyLevel.CRITICAL ? 'bg-red-600 animate-pulse' : 'bg-blue-600'}`}>
                            {currentlySeeing.name.charAt(0)}
                         </div>
                         <div>
                            <div className="flex items-center gap-4 mb-2">
                               <h2 className="text-4xl font-black text-slate-900 tracking-tighter">{currentlySeeing.name}</h2>
                               <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${URGENCY_COLORS[currentlySeeing.urgency]}`}>
                                  {currentlySeeing.urgency}
                               </div>
                            </div>
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                               ID: {currentlySeeing.id} • {currentlySeeing.gender} • {currentlySeeing.age}Y • {currentlySeeing.department}
                            </p>
                         </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                         <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                            <div className="flex items-center gap-2 mb-3 text-slate-400">
                               <Thermometer size={14} />
                               <span className="text-[10px] font-black uppercase tracking-widest">Reported Symptoms</span>
                            </div>
                            <p className="text-sm font-medium text-slate-700 leading-relaxed italic line-clamp-2">
                               "{currentlySeeing.symptoms}"
                            </p>
                         </div>
                         <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
                            <div className="flex items-center gap-2 mb-3 text-blue-400">
                               <BrainCircuit size={14} />
                               <span className="text-[10px] font-black uppercase tracking-widest">AI Triage Insights</span>
                            </div>
                            <p className="text-[11px] font-bold text-blue-600/80 leading-relaxed">
                               {currentlySeeing.triageNotes}
                            </p>
                         </div>
                      </div>
                   </div>

                   <div className="md:w-64 space-y-3 flex flex-col justify-center">
                      <button 
                        onClick={() => onAction(currentlySeeing.id, 'complete')} 
                        className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-100"
                      >
                        <CheckCircle2 size={18} /> Finalize Session
                      </button>
                      <button className="w-full py-5 bg-white border-2 border-slate-100 text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-3 shadow-sm">
                        <ClipboardList size={18} /> Full Clinical Record
                      </button>
                      {currentlySeeing.bookingType === 'ONLINE' && (
                        <button 
                          onClick={() => onAction(currentlySeeing.id, 'telehealth')}
                          className="w-full py-5 bg-purple-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-purple-700 transition-all flex items-center justify-center gap-3 shadow-xl shadow-purple-100"
                        >
                          <Video size={18} /> Re-Open Room
                        </button>
                      )}
                   </div>
                </div>
              ) : (
                <div className="py-10 text-center opacity-30 flex flex-col items-center">
                   <Activity size={64} className="mb-4 text-slate-300" />
                   <p className="text-sm font-black text-slate-400 uppercase tracking-[0.3em]">No Active Clinical Session</p>
                   <p className="text-[10px] mt-2 font-medium">Select a patient from the queue to begin diagnosis.</p>
                </div>
              )}
           </div>
        </div>

        {/* Top Action Bar */}
        <div className="flex items-center gap-4 bg-white p-4 rounded-[2.5rem] shadow-sm border border-slate-50">
           <div className="relative flex-1">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input 
                type="text" 
                placeholder="Find patient by name or ID..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-16 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-[1.8rem] text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-blue-50/50 transition-all"
              />
           </div>
           <button onClick={() => setShowAddForm(true)} className="px-8 py-4 bg-slate-900 text-white rounded-[1.8rem] font-black text-[10px] uppercase tracking-widest flex items-center gap-3 shadow-xl hover:bg-slate-800 transition-all group">
              <UserPlus size={16} className="group-hover:scale-110 transition-transform" /> Emergency Intake
           </button>
        </div>

        {/* Enhanced Clinical Evaluation Queue */}
        <div className="bg-white rounded-[4rem] shadow-sm border border-slate-100 overflow-hidden">
           <div className="px-10 py-10 border-b border-slate-50 flex items-center justify-between">
              <div>
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase leading-none mb-2">Evaluation Hub</h3>
                 <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Clinical wing: General Medicine / Emergency</p>
              </div>
              <div className="flex p-1.5 bg-slate-100 rounded-2xl">
                 {(['all', 'online', 'offline'] as const).map(tab => (
                   <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-slate-900 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
                   >
                     {tab}
                   </button>
                 ))}
              </div>
           </div>
           
           <div className="divide-y divide-slate-50">
              {filteredQueue.length > 0 ? filteredQueue.map((p) => (
                <div key={p.id} className="px-10 py-8 flex items-center justify-between group hover:bg-slate-50 transition-all">
                  <div className="flex items-center gap-8">
                    <div className="relative">
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-xl ${p.urgency === UrgencyLevel.CRITICAL ? 'bg-red-600 animate-pulse' : 'bg-[#0f172a]'}`}>
                        {p.name.charAt(0)}
                      </div>
                      <div className={`absolute -bottom-2 -right-2 w-7 h-7 rounded-lg border-4 border-white flex items-center justify-center text-white ${p.bookingType === 'ONLINE' ? 'bg-purple-600' : 'bg-emerald-600'}`}>
                        {p.bookingType === 'ONLINE' ? <Video size={12}/> : <MapPin size={12}/>}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-4">
                        <h4 className="font-black text-slate-900 text-xl leading-none">{p.name}</h4>
                        <div className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${URGENCY_COLORS[p.urgency]}`}>
                           {p.urgency}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          {p.id} <span className="text-slate-200">|</span> {p.age}Y <span className="text-slate-200">|</span> {p.gender}
                        </p>
                        {p.appointmentTime && (
                           <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-lg text-slate-600 text-[10px] font-black uppercase tracking-widest">
                             <CalendarClock size={12} className="text-blue-500" /> {p.appointmentTime}
                           </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-10">
                    <div className="text-right hidden xl:block">
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Condition Priority</p>
                      <div className="flex items-center gap-2">
                         <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${p.urgency === UrgencyLevel.CRITICAL ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${p.score}%` }} />
                         </div>
                         <p className="text-lg font-black text-slate-900 tabular-nums">{p.score}%</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => onAction(p.id, p.bookingType === 'ONLINE' ? 'telehealth' : 'start')}
                      className={`px-10 py-5 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl transition-all flex items-center gap-3 hover:scale-105 active:scale-95 ${p.bookingType === 'ONLINE' ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-purple-50' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-50'}`}
                    >
                      {p.bookingType === 'ONLINE' ? <Video size={16}/> : <ChevronRight size={16}/>} {p.bookingType === 'ONLINE' ? 'Start Remote' : 'Admit Patient'}
                    </button>
                  </div>
                </div>
              )) : (
                <div className="py-24 text-center">
                  <Clock size={64} className="mx-auto mb-6 text-slate-100" />
                  <p className="text-sm font-black text-slate-300 uppercase tracking-[0.4em]">All Wings Clear</p>
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Right Intelligence Sidebar */}
      <div className="col-span-12 lg:col-span-4 space-y-8">
         <div className="bg-[#0f172a] rounded-[3.5rem] p-10 h-full flex flex-col text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5"><BellRing size={160} /></div>
            
            <div className="flex items-center gap-4 mb-12 relative z-10 border-b border-white/5 pb-10">
               <div className="w-12 h-12 bg-blue-500/20 border border-blue-500/30 rounded-2xl flex items-center justify-center text-blue-400">
                  <ShieldAlert size={24} />
               </div>
               <div>
                  <h3 className="text-lg font-black uppercase tracking-tight">Priority Watch</h3>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Real-time Biometric Monitor</p>
               </div>
            </div>

            <div className="space-y-6 flex-1 relative z-10 overflow-y-auto no-scrollbar pr-2">
               {patients.filter(p => p.urgency === UrgencyLevel.CRITICAL && p.status === 'waiting').length > 0 ? (
                 patients.filter(p => p.urgency === UrgencyLevel.CRITICAL && p.status === 'waiting').map(p => (
                   <div key={p.id} className="p-8 bg-red-600/10 border border-red-500/20 rounded-[2.5rem] group hover:bg-red-600/20 transition-all cursor-pointer relative">
                      <div className="absolute top-6 right-8">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                      </div>
                      <p className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                         <ShieldAlert size={14}/> CRITICAL OVERRIDE
                      </p>
                      <h4 className="text-2xl font-black text-white mb-2">{p.name}</h4>
                      <div className="flex items-center gap-3 text-[10px] font-bold text-white/40 mb-4 uppercase tracking-widest">
                         {p.id} <span className="text-white/10">•</span> {p.bookingType} <span className="text-white/10">•</span> RM: {p.room || 'TBD'}
                      </div>
                      <p className="text-xs text-white/50 leading-relaxed italic line-clamp-2">"{p.symptoms}"</p>
                      <button 
                        onClick={() => onAction(p.id, p.bookingType === 'ONLINE' ? 'telehealth' : 'start')}
                        className="mt-8 w-full py-4 bg-red-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-lg hover:bg-red-700 transition-all flex items-center justify-center gap-3"
                      >
                        Force Preemption <Zap size={14} fill="currentColor" />
                      </button>
                   </div>
                 ))
               ) : (
                 <div className="h-full flex flex-col items-center justify-center text-center py-20 opacity-20">
                    <CheckCircle2 size={80} className="mb-8 text-emerald-500" />
                    <p className="font-black uppercase tracking-[0.4em] text-xs">No Emergency Overrides</p>
                    <p className="text-[10px] mt-4 font-medium text-slate-400">Stable monitoring in progress.</p>
                 </div>
               )}
            </div>

            <div className="mt-12 p-8 bg-white/5 border border-white/5 rounded-[3rem] text-center relative z-10">
               <div className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] font-black uppercase tracking-widest mb-4">
                  <Activity size={14} className="animate-pulse" /> Neural Bridge: Syncing
               </div>
               <p className="text-slate-500 text-[9px] font-bold uppercase tracking-[0.4em]">End-to-End HIPAA Encrypted</p>
            </div>
         </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none; }` }} />
    </div>
  );
};

export default DoctorDashboard;
