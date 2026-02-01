
import React, { useState, useEffect, useRef } from 'react';
import { UserRole } from '../types';
import { ShieldCheck, Stethoscope, Users, UserPlus, HeartPulse, ChevronRight, Fingerprint, Lock, Zap, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';

interface AuthViewProps {
  onLogin: (role: UserRole) => void;
}

const CREDENTIALS: Record<UserRole, { id: string; pass: string }> = {
  DOCTOR: { id: "Dr Sam Raut", pass: "1234" },
  STAFF: { id: "riya sharma", pass: "1234" },
  PATIENT: { id: "kiyara rai", pass: "1234" }
};

const AuthView: React.FC<AuthViewProps> = ({ onLogin }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const roles = [
    {
      id: 'DOCTOR' as UserRole,
      title: 'Attending Physician',
      desc: 'Clinical diagnosis, patient records & exam room management.',
      icon: Stethoscope,
      color: 'blue',
      gradient: 'from-blue-600 to-indigo-700'
    },
    {
      id: 'STAFF' as UserRole,
      title: 'Clinical Staff',
      desc: 'Queue optimization, triage oversight & logistics control.',
      icon: ShieldCheck,
      color: 'emerald',
      gradient: 'from-emerald-600 to-teal-700'
    },
    {
      id: 'PATIENT' as UserRole,
      title: 'Self Registration',
      desc: 'Check-in for your appointment or start an AI triage.',
      icon: UserPlus,
      color: 'slate',
      gradient: 'from-slate-700 to-slate-900'
    }
  ];

  useEffect(() => {
    if (selectedRole && inputRef.current) {
      inputRef.current.focus();
    }
  }, [selectedRole]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    setError(null);
    setIsAuthenticating(true);

    // Artificial delay for "Processing" feel
    await new Promise(resolve => setTimeout(resolve, 800));

    const creds = CREDENTIALS[selectedRole];
    if (id === creds.id && password === creds.pass) {
      onLogin(selectedRole);
    } else {
      setError("Invalid credentials. System access denied.");
      setIsAuthenticating(false);
    }
  };

  const currentRoleData = roles.find(r => r.id === selectedRole);

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-6 relative overflow-hidden font-inter">
      {/* Background HUD elements */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #1e293b 1px, transparent 0)', backgroundSize: '40px 40px' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/20 rounded-full blur-[120px] animate-pulse" />
      </div>

      <div className="relative z-10 w-full max-w-6xl">
        {!selectedRole ? (
          <>
            <div className="text-center mb-16 space-y-4 animate-in fade-in slide-in-from-top-4 duration-700">
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-blue-600/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] font-black uppercase tracking-[0.4em]">
                <Fingerprint size={14} /> Secure Access Gateway
              </div>
              <h1 className="text-7xl font-black text-white tracking-tighter uppercase leading-none">
                TRIAGE<span className="text-blue-600">-</span>X
              </h1>
              <p className="text-slate-500 font-medium max-w-lg mx-auto text-lg">
                Intelligent Clinical Command & Queue Optimization System. Select your department portal to continue.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
              {roles.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className="group relative h-[450px] bg-slate-900/50 backdrop-blur-xl border-2 border-slate-800 rounded-[3rem] p-10 text-left overflow-hidden transition-all duration-500 hover:border-blue-500/50 hover:translate-y-[-10px] hover:shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${role.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-700`} />
                  
                  <div className="relative z-10 h-full flex flex-col">
                    <div className="w-20 h-20 rounded-[2rem] bg-slate-800 flex items-center justify-center mb-8 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 shadow-xl">
                      <role.icon size={40} />
                    </div>
                    
                    <h3 className="text-3xl font-black text-white tracking-tighter mb-4 group-hover:text-blue-400 transition-colors">
                      {role.title}
                    </h3>
                    <p className="text-slate-400 font-medium leading-relaxed mb-auto">
                      {role.desc}
                    </p>

                    <div className="flex items-center justify-between pt-8 border-t border-slate-800">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-white transition-colors">
                        Enter Portal
                      </span>
                      <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center group-hover:bg-white group-hover:text-slate-900 transition-all duration-300">
                        <ChevronRight size={24} />
                      </div>
                    </div>
                  </div>
                  <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none group-hover:opacity-20 transition-opacity">
                    <role.icon size={200} />
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="max-w-lg mx-auto animate-in zoom-in-95 fade-in duration-500">
            <button 
              onClick={() => { setSelectedRole(null); setError(null); setId(''); setPassword(''); }}
              className="mb-8 flex items-center gap-2 text-slate-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Selection
            </button>

            <div className="bg-slate-900/80 backdrop-blur-2xl border-2 border-slate-800 rounded-[3.5rem] p-12 shadow-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                {currentRoleData && <currentRoleData.icon size={120} />}
              </div>

              <div className="relative z-10 space-y-8">
                <div className="space-y-2">
                  <p className="text-blue-500 text-[10px] font-black uppercase tracking-[0.3em]">{currentRoleData?.title} Portal</p>
                  <h2 className="text-4xl font-black text-white tracking-tighter">AUTHENTICATE</h2>
                </div>

                {error && (
                  <div className="p-4 bg-red-600/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-500 text-xs font-bold animate-in shake duration-500">
                    <AlertCircle size={18} /> {error}
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Login Identity</label>
                    <div className="relative">
                      <Users className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input 
                        ref={inputRef}
                        type="text"
                        value={id}
                        onChange={(e) => setId(e.target.value)}
                        placeholder="User ID / Name"
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-5 pl-14 pr-6 text-white font-bold placeholder:text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Security Key</label>
                    <div className="relative">
                      <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input 
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••"
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-5 pl-14 pr-6 text-white font-bold placeholder:text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <button 
                    disabled={isAuthenticating}
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-[2rem] py-6 font-black text-lg tracking-tight shadow-xl shadow-blue-900/20 transition-all flex items-center justify-center gap-3 relative overflow-hidden group active:scale-95"
                  >
                    {isAuthenticating ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <>Initialize Access <Zap size={20} fill="currentColor" /></>
                    )}
                  </button>
                </form>

                <div className="pt-6 border-t border-slate-800 flex items-center justify-center gap-6">
                   <div className="flex items-center gap-2 opacity-20">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="text-[8px] font-black text-white uppercase tracking-widest">Biometric Sync Active</span>
                   </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!selectedRole && (
          <div className="mt-20 flex flex-wrap justify-center items-center gap-12 text-slate-600 font-black text-[10px] uppercase tracking-[0.3em]">
            <div className="flex items-center gap-3">
               <HeartPulse size={16} className="text-blue-600" /> Neural Monitoring Active
            </div>
            <div className="flex items-center gap-3">
               <Zap size={16} className="text-amber-500" /> Zero-Lag Sync
            </div>
            <div className="flex items-center gap-3">
               <Lock size={16} className="text-emerald-500" /> HIPAA Compliant
            </div>
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        .animate-in.shake {
          animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}} />
    </div>
  );
};

export default AuthView;
