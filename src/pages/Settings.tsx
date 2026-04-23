import React, { useState } from 'react';
import { GlassCard } from '../components/ui/GlassCard';
import { Settings as SettingsIcon, Plus, Trash2, Edit2, Check, X, Loader2, Package, Download, Upload, Database } from 'lucide-react';
import { useAppStore, SubscriptionPackage } from '../store/useAppStore';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { toast } from 'react-hot-toast';

export function Settings() {
  const packages = useAppStore(state => state.packages);
  const addPackage = useAppStore(state => state.addPackage);
  const updatePackage = useAppStore(state => state.updatePackage);
  const removePackage = useAppStore(state => state.removePackage);
  const replaceState = useAppStore(state => state.replaceState);
  const fullState = useAppStore(state => state);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleExportData = () => {
    setIsExporting(true);
    try {
      // PROMISE: We export EVERY single piece of data (Crumb-free approach)
      const exportableData = {
        members: fullState.members,
        packages: fullState.packages,
        staff: fullState.staff,
        shifts: fullState.shifts,
        currentShift: fullState.currentShift,
        transactions: fullState.transactions,
        attendanceLog: fullState.attendanceLog,
        barcodeSequence: fullState.barcodeSequence,
        barcodePrefix: fullState.barcodePrefix,
        barcodeSequenceChangeCount: fullState.barcodeSequenceChangeCount
      };
      
      const blob = new Blob([JSON.stringify(exportableData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const date = new Date();
      const timestamp = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')}_${date.getHours()}-${date.getMinutes()}`;
      link.download = `VIGOR_FULL_BACKUP_${timestamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('تم تصدير كافة البيانات (100%) بنجاح');
    } catch (error) {
      toast.error('فشل تصدير البيانات');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('تحذير: أنت على وشك مسح كل البيانات الحالية واستبدالها ببيانات الملف المختار. هل تريد المتابعة؟')) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const data = JSON.parse(content);
        
        // Comprehensive check to ensure we are importing a valid Vigor Backup
        const requiredKeys = ['members', 'staff', 'packages', 'transactions'];
        const missing = requiredKeys.filter(k => !data[k]);
        
        if (missing.length > 0) {
          throw new Error('هذا الملف غير مطابق لمعايير فيجور');
        }

        // Full state replacement
        replaceState({
          members: data.members || [],
          packages: data.packages || [],
          staff: data.staff || [],
          shifts: data.shifts || [],
          currentShift: data.currentShift || null,
          transactions: data.transactions || [],
          attendanceLog: data.attendanceLog || [],
          barcodeSequence: data.barcodeSequence || 0,
          barcodePrefix: data.barcodePrefix || 'GYM-',
          barcodeSequenceChangeCount: data.barcodeSequenceChangeCount || 0
        });

        toast.success('تمت استعادة البيانات بالكامل بنجاح');
        
        // Force reload session permissions if needed
        setTimeout(() => {
          window.location.reload();
        }, 1500);
        
      } catch (error) {
        console.error(error);
        toast.error('الملف غير صالح أو لا يتبع نظام فيجور');
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };
  
  useEscapeKey(() => setIsModalOpen(false), isModalOpen);

  // Form state
  const [name, setName] = useState('');
  const [days, setDays] = useState('');
  const [sessions, setSessions] = useState('');
  const [price, setPrice] = useState('');

  const handleOpenModal = (pkg?: SubscriptionPackage) => {
    if (pkg) {
      setEditingId(pkg.id);
      setName(pkg.name);
      setDays(pkg.days.toString());
      setSessions(pkg.sessions.toString());
      setPrice(pkg.price.toString());
    } else {
      setEditingId(null);
      setName('');
      setDays('');
      setSessions('');
      setPrice('');
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updatePackage(editingId, {
        name,
        days: parseInt(days) || 0,
        sessions: parseInt(sessions) || 0,
        price: parseFloat(price) || 0,
      });
    } else {
      addPackage({
        id: `PKG-${Date.now()}`,
        name,
        days: parseInt(days) || 0,
        sessions: parseInt(sessions) || 0,
        price: parseFloat(price) || 0,
        isActive: true
      });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <header className="h-20 border-b border-white/5 px-8 flex items-center justify-between bg-black/20 z-10 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-[#b4ff00]" /> إعدادات النظام
          </h2>
          <p className="text-xs text-gray-400 mt-1">تكوين باقات الاشتراك وإعدادات المنظومة.</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 relative z-0 space-y-6">
        
        {/* Packages Section */}
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
               <Package className="w-5 h-5 text-gray-400" /> باقات الاشتراك المتوفرة
            </h3>
            <button 
              onClick={() => handleOpenModal()}
              className="bg-[#b4ff00]/10 hover:bg-[#b4ff00]/20 border border-[#b4ff00]/30 text-[#b4ff00] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> إضافة باقة جديدة
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <>
              {packages.map((pkg) => (
                <div key={pkg.id}>
                  <GlassCard className="p-5 flex flex-col justify-between h-full border-white/5 bg-white/5 hover:bg-white/10 transition-colors relative group">
                    <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleOpenModal(pkg)} className="w-8 h-8 rounded bg-blue-500/10 text-blue-400 flex items-center justify-center hover:bg-blue-500/20 cursor-pointer">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => removePackage(pkg.id)} className="w-8 h-8 rounded bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-4">
                         <span className={`w-2 h-2 rounded-full ${pkg.isActive ? 'bg-[#b4ff00]' : 'bg-gray-600'}`}></span>
                         <h4 className="font-bold text-lg text-white">{pkg.name}</h4>
                      </div>
                      
                      <div className="space-y-2 mb-4 text-sm font-bold text-gray-300">
                        <div className="flex justify-between border-b border-white/5 pb-1">
                          <span>المدة:</span>
                          <span className="text-[#b4ff00]">{pkg.days} يوم</span>
                        </div>
                        <div className="flex justify-between border-b border-white/5 pb-1">
                          <span>حصص التمرين:</span>
                          <span className="text-[#b4ff00]">{pkg.sessions} تمرين</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500 uppercase font-bold">السعر</span>
                        <span className="text-xl font-black font-mono text-white" dir="ltr">{pkg.price.toFixed(2)} ج.م</span>
                      </div>
                    </div>
                  </GlassCard>
                </div>
              ))}
            </>
            
            {packages.length === 0 && (
              <div className="col-span-full py-12 flex flex-col items-center justify-center bg-white/5 rounded-2xl border border-white/5 border-dashed">
                <Package className="w-12 h-12 text-gray-600 mb-4" />
                <p className="text-gray-400 font-bold">لا يوجد أي باقات اشتراك مضافة حتى الآن.</p>
              </div>
            )}
          </div>
        </div>

        {/* Data Management Section */}
        <div className="max-w-5xl mx-auto pt-8 border-t border-white/5">
          <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
             <Database className="w-5 h-5 text-gray-400" /> إدارة البيانات والنسخ الاحتياطي
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GlassCard className="p-6 border-white/5 bg-white/5 hover:bg-white/10 transition-colors">
              <div className="flex flex-col items-start gap-4">
                <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                  <Download className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white mb-1">تصدير كافة البيانات</h4>
                  <p className="text-xs text-gray-500 mb-6">قم بتحميل نسخة احتياطية من جميع بيانات الأعضاء والاشتراكات والعمليات المالية في ملف واحد.</p>
                  <button 
                    onClick={handleExportData}
                    disabled={isExporting}
                    className="bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    تصدير ملف JSON
                  </button>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-6 border-white/5 bg-white/5 hover:bg-white/10 transition-colors">
              <div className="flex flex-col items-start gap-4">
                <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center">
                  <Upload className="w-6 h-6 text-orange-400" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white mb-1">استيراد البيانات</h4>
                  <p className="text-xs text-gray-500 mb-6 font-bold text-red-400/80">تنبيه: سيؤدي استيراد البيانات إلى حذف البيانات الحالية واستبدالها بالبيانات الموجودة في الملف.</p>
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={handleImportData} 
                    ref={fileInputRef}
                    className="hidden" 
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isImporting}
                    className="bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    اختيار ملف للاستيراد
                  </button>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>

      </div>

      {/* Package Modal */}
      <>
        {isModalOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md">
              <GlassCard className="relative overflow-hidden border-[#b4ff00]/30 shadow-[0_0_50px_rgba(180,255,0,0.1)] p-6">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#b4ff00] to-transparent opacity-50"></div>
                
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                     <Package className="w-5 h-5 text-[#b4ff00]" /> {editingId ? 'تعديل الباقة' : 'إضافة باقة جديدة'}
                  </h3>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="text-gray-500 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">اسم الباقة</label>
                    <input 
                      type="text" 
                      required 
                      value={name} 
                      onChange={e=>setName(e.target.value)} 
                      placeholder="مثال: باقة الأسد" 
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none" 
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">المدة (أيام)</label>
                      <input 
                        type="number" 
                        required 
                        min="1"
                        value={days} 
                        onChange={e=>setDays(e.target.value)} 
                        placeholder="30" 
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none font-mono" 
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">الحصص (تمارين)</label>
                      <input 
                        type="number" 
                        required 
                        min="1"
                        value={sessions} 
                        onChange={e=>setSessions(e.target.value)} 
                        placeholder="15" 
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:border-[#b4ff00]/50 outline-none font-mono" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">السعر (ج.م)</label>
                    <input 
                      type="number" 
                      required 
                      min="0"
                      step="0.01"
                      value={price} 
                      onChange={e=>setPrice(e.target.value)} 
                      placeholder="500.00" 
                      className="w-full bg-[#b4ff00]/5 border border-[#b4ff00]/20 rounded-xl px-4 py-3 text-[#b4ff00] text-xl focus:border-[#b4ff00]/50 outline-none font-mono tracking-widest text-left" 
                      dir="ltr"
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="w-full mt-4 bg-[#b4ff00] hover:bg-[#c9ff33] text-black font-bold py-3.5 rounded-xl uppercase tracking-widest transition-all cursor-pointer shadow-[0_0_20px_rgba(180,255,0,0.2)] flex justify-center items-center gap-2"
                  >
                    <Check className="w-5 h-5" /> حفظ الباقة
                  </button>
                </form>

              </GlassCard>
            </div>
          </div>
        )}
      </>
    </div>
  );
}
