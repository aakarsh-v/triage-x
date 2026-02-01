
import React, { useState, useEffect, useMemo } from 'react';
import { LayoutDashboard, PlusCircle, Bell, Search, Menu, HeartPulse, PhoneCall, Power, History, Monitor, Activity, Sparkles, Video, BellRing, BellOff, LogOut, Home, UserCheck, ClipboardCheck, Stethoscope, VideoOff, Camera, Archive, LayoutGrid } from 'lucide-react';
import PatientForm from './components/PatientForm';
import QueueView from './components/QueueView';
import HistoryView from './components/HistoryView';
import AuthView from './components/AuthView';
import DoctorDashboard from './components/DoctorDashboard';
import LiveCallInterface from './components/LiveCallInterface';
import TelehealthBridge from './components/TelehealthBridge';
import FloatingAssistant from './components/FloatingAssistant';
import MonitorView from './components/MonitorView';
import { Patient, UrgencyLevel, ViewMode, CallMode, UserRole } from './types';
import { MOCK_PATIENTS } from './constants';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'alert';
}

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode | 'monitor'>('auth');
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callMode, setCallMode] = useState<CallMode>('voice');
  const [callLanguage, setCallLanguage] = useState('English');
  const [searchTerm, setSearchTerm] = useState('');
  const [activePatientId, setActivePatientId] = useState<string | null>(null);
  
  const [patients, setPatients] = useState<Patient[]>(() => {
    try {
      const saved = localStorage.getItem('triage-x-patients');
      if (!saved) return MOCK_PATIENTS;
      const parsed = JSON.parse(saved);
      return parsed.map((p: any) => ({ ...p, arrivalTime: new Date(p.arrivalTime) }));
    } catch (e) {
      return MOCK_PATIENTS;
    }
  });

  useEffect(() => {
    localStorage.setItem('triage-x-patients', JSON.stringify(patients));
  }, [patients]);

  const addToast = (message: string, type: 'success' | 'info' | 'alert' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
    if (role === 'DOCTOR') setViewMode('doctor');
    else if (role === 'STAFF') setViewMode('staff');
    else setViewMode('patient');
    addToast(`Access Granted: ${role} Profile`, 'success');
  };

  const handleLogout = () => {
    setUserRole(null);
    setViewMode('auth');
    addToast('Session terminated', 'info');
  };

  const addPatient = (newPatient: Patient) => {
    setPatients(prev => [newPatient, ...prev]);
    addToast(`Patient registered: ${newPatient.name}`, 'success');
  };

  const updatePatient = (updatedPatient: Patient) => {
    setPatients(prev => prev.map(p => p.id === updatedPatient.id ? updatedPatient : p));
  };

  const handlePatientAction = (id: string, action: 'start' | 'complete' | 'telehealth') => {
    if (action === 'telehealth') {
      setActivePatientId(id);
      setViewMode('telehealth-session');
      // Update status to mark as being seen
      setPatients(prev => prev.map(p => p.id === id ? { ...p, status: 'telehealth' } : p));
      return;
    }
    setPatients(prev => prev.map(p => {
      if (p.id === id) {
        return { 
          ...p, 
          status: action === 'start' ? 'in-progress' : 'completed',
          room: action === 'start' ? `EXAM 1` : p.room
        };
      }
      return p;
    }));
  };

  const filteredPatients = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return patients.filter(p => p.name.toLowerCase().includes(term) || p.id.toLowerCase().includes(term));
  }, [patients, searchTerm]);

  const openAiCall = (mode: CallMode, lang: string = 'English') => {
    setCallMode(mode);
    setCallLanguage(lang);
    setIsCallActive(true);
  };

  if (viewMode === 'auth') return <AuthView onLogin={handleLogin} />;
  
  if (viewMode === 'monitor') {
    return <MonitorView patients={patients} onAction={handlePatientAction} onExit={() => setViewMode('staff')} />;
  }

  const activePatient = patients.find(p => p.id === activePatientId);
  if (viewMode === 'telehealth-session' && activePatient && userRole) {
    return (
      <TelehealthBridge 
        patient={activePatient} 
        role={userRole}
        onClose={() => setViewMode(userRole === 'DOCTOR' ? 'doctor' : (userRole === 'STAFF' ? 'staff' : 'patient'))}
        onSessionComplete={(id) => handlePatientAction(id, 'complete')}
      />
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#f8fafc] overflow-hidden text-slate-900 font-inter">
      <div className="fixed top-6 right-6 z-[3000] flex flex-col gap-3 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`px-6 py-4 rounded-2xl shadow-xl border flex items-center gap-3 animate-in slide-in-from-right-10 duration-500 font-bold text-xs uppercase tracking-widest pointer-events-auto ${
            t.type === 'success' ? 'bg-blue-600 text-white border-blue-500' :
            t.type === 'alert' ? 'bg-red-600 text-white border-red-500' :
            'bg-slate-900 text-white border-slate-800'
          }`}>
            {t.message}
          </div>
        ))}
      </div>

      {isCallActive && (
        <LiveCallInterface 
          mode={callMode}
          onPatientScheduled={addPatient} 
          onClose={() => setIsCallActive(false)} 
          isOnlineAvailable={true}
          initialLanguage={callLanguage}
        />
      )}

      <FloatingAssistant onStartAssistant={(lang) => openAiCall('voice', lang)} />

      <aside className="w-[280px] bg-white border-r border-slate-100 flex flex-col h-full z-50">
        <div className="p-8 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
              <HeartPulse size={28} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none uppercase">TRIAGE-X</h1>
              <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-1">
                {userRole?.replace('_', ' ')} HUB
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-8 space-y-10">
          <nav className="space-y-2">
            {userRole === 'DOCTOR' && (
              <button onClick={() => setViewMode('doctor')} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${viewMode === 'doctor' ? 'bg-[#0f172a] text-white shadow-xl shadow-slate-200' : 'text-slate-500 hover:bg-slate-50'}`}>
                <LayoutGrid size={20} /> <span className="font-bold text-sm">Consult Dashboard</span>
              </button>
            )}
            {userRole === 'STAFF' && (
              <>
                <button onClick={() => setViewMode('staff')} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${viewMode === 'staff' ? 'bg-[#0f172a] text-white shadow-xl' : 'text-slate-500 hover:bg-slate-50'}`}>
                  <LayoutDashboard size={20} /> <span className="font-bold text-sm">Staff Station</span>
                </button>
                <button onClick={() => setViewMode('monitor')} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all text-slate-500 hover:bg-slate-50`}>
                  <Monitor size={20} /> <span className="font-bold text-sm">Live HUD Monitor</span>
                </button>
              </>
            )}
            
            <button onClick={() => setViewMode('history')} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${viewMode === 'history' ? 'bg-[#0f172a] text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
              <Archive size={20} /> <span className="font-bold text-sm">Clinical History</span>
            </button>
            
            {userRole === 'PATIENT' && (
              <button onClick={() => setViewMode('patient')} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${viewMode === 'patient' ? 'bg-[#0f172a] text-white shadow-xl' : 'text-slate-500 hover:bg-slate-50'}`}>
                <PlusCircle size={20} /> <span className="font-bold text-sm">Self Registration</span>
              </button>
            )}
          </nav>

          <div className="space-y-4">
            <h3 className="px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Clinical AI</h3>
            <div className="space-y-2">
              <button onClick={() => openAiCall('voice')} className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-blue-600 bg-blue-50 font-bold text-sm hover:bg-blue-100 transition-all">
                <PhoneCall size={20} /> Voice Triage
              </button>
              <button onClick={() => openAiCall('video')} className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-purple-600 bg-purple-50 font-bold text-sm hover:bg-purple-100 transition-all">
                <Video size={20} /> Video Intake
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 border-t border-slate-100">
          <button onClick={handleLogout} className="flex items-center gap-4 text-red-500 font-bold text-sm hover:translate-x-1 transition-transform group">
            <LogOut size={20} className="group-hover:rotate-12 transition-transform" /> Disconnect
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 bg-[#f8fafc]">
        <header className="px-10 py-6 border-b border-slate-100 bg-white flex items-center justify-between sticky top-0 z-40">
           <div className="relative max-w-md w-full">
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
             <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search clinical database..." className="bg-white border border-slate-100 rounded-2xl py-3 pl-12 pr-6 w-full text-sm font-medium outline-none focus:ring-4 focus:ring-blue-50/50 transition-all" />
           </div>
           <div className="flex items-center gap-6">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Network Stable</span>
             </div>
             <button className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200 transition-all relative">
               <Bell size={20} />
               <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white rounded-full" />
             </button>
           </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10">
          {viewMode === 'staff' && <QueueView patients={filteredPatients} onAction={handlePatientAction} onUpdatePatient={updatePatient} onStartAiCall={openAiCall} />}
          {viewMode === 'doctor' && <DoctorDashboard patients={filteredPatients} onAction={handlePatientAction} onUpdatePatient={updatePatient} onAddPatient={addPatient} />}
          {viewMode === 'history' && <HistoryView patients={patients} onDelete={(id) => setPatients(prev => prev.filter(p => p.id !== id))} onClearHistory={() => setPatients([])} onExit={() => setViewMode(userRole === 'DOCTOR' ? 'doctor' : 'staff')} />}
          {viewMode === 'patient' && (
            <div className="max-w-4xl mx-auto">
               <PatientForm onPatientAdded={addPatient} isOnlineAvailable={true} isOfflineAvailable={true} onExit={() => setViewMode('auth')} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
