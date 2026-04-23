import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, Lock, User, AlertCircle, ShieldCheck, Key, QrCode, X, LogIn } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { useAuth } from '../context/AuthContext';
import { useAppStore } from '../store/useAppStore';

import { AnimatedBackground } from '../components/ui/AnimatedBackground';

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const updateStaff = useAppStore(state => state.updateStaff);
  const addAttendance = useAppStore(state => state.addAttendance);
  const currentShift = useAppStore(state => state.currentShift);
  const staff = useAppStore(state => state.staff);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const clockInStaff = (id: string, name: string) => {
      const sMember = staff.find(s => s.id === id);
      if (sMember && !sMember.isClockedIn) {
        const now = new Date();
        updateStaff(id, { isClockedIn: true, lastClockIn: now.toISOString() });
        addAttendance({
          id: `ATT-${Date.now()}`,
          timestamp: Date.now(),
          time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
          memberName: name + ' (تسجيل دخول تلقائي)',
          phone: 'موظف',
          barcode: id,
          type: 'IN',
          shiftId: currentShift?.id
        });
      }
    };

    // Basic Authentication Logic
    if (username === 'admin' && password === '5276') {
      login({ id: 'ADM-1', username: 'admin', name: 'أحمد الإدارة', role: 'ADMIN' });
      clockInStaff('ADM-1', 'أحمد الإدارة');
      navigate('/dashboard', { replace: true });
    } else if (username === 'recep' && password === '123') {
      login({ id: 'REC-1', username: 'recep', name: 'سارة خالد', role: 'RECEPTIONIST' });
      clockInStaff('REC-1', 'سارة خالد');
      navigate('/reception', { replace: true });
    } else {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-transparent relative overflow-hidden font-sans">
      <AnimatedBackground />
      <div className="w-full max-w-md mx-4 relative z-10">
        <GlassCard className="w-full relative overflow-hidden bg-[#050505] border-[#1a1a1a] p-8 rounded-xl shadow-[0_0_80px_rgba(180,255,0,0.05)]">
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#b4ff00]/20 to-transparent border border-[#b4ff00]/20 rounded-3xl flex items-center justify-center mb-6 relative group shadow-[0_0_40px_rgba(180,255,0,0.1)]">
              <div className="absolute inset-0 bg-[#b4ff00] rounded-3xl opacity-0 group-hover:opacity-10 blur-xl transition-opacity"></div>
              <Dumbbell className="w-10 h-10 text-[#b4ff00] transition-transform group-hover:scale-110 group-hover:rotate-12 duration-500" strokeWidth={2.5} />
            </div>
            
            <h1 className="text-2xl font-black tracking-tight text-white mb-1">فيجور <span className="text-[#b4ff00]">جيم</span></h1>
            <p className="text-[9px] text-gray-500 mb-8 uppercase tracking-[0.4em] font-bold">بوابة الدخول</p>
            
            <form className="w-full space-y-4" onSubmit={handleLogin}>
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3.5 rounded-xl flex items-center justify-center gap-2 text-[10px] font-bold mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <p>{error}</p>
                </div>
              )}
  
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 mr-2">اسم المستخدم</label>
                <div className="relative">
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b4ff00]/60" />
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl py-3 pr-11 pl-4 text-white focus:border-[#b4ff00]/30 outline-none text-sm transition-all"
                    placeholder="admin"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 mr-2">كلمة المرور</label>
                <div className="relative">
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b4ff00]/60" />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl py-3 pr-11 pl-4 text-white focus:border-[#b4ff00]/30 outline-none text-sm transition-all tracking-widest"
                    placeholder="••••"
                    required
                  />
                </div>
              </div>
              
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] text-black font-black py-4 rounded-xl uppercase tracking-widest text-xs transition-all mt-4 cursor-pointer shadow-[0_10px_30px_rgba(180,255,0,0.15)] flex justify-center items-center gap-2 group/btn"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>تأكيد الدخول</span>
                    <LogIn className="w-4 h-4 transition-transform group-hover/btn:translate-x-[-4px]" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/5 w-full grid grid-cols-2 gap-3 transition-opacity">
              <button 
                onClick={() => { setUsername('admin'); setPassword('5276'); }}
                className="bg-white/5 hover:bg-white/10 text-gray-400 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer border border-white/5"
              >
                Admin Mode
              </button>
              <button 
                onClick={() => { setUsername('recep'); setPassword('123'); }}
                className="bg-white/5 hover:bg-white/10 text-gray-400 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer border border-white/5"
              >
                Recep Mode
              </button>
            </div>

            <p className="text-[9px] text-gray-600 text-center uppercase tracking-widest font-bold mt-12 opacity-30">Vigor Gym Management System</p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
