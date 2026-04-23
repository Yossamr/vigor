import React from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { useAppStore } from '../store/useAppStore';
import { exportTransactionsToExcelProtected } from '../utils/export';
import { History, Wallet, ArrowUpRight, ArrowDownRight, User, Clock, AlertTriangle, CheckCircle2, Download, Table} from 'lucide-react';

const formatCurrency = (val: number | undefined) => {
  if (val === undefined || isNaN(val)) return '0.00 ج.م';
  return `${val.toFixed(2)} ج.م`;
};

const formatCurrencyRow = (val: number | undefined) => {
  if (val === undefined || isNaN(val)) return '---';
  return `${val.toFixed(2)} ج.م`;
};

export function CashDrawerLog() {
  const shifts = useAppStore(state => state.shifts);
  const transactions = useAppStore(state => state.transactions);
  const staff = useAppStore(state => state.staff);
  const members = useAppStore(state => state.members);

  // Combine for staff selection
  const coaches = members.filter(m => m.isCoach);
  const allStaffForSalary = [
    ...staff.map(s => ({ id: s.id, name: s.username })),
    ...coaches.map(c => ({ id: c.id, name: c.name }))
  ];

  const getStaffName = (id?: string) => {
    if (!id) return '';
    return allStaffForSalary.find(s => s.id === id)?.name || id;
  };
  
  // Sort shifts by start time descending
  const sortedShifts = [...shifts].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  const sortedTransactions = [...transactions].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleExportCsv = async () => {
    if (transactions.length === 0) return;
    const dateStr = new Date().toISOString().split('T')[0];
    await exportTransactionsToExcelProtected(transactions, `all_financial_records_${dateStr}`);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-[#1a1a1a] px-8 flex items-center justify-between bg-[#0a0a0a] z-10 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#b4ff00]" /> أرشيف الخزينة (الدرج)
          </h2>
          <p className="text-xs text-gray-400 mt-1">سجل كامل بجميع الورديات (الشيفتات) وحسابات العجز والزيادة.</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8 relative z-0">
        <div className="max-w-7xl mx-auto space-y-6">
          
          <div className="grid grid-cols-1 gap-6">
            <GlassCard className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-right whitespace-nowrap min-w-[1000px]">
                  <thead className="bg-white/5 text-[10px] uppercase tracking-widest text-gray-400 font-bold border-b border-white/10">
                    <tr>
                      <th className="p-4 px-6">الموظف / الوقت</th>
                      <th className="p-4">رصيد البداية</th>
                      <th className="p-4">الإيرادات (+)</th>
                      <th className="p-4">المصروفات (-)</th>
                      <th className="p-4">المتوقع في الدرج</th>
                      <th className="p-4">الفعلي (عند الجرد)</th>
                      <th className="p-4">العجز / الزيادة</th>
                      <th className="p-4 pr-6">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <>
                      {sortedShifts.map((shift, idx) => {
                        const hasDiscrepancy = (shift.discrepancy || 0) !== 0;
                        const isShortage = (shift.discrepancy || 0) < 0;
                        const isSurplus = (shift.discrepancy || 0) > 0;

                        return (
                          <tr 
                            key={shift.id}
                            className="hover:bg-[#1a1a1a] transition-colors group"
                          >
                            <td className="p-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-gray-400 border border-white/10">
                                  <User className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-white mb-0.5">{shift.staffName || `موظف (${shift.userId.slice(0, 5)})`}</p>
                                  <div className="flex flex-col gap-0.5" dir="ltr">
                                    <div className="flex items-center gap-1.5 text-[9px] text-white/40 font-mono">
                                      <History className="w-2.5 h-2.5" />
                                      {new Date(shift.startTime).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[9px] text-[#b4ff00]/60 font-mono">
                                      <Clock className="w-2.5 h-2.5" />
                                      {new Date(shift.startTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })} 
                                      {shift.endTime && ` - ${new Date(shift.endTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-xs font-mono text-gray-400" dir="ltr">{formatCurrencyRow(shift.startingBalance)}</td>
                            <td className="p-4 text-xs font-mono text-[#b4ff00]" dir="ltr">+{formatCurrencyRow(shift.totalIncome || 0)}</td>
                            <td className="p-4 text-xs font-mono text-red-400" dir="ltr">-{formatCurrencyRow(shift.totalExpenses || 0)}</td>
                            <td className="p-4 text-sm font-black text-gray-400" dir="ltr">{formatCurrencyRow(shift.expectedCash)}</td>
                            <td className="p-4 text-sm font-black text-white" dir="ltr">{formatCurrencyRow(shift.actualCash)}</td>
                            <td className={`p-4 text-sm font-black ${isShortage ? 'text-red-500' : isSurplus ? 'text-[#b4ff00]' : 'text-gray-500'}`} dir="ltr">
                              {isSurplus && '+'}
                              {formatCurrencyRow(shift.discrepancy || 0)}
                              {hasDiscrepancy && (
                                <span className="mr-1 text-[8px] uppercase tracking-tighter block mt-0.5 font-bold">
                                  {isShortage ? '(عجز)' : '(زيادة)'}
                                </span>
                              )}
                            </td>
                            <td className="p-4 pr-6">
                              {shift.status === 'OPEN' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#b4ff00]/10 text-[#b4ff00] text-[9px] font-bold border border-[#b4ff00]/20">
                                   <div className="w-1.5 h-1.5 rounded-full bg-[#b4ff00] animate-pulse"></div> مفتوح حالياً
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 text-gray-400 text-[9px] font-bold border border-white/10">
                                   <CheckCircle2 className="w-3 h-3 text-gray-500" /> مغلق ومؤكد
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  </tbody>
                </table>

                {shifts.length === 0 && (
                  <div className="p-20 text-center text-gray-500">
                    <Wallet className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p className="font-bold">لا يوجد سجل ورديات محفوظ حتى الآن.</p>
                  </div>
                )}
              </div>
            </GlassCard>
            
            {/* Quick Summary Widgets */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4 mb-8">
               <GlassCard className="p-5 border-l-4 border-l-[#b4ff00]">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">الرصيد الكلي بالدرج</p>
                  <p className="text-2xl font-black text-white" dir="ltr">{formatCurrency(shifts.filter(s => s.status === 'OPEN').reduce((acc, s) => {
                    const val = Number(s.expectedCash);
                    return acc + (isNaN(val) ? 0 : val);
                  }, 0))}</p>
               </GlassCard>

               <GlassCard className="p-5 border-l-4 border-l-red-500">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">إجمالي العجز المسجل</p>
                  <p className="text-2xl font-black text-red-500" dir="ltr">{formatCurrency(Math.abs(shifts.reduce((acc, s) => {
                    const disc = Number(s.discrepancy);
                    const val = isNaN(disc) ? 0 : disc;
                    return val < 0 ? acc + val : acc;
                  }, 0)))}</p>
               </GlassCard>

               <GlassCard className="p-5 border-l-4 border-l-[#b4ff00]">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">إجمالي الزيادات المسجلة</p>
                  <p className="text-2xl font-black text-[#b4ff00]" dir="ltr">{formatCurrency(shifts.reduce((acc, s) => {
                    const disc = Number(s.discrepancy);
                    const val = isNaN(disc) ? 0 : disc;
                    return val > 0 ? acc + val : acc;
                  }, 0))}</p>
               </GlassCard>
            </div>

            {/* ALL TRANSACTIONS TABLE */}
            <GlassCard className="flex flex-col mb-12">
              <div className="p-6 border-b border-white/5 bg-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                   <Table className="w-5 h-5 text-gray-400" /> السجل المالي الشامل للعمليات
                </h3>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleExportCsv}
                    disabled={transactions.length === 0}
                    className="text-[10px] bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 px-4 py-2 rounded flex items-center gap-2 font-bold uppercase transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> تصدير Excel لجميع العمليات
                  </button>
                  <span className="text-xs bg-black/50 px-3 py-1.5 rounded-full text-gray-400 font-mono tracking-widest">{transactions.length} Records</span>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-right whitespace-nowrap min-w-[1000px]">
                  <thead className="bg-black/40 text-[10px] uppercase tracking-widest text-gray-400 font-bold border-b border-white/10">
                    <tr>
                      <th className="p-4 px-6 text-right">النوع</th>
                      <th className="p-4 text-right">المبلغ</th>
                      <th className="p-4 text-right">التصنيف</th>
                      <th className="p-4 text-right">البيان</th>
                      <th className="p-4 text-right">الموظف/العضو (إن وجد)</th>
                      <th className="p-4 text-right">الوقت والتاريخ</th>
                      <th className="p-4 pr-6 text-left">رقم الشيفت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <>
                      {sortedTransactions.map((tx, idx) => {
                        const shift = shifts.find(s => s.id === tx.shiftId);
                        
                        return (
                          <tr 
                            key={tx.id}
                            className="hover:bg-white/5 transition-colors group"
                          >
                            <td className="p-4 px-6">
                              {tx.type === 'INCOME' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b4ff00]/10 border border-[#b4ff00]/20 text-[#b4ff00] text-[10px] font-bold tracking-widest">
                                  <ArrowUpRight className="w-3 h-3" /> إيراد
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-bold tracking-widest">
                                  <ArrowDownRight className="w-3 h-3" /> مصروف
                                </span>
                              )}
                            </td>
                            <td className={`p-4 font-black font-mono tracking-wider ${tx.type === 'INCOME' ? 'text-[#b4ff00]' : 'text-red-500'}`} dir="ltr">
                              {tx.type === 'INCOME' ? '+' : '-'}{tx.amount.toFixed(2)} ج.م
                            </td>
                            <td className="p-4 text-gray-300 font-bold">{tx.category}</td>
                            <td className="p-4 text-gray-400">{tx.description}</td>
                            <td className="p-4 text-gray-400">
                              {tx.staffId ? (
                                <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded-md border border-amber-500/20">موظف: {getStaffName(tx.staffId)}</span>
                              ) : tx.memberId ? (
                                <span className="text-xs bg-cyan-500/10 text-cyan-500 px-2 py-1 rounded-md border border-cyan-500/20">عضو: {members.find(m => m.id === tx.memberId)?.name || tx.memberId}</span>
                              ) : (
                                <span className="text-xs text-gray-600">--</span>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="flex flex-col gap-0.5" dir="ltr">
                                  <span className="text-[10px] font-mono text-gray-400">{new Date(tx.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                  <span className="text-[10px] font-mono text-white/50">{new Date(tx.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </td>
                            <td className="p-4 pr-6 text-left">
                               <div className="flex flex-col items-end gap-0.5">
                                 <span className="text-[10px] font-mono text-gray-500" dir="ltr">{tx.shiftId.split('-').slice(1).join('-')}</span>
                                 {shift?.staffName && <span className="text-[9px] text-gray-400">كاشير: {shift.staffName}</span>}
                               </div>
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  </tbody>
                </table>

                {transactions.length === 0 && (
                  <div className="p-12 text-center text-gray-500">
                    <History className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    <p className="font-bold text-sm">لم يتم تسجيل أي عمليات مالية بعد.</p>
                  </div>
                )}
              </div>
            </GlassCard>

          </div>
        </div>
      </div>
    </div>
  );
}
