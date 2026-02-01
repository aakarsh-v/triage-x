
import React, { useMemo, useState } from 'react';
import { Patient, UrgencyLevel } from '../types';
import { URGENCY_COLORS, URGENCY_LABELS } from '../constants';
import { Clock, User, Download, Trash2, Calendar, FileText, Globe, MapPin, ChevronRight, CheckCircle, Search, AlertCircle, History, ArrowLeft, Video, Mic, Filter } from 'lucide-react';

interface HistoryViewProps {
  patients: Patient[];
  onDelete: (id: string) => void;
  onClearHistory: () => void;
  onExit?: () => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ patients, onDelete, onClearHistory, onExit }) => {
  const [filterMode, setFilterMode] = useState<'all' | 'voice' | 'video'>('all');

  const completedPatients = useMemo(() => {
    return patients
      .filter(p => p.status === 'completed')
      .filter(p => {
        if (filterMode === 'all') return true;
        return p.callType === filterMode;
      })
      .sort((a, b) => b.arrivalTime.getTime() - a.arrivalTime.getTime());
  }, [patients, filterMode]);

  const exportToCSV = () => {
    const headers = ["ID", "Name", "Age", "Type", "CallType", "Language", "Arrival", "Urgency", "Symptoms"];
    const rows = completedPatients.map(p => [
      p.id, p.name, p.age, p.bookingType, p.callType || 'N/A', p.callLanguage || p.preferredLanguage,
      p.arrivalTime.toLocaleString(), p.urgency, `"${p.symptoms.replace(/"/g, '""')}"`
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `triage_history_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <div className="flex items-center gap-4">
          {onExit && (
            <button onClick={onExit} className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-500 hover:bg-slate-50 transition-all shadow-sm" title="Back to Dashboard">
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
              <History size={28} className="text-slate-400" /> Patient Queue History
            </h2>
            <p className="text-slate-500 font-medium text-sm mt-1">Archived records of all discharged and completed triages.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex p-1 bg-white border border-slate-200 rounded-xl mr-2">
            {[
              { id: 'all', icon: Filter, label: 'All' },
              { id: 'voice', icon: Mic, label: 'Voice' },
              { id: 'video', icon: Video, label: 'Video' }
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setFilterMode(btn.id as any)}
                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${filterMode === btn.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <btn.icon size={14} /> {btn.label}
              </button>
            ))}
          </div>
          <button 
            onClick={onClearHistory}
            className="px-5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-600 font-bold text-xs hover:bg-red-50 hover:text-red-600 transition-all flex items-center gap-2 shadow-sm"
          >
            <Trash2 size={16} /> CLEAR
          </button>
          <button 
            onClick={exportToCSV}
            disabled={completedPatients.length === 0}
            className="px-5 py-3 rounded-2xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-all flex items-center gap-2 shadow-xl disabled:opacity-50"
          >
            <Download size={16} /> EXPORT
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-slate-400 text-[10px] uppercase tracking-[0.2em] font-black">
              <tr>
                <th className="px-8 py-5">Record</th>
                <th className="px-6 py-5">Patient Details</th>
                <th className="px-6 py-5">Communication</th>
                <th className="px-6 py-5">Triage Profile</th>
                <th className="px-6 py-5">Timeline</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {completedPatients.map((patient) => (
                <tr key={patient.id} className="group hover:bg-slate-50 transition-all">
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">ID: {patient.id}</span>
                      <div className={`mt-2 inline-flex items-center gap-2 px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${patient.bookingType === 'ONLINE' ? 'bg-purple-50 text-purple-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {patient.bookingType}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black">
                        {patient.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">{patient.name}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">{patient.age}y • {patient.gender}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        {patient.callType === 'video' ? <Video size={14} className="text-purple-500" /> : <Mic size={14} className="text-blue-500" />}
                        <span className="capitalize">{patient.callType || 'Physical'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase tracking-widest">
                        <Globe size={10} /> {patient.callLanguage || patient.preferredLanguage}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="space-y-2">
                      <div className={`inline-flex px-2 py-0.5 rounded text-[9px] font-black uppercase border ${URGENCY_COLORS[patient.urgency]}`}>
                        {URGENCY_LABELS[patient.urgency]}
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 italic">Score: {patient.score}/100</div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                        <Calendar size={12} className="text-slate-300" /> {patient.arrivalTime.toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
                        <Clock size={12} className="text-slate-300" /> {patient.arrivalTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button 
                      onClick={() => onDelete(patient.id)}
                      className="p-3 text-slate-300 hover:text-red-500 transition-colors rounded-xl hover:bg-red-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {completedPatients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                        <FileText size={32} />
                      </div>
                      <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No records found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HistoryView;
