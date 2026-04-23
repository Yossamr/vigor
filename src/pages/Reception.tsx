import React, { useState, useCallback, useMemo } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { ScanLine, CheckCircle2, XCircle, AlertTriangle, User, History, Trash2, Clock, Loader2, Award, Keyboard, CornerDownLeft } from 'lucide-react';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';
import { useAppStore, Member } from '../store/useAppStore';
import { useAuth } from '../context/AuthContext';

// ============================================================================
// AUDIO UTILITIES
// ============================================================================
const playTone = (frequency: number, type: OscillatorType, duration: number) => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    
    setTimeout(() => oscillator.stop(), duration * 1000);
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

const playSuccessSound = () => {
  playTone(800, 'sine', 0.1);
  setTimeout(() => playTone(1200, 'sine', 0.2), 100);
};

const playErrorSound = () => {
  playTone(300, 'sawtooth', 0.3);
  setTimeout(() => playTone(250, 'sawtooth', 0.4), 150);
};

// ============================================================================
// TYPES
// ============================================================================
type ScanStatus = 'VALID' | 'EXPIRED_TIME' | 'EXPIRED_SESSIONS' | 'NOT_FOUND' | 'DOUBLE_ENTRY';
type ScanState = 'IDLE' | 'LOADING' | ScanStatus;

type ScanLog = {
  id: string;
  memberId: string;
  name: string;
  status: ScanState;
  time: string;
  isCoach?: boolean;
};

