import React, { useState } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { useCashier } from '../hooks/useCashier';
import { TransactionCategory, useAppStore } from '../store/useAppStore';
import { exportTransactionsToExcelProtected } from '../utils/export';
import { useAuth } from '../context/AuthContext';
import { useEscapeKey } from '../hooks/useEscapeKey';
import {
  Wallet, TrendingUp, TrendingDown, DollarSign,
  Play, Power, PlusCircle, MinusCircle,
  Receipt, Clock, Loader2, AlertCircle, Coins, Download
} from 'lucide-react';

const CATEGORIES: Record<TransactionCategory, string> = {
  BAR: 'الكافتيريا',
  MAINTENANCE: 'صيانة معدات',
  SALARY: 'سلف ومرتبات',
  SUBSCRIPTION: 'تجديد اشتراك',
  OTHER: 'أخرى'
};

const formatCurrency = (val: number) => `${val.toFixed(2)} ج.م`;

export function Cashier() {
  const { user } = useAuth();
  const staff = useAppStore(state => state.staff);
  const members = useAppStore(state => state.members);
  const packages = useAppStore(state => state.packages).filter(p => p.isActive);
  const coaches = members.filter(m => m.isCoach);

  // Combine for salary selection
  const allStaffForSalary = [
    ...staff.map(s => ({ id: s.id, name: s.username, role: s.role })),
    ...coaches.map(c => ({ id: c.id, name: c.name, role: 'COACH' }))
  ];

  const {
    currentShift,
    transactions,
    totalIncome,
    totalExpenses,
    expectedCash,
    isLoading,
    openShift,
    addTransaction,
    closeShift
  } = useCashier();
  // ... rest of state ...

  // Forms State
  const [startingBalanceStr, setStartingBalanceStr] = useState('');
  
  const [incAmount, setIncAmount] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incCat, setIncCat] = useState<TransactionCategory>('BAR');

  // Subscription Details Form
  const [incMemberId, setIncMemberId] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [incDays, setIncDays] = useState('');
  const [incSessions, setIncSessions] = useState('');

  // Auto-fill form when package is selected
  const handlePackageSelect = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    if (pkgId === 'custom' || !pkgId) {
      setIncAmount('');
      setIncDays('');
      setIncSessions('');
      setIncDesc('تجديد اشتراك مخصص');
    } else {
      const selectedPkg = packages.find(p => p.id === pkgId);
      if (selectedPkg) {
        setIncAmount(selectedPkg.price.toString());
        setIncDays(selectedPkg.days.toString());
        setIncSessions(selectedPkg.sessions.toString());
        setIncDesc(`تجديد اشتراك: ${selectedPkg.name}`);
      }
    }
  };

  const handleExportCsv = async () => {
    if (transactions.length === 0) return;
    const dateStr = new Date().toISOString().split('T')[0];
    await exportTransactionsToExcelProtected(transactions, `shift_transactions_${dateStr}`);
  };

  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expCat, setExpCat] = useState<TransactionCategory>('OTHER');
  const [expStaffId, setExpStaffId] = useState('');

  // Modals & Errors
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [actualCashStr, setActualCashStr] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEscapeKey(() => setIsCloseModalOpen(false), isCloseModalOpen);

  // --------------------------------------------------------------------------
  // HANDLERS
  // --------------------------------------------------------------------------
  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const amount = parseFloat(startingBalanceStr);
    if (isNaN(amount) || amount < 0) {
      setErrorMsg('الرجاء إدخال مبلغ عهدة صحيح أكبر من أو يساوي 0.');
      return;
    }
    try {
      await openShift(amount);
      setStartingBalanceStr('');
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء فتح الشفت');
    }
  };

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const amount = parseFloat(incAmount);
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg('مبلغ الإيراد يجب أن يكون أكبر من الصفر.');
      return;
    }
    try {
      await addTransaction(
        'INCOME', 
        amount, 
        incDesc || (incCat === 'SUBSCRIPTION' ? 'تجديد اشتراك عضو' : 'إيراد عام'), 
        incCat, 
        undefined, 
        incCat === 'SUBSCRIPTION' ? incMemberId : undefined,
        incCat === 'SUBSCRIPTION' ? { days: parseInt(incDays) || 0, sessions: parseInt(incSessions) || 0 } : undefined
      );
      setIncAmount('');
      setIncDesc('');
      setIncMemberId('');
      setIncDays('');
      setIncSessions('');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const amount = parseFloat(expAmount);
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg('مبلغ المصروف يجب أن يكون أكبر من الصفر.');
      return;
    }
    if (expCat === 'SALARY' && !expStaffId) {
      setErrorMsg('يجب تحديد الموظف عند تسجيل سلفة أو راتب.');
      return;
    }
    try {
      await addTransaction('EXPENSE', amount, expDesc || 'مصروف عام', expCat, expCat === 'SALARY' ? expStaffId : undefined);
      setExpAmount('');
      setExpDesc('');
      setExpStaffId('');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleConfirmClose = async () => {
    const actual = parseFloat(actualCashStr);
    if (isNaN(actual)) {
      setErrorMsg('الرجاء إدخال المبلغ الفعلي الموجود في الدرج.');
      return;
    }
    try {
      await closeShift(actual);
      setIsCloseModalOpen(false);
      setActualCashStr('');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --------------------------------------------------------------------------
  // RENDERERS
  // --------------------------------------------------------------------------
  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-white/5 px-8 flex items-center justify-between bg-[#0a0a0a] z-10 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#b4ff00]" /> إدارة الخزينة (الكاشير)
          </h2>
          <p className="text-xs text-gray-400 mt-1">تسجيل الإيرادات والمصروفات وتقفيل الشفت اليومي.</p>
        </div>
        
        {currentShift && (
          <div className="flex items-center gap-4">
             <div className="hidden md:flex gap-3 px-4 border-r border-white/10 text-xs font-bold text-gray-400 font-mono" dir="ltr">
               <Clock className="w-4 h-4 text-[#b4ff00]" />
               {new Date(currentShift.startTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
             </div>
             <button 
                onClick={() => setIsCloseModalOpen(true)}
                className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 px-4 py-2.5 rounded-xl font-bold text-sm tracking-widest flex items-center gap-2 transition-all cursor-pointer"
             >
                <Power className="w-4 h-4" /> تقفيل الشفت
             </button>
          </div>
        )}
      </header>

      {/* Global Error Banner */}
      <>
        {errorMsg && (
          <div 
            className="absolute top-24 inset-x-8 z-50 flex items-center justify-between p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 font-bold text-sm"
          >
            <div className="flex gap-2 items-center"><AlertCircle className="w-5 h-5" /> {errorMsg}</div>
            <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-white cursor-pointer px-2">✕</button>
          </div>
        )}
      </>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 relative z-0">
        
        <>
          
          {/* ================================================================= */}
          {/* STATE 1: NO OPEN SHIFT (START MODAL) */}
          {/* ================================================================= */}
          {!currentShift && (
            <div 
              className="flex items-center justify-center min-h-full"
            >
              <GlassCard className="w-full max-w-md p-8 border-[#1a1a1a] bg-[#0a0a0a] relative overflow-hidden">
                
                <div className="relative z-10 text-center mb-8">
                  <div className="w-16 h-16 bg-[#b4ff00]/10 border border-[#b4ff00]/30 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#b4ff00]">
                    <Wallet className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">استلام الدورية</h2>
                  <p className="text-gray-400 text-sm font-bold">يجب إدخال عهدة الدرج المبدئية لفتح الشفت الخاص بك والبدء بتسجيل العمليات.</p>
                </div>

                <form onSubmit={handleOpenShift} className="relative z-10 space-y-6">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">عهدة الدرج (ج.م)</label>
                    <div className="relative">
                       <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                          <DollarSign className="w-5 h-5 text-[#b4ff00]" />
                       </div>
                       <input 
                         type="number" 
                         step="0.01"
                         min="0"
                         value={startingBalanceStr}
                         onChange={(e) => setStartingBalanceStr(e.target.value)}
                         className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 pr-12 text-[#b4ff00] text-xl focus:border-[#b4ff00]/50 outline-none font-mono"
                         placeholder="0.00"
                         required
                         autoFocus
                       />
                    </div>
                  </div>
                  
                  <button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] text-black font-extrabold py-4 rounded-xl uppercase tracking-widest transition-all cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Play className="w-5 h-5 fill-current" /> فتح الشفت التدريجي</>}
                  </button>
                </form>
              </GlassCard>
            </div>
          )}

          {/* ================================================================= */}
          {/* STATE 2: ACTIVE SHIFT DASHBOARD */}
          {/* ================================================================= */}
          {currentShift && (
            <div 
              key="active-shift"
              className="max-w-7xl mx-auto space-y-8 pb-10"
            >
              {/* TOP DASHBOARD CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                
                <GlassCard className="p-5 flex flex-col justify-center border-l-4 border-l-gray-500">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">العهدة (البداية)</p>
                    <Wallet className="w-4 h-4 text-gray-500" />
                  </div>
                  <h3 className="text-2xl font-bold font-mono text-gray-300" dir="ltr">{formatCurrency(currentShift.startingBalance)}</h3>
                </GlassCard>

                <GlassCard className="p-5 flex flex-col justify-center border-l-4 border-l-[#b4ff00] bg-gradient-to-r from-[#b4ff00]/5 to-transparent">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-[10px] text-[#b4ff00] uppercase tracking-widest font-bold drop-shadow-[0_0_5px_rgba(180,255,0,0.5)]">إجمالي الإيرادات</p>
                    <TrendingUp className="w-4 h-4 text-[#b4ff00]" />
                  </div>
                  <h3 className="text-2xl font-bold font-mono text-[#b4ff00]" dir="ltr">+{formatCurrency(totalIncome)}</h3>
                </GlassCard>

                <GlassCard className="p-5 flex flex-col justify-center border-l-4 border-l-red-500 bg-gradient-to-r from-red-500/5 to-transparent">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-[10px] text-red-500 uppercase tracking-widest font-bold drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">إجمالي المصروفات</p>
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-bold font-mono text-red-500" dir="ltr">-{formatCurrency(totalExpenses)}</h3>
                </GlassCard>

                <GlassCard className="p-5 flex flex-col justify-center border-white/20 shadow-[0_0_30px_rgba(255,255,255,0.05)] bg-white/5 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-[#b4ff00]/10 to-transparent opacity-50"></div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-[10px] text-white uppercase tracking-widest font-bold bg-black/40 px-2 py-1 rounded inline-flex">صافي الدرج المتوقع</p>
                      <DollarSign className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="text-3xl font-black font-mono text-white tracking-tighter" dir="ltr">{formatCurrency(expectedCash)}</h3>
                  </div>
                </GlassCard>

              </div>

              {/* ADD TRANSACTIONS SECTION */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Add Income */}
                <GlassCard className="p-6 border-t-2 border-t-[#b4ff00]/50 relative overflow-hidden">
                  <div className="absolute -right-20 -top-20 w-40 h-40 bg-[#b4ff00]/10 blur-3xl rounded-full"></div>
                  <div className="relative z-10">
                    <h3 className="font-bold text-white flex items-center gap-2 mb-6 border-b border-white/5 pb-4">
                      <PlusCircle className="w-5 h-5 text-[#b4ff00]" /> إضافة إيراد جديد
                    </h3>
                    <form onSubmit={handleAddIncome} className="space-y-4">
                      <div>
                         <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">المبلغ (ج.م)</label>
                         <input 
                           type="number" 
                           step="0.01" 
                           required 
                           value={incAmount} 
                           onChange={e=>setIncAmount(e.target.value)} 
                           placeholder="0.00" 
                           readOnly={incCat === 'SUBSCRIPTION' && selectedPackageId !== 'custom' && selectedPackageId !== ''}
                           className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-[#b4ff00] font-mono focus:border-[#b4ff00]/50 outline-none read-only:opacity-50 read-only:cursor-not-allowed" 
                         />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">التصنيف</label>
                           <select value={incCat} onChange={e=>setIncCat(e.target.value as TransactionCategory)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#b4ff00]/50 outline-none text-sm appearance-none font-bold">
                             <option value="BAR" className="bg-neutral-900 text-white">الكافتيريا (Bar)</option>
                             <option value="SUBSCRIPTION" className="bg-neutral-900 text-white">تجديد اشتراك (Subscription)</option>
                             <option value="OTHER" className="bg-neutral-900 text-white">إيراد آخر</option>
                           </select>
                        </div>
                        <div>
                           <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">البيان / الوصف</label>
                           <input type="text" required value={incDesc} onChange={e=>setIncDesc(e.target.value)} placeholder={incCat === 'SUBSCRIPTION' ? 'تجديد اشتراك شهري' : 'مثال: مياه معدنية'} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none text-sm" />
                        </div>
                      </div>

                      <>
                        {incCat === 'SUBSCRIPTION' && (
                          <div className="space-y-4 pt-2 overflow-hidden">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">العضو المشترك</label>
                                <select 
                                  required 
                                  value={incMemberId} 
                                  onChange={e=>setIncMemberId(e.target.value)} 
                                  className="w-full bg-[#b4ff00]/5 border border-[#b4ff00]/20 rounded-xl px-4 py-3 text-white focus:border-[#b4ff00]/50 outline-none text-sm appearance-none font-bold"
                                >
                                  <option value="" disabled className="bg-neutral-900 text-gray-400">-- اختر العضو --</option>
                                  {members.map(m => (
                                    <option key={m.id} value={m.id} className="bg-neutral-900 text-white">{m.name} ({m.id})</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">باقة الاشتراك</label>
                                <select 
                                  required 
                                  value={selectedPackageId} 
                                  onChange={e=>handlePackageSelect(e.target.value)} 
                                  className="w-full bg-[#b4ff00]/5 border border-[#b4ff00]/20 rounded-xl px-4 py-3 text-[#b4ff00] focus:border-[#b4ff00]/50 outline-none text-sm appearance-none font-bold"
                                >
                                  <option value="" disabled className="bg-neutral-900 text-gray-400">-- اختر الباقة المحددة --</option>
                                  {packages.map(p => (
                                    <option key={p.id} value={p.id} className="bg-neutral-900 text-white">{p.name} - {p.price} ج.م</option>
                                  ))}
                                  {user?.role === 'ADMIN' && (
                                    <option value="custom" className="bg-neutral-900 text-white">باقة مخصصة (إدخال يدوي)</option>
                                  )}
                                </select>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">عدد الأيام</label>
                                <input type="number" required value={incDays} readOnly={selectedPackageId !== 'custom' && selectedPackageId !== ''} onChange={e=>setIncDays(e.target.value)} placeholder="30" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none text-sm font-mono read-only:opacity-50 read-only:cursor-not-allowed" />
                              </div>
                              <div>
                                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">عدد التمارين</label>
                                <input type="number" required value={incSessions} readOnly={selectedPackageId !== 'custom' && selectedPackageId !== ''} onChange={e=>setIncSessions(e.target.value)} placeholder="12" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none text-sm font-mono read-only:opacity-50 read-only:cursor-not-allowed" />
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                      <button type="submit" disabled={isLoading} className="w-full mt-2 bg-[#b4ff00]/10 border border-[#b4ff00]/30 hover:bg-[#b4ff00]/20 text-[#b4ff00] font-bold py-3 rounded-xl transition-all cursor-pointer flex justify-center items-center gap-2">
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'تسجيل الإيراد'}
                      </button>
                    </form>
                  </div>
                </GlassCard>

                {/* Add Expense */}
                <GlassCard className="p-6 border-t-2 border-t-red-500/50 relative overflow-hidden">
                  <div className="absolute -right-20 -top-20 w-40 h-40 bg-red-500/10 blur-3xl rounded-full"></div>
                  <div className="relative z-10">
                    <h3 className="font-bold text-white flex items-center gap-2 mb-6 border-b border-white/5 pb-4">
                      <MinusCircle className="w-5 h-5 text-red-500" /> تسجيل مصروف جديد
                    </h3>
                    <form onSubmit={handleAddExpense} className="space-y-4">
                      <div>
                         <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">المبلغ (ج.م)</label>
                         <input type="number" step="0.01" required value={expAmount} onChange={e=>setExpAmount(e.target.value)} placeholder="0.00" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-red-400 font-mono focus:border-red-500/50 outline-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">التصنيف</label>
                           <select value={expCat} onChange={e=>setExpCat(e.target.value as TransactionCategory)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-red-500/50 outline-none text-sm appearance-none font-bold">
                             <option value="MAINTENANCE" className="bg-neutral-900 text-white">صيانة (Maintenance)</option>
                             <option value="SALARY" className="bg-neutral-900 text-white">سلف/مرتبات (Salary)</option>
                             <option value="OTHER" className="bg-neutral-900 text-white">مصروف آخر</option>
                           </select>
                        </div>
                        <div>
                           <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">البيان / الوصف</label>
                           <input type="text" required value={expDesc} onChange={e=>setExpDesc(e.target.value)} placeholder="مثال: أدوات نظافة" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-red-500/50 outline-none text-sm" />
                        </div>
                      </div>
                      
                      <>
                        {expCat === 'SALARY' && (
                          <div className="overflow-hidden">
                            <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">الموظف (المستلم)</label>
                             <select 
                               required 
                               value={expStaffId} 
                               onChange={e=>setExpStaffId(e.target.value)} 
                               className="w-full bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-white focus:border-red-500/50 outline-none text-sm appearance-none font-bold"
                             >
                               <option value="" disabled className="bg-neutral-900 text-gray-500">-- اختر الموظف / الكابتن --</option>
                               {allStaffForSalary.map(s => (
                                 <option key={s.id} value={s.id} className="bg-neutral-900 text-white">{s.name} - {s.role}</option>
                               ))}
                             </select>
                          </div>
                        )}
                      </>

                      <button type="submit" disabled={isLoading} className="w-full mt-2 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-red-400 font-bold py-3 rounded-xl transition-all cursor-pointer flex justify-center items-center gap-2">
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'تسجيل المصروف'}
                      </button>
                    </form>
                  </div>
                </GlassCard>

              </div>

              {/* RECENT TRANSACTIONS TABLE */}
              <GlassCard className="flex flex-col min-h-[300px]">
                <div className="p-6 border-b border-white/5 bg-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                     <Receipt className="w-4 h-4 text-gray-400" /> حركة الدرج الحالية
                  </h3>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handleExportCsv}
                      disabled={transactions.length === 0}
                      className="text-[10px] bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 px-3 py-1.5 rounded flex items-center gap-1 font-bold uppercase transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> تصدير Excel
                    </button>
                    <span className="text-xs bg-black/50 px-3 py-1 rounded-full text-gray-400 font-mono tracking-widest">{transactions.length} Records</span>
                  </div>
                </div>
                
                <div className="flex-1 overflow-x-auto relative">
                  <table className="w-full text-right whitespace-nowrap min-w-[700px]">
                    <thead className="bg-black/40 border-b border-white/10 text-[10px] text-gray-400 uppercase tracking-widest font-bold sticky top-0 z-10">
                      <tr>
                        <th className="p-4 pl-6 w-24">الوقت</th>
                        <th className="p-4 w-32">النوع</th>
                        <th className="p-4">التصنيف</th>
                        <th className="p-4">البيان</th>
                        <th className="p-4 pr-6 text-left">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      <>
                        {transactions.map((tx) => (
                          <tr 
                            key={tx.id}
                            className="hover:bg-white/5 transition-colors group"
                          >
                            <td className="p-4 pl-6 text-gray-500 font-mono text-[11px] font-bold" dir="ltr">
                               {new Date(tx.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="p-4">
                               {tx.type === 'INCOME' ? (
                                 <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold bg-[#b4ff00]/10 text-[#b4ff00] border border-[#b4ff00]/20 px-2 py-0.5 rounded">إيراد</span>
                               ) : (
                                 <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">مصروف</span>
                               )}
                            </td>
                            <td className="p-4 text-xs font-bold text-gray-300">
                               {CATEGORIES[tx.category]}
                               {tx.subscriptionDetails && (
                                 <div className="text-[9px] text-[#b4ff00] font-bold mt-1 flex gap-2">
                                   <span>{tx.subscriptionDetails.days} يوم</span>
                                   <span className="opacity-40">|</span>
                                   <span>{tx.subscriptionDetails.sessions} تمرين</span>
                                 </div>
                               )}
                            </td>
                            <td className="p-4 text-sm font-bold text-white truncate max-w-xs">
                              {tx.description}
                              {tx.staffId && (
                                <span className="ml-2 text-[10px] bg-white/10 text-gray-400 px-2 py-0.5 rounded-full inline-flex items-center">
                                  {allStaffForSalary.find(s => s.id === tx.staffId)?.name || 'موظف محذوف'}
                                </span>
                              )}
                              {tx.memberId && (
                                <span className="ml-2 text-[10px] bg-[#b4ff00]/10 text-[#b4ff00] px-2 py-0.5 rounded-full inline-flex items-center">
                                  {members.find(m => m.id === tx.memberId)?.name || 'عضو محذوف'}
                                </span>
                              )}
                            </td>
                            <td className={`p-4 pr-6 text-left font-mono font-bold tracking-widest ${tx.type === 'INCOME' ? 'text-[#b4ff00]' : 'text-red-400'}`} dir="ltr">
                               {tx.type === 'INCOME' ? '+' : '-'}{formatCurrency(tx.amount)}
                            </td>
                          </tr>
                        ))}
                      </>
                    </tbody>
                  </table>

                  {transactions.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-600 opacity-50 bg-black/20 p-10">
                      <Receipt className="w-12 h-12 mb-3" />
                      <p className="font-bold text-sm">لم يتم تسجيل أي عمليات تمويلية بعد لليوم.</p>
                    </div>
                  )}
                </div>
              </GlassCard>

            </div>
          )}

        </>
      </div>

      {/* =================================================================== */}
      {/* END SHIFT CONFIRMATION MODAL */}
      {/* =================================================================== */}
      <>
        {isCloseModalOpen && (
          <div 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div 
              className="w-full max-w-md"
            >
              <GlassCard className="p-8 border-[#1a1a1a] bg-[#0a0a0a] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-red-500 opacity-50"></div>
                
                <h3 className="text-xl font-bold text-white mb-6 flex items-center justify-center gap-2">
                   <Power className="w-6 h-6 text-red-500" /> تأكيد تقفيل الشفت
                </h3>
                
                <p className="text-gray-400 text-sm text-center mb-6 font-bold leading-relaxed">
                  هل أنت متأكد من رغبتك في إغلاق الشفت الحالي؟ بمجرد الإغلاق، سيتم تصنيف جميع هذه المعاملات وترحيلها نهائياً.
                </p>

                <div className="bg-black/50 border border-white/5 rounded-2xl p-6 text-center mb-8">
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-2">المطلوب تواجده في الدرج حالياً</p>
                  <p className="text-4xl font-black font-mono text-white tracking-tighter" dir="ltr">{formatCurrency(expectedCash)}</p>
                </div>

                <div className="mb-8">
                  <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold text-center">المبلغ الفعلي الموجود في الدرج (ج.م)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    value={actualCashStr}
                    onChange={(e) => setActualCashStr(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-[#b4ff00] text-xl text-center focus:border-[#b4ff00]/50 outline-none font-mono"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setIsCloseModalOpen(false)}
                    disabled={isLoading}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    إلغاء التقفيل
                  </button>
                  <button 
                    onClick={handleConfirmClose}
                    disabled={isLoading}
                    className="flex-[2] bg-red-500 hover:bg-red-600 text-white font-bold py-3.5 rounded-xl transition-all cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'تأكيد وإغلاق نهائي'}
                  </button>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </>
    </div>
  );
}
