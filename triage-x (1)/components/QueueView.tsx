
import React, { useMemo, useState, useEffect } from 'react';
import { Patient, UrgencyLevel, CallMode } from '../types';
import { URGENCY_COLORS, URGENCY_LABELS } from '../constants';
import { Clock, AlertTriangle, ChevronRight, CheckCircle2, Timer, Activity, Building2, Users, PhoneCall, Sparkles, Filter, Video, BellRing, Info, ShieldAlert, Zap, Search, MapPin } from 'lucide-react';

interface QueueViewProps {
  patients: Patient[];
  onAction: (id: string, action: 'start' | 'complete' | 'telehealth') => void;
  onUpdatePatient: (patient: Patient) => void;
  onStartAiCall: (mode: CallMode) => void;
}

const DEPARTMENTS = ['ALL WINGS', 'GENERAL MEDICINE', 'CARDIOLOGY', 'PEDIATRICS', 'ORTHOPEDICS', 'DERMATOLOGY', 'NEUROLOGY', 'OPHTHALMOLOGY', 'PSYCHIATRY', 'ENT Specialist', 'PULMONOLOGY', 'GYNECOLOGY', 'UROLOGY', 'PHYSIOTHERAPY'];

const QueueView: React.FC<QueueViewProps> = ({ patients, onAction, onUpdatePatient, onStartAiCall }) => {
  const [selectedDept, setSelectedDept] = useState('ALL WINGS');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const prioritizedQueue = useMemo(() => {
    return [...patients]
      .filter(p => p.status !== 'completed')
      .filter(p => selectedDept === 'ALL WINGS' || p.department.toUpperCase() === selectedDept)
      .map(p => {
        const arrival = p.arrivalTime instanceof Date ? p.arrivalTime : new Date(p.arrivalTime);
        const waitMins = Math.floor((now.getTime() - arrival.getTime()) / 60000);
        return { ...p, waitMins };
      })
      .sort((a, b) => b.score - a.score);
  }, [patients, selectedDept, now]);

  const deptStats = useMemo(() => {
    const counts: Record<string, number> = {};
    patients.filter(p => p.status === 'waiting').forEach(p => {
      const dept = p.department.toUpperCase();
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return counts;
  }, [patients]);

  const stats = useMemo(() => {
    const waiting = patients.filter(p => p.status === 'waiting');
    const critical = patients.filter(p => p.urgency === UrgencyLevel.CRITICAL && p.status === 'waiting').length;
    return { avgWait: '42m', critical, load: '27%', total: waiting.length + patients.filter(p => p.status === 'in-progress').length };
  }, [patients]);

  return (
    <div className="grid grid-cols-12 gap-8 animate-in fade-in duration-700">
      
      {/* Stats Cards Row */}
      <div className="col-span-12 grid grid-cols-4 gap-6">
        {[
          { label: 'SYSTEM LOAD', value: stats.load, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'AVG WAIT TIME', value: stats.avgWait, icon: Timer, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'CRITICAL BACKLOG', value: stats.critical, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'ACTIVE QUEUE', value: stats.total, icon: Users, color: 'text-slate-600', bg: 'bg-slate-50' },
        ].map((kpi, i) => (
          <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-50 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">{kpi.label}</p>
              <p className={`text-4xl font-black ${kpi.color}`}>{kpi.value}</p>
            </div>
            <div className={`w-14 h-14 rounded-2xl ${kpi.bg} flex items-center justify-center ${kpi.color}`}>
              <kpi.icon size={28} />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Area - Now Full Width */}
      <div className="col-span-12 space-y-8">
        
        {/* Actions Bar */}
        <div className="bg-white rounded-[3rem] p-4 border border-slate-100 shadow-sm flex items-center gap-4">
           <div className="relative flex-1">
             <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
             <input type="text" placeholder="Search records..." className="w-full pl-16 pr-6 py-5 bg-white border border-slate-50 rounded-[2rem] text-sm font-bold focus:outline-none focus:ring-4 focus:ring-blue-50 transition-all" />
           </div>
           <button onClick={() => onStartAiCall('voice')} className="px-8 py-5 bg-blue-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest flex items-center gap-3 shadow-xl hover:bg-blue-700 transition-all">
             <PhoneCall size={18} /> Voice Intake
           </button>
        </div>

        {/* Department Filters Grid */}
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-sm">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase flex items-center gap-3">
                 <Building2 className="text-blue-600" size={24} /> Department Explorer
              </h3>
           </div>
           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {DEPARTMENTS.map(dept => (
                <button 
                  key={dept} 
                  onClick={() => setSelectedDept(dept)} 
                  className={`relative p-5 rounded-[2rem] border-2 transition-all text-left group ${selectedDept === dept ? 'border-blue-600 bg-blue-50' : 'border-slate-50 hover:border-blue-100'}`}
                >
                  <p className={`text-[9px] font-black uppercase tracking-widest leading-tight ${selectedDept === dept ? 'text-blue-600' : 'text-slate-400'}`}>{dept}</p>
                  <div className="mt-4 flex items-end justify-between">
                     <span className={`text-2xl font-black ${selectedDept === dept ? 'text-blue-700' : 'text-slate-900'}`}>{deptStats[dept] || 0}</span>
                     {deptStats[dept] > 0 && <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />}
                  </div>
                </button>
              ))}
           </div>
        </div>

        {/* Unified Table Section */}
        <div className="bg-white rounded-[4rem] shadow-sm border border-slate-50 overflow-hidden">
          <div className="p-10 border-b border-slate-50 flex items-center justify-between">
             <h2 className="text-2xl font-black text-slate-900 tracking-tight">{selectedDept} QUEUE</h2>
             <span className="px-4 py-2 bg-slate-100 rounded-xl text-[10px] font-black text-slate-500 uppercase tracking-widest">{prioritizedQueue.length} Pending</span>
          </div>
          
          <div className="overflow-x-auto px-6 pb-10">
            <table className="w-full text-left">
              <thead className="text-slate-300 text-[10px] uppercase tracking-[0.2em] font-black">
                <tr>
                  <th className="px-6 py-8">PATIENT</th>
                  <th className="px-6 py-8">MODE</th>
                  <th className="px-6 py-8">PRIORITY</th>
                  <th className="px-6 py-8">WAIT</th>
                  <th className="px-6 py-8 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {prioritizedQueue.map((p, idx) => (
                  <tr key={p.id} className="group hover:bg-slate-50/50 transition-all">
                    <td className="px-6 py-8">
                      <div className="flex items-center gap-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg ${p.urgency === UrgencyLevel.CRITICAL ? 'bg-red-600' : 'bg-blue-600'}`}>
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 text-lg leading-none mb-2">{p.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.id} • {p.gender} • {p.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-8">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${p.bookingType === 'ONLINE' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                        {p.bookingType === 'ONLINE' ? <Video size={18} /> : <MapPin size={18} />}
                      </div>
                    </td>
                    <td className="px-6 py-8">
                      <div className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase inline-block border ${p.urgency === UrgencyLevel.CRITICAL ? 'bg-red-600 text-white shadow-xl' : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                        {p.urgency}
                      </div>
                    </td>
                    <td className="px-6 py-8">
                      <p className={`text-2xl font-black tabular-nums ${p.waitMins && p.waitMins > 30 ? 'text-red-600' : 'text-slate-900'}`}>{p.waitMins}m</p>
                    </td>
                    <td className="px-6 py-8 text-right">
                      <button 
                        onClick={() => onAction(p.id, p.status === 'waiting' ? 'start' : 'complete')} 
                        className={`px-8 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl transition-all ${p.status === 'waiting' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}
                      >
                        {p.status === 'waiting' ? 'Assign' : 'Discharge'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
};

export default QueueView;
