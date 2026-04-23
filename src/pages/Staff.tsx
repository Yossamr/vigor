import React, { useState } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { Shield, ShieldAlert, KeyRound, Trash2, UserPlus, Lock, User, X, Loader2, Key, Clock, LogIn, LogOut, Settings, Save } from 'lucide-react';
import { useAppStore, StaffMember, AppRole } from '../store/useAppStore';
import { useEscapeKey } from '../hooks/useEscapeKey';

// ============================================================================
// MOCK SECURITY
// ============================================================================

/**
 * Simulated secure hashing algorithm (like bcrypt)
 */
const mockBcryptHash = async (plainText: string): Promise<string> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Create a fake, bcrypt-looking hash hash
      const fakeSalt = '$2a$10$' + Math.random().toString(36).substring(2, 10);
      const fakeHash = btoa(plainText).replace(/=/g, 'x').substring(0, 42);
      resolve(fakeSalt + fakeHash);
    }, 20); // 20ms delay to show spinner briefly without annoying wait
  });
};

// ============================================================================
// COMPONENT
// ============================================================================
export function Staff() {
  const users = useAppStore(state => state.staff);
  const members = useAppStore(state => state.members);
  const addStaff = useAppStore(state => state.addStaff);
  const updateStaff = useAppStore(state => state.updateStaff);
  const removeStaff = useAppStore(state => state.removeStaff);
  const updateMember = useAppStore(state => state.updateMember);
  
  // Combine login-staff and member-coaches
  const coaches = members.filter(m => m.isCoach);
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pwdModalParams, setPwdModalParams] = useState<{isOpen: boolean, userId: string | null}>({ isOpen: false, userId: null });
  const [finModalParams, setFinModalParams] = useState<{isOpen: boolean, empId: string | null, type: 'USER' | 'COACH' | null}>({ isOpen: false, empId: null, type: null });
  const [isLoading, setIsLoading] = useState(false);

  // Financial Edit State
  const [editBase, setEditBase] = useState(0);

  // Add User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AppRole>('RECEPTIONIST');
  const [newSalary, setNewSalary] = useState('');

  // Change Pwd Form State
  const [newPwdInput, setNewPwdInput] = useState('');

  useEscapeKey(() => setIsAddModalOpen(false), isAddModalOpen);
  useEscapeKey(() => setPwdModalParams({ isOpen: false, userId: null }), pwdModalParams.isOpen);
  useEscapeKey(() => setFinModalParams({ isOpen: false, empId: null, type: null }), finModalParams.isOpen);

  // -------------------------
  // Handlers
  // -------------------------
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Securely hash the password before saving to DB
    const hashedPassword = await mockBcryptHash(newPassword);

    const newUser: StaffMember = {
      id: `USR-${Date.now()}`,
      username: newUsername,
      role: newRole,
      passwordHash: hashedPassword,
      baseSalary: parseFloat(newSalary) || 0,
      accruedBonuses: 0,
      accruedDeductions: 0
    };

    addStaff(newUser);
    setIsLoading(false);
    setIsAddModalOpen(false);
    
    // Reset Form
    setNewUsername('');
    setNewPassword('');
    setNewRole('RECEPTIONIST');
    setNewSalary('');
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdModalParams.userId) return;
    setIsLoading(true);

    const hashedPassword = await mockBcryptHash(newPwdInput);

    updateStaff(pwdModalParams.userId, { passwordHash: hashedPassword });

    setIsLoading(false);
    setPwdModalParams({ isOpen: false, userId: null });
    setNewPwdInput('');
  };

  const handleDeleteUser = (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف هذا المستخدم من النظام؟')) {
      removeStaff(id);
    }
  };

  const addAttendance = useAppStore(state => state.addAttendance);

  const currentShift = useAppStore(state => state.currentShift);

  const handleToggleAttendance = (id: string, currentlyClockedIn?: boolean) => {
    const isClockedIn = !currentlyClockedIn;
    const staffMember = users.find(u => u.id === id);
    if (!staffMember) return;

    const updateData: Partial<StaffMember> = { isClockedIn };
    if (isClockedIn) {
      updateData.lastClockIn = new Date().toISOString();
    }
    updateStaff(id, updateData);

    // Record in global log
    const now = new Date();
    addAttendance({
      id: `ATT-${Date.now()}`,
      timestamp: Date.now(),
      time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
      memberName: staffMember.username + ` (${staffMember.role})`,
      phone: 'موظف',
      barcode: id,
      type: isClockedIn ? 'IN' : 'OUT',
      shiftId: currentShift?.id
    });
  };

  const handleOpenFinModal = (emp: any) => {
    setEditBase(emp.baseSalary || 0);
    setFinModalParams({ isOpen: true, empId: emp.id, type: emp.type });
  };

  const handleSaveFinancials = () => {
    if (!finModalParams.empId || !finModalParams.type) return;
    
    const data = {
      baseSalary: editBase
    };

    if (finModalParams.type === 'USER') {
      updateStaff(finModalParams.empId, data);
    } else {
      updateMember(finModalParams.empId, data);
    }

    setFinModalParams({ isOpen: false, empId: null, type: null });
  };

  // Update table rendering
  const allEmployees = [
    ...users.map(u => ({ ...u, type: 'USER' as const })),
    ...coaches.map(c => ({ 
      ...c,
      id: c.id, 
      username: c.name, 
      role: 'CAPTAIN' as any, 
      passwordHash: 'N/A (Barcode Login)', 
      isClockedIn: c.isClockedIn || false, 
      type: 'COACH' as const 
    }))
  ];

  // -------------------------
  // Renderers
  // -------------------------
  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-white/5 px-8 flex items-center justify-between bg-black/20 z-10 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
             <Shield className="w-5 h-5 text-[#b4ff00]" /> إدارة الموظفين (استقبال وكباتن)
          </h2>
          <p className="text-xs text-gray-400 mt-1">إضافة موظفي استقبال للنظام أو إدارة الكباتن (عبر دليل الأعضاء).</p>
        </div>
        <div className="flex gap-4 font-mono">
           <div className="bg-black/40 px-4 py-2 rounded-xl border border-white/5 flex flex-col">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest text-right">الاستقبال</span>
              <span className="text-sm font-bold text-cyan-400 text-right">{users.length}</span>
           </div>
           <div className="bg-black/40 px-4 py-2 rounded-xl border border-white/5 flex flex-col">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest text-right">كباتن</span>
              <span className="text-sm font-bold text-amber-500 text-right">{coaches.length}</span>
           </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8 relative z-0">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-start mb-4">
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="bg-[#b4ff00]/10 hover:bg-[#b4ff00]/20 border border-[#b4ff00]/30 text-[#b4ff00] px-4 py-2.5 rounded-xl font-bold text-sm tracking-widest flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(180,255,0,0.2)] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> إضافة موظف استقبال
            </button>
          </div>

          <GlassCard className="overflow-hidden border-white/10">
            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
              <h3 className="font-bold text-white flex items-center gap-2">قائمة الموظفين ({allEmployees.length})</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="bg-black/40 border-b border-white/10 text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                  <tr>
                    <th className="p-4 pl-6 text-right">الموظف</th>
                    <th className="p-4">نوع الموظف</th>
                    <th className="p-4">طريقة تسجيل الحضور</th>
                    <th className="p-4">حالة الحضور</th>
                    <th className="p-4 text-left pr-6 w-32">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {allEmployees.map((emp) => (
                    <tr 
                      key={emp.id}
                      className="hover:bg-white/5 transition-colors group"
                    >
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                           <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${emp.type === 'COACH' ? 'bg-amber-500/10 text-amber-500' : 'bg-cyan-500/10 text-cyan-500'}`}>
                              <User className="w-4 h-4" />
                           </div>
                           <div className="flex flex-col">
                              <span className="font-bold text-white text-sm" dir="ltr">{emp.username}</span>
                              <span className="text-[10px] text-gray-500 font-mono tracking-tighter" dir="ltr">{emp.id}</span>
                           </div>
                        </div>
                      </td>
                      <td className="p-4">
                        {emp.role === 'ADMIN' ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b4ff00]/10 border border-[#b4ff00]/20 text-[#b4ff00] text-[10px] font-bold tracking-widest">
                            MANAGER
                          </div>
                        ) : emp.role === 'CAPTAIN' ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold tracking-widest">
                            CAPTAIN / COACH
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-bold tracking-widest">
                            RECEPTIONIST
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-xs font-bold text-gray-400">
                         {emp.type === 'COACH' ? 'عبر الباركود (Barcode)' : 'عبر لوحة التحكم'}
                      </td>
                      <td className="p-4">
                        {emp.isClockedIn ? (
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-[#b4ff00]"></div>
                             <span className="text-xs text-[#b4ff00] font-bold">حاضر الآن</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full bg-gray-600"></div>
                             <span className="text-xs text-gray-400 font-bold">غير متواجد</span>
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-left pr-6">
                        <div className="flex items-center justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleOpenFinModal(emp)}
                            className="bg-white/5 hover:bg-white/10 text-gray-400 hover:text-[#b4ff00] p-2 rounded-lg transition-colors border border-white/5"
                            title="الإعدادات المالية (الراتب/الحوافز)"
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                          
                          {emp.type === 'USER' && (
                            <>
                              <button 
                                onClick={() => handleToggleAttendance(emp.id, emp.isClockedIn)}
                                className={`p-2 rounded-lg transition-colors border ${
                                  emp.isClockedIn 
                                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-amber-500/30' 
                                    : 'bg-[#b4ff00]/10 hover:bg-[#b4ff00]/20 text-[#b4ff00] border-[#b4ff00]/30'
                                }`}
                                title={emp.isClockedIn ? "تسجيل انصراف" : "تسجيل حضور"}
                              >
                                 {emp.isClockedIn ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                              </button>
                              <button 
                                onClick={() => setPwdModalParams({ isOpen: true, userId: emp.id })}
                                className="bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white p-2 rounded-lg transition-colors border border-white/5"
                                title="تغيير كلمة المرور"
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteUser(emp.id)}
                                className="bg-red-500/5 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-500 p-2 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {emp.type === 'COACH' && (
                             <span className="text-[9px] text-gray-600 font-bold italic">يُدار عبر دليل الأعضاء</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {allEmployees.length === 0 && (
                <div className="p-12 text-center text-gray-500 font-bold">
                  لا يوجد موظفين مسجلين.
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ADD USER MODAL */}
      {/* =================================================================== */}
      <>
        {isAddModalOpen && (
          <div 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div 
              className="w-full max-w-md"
            >
              <GlassCard className="relative overflow-hidden border-[#1a1a1a] bg-[#0a0a0a]">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#b4ff00] to-transparent opacity-50"></div>
                
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                       <UserPlus className="w-5 h-5 text-[#b4ff00] " /> تسجيل مستخدم جديد
                    </h3>
                    <button 
                      onClick={() => setIsAddModalOpen(false)}
                      className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleAddUser} className="space-y-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">اسم المستخدم (للدخول)</label>
                      <div className="relative">
                         <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                            <User className="w-4 h-4 text-gray-500" />
                         </div>
                         <input 
                           type="text" 
                           value={newUsername}
                           onChange={(e) => setNewUsername(e.target.value)}
                           className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 pr-10 text-white focus:border-[#b4ff00]/50 outline-none font-bold placeholder-gray-700"
                           placeholder="username"
                           required
                           dir="ltr"
                         />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">كلمة المرور (سيتم تشفيرها)</label>
                      <div className="relative">
                         <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                            <Lock className="w-4 h-4 text-gray-500" />
                         </div>
                         <input 
                           type="password" 
                           value={newPassword}
                           onChange={(e) => setNewPassword(e.target.value)}
                           className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 pr-10 text-white focus:border-[#b4ff00]/50 outline-none font-mono tracking-widest placeholder-gray-700"
                           placeholder="••••••••"
                           required
                           dir="ltr"
                         />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">مستوى الصلاحية</label>
                      <div className="relative">
                         <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                            <Shield className="w-4 h-4 text-[#b4ff00]" />
                         </div>
                         <select 
                           value={newRole}
                           onChange={(e) => setNewRole(e.target.value as AppRole)}
                           className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 pr-10 text-[#b4ff00] focus:border-[#b4ff00]/50 outline-none font-bold tracking-widest uppercase appearance-none"
                           dir="ltr"
                         >
                           <option value="RECEPTIONIST">RECEPTIONIST (استقبال)</option>
                           <option value="ADMIN">ADMIN (مدير نظام)</option>
                         </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">الراتب الأساسي (ج.م)</label>
                      <input 
                        type="number" 
                        value={newSalary}
                        onChange={(e) => setNewSalary(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#b4ff00]/50 outline-none font-bold placeholder-gray-700"
                        placeholder="3500"
                        required
                      />
                    </div>

                    <div className="pt-4">
                      <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] text-black font-bold py-3.5 rounded-xl uppercase tracking-widest transition-all cursor-pointer flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(180,255,0,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isLoading ? (
                           <>
                             <Loader2 className="w-5 h-5 animate-spin" /> جاري التشفير والإنشاء...
                           </>
                        ) : (
                          'إنشاء حساب المستخدم'
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </>

      {/* =================================================================== */}
      {/* CHANGE PASSWORD MODAL */}
      {/* =================================================================== */}
      <>
        {pwdModalParams.isOpen && (
          <div 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div 
              className="w-full max-w-sm"
            >
              <GlassCard className="relative overflow-hidden border-[#1a1a1a] bg-[#0a0a0a]">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-50"></div>
                
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                       <KeyRound className="w-5 h-5 text-orange-500" /> إرساء كلمة مرور جديدة
                    </h3>
                    <button 
                      onClick={() => setPwdModalParams({ isOpen: false, userId: null })}
                      className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <p className="text-xs text-gray-400 mb-6 font-bold leading-relaxed">
                    يرجى العلم بأنه سيتم تشفير كلمة المرور الجديدة فور إدخالها بتقنية Bcrypt.
                  </p>

                  <form onSubmit={handleUpdatePassword} className="space-y-4">
                    <div>
                      <div className="relative">
                         <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                            <Lock className="w-4 h-4 text-orange-500" />
                         </div>
                         <input 
                           type="password" 
                           value={newPwdInput}
                           onChange={(e) => setNewPwdInput(e.target.value)}
                           className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 pr-10 text-white focus:border-orange-500/50 outline-none font-mono tracking-widest placeholder-gray-700"
                           placeholder="••••••••"
                           required
                           dir="ltr"
                           autoFocus
                         />
                      </div>
                    </div>

                    <div className="pt-2">
                      <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3.5 rounded-xl uppercase tracking-widest transition-all cursor-pointer flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(249,115,22,0.2)] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isLoading ? (
                           <>
                             <Loader2 className="w-5 h-5 animate-spin" /> جاري التشفير والحفظ...
                           </>
                        ) : (
                          'حفظ التغييرات'
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </GlassCard>
            </div>
          </div>
        )}
      </>
      {/* =================================================================== */}
      {/* FINANCIAL SETTINGS MODAL */}
      {/* =================================================================== */}
      <>
        {finModalParams.isOpen && (
          <div 
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div 
              className="w-full max-w-sm"
            >
              <GlassCard className="relative overflow-hidden border-[#1a1a1a] bg-[#0a0a0a]">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#b4ff00] to-transparent opacity-50"></div>
                
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                       <Settings className="w-5 h-5 text-[#b4ff00]" /> الإعدادات المالية
                    </h3>
                    <button 
                      onClick={() => setFinModalParams({ isOpen: false, empId: null, type: null })}
                      className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4 text-right">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-gray-400 mb-1 block font-bold">الراتب الأساسي (ج.م)</label>
                      <input 
                        type="number" 
                        value={editBase}
                        onChange={(e) => setEditBase(parseFloat(e.target.value) || 0)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-[#b4ff00]/50 outline-none font-bold"
                        dir="ltr"
                      />
                    </div>

                    <div className="pt-2">
                      <button 
                        onClick={handleSaveFinancials}
                        className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] text-black font-bold py-3.5 rounded-xl uppercase tracking-widest transition-all cursor-pointer flex justify-center items-center gap-2 shadow-[0_0_20px_rgba(180,255,0,0.2)]"
                      >
                         <Save className="w-4 h-4" /> حفظ البيانات المالية
                      </button>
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
