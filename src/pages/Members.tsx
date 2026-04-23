import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard } from '../components/ui/GlassCard';
import { Search, Plus, Filter, MoreVertical, Edit2, Trash2, ShieldCheck, UserPlus, X, Award } from 'lucide-react';
import { useAppStore, Member } from '../store/useAppStore';
import { useAuth } from '../context/AuthContext';
import { useEscapeKey } from '../hooks/useEscapeKey';

export function Members() {
  const { user } = useAuth();
  const barcodePrefix = useAppStore(state => state.barcodePrefix) || 'GYM-';
  const members = useAppStore(state => state.members);
  const addMember = useAppStore(state => state.addMember);
  const updateMember = useAppStore(state => state.updateMember);
  const removeMember = useAppStore(state => state.removeMember);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<Member['status'] | 'الكل' | 'كباتن'>('الكل');
  
  // Modal states
  const [isAdding, setIsAdding] = useState(false);
  
  // New member form
  const [newName, setNewName] = useState('');
  const [newId, setNewId] = useState('');
  const [newDays, setNewDays] = useState('30');
  const [newSessions, setNewSessions] = useState('12');
  const [newPhone, setNewPhone] = useState('');
  const [isCoach, setIsCoach] = useState(false);
  const [newSalary, setNewSalary] = useState('');
  const [newPayment, setNewPayment] = useState('0');

  // Edit member form
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDays, setEditDays] = useState('');
  const [editSessions, setEditSessions] = useState('');
  const [editSalary, setEditSalary] = useState('');

  useEscapeKey(() => setIsAdding(false), isAdding);
  useEscapeKey(() => setEditingMember(null), !!editingMember);

  const handleEditClick = (m: Member) => {
    setEditingMember(m);
    setEditName(m.name);
    setEditPhone(m.phone);
    setEditSalary(m.baseSalary?.toString() || '');
    // For days/sessions, we just let them enter new values to extend/reset
    setEditDays(''); 
    setEditSessions('');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    const updates: Partial<Member> = {
      name: editName,
      phone: editPhone
    };

    if (editingMember.isCoach) {
      updates.baseSalary = parseFloat(editSalary) || 0;
    } else {
      // If they provide days or sessions, we update the plan/expiry/sessions
      if (editDays) {
        const expiryDate = new Date(); // Re-center expiry from today if extending? 
        // Or extend from existing? Usually users like extension from today for manual fixes.
        const days = parseInt(editDays) || 30;
        expiryDate.setDate(expiryDate.getDate() + days);
        updates.expiry = expiryDate.toISOString().split('T')[0];
      }
      if (editSessions) {
        updates.totalSessions = parseInt(editSessions) || 0;
        updates.usedSessions = 0; // Reset sessions when updating count manually usually
      }
      
      // Update plan display if anything changed
      if (editDays || editSessions) {
         const days = editDays || '30';
         const sess = editSessions || editingMember.totalSessions;
         updates.plan = `${days} يوم / ${sess} تمرينة`;
      }
    }

    updateMember(editingMember.id, updates);
    setEditingMember(null);
  };

  const handleDelete = (id: string) => {
    removeMember(id);
  };

  const handleToggleCoach = (id: string, current: boolean) => {
    updateMember(id, { 
      isCoach: !current,
      isClockedIn: !current ? false : undefined,
      baseSalary: !current ? 3000 : undefined,
      accruedBonuses: !current ? 0 : undefined,
      accruedDeductions: !current ? 0 : undefined
    });
  };

  const currentShift = useAppStore(state => state.currentShift);
  const addTransaction = useAppStore(state => state.addTransaction);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;
    
    // Check if ID already exists
    const prefixString = barcodePrefix || 'GYM-';
    const numPart = newId.trim() || `${Math.floor(100 + Math.random() * 900)}`;
    const finalId = `${prefixString}${numPart.toUpperCase()}`;
    const existing = members.find(m => m.id === finalId);
    if (existing) {
      alert('هذا الكود مستخدم بالفعل لعضو آخر. يرجى اختيار كود مختلف.');
      return;
    }

    const paymentAmount = parseFloat(newPayment) || 0;
    
    // Require open shift if payment is being made
    if (paymentAmount > 0 && !currentShift) {
      alert('يجب فتح شفت الكاشير أولاً لتسجيل هذا المبلغ في الخزينة.');
      return;
    }

    // Create expiration date based on days
    const expiryDate = new Date();
    const days = parseInt(newDays) || 30;
    expiryDate.setDate(expiryDate.getDate() + days);

    const totalSessions = parseInt(newSessions) || 12;

    const newMember: Member = {
      id: finalId,
      name: newName,
      phone: newPhone || '01000000000',
      plan: isCoach ? 'كابتن / مدرب' : `${days} يوم / ${totalSessions} تمرينة`,
      status: 'نشط',
      expiry: expiryDate.toISOString().split('T')[0],
      totalSessions: isCoach ? 0 : totalSessions,
      usedSessions: 0,
      lastVisit: 'لم يزر قط',
      isCoach: isCoach,
      isClockedIn: isCoach ? false : undefined,
      baseSalary: isCoach ? (parseFloat(newSalary) || 0) : undefined,
      accruedBonuses: isCoach ? 0 : undefined,
      accruedDeductions: isCoach ? 0 : undefined
    };

    addMember(newMember);

    // Record the payment as a transaction if provided
    if (paymentAmount > 0 && currentShift) {
      addTransaction({
        id: `TX-${Date.now()}`,
        shiftId: currentShift.id,
        type: 'INCOME',
        amount: paymentAmount,
        description: `اشتراك عضو جديد: ${newName}`,
        category: 'SUBSCRIPTION',
        memberId: finalId,
        subscriptionDetails: {
           days: days,
           sessions: totalSessions
        },
        createdAt: new Date()
      });
    }

    setIsAdding(false);
    setNewName('');
    setNewId('');
    setNewDays('30');
    setNewSessions('12');
    setNewPhone('');
    setIsCoach(false);
    setNewSalary('');
    setNewPayment('0');
  };

  const filteredMembers = members.filter(m => {
    const matchesSearch = m.name.includes(searchTerm) || m.id.includes(searchTerm) || (m.email && m.email.includes(searchTerm)) || m.phone.includes(searchTerm);
    let matchesFilter = filterStatus === 'الكل' || m.status === filterStatus;
    if (filterStatus === 'كباتن') {
      matchesFilter = !!m.isCoach;
    }
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-white/5 px-8 flex items-center justify-between bg-[#0a0a0a] sticky top-0 z-10 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white">دليل الأعضاء</h2>
          <p className="text-xs text-gray-400">إدارة الرياضيين والمدربين والاشتراكات الحالية</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-[#b4ff00] hover:bg-[#c6ff1a] text-black px-4 py-2 rounded-lg font-bold transition-all active:scale-95 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>إضافة عضو / كابتن</span>
        </button>
      </header>

      {/* Add Member Modal overlay */}
      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-md"
            >
              <GlassCard className="p-8 border-[#1a1a1a] bg-[#0a0a0a] relative">
                <button onClick={() => setIsAdding(false)} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors bg-white/5 p-2 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-xl font-bold text-white mb-6">إضافة عضو جديد</h3>
                
                <form onSubmit={handleAddSubmit} className="space-y-4">
                  {user?.role === 'ADMIN' && (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">نوع العضوية</label>
                      <div className="flex gap-4">
                        <button 
                          type="button" 
                          onClick={() => setIsCoach(false)}
                          className={`flex-1 py-2.5 rounded-xl border font-bold text-xs transition-all ${!isCoach ? 'bg-[#b4ff00]/10 border-[#b4ff00] text-[#b4ff00]' : 'bg-white/5 border-white/10 text-gray-400'}`}
                        >
                          عضو رياضي
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setIsCoach(true)}
                          className={`flex-1 py-2.5 rounded-xl border font-bold text-xs transition-all ${isCoach ? 'bg-amber-500/10 border-amber-500 text-amber-500' : 'bg-white/5 border-white/10 text-gray-400'}`}
                        >
                          كابتن / مدرب
                        </button>
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">اسم {isCoach ? 'الكابتن' : 'العضو'}</label>
                    <input type="text" value={newName} onChange={e => setNewName(e.target.value)} required className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder={isCoach ? 'كابتن محمود' : 'أحمد حسن'} />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">كود الكارت / الباركود</label>
                    <div className="flex bg-black/50 border border-white/10 rounded-xl overflow-hidden focus-within:border-[#b4ff00]/50 transition-colors">
                      <div className="bg-white/5 px-4 py-3 text-gray-400 font-mono font-bold border-l border-white/5 flex items-center justify-center shrink-0">
                        {barcodePrefix}
                      </div>
                      <input 
                        type="text" 
                        value={newId} 
                        onChange={e => setNewId(e.target.value)} 
                        className="w-full bg-transparent px-4 py-3 text-[#b4ff00] focus:outline-none font-mono tracking-widest" 
                        placeholder="مثال: 100200" 
                        dir="ltr" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">رقم الهاتف</label>
                    <input type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50 text-left" dir="ltr" placeholder="01012345678" />
                  </div>
                  {!isCoach ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">عدد الأيام</label>
                        <input type="number" value={newDays} onChange={e => setNewDays(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder="30" />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">عدد التمرينات</label>
                        <input type="number" value={newSessions} onChange={e => setNewSessions(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder="12" />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">الراتب الأساسي (ج.م)</label>
                      <input type="number" value={newSalary} onChange={e => setNewSalary(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder="5000" required />
                    </div>
                  )}
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold focus:border-[#b4ff00]">المبلغ المدفوع (ج.م)</label>
                    <input type="number" value={newPayment} onChange={e => setNewPayment(e.target.value)} className="w-full bg-[#b4ff00]/5 border border-[#b4ff00]/20 rounded-xl px-4 py-3 text-[#b4ff00] text-lg font-bold focus:outline-none focus:border-[#b4ff00]/50" placeholder="0.00" />
                  </div>
                  <button type="submit" className={`w-full mt-4 font-bold py-3 text-sm rounded-xl uppercase tracking-widest transition-all shadow-lg ${isCoach ? 'bg-amber-500 text-black hover:bg-amber-600' : 'bg-[#b4ff00] text-black hover:bg-[#c9ff33]'}`}>
                    حفظ وإضافة {isCoach ? 'كابتن' : 'عضو'}
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Member Modal */}
      <AnimatePresence>
        {editingMember && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-md"
            >
              <GlassCard className="p-8 border-[#1a1a1a] bg-[#0a0a0a] relative">
                <button onClick={() => setEditingMember(null)} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors bg-white/5 p-2 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-xl font-bold text-white mb-6">تعديل بيانات {editingMember.name}</h3>
                
                <form onSubmit={handleEditSubmit} className="space-y-4 text-right">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold">اسم {editingMember.isCoach ? 'الكابتن' : 'العضو'}</label>
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)} required className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50 text-right" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold">رقم الهاتف</label>
                    <input type="tel" value={editPhone} onChange={e => setEditPhone(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50 text-left" dir="ltr" />
                  </div>
                  
                  {!editingMember.isCoach ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold">تحديث عدد الأيام</label>
                        <input type="number" value={editDays} onChange={e => setEditDays(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder="اتركه فارغاً للعادي" />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold">تحديث عدد التمارين</label>
                        <input type="number" value={editSessions} onChange={e => setEditSessions(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" placeholder="اتركه فارغاً للعادي" />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mr-1 block mb-2 font-bold">الراتب الأساسي الجديد</label>
                      <input type="number" value={editSalary} onChange={e => setEditSalary(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#b4ff00]/50" />
                    </div>
                  )}

                  <button type="submit" className="w-full mt-4 bg-[#b4ff00] text-black font-bold py-3 text-sm rounded-xl uppercase tracking-widest hover:bg-[#c9ff33] transition-all shadow-lg active:scale-95">
                    حفظ التغييرات
                  </button>
                </form>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-8 space-y-6 overflow-y-auto">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input 
              type="text" 
              placeholder="ابحث بالاسم أو الرقم أو البريد..."
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pr-10 pl-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#b4ff00]/30 focus:border-[#b4ff00]/50 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="flex-1 md:flex-none appearance-none bg-white/5 border border-white/10 text-gray-300 px-8 py-2.5 rounded-xl hover:bg-white/10 transition-all text-sm font-bold focus:outline-none focus:border-[#b4ff00]/50 cursor-pointer"
            >
              <option value="الكل" className="bg-neutral-900">حسب الحالة (الكل)</option>
              <option value="كباتن" className="bg-neutral-900">الكباتن فقط</option>
              <option value="نشط" className="bg-neutral-900">نشط فقط</option>
              <option value="معلق" className="bg-neutral-900">معلق فقط</option>
              <option value="منتهي" className="bg-neutral-900">منتهي فقط</option>
            </select>
          </div>
        </div>

        <GlassCard className="overflow-hidden p-0 border-white/5 bg-white/2">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-white/5 text-[11px] uppercase tracking-wider text-gray-400 font-bold border-b border-white/5">
                  <th className="px-6 py-4">المعرف (ID)</th>
                  <th className="px-6 py-4">الاسم بالكامل</th>
                  <th className="px-6 py-4">الخطة</th>
                  <th className="px-6 py-4 text-center">الرصيد المتبقي</th>
                  <th className="px-6 py-4 text-center">الحالة</th>
                  <th className="px-6 py-4">آخر زيارة</th>
                  <th className="px-6 py-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                  {filteredMembers.map((member, idx) => {
                    const expiryTime = new Date(member.expiry).getTime();
                    const now = new Date().getTime();
                    const daysRemaining = Math.max(0, Math.ceil((expiryTime - now) / (1000 * 60 * 60 * 24)));
                    const sessionsRemaining = member.totalSessions - member.usedSessions;

                    return (
                      <motion.tr 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        key={member.id}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4 text-sm font-mono text-gray-500" dir="ltr">{member.id}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white group-hover:text-[#b4ff00] transition-colors">{member.name}</span>
                              {member.isCoach && (
                                 <span className="bg-amber-500/10 text-amber-500 text-[9px] font-black uppercase px-2 py-0.5 rounded border border-amber-500/20 tracking-widest">COACH</span>
                              )}
                            </div>
                            <span className="text-[11px] text-gray-500 font-sans" dir="ltr">{member.phone}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {member.isCoach ? <Award className="w-3.5 h-3.5 text-amber-500" /> : <ShieldCheck className="w-3.5 h-3.5 text-[#b4ff00]/60" />}
                            <span className="text-xs text-gray-300 font-bold">{member.plan}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                           {member.isCoach ? (
                             <div className="flex flex-col items-center justify-center opacity-50">
                               <div className="text-[10px] text-amber-500 font-bold tracking-widest uppercase">دخول حر المدى</div>
                             </div>
                           ) : (
                             <div className="flex items-center justify-center gap-2">
                               <div className="flex flex-col items-center p-1.5 rounded-lg border border-cyan-500/10 bg-cyan-500/5 min-w-[60px]">
                                 <span className="text-cyan-400 font-mono font-bold">{daysRemaining}</span>
                                 <span className="text-[9px] text-cyan-500/70 font-bold uppercase tracking-widest">يوم</span>
                               </div>
                               <div className="flex flex-col items-center p-1.5 rounded-lg border border-[#b4ff00]/10 bg-[#b4ff00]/5 min-w-[60px]">
                                 <span className="text-[#b4ff00] font-mono font-bold">{sessionsRemaining}</span>
                                 <span className="text-[9px] text-[#b4ff00]/70 font-bold uppercase tracking-widest">تمرين</span>
                               </div>
                             </div>
                           )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-tight shadow-sm ${
                            member.status === 'نشط' ? 'bg-[#b4ff00]/10 text-[#b4ff00]' :
                            member.status === 'منتهي' ? 'bg-red-500/10 text-red-400' :
                            'bg-amber-500/10 text-amber-400'
                          }`}>
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[11px] font-bold text-gray-400">{member.lastVisit}</td>
                        <td className="px-6 py-4 text-left">
                        <div className="flex items-center justify-end gap-2 opacity-50 xl:opacity-0 xl:group-hover:opacity-100 transition-opacity">
                          {user?.role === 'ADMIN' && (
                            <button 
                              onClick={() => handleToggleCoach(member.id, !!member.isCoach)}
                              className={`p-2 rounded-lg transition-all cursor-pointer ${member.isCoach ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-gray-500 hover:bg-amber-500/10 hover:text-amber-500'}`}
                              title={member.isCoach ? "إلغاء صفة كابتن" : "تعيين ككابتن"}
                            >
                               <Award className="w-4 h-4" />
                            </button>
                          )}
                          {user?.role === 'ADMIN' && (
                            <button 
                              onClick={() => handleEditClick(member)}
                              className="p-2 hover:bg-[#b4ff00]/20 hover:text-[#b4ff00] rounded-lg transition-all text-gray-500 cursor-pointer"
                              title="تعديل بيانات العضو"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {user?.role === 'ADMIN' && (
                            <button onClick={() => handleDelete(member.id)} className="p-2 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-all text-gray-500 cursor-pointer" title="حذف العضو">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
                  {filteredMembers.length === 0 && (
                    <tr>
                       <td colSpan={7} className="px-6 py-12 text-center text-gray-500 font-bold">لا يوجد أعضاء يطابقون بحثك.</td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
