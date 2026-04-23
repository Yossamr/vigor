import React from 'react';
import { motion } from 'motion/react';
import { GlassCard } from '../components/ui/GlassCard';
import { Users, DollarSign, TrendingUp, Activity, RotateCw } from 'lucide-react';
import { QRCodeGenerator } from '../components/QRCodeGenerator';
import { useDashboard } from '../hooks/useDashboard';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export function Dashboard() {
  const { stats, isLoading } = useDashboard();

  // Helper to format currency/numbers
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto">
      <header className="h-24 border-b border-white/5 px-8 flex items-center justify-between bg-[#080808] sticky top-0 z-10">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-2xl font-black text-white tracking-tight">مركز التحليلات</h2>
            <div className="px-2 py-0.5 bg-[#121200] border border-[#232300] rounded text-[10px] font-bold text-[#b4ff00] uppercase tracking-widest">مباشر</div>
          </div>
          <p className="text-xs text-gray-400 font-medium tracking-wide">مؤشرات الأداء لفرع فيجور الرئيسي</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-start text-right">
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-tighter">الوردية الحالية</span>
            <span className="text-xs font-bold text-white uppercase tracking-widest">الفريق الصباحي</span>
          </div>
          <div className="h-10 w-px bg-[#1a1a1a] mx-2"></div>
          <div className="flex items-center gap-2 bg-[#121200] border border-[#232300] px-4 py-2 rounded-xl">
            <div className="w-2 h-2 rounded-full bg-[#b4ff00]"></div>
            <span className="text-[11px] font-black text-[#b4ff00] uppercase tracking-widest">النظام متصل</span>
          </div>
        </div>
      </header>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="p-8 space-y-8"
      >
        {/* Advanced Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Active Members */}
          <motion.div variants={itemVariants}>
            <GlassCard hoverScale className="flex flex-col gap-5 border-[#1a1a1a] bg-[#0a0a0a]">
              <div className="flex justify-between items-center z-10">
                <div className="p-3 bg-[#151515] rounded-2xl border border-[#222]">
                  <Users className="w-6 h-6 text-gray-300" />
                </div>
                <div className="flex flex-col items-start text-right">
                  {isLoading ? (
                    <div className="h-6 w-16 bg-[#1a1a1a] rounded-lg mt-1"></div>
                  ) : (
                    <>
                      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-[11px] text-[#b4ff00] font-black bg-[#121200] px-2 py-1 rounded-lg border border-[#232300]">%{(stats?.activeMembersChange || 0).toFixed(1)}+</motion.span>
                      <span className="text-[9px] text-gray-500 uppercase font-bold mt-1">مقارنة بالشهر الماضي</span>
                    </>
                  )}
                </div>
              </div>
              <div className="z-10 text-right">
                {isLoading ? (
                  <div className="h-10 w-32 bg-[#1a1a1a] rounded-lg mt-1 ml-auto"></div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-4xl font-black text-white mb-1 tracing-tighter leading-none">{formatNumber(stats?.activeMembers || 0)}</motion.div>
                )}
                <div className="text-[11px] text-gray-500 uppercase tracking-widest font-black mt-2">رياضي نشط</div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Daily Revenue vs Monthly Revenue */}
          <motion.div variants={itemVariants}>
            <GlassCard hoverScale className="flex flex-col gap-5 border-[#1a1a1a] bg-[#0a0a0a]">
              <div className="flex justify-between items-center z-10">
                <div className="p-3 bg-[#151515] rounded-2xl border border-[#222]">
                  <DollarSign className="w-6 h-6 text-gray-300" />
                </div>
                <div className="flex flex-col items-start text-right">
                  {isLoading ? (
                    <div className="h-6 w-16 bg-[#1a1a1a] rounded-lg mt-1"></div>
                  ) : (
                    <>
                      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-[11px] text-[#b4ff00] font-black bg-[#121200] px-2 py-1 rounded-lg border border-[#232300]">{formatNumber(stats?.dailyRevenue || 0)} ج.م</motion.span>
                      <span className="text-[9px] text-gray-500 uppercase font-bold mt-1">دخل اليوم</span>
                    </>
                  )}
                </div>
              </div>
              <div className="z-10 text-right">
                {isLoading ? (
                  <div className="h-10 w-40 bg-[#1a1a1a] rounded-lg mt-1 ml-auto"></div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-4xl font-black text-white mb-1 tracing-tighter leading-none text-right" dir="ltr">{formatNumber(stats?.monthlyRevenue || 0)}</motion.div>
                )}
                <div className="text-[11px] text-gray-500 uppercase tracking-widest font-black mt-2">إيرادات الشهر الحالي</div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Live Trainees */}
          <motion.div variants={itemVariants}>
            <GlassCard hoverScale className="flex flex-col gap-5 border-[#1a1a1a] bg-[#0a0a0a]">
              <div className="flex justify-between items-center z-10">
                <div className="p-3 bg-[#151515] rounded-2xl border border-[#222]">
                  <Activity className="w-6 h-6 text-gray-300" />
                </div>
                <div className="px-3 py-1 bg-[#151515] border border-[#222] rounded-full flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#b4ff00] animate-pulse"></div>
                  <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">بالوقت الفعلي</span>
                </div>
              </div>
              <div className="z-10 text-right">
                {isLoading ? (
                  <div className="h-10 w-24 bg-[#1a1a1a] rounded-lg mt-1 ml-auto"></div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-4xl font-black text-white mb-1 tracing-tighter leading-none">{stats?.liveTrainees}</motion.div>
                )}
                <div className="text-[11px] text-gray-500 uppercase tracking-widest font-black mt-2">يتدربون حاليا</div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Upcoming Renewals */}
          <motion.div variants={itemVariants}>
            <GlassCard hoverScale className="flex flex-col gap-5 border-[#1a1a1a] bg-[#0a0a0a]">
              <div className="flex justify-between items-center z-10">
                <div className="p-3 bg-[#121200] rounded-2xl border border-[#232300]">
                  <TrendingUp className="w-6 h-6 text-[#b4ff00]" />
                </div>
                <div className="flex flex-col items-start text-right">
                  <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-[11px] text-[#b4ff00] font-black bg-[#121200] px-2 py-1 rounded-lg border border-[#232300]">تنبيه حرج</motion.span>
                  <span className="text-[8px] text-gray-500 uppercase font-bold mt-0.5">خلال 7 أيام</span>
                </div>
              </div>
              <div className="z-10 text-right">
                {isLoading ? (
                  <div className="h-10 w-24 bg-[#1a1a1a] rounded-lg mt-1 ml-auto"></div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-4xl font-black text-white mb-1 tracing-tighter leading-none">{stats?.upcomingRenewalsCount}</motion.div>
                )}
                <div className="text-[11px] text-[#b4ff00] uppercase tracking-widest font-black mt-2">اشتراكات تنتهي قريباً</div>
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* Action Widgets Area */}
        <motion.div 
          variants={itemVariants}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="lg:col-span-2 min-h-[400px]">
            <QRCodeGenerator />
          </div>

          <GlassCard className="min-h-[400px] flex flex-col relative overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 bg-[#0a0a0a] z-20 flex items-center justify-center">
                <RotateCw className="w-8 h-8 text-[#b4ff00] animate-spin" />
              </div>
            )}
            <h3 className="text-sm font-bold text-white mb-6">اشتراكات تقترب من الانتهاء</h3>
            <div className="flex-1 border-t border-white/5 mt-2 pt-4 space-y-4">
              {stats?.expiringMembers.map((member, idx) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={member.id} 
                  className="flex justify-between items-center border-b border-white/5 pb-3 group"
                >
                  <div>
                    <p className="text-sm font-medium text-white group-hover:text-[#b4ff00] transition-colors cursor-pointer">{member.name}</p>
                    <p className="text-[10px] font-mono text-gray-500 mt-1" dir="ltr">{member.id}</p>
                  </div>
                  <span className="text-[10px] font-black text-red-500 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded" dir="rtl">في {member.daysRemaining} يوم</span>
                </motion.div>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
