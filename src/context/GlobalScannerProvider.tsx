import React, { createContext, useContext, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useGlobalScanner } from '../hooks/useGlobalScanner';
import { useAppStore, AttendanceRecord } from '../store/useAppStore';

const ScannerContext = createContext<null>(null);

const playSound = (type: 'success' | 'error') => {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === 'success') {
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
  } else {
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
  }

  osc.start();
  osc.stop(audioCtx.currentTime + 0.5);
};

export const GlobalScannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const members = useAppStore(state => state.members);
  const staff = useAppStore(state => state.staff);
  const addAttendance = useAppStore(state => state.addAttendance);
  const updateMember = useAppStore(state => state.updateMember);
  const currentShift = useAppStore(state => state.currentShift);

  const handleScan = useCallback((barcode: string) => {
    const code = barcode.trim().toUpperCase();
    console.log('Scanned Global Barcode:', code);

    // 1. Check for staff/admin attendance
    const staffMatch = staff.find(s => s.id === code);
    if (staffMatch) {
      playSound('success');
      toast.success(`Welcome, ${staffMatch.username}! (Staff Check-in)`, {
        duration: 4000,
        position: 'top-center',
        style: { background: '#080808', color: '#b4ff00', border: '1px solid #b4ff00' }
      });
      return;
    }

    // 2. Check for Gym Members
    const member = members.find(m => m.id === code);
    if (!member) {
      playSound('error');
      toast.error(`Unknown Code: ${code}`, {
        duration: 3000,
        position: 'top-center'
      });
      return;
    }

    // Validation Logic
    const now = new Date();
    const expiry = new Date(member.expiry);
    const isExpired = now > expiry;
    const noSessions = member.totalSessions > 0 && member.usedSessions >= member.totalSessions;

    if (isExpired) {
      playSound('error');
      toast.error(`Expired: ${member.name}'s subscription ended on ${member.expiry}`, {
        duration: 5000,
        position: 'top-center'
      });
    } else if (noSessions) {
      playSound('error');
      toast.error(`No Sessions: ${member.name} has used all available sessions.`, {
        duration: 5000,
        position: 'top-center'
      });
    } else {
      // Success Check-in
      playSound('success');
      
      // Update member usage
      if (member.totalSessions > 0) {
        updateMember(member.id, { usedSessions: member.usedSessions + 1 });
      }

      // Log Attendance
      const newLog: AttendanceRecord = {
        id: `LOG-${Date.now()}`,
        timestamp: Date.now(),
        time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
        memberName: member.name,
        phone: member.phone,
        barcode: member.id,
        type: 'IN',
        shiftId: currentShift?.id
      };
      addAttendance(newLog);

      toast.success(
        <div className="flex flex-col items-center">
          <span className="font-bold text-lg">Checked In: {member.name}</span>
          <span className="text-xs opacity-70">Sessions: {member.usedSessions + 1} / {member.totalSessions}</span>
        </div>, 
        { 
          duration: 4000,
          position: 'top-center',
          style: { background: '#101010', color: '#b4ff00', border: '1px solid #b4ff00' }
        }
      );
    }
  }, [members, staff, addAttendance, updateMember, currentShift]);

  useGlobalScanner({ onScan: handleScan });

  return (
    <ScannerContext.Provider value={null}>
      {children}
      <Toaster />
    </ScannerContext.Provider>
  );
};

export const useGlobalScannerContext = () => useContext(ScannerContext);
