import React, { useState, useCallback } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { Fingerprint, Clock, UserCheck, Search, DollarSign, Wallet, Settings, Save, X } from 'lucide-react';
import { useBarcodeScanner } from '../hooks/useBarcodeScanner';

import { useAppStore, AttendanceRecord as GlobalAttendanceRecord, StaffMember, Member } from '../store/useAppStore';
import { useCashier } from '../hooks/useCashier';

export function Employees() {
  const staff = useAppStore(state => state.staff);
  const members = useAppStore(state => state.members);
  const updateStaff = useAppStore(state => state.updateStaff);
  const updateMember = useAppStore(state => state.updateMember);
  const globalAttendance = useAppStore(state => state.attendanceLog);
  const currentShift = useAppStore(state => state.currentShift);
  const { addTransaction } = useCashier();

  const [activeTab, setActiveTab] = useState<'attendance' | 'financials'>('attendance');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState(false);

  // Edit fields
  const [editBase, setEditBase] = useState(0);
  const [editBonus, setEditBonus] = useState(0);
  const [editDeduction, setEditDeduction] = useState(0);

  // Disburse fields
  const [disburseAmount, setDisburseAmount] = useState(0);
  const [disburseBonus, setDisburseBonus] = useState(0);
  const [disburseDeduction, setDisburseDeduction] = useState(0);

  // Combined employees list for visuals
  const coaches = members.filter(m => m.isCoach);
  const allEmployees = [
    ...staff.map(s => ({ ...s, name: s.username, roleDisplay: s.role === 'ADMIN' ? 'مدير' : 'موظف استقبال', type: 'STAFF' as const })),
    ...coaches.map(c => ({ ...c, roleDisplay: 'مدرب (Coach)', type: 'COACH' as const }))
  ];

  // Attendance logic (specific to today or recent)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const todayLogs = globalAttendance
    .filter(a => a.timestamp >= todayStart.getTime())
    .sort((a, b) => b.timestamp - a.timestamp);

  const processScan = useCallback(async (barcode: string) => {
    const uppercaseBarcode = barcode.toUpperCase();
    const emp = allEmployees.find(e => e.id === uppercaseBarcode);
    
    if (emp) {
      const now = new Date();
      
      if (emp.type === 'STAFF') {
        // STAFF LOGIC: Only allow clock IN manually.
        // Clock OUT is handled by Shift closing in Cashier.
        if (emp.isClockedIn) {
          alert('هذا الموظف مسجل حضور بالفعل. يتم تسجيل الانصراف تلقائياً عند تقفيل الشفت.');
          return;
        }
        
        updateStaff(emp.id, { 
          isClockedIn: true, 
          lastClockIn: now.toISOString() 
        });

        useAppStore.getState().addAttendance({
          id: `ATT-${Date.now()}`,
          timestamp: Date.now(),
          time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
          memberName: emp.name + ` (${emp.roleDisplay})`,
          phone: (emp as any).phone || 'موظف',
          barcode: emp.id,
          type: 'IN',
          shiftId: currentShift?.id
        });
      } else {
        // COACH LOGIC: Toggles as before (similar to customers)
        const isClockedIn = !emp.isClockedIn;
        updateMember(emp.id, { 
          isClockedIn, 
          lastClockIn: isClockedIn ? now.toISOString() : emp.lastClockIn 
        });

        useAppStore.getState().addAttendance({
          id: `ATT-${Date.now()}`,
          timestamp: Date.now(),
          time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
          memberName: emp.name + ` (${emp.roleDisplay})`,
          phone: (emp as any).phone || 'موظف',
          barcode: emp.id,
          type: isClockedIn ? 'IN' : 'OUT',
          shiftId: currentShift?.id
        });
      }
      
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        oscillator.frequency.value = emp.isClockedIn ? 800 : 1000; // Switch based on intent
        oscillator.connect(audioCtx.destination);
        oscillator.start();
        setTimeout(() => oscillator.stop(), 150);
      } catch (e) {}
    }
  }, [allEmployees, updateStaff, updateMember, currentShift]);

  const handleOpenEdit = (emp: any) => {
    setSelectedEmp(emp);
    setEditBase(emp.baseSalary || 0);
    setEditBonus(emp.accruedBonuses || 0);
    setEditDeduction(emp.accruedDeductions || 0);
    setIsEditModalOpen(true);
  };

  const handleSaveFinancials = () => {
    if (!selectedEmp) return;
    const data = {
      baseSalary: editBase,
      accruedBonuses: editBonus,
      accruedDeductions: editDeduction
    };
    if (selectedEmp.type === 'STAFF') {
      updateStaff(selectedEmp.id, data);
    } else {
      updateMember(selectedEmp.id, data);
    }
    setIsEditModalOpen(false);
    setSelectedEmp(null);
  };

  const handleOpenDisburse = (emp: any) => {
    setSelectedEmp(emp);
    setDisburseBonus(emp.accruedBonuses || 0);
    setDisburseDeduction(emp.accruedDeductions || 0);
    setDisburseAmount((emp.baseSalary || 0) + (emp.accruedBonuses || 0) - (emp.accruedDeductions || 0));
    setIsDisburseModalOpen(true);
  };

  const handleConfirmDisburse = async () => {
    if (!selectedEmp) return;
    
    try {
      await addTransaction(
        'EXPENSE',
        disburseAmount,
        `صرف راتب: ${selectedEmp.name} (أساسي: ${selectedEmp.baseSalary}, حوافز: ${disburseBonus}, خصومات: ${disburseDeduction})`,
        'SALARY',
        selectedEmp.id
      );

      const updateData = {
        lastSalaryPaidAt: new Date().toISOString(),
        accruedBonuses: 0,
        accruedDeductions: 0
      };

      if (selectedEmp.type === 'STAFF') {
        updateStaff(selectedEmp.id, updateData);
      } else {
        updateMember(selectedEmp.id, updateData);
      }

      setIsDisburseModalOpen(false);
      setSelectedEmp(null);
      alert('تم تسجيل عملية الصرف بنجاح وتحديث تاريخ الصرف وتصفير المتراكم.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Helper to check if paid this month
  const isPaidThisMonth = (lastPaidAt?: string) => {
    if (!lastPaidAt) return false;
    const lastDate = new Date(lastPaidAt);
    const now = new Date();
    return lastDate.getMonth() === now.getMonth() && lastDate.getFullYear() === now.getFullYear();
  };

  const calculateWorkedHoursThisMonth = useCallback((empId: string) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const logs = globalAttendance
      .filter(a => a.barcode === empId)
      .sort((a, b) => a.timestamp - b.timestamp);

    let totalMilliseconds = 0;
    let lastInTime: number | null = null;

    for (const log of logs) {
      const logDate = new Date(log.timestamp);
      if (logDate.getMonth() === currentMonth && logDate.getFullYear() === currentYear) {
        if (log.type === 'IN') {
          lastInTime = log.timestamp;
        } else if (log.type === 'OUT' && lastInTime) {
          totalMilliseconds += (log.timestamp - lastInTime);
          lastInTime = null;
        }
      }
    }

    // If still clocked in, count time up to now
    if (lastInTime) {
      totalMilliseconds += (now.getTime() - lastInTime);
    }

    const totalHours = totalMilliseconds / (1000 * 60 * 60);
    return totalHours.toFixed(1);
  }, [globalAttendance]);

  useBarcodeScanner({ onScan: processScan });

  const handleManualSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const code = fd.get('barcode') as string;
    if (code) {
      processScan(code);
      e.currentTarget.reset();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <header className="h-20 border-b border-[#1a1a1a] px-8 flex items-center justify-between bg-[#0a0a0a] sticky top-0 z-10">
        <div>
          <h2 className="text-xl font-bold text-white">إدارة الموظفين</h2>
          <p className="text-xs text-gray-400">سجل الحضور والانصراف والماليات</p>
        </div>
        <div className="flex bg-[#1a1a1a] rounded-xl p-1 shrink-0">
          <button 
            onClick={() => setActiveTab('attendance')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'attendance' ? 'bg-[#b4ff00] text-black' : 'text-gray-400 hover:text-white'}`}
          >
            الحضور والانصراف
          </button>
          <button 
            onClick={() => setActiveTab('financials')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'financials' ? 'bg-[#b4ff00] text-black' : 'text-gray-400 hover:text-white'}`}
          >
            الماليات
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <>
          {activeTab === 'attendance' ? (
             <div key="attendance" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                   <GlassCard className="col-span-1 md:col-span-2 relative overflow-hidden flex flex-col justify-center items-center py-12 border-[#b4ff00]/30 shadow-[0_0_30px_rgba(180,255,0,0.05)]">
                     <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#b4ff00]/50 flex items-center justify-center mb-4 bg-[#b4ff00]/5">
                        <Fingerprint className="w-10 h-10 text-[#b4ff00]" />
                     </div>
                     <h3 className="text-xl font-bold text-white mb-2">جهاز البصمة / الباركود نشط</h3>
                     <p className="text-sm text-gray-400 mb-6 border-b border-white/10 pb-6 w-full text-center">يرجى تمرير كود الموظف لتسجيل الحضور أو الانصراف</p>
                     
                     <form onSubmit={handleManualSubmit} className="flex gap-2 w-full max-w-xs opacity-50 focus-within:opacity-100 transition-opacity">
                        <input name="barcode" type="text" placeholder="مثال: EMP-001" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-[#b4ff00]/50" />
                        <button type="submit" className="bg-[#b4ff00] text-black px-4 py-2 text-sm font-bold rounded-xl hover:bg-[#c6ff1a]">سكان</button>
                     </form>
                   </GlassCard>

                   <div className="col-span-1 flex flex-col gap-4">
                     <GlassCard className="flex flex-col flex-1 p-6 text-right">
                       <h3 className="text-sm font-bold text-white mb-4 border-b border-white/10 pb-4">إحصائيات اليوم</h3>
                       <div className="space-y-4">
                          <div className="flex justify-between items-center text-sm font-bold">
                            <span className="text-gray-400">حاضر الآن (موظفين)</span>
                            <span className="text-[#b4ff00] text-lg font-mono">
                               {allEmployees.filter(e => e.isClockedIn).length}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-sm font-bold">
                            <span className="text-gray-400">إجمالي الحركات</span>
                            <span className="text-white text-lg font-mono">{todayLogs.length}</span>
                          </div>
                       </div>
                     </GlassCard>
                   </div>
                </div>

                <GlassCard className="p-0 overflow-hidden">
                   <h3 className="text-sm font-bold text-white p-6 border-b border-white/5 text-right">أحدث السجلات (اليوم)</h3>
                   <div className="overflow-x-auto">
                     <table className="w-full text-right">
                       <thead className="bg-white/5 text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                         <tr>
                           <th className="px-6 py-4">الوقت</th>
                           <th className="px-6 py-4">المعرف</th>
                           <th className="px-6 py-4">الاسم</th>
                           <th className="px-6 py-4">الحركة</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y divide-white/5 text-sm font-bold">
                         {todayLogs.length === 0 ? (
                           <tr>
                             <td colSpan={4} className="px-6 py-10 text-center text-gray-500 opacity-50">لا يوجد حركات مسجلة اليوم للموظفين</td>
                           </tr>
                         ) : (
                           todayLogs.map((log) => (
                             <tr key={log.id} className="hover:bg-white/5 transition-colors">
                               <td className="px-6 py-4 text-gray-300 flex items-center justify-end gap-2" dir="ltr">
                                  <Clock className="w-4 h-4 text-gray-500"/> {log.time}
                               </td>
                               <td className="px-6 py-4 font-mono text-gray-500">{log.barcode}</td>
                               <td className="px-6 py-4 text-white">{log.memberName}</td>
                               <td className={`px-6 py-4 ${log.type === 'IN' ? 'text-[#b4ff00]' : 'text-red-400'}`}>
                                 {log.type === 'IN' ? 'حضور' : 'انصراف'}
                               </td>
                             </tr>
                           ))
                         )}
                       </tbody>
                     </table>
                   </div>
                </GlassCard>
             </div>
          ) : (
             <div key="financials" className="space-y-6">
                <GlassCard className="p-6 overflow-hidden">
                   <div className="flex flex-col md:flex-row gap-4 justify-between items-end mb-6 border-b border-white/5 pb-6">
                     <div>
                       <h3 className="text-lg font-bold text-white mb-1">الرواتب والماليات المستحقة</h3>
                       <p className="text-xs text-gray-400">نظرة عامة على رواتب الموظفين وخصوماتهم لهذا الشهر</p>
                     </div>
                     <div className="relative w-full md:w-72">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input 
                          type="text" 
                          placeholder="بحث عن موظف..."
                          className="w-full bg-black/40 border border-white/10 rounded-xl py-2 pr-10 pl-4 text-sm text-white focus:outline-none focus:border-[#b4ff00]/50"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                     </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                      {allEmployees
                        .filter(emp => emp.name.includes(searchTerm) || emp.roleDisplay.includes(searchTerm))
                        .map((emp) => (
                          <div key={emp.id} className="bg-white/5 border border-white/10 rounded-2xl p-6 relative group hover:border-[#b4ff00]/30 transition-all text-right">
                             <div className="flex justify-between items-start mb-6">
                               <div className="flex flex-col gap-2">
                                 <div className="flex gap-2">
                                   <button 
                                     onClick={() => handleOpenEdit(emp)}
                                     className="bg-white/5 hover:bg-white/10 p-2 rounded-lg text-gray-500 hover:text-white transition-colors"
                                     title="تعديل الإعدادات المالية"
                                   >
                                     <Settings className="w-4 h-4" />
                                   </button>
                                   <div className="bg-black/30 border border-white/5 p-2 rounded-lg font-mono text-[10px] text-gray-500 shrink-0">{emp.id}</div>
                                 </div>
                               </div>
                               <div className="text-right">
                                 <h4 className="font-bold text-white text-lg">{emp.name}</h4>
                                 <p className="text-xs text-[#b4ff00] uppercase tracking-widest">{emp.roleDisplay}</p>
                                 <div className="mt-2 inline-flex items-center gap-1.5 bg-[#b4ff00]/10 border border-[#b4ff00]/20 px-2 py-1 rounded-md">
                                    <Clock className="w-3 h-3 text-[#b4ff00]" />
                                    <span className="text-[10px] font-bold text-[#b4ff00]">ساعات العمل: {calculateWorkedHoursThisMonth(emp.id)} ساعة</span>
                                 </div>
                               </div>
                             </div>

                             <div className="space-y-3 mb-6 border-t border-b border-white/5 py-4">
                               <div className="flex justify-between text-sm font-bold">
                                 <span dir="ltr" className="text-white">{(emp.baseSalary || 0).toLocaleString()} ج.م</span>
                                 <span className="text-gray-400">الراتب الأساسي</span>
                               </div>
                               <div className="flex justify-between text-sm font-bold">
                                 <span dir="ltr" className="text-[#b4ff00]">{(emp.accruedBonuses || 0).toLocaleString()} ج.م</span>
                                 <span className="text-gray-400">بدلات وحوافز (+)</span>
                               </div>
                               <div className="flex justify-between text-sm font-bold">
                                 <span dir="ltr" className="text-red-400">{(emp.accruedDeductions || 0).toLocaleString()} ج.م</span>
                                 <span className="text-gray-400">سلف وخصومات (-)</span>
                               </div>
                             </div>

                             <div className="flex justify-between items-center pt-2">
                               <span dir="ltr" className="text-2xl font-black text-white">{((emp.baseSalary || 0) + (emp.accruedBonuses || 0) - (emp.accruedDeductions || 0)).toLocaleString()} ج.م</span>
                               <span className="text-xs font-bold uppercase tracking-widest text-gray-500">الصافي المتوقع</span>
                             </div>

                             {!isPaidThisMonth(emp.lastSalaryPaidAt) ? (
                               <button 
                                 onClick={() => handleOpenDisburse(emp)}
                                 className="w-full mt-6 py-3 bg-[#b4ff00]/10 hover:bg-[#b4ff00] text-[#b4ff00] hover:text-black border border-[#b4ff00]/30 rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg"
                               >
                                 <Wallet className="w-4 h-4" /> مراجعة وصرف المستحقات
                               </button>
                             ) : (
                               <div className="w-full mt-6 py-3 bg-white/5 text-gray-500 border border-white/10 rounded-xl font-bold text-xs uppercase tracking-widest text-center flex items-center justify-center gap-2">
                                 <UserCheck className="w-4 h-4 text-[#b4ff00]" /> تم صرف راتب هذا الشهر
                               </div>
                             )}
                          </div>
                      ))}
                   </div>
                </GlassCard>
             </div>
          )}
        </>
      </div>

      {/* =================================================================== */}
      {/* MODAL: EDIT FINANCIALS */}
      {/* =================================================================== */}
      <>
        {isEditModalOpen && selectedEmp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md">
              <GlassCard className="border-[#b4ff00]/30">
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Settings className="w-5 h-5 text-[#b4ff00]" /> ضبط الإعدادات المالية
                    </h3>
                    <button onClick={() => setIsEditModalOpen(false)} className="text-gray-500 hover:text-white transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <div className="space-y-4 text-right">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">اسم الموظف</label>
                      <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-gray-300 text-sm font-bold">{selectedEmp.name}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">بدلات / حوافز (+)</label>
                        <input type="number" value={editBonus} onChange={e => setEditBonus(parseFloat(e.target.value) || 0)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-[#b4ff00] font-mono outline-none focus:border-[#b4ff00]/50" />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">الراتب الأساسي</label>
                        <input type="number" value={editBase} onChange={e => setEditBase(parseFloat(e.target.value) || 0)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white font-mono outline-none focus:border-[#b4ff00]/50" />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">سلف وخصومات متراكمة (-)</label>
                      <input type="number" value={editDeduction} onChange={e => setEditDeduction(parseFloat(e.target.value) || 0)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-red-400 font-mono outline-none focus:border-red-500/50" />
                    </div>

                    <div className="pt-4">
                      <button onClick={handleSaveFinancials} className="w-full bg-[#b4ff00] text-black font-bold py-3.5 rounded-xl uppercase tracking-widest hover:bg-[#c9ff33] transition-all flex justify-center items-center gap-2">
                        <Save className="w-4 h-4" /> حفظ الإعدادات
                      </button>
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </>

      {/* =================================================================== */}
      {/* MODAL: DISBURSE SALARY */}
      {/* =================================================================== */}
      <>
        {isDisburseModalOpen && selectedEmp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-lg">
              <GlassCard className="border-[#b4ff00]/30 shadow-[0_0_50px_rgba(180,255,0,0.1)]">
                <div className="p-8">
                  <div className="flex justify-between items-center mb-8">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                       <Wallet className="w-6 h-6 text-[#b4ff00]" /> مراجعة وصرف الرواتب
                    </h3>
                    <button onClick={() => setIsDisburseModalOpen(false)} className="text-gray-500 hover:text-white transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-right relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-[#b4ff00]/50"></div>
                        <h4 className="text-gray-400 text-[10px] uppercase font-bold mb-4">تركيبة راتب هذا الشهر</h4>
                        <div className="space-y-4">
                           <div className="flex justify-between items-center text-sm">
                             <span className="text-white font-mono" dir="ltr">{(selectedEmp.baseSalary || 0).toLocaleString()}</span>
                             <span className="text-gray-500">الراتب الثابت</span>
                           </div>
                           
                           <div>
                             <label className="text-[10px] text-[#b4ff00] uppercase font-bold mb-1 block">حوافز / بدلات (+) لهذا الشهر</label>
                             <input 
                               type="number" 
                               value={disburseBonus}
                               onChange={(e) => {
                                 const val = parseFloat(e.target.value) || 0;
                                 setDisburseBonus(val);
                                 setDisburseAmount(selectedEmp.baseSalary + val - disburseDeduction);
                               }}
                               className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white font-mono text-sm outline-none focus:border-[#b4ff00]/50"
                               dir="ltr"
                             />
                           </div>

                           <div>
                             <label className="text-[10px] text-red-400 uppercase font-bold mb-1 block">خصومات / سلف (-) لهذا الشهر</label>
                             <input 
                               type="number" 
                               value={disburseDeduction}
                               onChange={(e) => {
                                 const val = parseFloat(e.target.value) || 0;
                                 setDisburseDeduction(val);
                                 setDisburseAmount(selectedEmp.baseSalary + disburseBonus - val);
                               }}
                               className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white font-mono text-sm outline-none focus:border-red-500/50"
                               dir="ltr"
                             />
                           </div>

                           <div className="flex justify-between items-center pt-4 border-t border-white/5">
                             <span className="text-2xl font-black text-white font-mono" dir="ltr">{(selectedEmp.baseSalary + disburseBonus - disburseDeduction).toLocaleString()}</span>
                             <span className="text-xs font-bold text-[#b4ff00]">الصافي النهائي</span>
                           </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6 text-right">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 mb-2 block">المبلغ المدفوع فعلاً (نقداً)</label>
                        <div className="relative">
                           <input 
                             type="number" 
                             value={disburseAmount} 
                             onChange={e => setDisburseAmount(parseFloat(e.target.value) || 0)} 
                             className="w-full bg-black/60 border border-white/10 rounded-2xl px-6 py-4 text-3xl font-black text-white font-mono outline-none focus:border-[#b4ff00]/50 text-center transition-all shadow-inner"
                           />
                           <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xs pointer-events-none">ج.م</div>
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2 text-center">المبلغ الذي سيتم خصمه من الخزينة فعلياً</p>
                      </div>

                      <div className="pt-2">
                        <button 
                          onClick={handleConfirmDisburse}
                          disabled={disburseAmount <= 0}
                          className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] disabled:opacity-50 disabled:cursor-not-allowed text-black font-black py-5 rounded-2xl uppercase tracking-widest transition-all flex justify-center items-center gap-3 shadow-[0_10px_30px_rgba(180,255,0,0.2)] active:scale-95"
                        >
                          <DollarSign className="w-6 h-6" /> تأكيد وتسجيل الصرف
                        </button>
                        <p className="text-center text-[9px] text-gray-600 mt-4 font-bold border-t border-white/5 pt-4 uppercase">Salary will be locked for this employee until next month</p>
                      </div>
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </>
    </div>
  );
}