// ============================================================================
// COMPONENT
// ============================================================================
export function Reception() {
  const { user } = useAuth();
  const members = useAppStore(state => state.members);
  const staff = useAppStore(state => state.staff);
  const updateMember = useAppStore(state => state.updateMember);
  const updateStaff = useAppStore(state => state.updateStaff);
  const addAttendance = useAppStore(state => state.addAttendance);
  const attendanceLog = useAppStore(state => state.attendanceLog);
  const currentShift = useAppStore(state => state.currentShift);

  const [scanState, setScanState] = useState<ScanState>('IDLE');
  const [scannedData, setScannedData] = useState<Member | null>(null);
  const [lastScannedId, setLastScannedId] = useState<string>('');

  const logAttendance = useCallback((params: {
    memberId: string;
    name: string;
    phone: string;
    type?: 'IN' | 'OUT';
    status: string;
    isCoach?: boolean;
    isDoubleEntry?: boolean;
  }) => {
    const now = new Date();
    addAttendance({
      id: `ATT-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: Date.now(),
      time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
      memberName: params.name,
      phone: params.phone,
      barcode: params.memberId,
      type: params.type,
      shiftId: currentShift?.id,
      status: params.status,
      isCoach: params.isCoach,
      isDoubleEntry: params.isDoubleEntry
    });
  }, [addAttendance, currentShift]);

  const handleScan = useCallback(async (barcode: string) => {
    const uppercaseBarcode = barcode.toUpperCase();
    setLastScannedId(uppercaseBarcode);
    setScanState('LOADING');

    // Simulate Network Delay
    await new Promise(resolve => setTimeout(resolve, 600));

    // Find the member in our real store
    const member = members.find(m => m.id === uppercaseBarcode);
    const sMember = staff.find(s => s.id === uppercaseBarcode);

    if (!member && !sMember) {
      setScanState('NOT_FOUND');
      setScannedData(null);
      playErrorSound();
      logAttendance({ memberId: uppercaseBarcode, name: 'غير معروف', phone: '---', status: 'NOT_FOUND' });
    } else if (sMember) {
      // STAFF LOGIC: Only allow clock IN manually.
      // Clock OUT is handled by Shift closing in Cashier.
      if (sMember.isClockedIn) {
        setScanState('VALID');
        setScannedData({ name: sMember.username, id: sMember.id, plan: 'موظف استقبال', status: 'نشط' } as any);
        playSuccessSound();
        logAttendance({ memberId: uppercaseBarcode, name: sMember.username + ' (موظف)', phone: '---', status: 'VALID' });
        alert('الموظف مسجل حضور بالفعل. يتم تسجيل الانصراف تلقائياً عند تقفيل الشفت.');
      } else {
        updateStaff(sMember.id, { 
          isClockedIn: true, 
          lastClockIn: new Date().toISOString() 
        });
        setScanState('VALID');
        setScannedData({ name: sMember.username, id: sMember.id, plan: 'موظف استقبال', status: 'نشط' } as any);
        playSuccessSound();
        logAttendance({ memberId: uppercaseBarcode, name: sMember.username + ' (موظف)', phone: '---', type: 'IN', status: 'VALID' });
      }
    } else if (member.isCoach) {
      // COACH LOGIC: Coaches toggle clock-in/out on scan
      const newClockedIn = !member.isClockedIn;
      setScanState('VALID');
      setScannedData({ ...member, isClockedIn: newClockedIn });
      playSuccessSound();
      
      // Update store with clock status
      updateMember(member.id, { 
        isClockedIn: newClockedIn,
        lastClockIn: newClockedIn ? new Date().toISOString() : member.lastClockIn
      });

      logAttendance({ 
        memberId: uppercaseBarcode, 
        name: member.name + ' (COACH)', 
        phone: member.phone, 
        type: newClockedIn ? 'IN' : 'OUT', 
        status: 'VALID',
        isCoach: true 
      });
    } else {
      // MEMBER VALIDATION
      const currentDate = new Date();
      const expiryDate = new Date(member.expiry);
      const isTimeExpired = currentDate > expiryDate;
      const isSessionExpired = member.usedSessions >= member.totalSessions;

      // Check for Double Entry on the same day
      const todayString = currentDate.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' });
      const hasCheckedInToday = attendanceLog.some(
        log => log.barcode === member.id && log.date === todayString && log.status === 'VALID'
      );

      if (hasCheckedInToday) {
        // Stop here and prompt receptionist
        setScanState('DOUBLE_ENTRY');
        setScannedData(member);
        playErrorSound(); // Alert sound
      } else if (isTimeExpired) {
        setScanState('EXPIRED_TIME');
        setScannedData(member);
        playErrorSound();
        logAttendance({ memberId: uppercaseBarcode, name: member.name, phone: member.phone, status: 'EXPIRED_TIME' });
      } else if (isSessionExpired) {
        setScanState('EXPIRED_SESSIONS');
        setScannedData(member);
        playErrorSound();
        logAttendance({ memberId: uppercaseBarcode, name: member.name, phone: member.phone, status: 'EXPIRED_SESSIONS' });
      } else {
        // VALID MEMBER
        setScanState('VALID');
        setScannedData({ ...member, usedSessions: member.usedSessions + 1 });
        playSuccessSound();
        
        updateMember(member.id, { 
          usedSessions: member.usedSessions + 1,
          lastVisit: new Date().toISOString()
        });

        logAttendance({ memberId: uppercaseBarcode, name: member.name, phone: member.phone, type: 'IN', status: 'VALID' });
      }
    }
    
    // Auto reset to Idle after 6 seconds (unless it's a Double Entry needing confirmation)
    setTimeout(() => {
      setScanState(prev => prev === 'DOUBLE_ENTRY' ? prev : 'IDLE');
    }, 6000);
  }, [members, staff, updateMember, updateStaff, logAttendance, attendanceLog]);

  const confirmDoubleEntry = () => {
    if (scannedData && !scannedData.isCoach) {
      updateMember(scannedData.id, { 
        usedSessions: scannedData.usedSessions + 1,
        lastVisit: new Date().toISOString()
      });
      logAttendance({ 
        memberId: scannedData.id, 
        name: scannedData.name, 
        phone: scannedData.phone, 
        type: 'IN', 
        status: 'VALID',
        isDoubleEntry: true // Ensure this is tracked
      });
      playSuccessSound();
      setScanState('IDLE');
    }
  };

  const rejectDoubleEntry = () => {
    if (scannedData) {
      // Just log the attempt and close
      logAttendance({ 
        memberId: scannedData.id, 
        name: scannedData.name, 
        phone: scannedData.phone, 
        status: 'DOUBLE_ENTRY_REJECTED' // new status for tracking rejected attempts
      });
      setScanState('IDLE');
    }
  };

  const filteredLogs = useMemo(() => {
    let logs = attendanceLog;
    if (user?.role === 'RECEPTIONIST') {
       logs = logs.filter(log => log.shiftId === currentShift?.id);
    }
    
    // EXCLUDE STAFF AND COACHES 
    // The reception sidebar should ONLY display regular Members (العملاء)
    return logs.filter(log => {
      if (log.isCoach) return false;
      if (log.phone === 'موظف' || log.memberName.includes('تسجيل دخول تلقائي') || log.memberName.includes('(موظف)')) return false;
      
      return true;
    });
  }, [attendanceLog, user, currentShift]);

  useBarcodeScanner({ onScan: handleScan });

  const handleManualSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const code = fd.get('barcode') as string;
    if (code) {
      handleScan(code);
      e.currentTarget.reset();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-white/5 px-8 flex items-center justify-between bg-[#0a0a0a] z-10">
        <div>
          <h2 className="text-xl font-bold text-white">بوابة التحكم والدخول</h2>
          <p className="text-xs text-gray-400">الماسح الضوئي مفعل وينتظر...</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="shift-active text-xs font-bold text-[#b4ff00] uppercase tracking-widest pr-3 flex items-center gap-2">
            <ScanLine className="w-4 h-4 animate-pulse" /> جاهز
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col p-8 relative overflow-y-auto">
          <div className="flex-1 flex items-center justify-center">
            <>
              {scanState === 'IDLE' && (
                <div 
                  key="idle"
                  className="flex flex-col items-center justify-center text-center opacity-60"
                >
                <div className="w-32 h-32 rounded-full border-4 border-dashed border-[#1a1a1a] flex items-center justify-center mb-6 relative">
                   <div className="absolute inset-x-0 h-1 bg-[#b4ff00]/40"></div>
                   <ScanLine className="w-12 h-12 text-gray-500" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">في انتظار المسح</h2>
                <p className="text-gray-400 font-bold">يرجى تمرير بطاقة العضو على جهاز الباركود</p>
              </div>
            )}

            {scanState === 'LOADING' && (
              <div 
                key="loading"
                className="flex flex-col items-center justify-center text-center"
              >
                <Loader2 className="w-16 h-16 text-[#b4ff00] animate-spin mb-6" />
                <h2 className="text-xl font-bold text-white mb-2">جاري التحقق من الصلاحيات...</h2>
              </div>
            )}

            {scanState !== 'IDLE' && scanState !== 'LOADING' && (
              <div
                key="card"
                className="w-full max-w-xl perspective-1000"
              >
                <GlassCard 
                  className={`
                    relative overflow-hidden transition-all duration-500
                    ${scanState === 'VALID' ? 'border-[#b4ff00]/50 shadow-[0_0_50px_rgba(180,255,0,0.2)] bg-gradient-to-br from-white/10 to-[#b4ff00]/5' : ''}
                    ${scanState === 'EXPIRED_TIME' || scanState === 'EXPIRED_SESSIONS' ? 'border-red-500/50 shadow-[0_0_50px_rgba(239,68,68,0.2)] bg-gradient-to-br from-white/10 to-red-500/5' : ''}
                    ${scanState === 'NOT_FOUND' ? 'border-orange-500/50 shadow-[0_0_50px_rgba(249,115,22,0.2)] bg-gradient-to-br from-white/10 to-orange-500/5' : ''}
                    ${scanState === 'DOUBLE_ENTRY' ? 'border-pink-500/50 shadow-[0_0_50px_rgba(236,72,153,0.2)] bg-gradient-to-br from-white/10 to-pink-500/5' : ''}
                  `}
                >
                  {scanState === 'VALID' && <div className="absolute -top-20 -left-20 w-64 h-64 bg-[#b4ff00]/20 blur-3xl rounded-full"></div>}
                  {(scanState === 'EXPIRED_TIME' || scanState === 'EXPIRED_SESSIONS') && <div className="absolute -top-20 -left-20 w-64 h-64 bg-red-500/20 blur-3xl rounded-full"></div>}
                  {scanState === 'NOT_FOUND' && <div className="absolute -top-20 -left-20 w-64 h-64 bg-orange-500/20 blur-3xl rounded-full"></div>}
                  {scanState === 'DOUBLE_ENTRY' && <div className="absolute -top-20 -left-20 w-64 h-64 bg-pink-500/20 blur-3xl rounded-full"></div>}

                  <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
                    <div className="shrink-0 flex flex-col items-center">
                      <div className={
                        `w-40 h-40 rounded-2xl overflow-hidden border-2 shadow-xl shrink-0 bg-black/40 flex items-center justify-center
                        ${scanState === 'VALID' ? 'border-[#b4ff00]/50 shadow-[#b4ff00]/20' : ''}
                        ${scanState === 'EXPIRED_TIME' || scanState === 'EXPIRED_SESSIONS' ? 'border-red-500/50 shadow-red-500/20' : ''}
                        ${scanState === 'NOT_FOUND' ? 'border-orange-500/50 shadow-orange-500/20' : ''}
                        ${scanState === 'DOUBLE_ENTRY' ? 'border-pink-500/50 shadow-pink-500/20' : ''}
                      `}>
                        {scannedData?.image ? (
                          <img src={scannedData.image} alt="Member" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-16 h-16 text-gray-500" />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 text-center md:text-right space-y-4">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-white/10 pb-4">
                        <div>
                          <h1 className="text-3xl font-bold text-white mb-1 tracking-tight">{scannedData?.name || 'معرف غير معروف'}</h1>
                          <p className="text-sm font-mono text-gray-400 uppercase tracking-widest" dir="ltr">{lastScannedId}</p>
                        </div>

                        <div className="flex justify-center">
                          {scanState === 'VALID' && (
                            <div className="bg-[#b4ff00]/20 border border-[#b4ff00]/50 text-[#b4ff00] px-4 py-2 rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(180,255,0,0.3)]">
                              <span className="font-bold tracking-wider">{scannedData?.isCoach ? 'كابتن / COACH' : 'مسموح بالدخول'}</span>
                              {scannedData?.isCoach ? <Award className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                            </div>
                          )}
                          {scanState === 'EXPIRED_TIME' && (
                            <div className="bg-red-500/20 border border-red-500/50 text-red-500 px-4 py-2 rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(239,68,68,0.3)] text-center">
                               <span className="font-bold tracking-wider">انتهاء الصلاحية</span>
                               <XCircle className="w-5 h-5" />
                            </div>
                          )}
                          {scanState === 'EXPIRED_SESSIONS' && (
                            <div className="bg-red-500/20 border border-red-500/50 text-red-500 px-4 py-2 rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(239,68,68,0.3)] text-center">
                               <span className="font-bold tracking-wider">نفاد الجلسات</span>
                               <XCircle className="w-5 h-5" />
                            </div>
                          )}
                          {scanState === 'NOT_FOUND' && (
                            <div className="bg-orange-500/20 border border-orange-500/50 text-orange-500 px-4 py-2 rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(249,115,22,0.3)]">
                              <span className="font-bold tracking-wider">غير موجود</span>
                              <AlertTriangle className="w-5 h-5" />
                            </div>
                          )}
                          {scanState === 'DOUBLE_ENTRY' && (
                            <div className="bg-pink-500/20 border border-pink-500/50 text-pink-500 px-4 py-2 rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(236,72,153,0.3)] text-center animate-pulse">
                               <span className="font-bold tracking-wider">تكرار دخول!</span>
                               <AlertTriangle className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                      </div>

                      {scanState === 'NOT_FOUND' ? (
                         <div className="py-4">
                           <p className="text-orange-400 font-bold">هذا الكود غير موجود في قاعدة البيانات.</p>
                         </div>
                      ) : scanState === 'DOUBLE_ENTRY' ? (
                         <div className="py-4 space-y-4">
                           <p className="text-pink-400 font-bold text-lg bg-pink-500/10 p-3 rounded-xl border border-pink-500/20">هذا العميل مسجل دخول مسبقاً اليوم. هل توافق على الدخول مرة أخرى؟</p>
                           <div className="flex gap-4 justify-center md:justify-end flex-wrap relative z-50">
                             <button 
                               type="button"
                               onClick={(e) => { e.preventDefault(); e.stopPropagation(); confirmDoubleEntry(); }} 
                               className="bg-pink-500 hover:bg-pink-400 text-white px-6 py-2 rounded-xl font-bold transition-colors shadow-lg cursor-pointer flex-1 md:flex-none"
                             >
                               موافق، تسجيل الدخول
                             </button>
                             <button 
                               type="button"
                               onClick={(e) => { e.preventDefault(); e.stopPropagation(); rejectDoubleEntry(); }} 
                               className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-xl font-bold transition-colors cursor-pointer flex-1 md:flex-none"
                             >
                               رفض الدخول
                             </button>
                           </div>
                         </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4 mt-6">
                          <div className="bg-black/30 rounded-xl p-4 border border-white/5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-1 h-full bg-[#b4ff00] opacity-50"></div>
                            <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 font-bold">التمارين المتبقية</p>
                            <p className="font-bold text-white text-right text-lg">
                              {scannedData?.isCoach ? (
                                <span className="text-[#b4ff00]">دخول حر</span>
                              ) : (
                                <>
                                  <span className="text-2xl text-[#b4ff00]">{(scannedData?.totalSessions || 0) - (scannedData?.usedSessions || 0)}</span> <span className="text-gray-500 text-sm font-normal">من {scannedData?.totalSessions}</span>
                                </>
                              )}
                            </p>
                          </div>
                          <div className="bg-black/30 rounded-xl p-4 border border-white/5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-1 h-full bg-cyan-500 opacity-50"></div>
                            <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 font-bold">تاريخ الانتهاء</p>
                            <p className="font-bold text-white text-right text-lg">
                              {scannedData?.isCoach ? (
                                <span className="text-cyan-400">بدون انتهاء</span>
                              ) : (
                                <>
                                  <span className="text-xl text-cyan-400">{
                                    scannedData?.expiry ? Math.max(0, Math.ceil((new Date(scannedData.expiry).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) : 0
                                  }</span> <span className="text-gray-500 text-sm font-normal">أيام متبقية</span>
                                </>
                              )}
                            </p>
                            {!scannedData?.isCoach && (
                               <p className="text-[10px] text-gray-500 mt-1 font-mono" dir="ltr">{scannedData?.expiry}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </div>
            )}
          </>
          </div>

          {/* Premium Manual Entry Bar */}
          <div 
            className="w-full max-w-xl mx-auto shrink-0 mt-8"
          >
            <form onSubmit={handleManualSubmit} className="relative group p-1 z-10">
              <div className="relative flex items-center bg-[#0a0a0a] border-2 border-[#1a1a1a] rounded-2xl p-1.5 transition-all duration-500 shadow-2xl">
                <div className="px-5 text-gray-500 transition-colors">
                  <Keyboard className="w-6 h-6" />
                </div>
                <input 
                  name="barcode" 
                  type="text" 
                  placeholder="أو أدخل كود العميل يدوياً هنا..." 
                  className="flex-1 bg-transparent border-none outline-none text-white font-mono text-xl tracking-widest placeholder:text-gray-600/70 placeholder:font-sans placeholder:tracking-normal placeholder:font-bold py-4 focus:ring-0"
                  dir="ltr"
                  autoComplete="off"
                  disabled={scanState === 'LOADING'}
                />
                <button 
                  type="submit" 
                  disabled={scanState === 'LOADING'} 
                  className="bg-gradient-to-r from-[#b4ff00] to-[#8ac200] hover:from-[#c6ff1a] hover:to-[#a2e600] text-black px-8 py-4 rounded-xl font-black uppercase text-xs tracking-widest cursor-pointer disabled:opacity-50 transition-all shadow-[0_0_20px_rgba(180,255,0,0.3)] hover:shadow-[0_0_30px_rgba(180,255,0,0.5)] active:scale-95 flex items-center gap-2 m-0.5"
                >
                  <span>تسجيل دخول</span>
                  <CornerDownLeft className="w-5 h-5 ml-1" />
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="w-96 border-r border-white/5 bg-[#0a0a0a] flex flex-col pt-4 z-10 shrink-0">
           <div className="px-6 flex justify-between items-center mb-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                 <History className="w-4 h-4 text-[#b4ff00]" /> سجل الدخول
              </h3>
           </div>
           
           <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
              <>
                {filteredLogs.map(log => (
                  <div 
                    key={log.id}
                    className={`p-3 rounded-xl border flex flex-col gap-1 transition-colors ${
                       log.status === 'VALID' && !log.isDoubleEntry ? 'bg-[#b4ff00]/5 border-[#b4ff00]/20 text-[#b4ff00]' :
                       log.isDoubleEntry ? 'bg-pink-500/5 border-pink-500/20 text-pink-400' :
                       log.status === 'DOUBLE_ENTRY_REJECTED' ? 'bg-gray-800/50 border-gray-700 text-gray-500' :
                       log.status === 'EXPIRED_TIME' || log.status === 'EXPIRED_SESSIONS' ? 'bg-red-500/5 border-red-500/20 text-red-400' :
                       'bg-orange-500/5 border-orange-500/20 text-orange-400'
                    }`}
                  >
                     <div className="flex justify-between items-start">
                        <span className="font-bold text-sm text-white flex items-center gap-2">
                          {log.memberName}
                          {log.isDoubleEntry && <AlertTriangle className="w-3 h-3 text-pink-500" />}
                        </span>
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-1 text-[10px] text-gray-400 font-mono" dir="ltr">
                             <Clock className="w-3 h-3" /> {log.time}
                          </div>
                          <div className="text-[8px] text-gray-600 font-bold">{log.date}</div>
                        </div>
                     </div>
                     <div className="flex justify-between items-center text-xs">
                        <span className="font-mono text-gray-500" dir="ltr">{log.barcode}</span>
                        <span className="font-bold tracking-widest uppercase text-[9px]">
                           {log.isCoach ? 'دخول كابتن' : 
                            log.isDoubleEntry ? 'دخول مكرر (مقبول)' :
                            log.status === 'DOUBLE_ENTRY_REJECTED' ? 'تكرار (مرفوض)' :
                            log.status === 'VALID' ? 'دخول ناجح' :
                            log.status === 'EXPIRED_TIME' ? 'منتهي الصلاحية' : 
                            log.status === 'EXPIRED_SESSIONS' ? 'نفاد جلسات' : 'غير موجود'}
                        </span>
                     </div>
                  </div>
                ))}
              </>
           </div>
        </div>
      </div>
      <style>{`
        @keyframes scan {
          0% { top: 0; }
          50% { top: 100%; }
          100% { top: 0; }
        }
      `}</style>
    </div>
  );
}
