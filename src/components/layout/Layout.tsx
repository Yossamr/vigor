import React from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  Dumbbell, 
  LayoutDashboard, 
  ScanLine, 
  WalletCards,
  Users,
  LogOut,
  Shield,
  ClipboardList,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { useUpdater } from '../../hooks/useUpdater';
import { UpdaterModal } from '../UpdaterModal';
import { useAppStore } from '../../store/useAppStore';

import { AnimatedBackground } from '../ui/AnimatedBackground';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const currentShift = useAppStore(state => state.currentShift);
  const transactions = useAppStore(state => state.transactions);
  const { 
    isUpdateAvailable, 
    updateInfo, 
    isUpdating, 
    error, 
    checkForUpdates, 
    downloadAndInstall, 
    closeUpdateModal 
  } = useUpdater();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-screen h-screen overflow-hidden flex bg-[#050505] text-[#e5e5e5] font-sans">
      {/* Sidebar */}
      <aside className="w-64 h-full border-l border-[#1a1a1a] bg-[#0a0a0a] flex flex-col p-6 z-10 overflow-y-auto">
        <div className="flex items-center gap-3 mb-10 shrink-0">
          <div className="w-8 h-8 bg-gradient-to-br from-[#b4ff00] to-[#7db000] rounded flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-black" />
          </div>
          <h1 className="text-xl font-black tracking-tighter text-white">فيجور<span className="text-[#b4ff00] mr-1">جيم</span></h1>
        </div>
        
        <nav className="flex-1 space-y-2">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gray-500 mb-4 font-bold px-2">النظام الأساسي</div>
          
          {user?.role === 'ADMIN' && (
            <>
              <NavLink 
                to="/dashboard" 
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                    isActive 
                      ? 'text-[#b4ff00]' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebarIndicator"
                        className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                    <LayoutDashboard className="w-5 h-5" /> 
                    <span className="font-medium">الإحصائيات</span>
                  </>
                )}
              </NavLink>

              <NavLink 
                to="/employees" 
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                    isActive 
                      ? 'text-[#b4ff00]' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebarIndicator"
                        className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                    <Users className="w-5 h-5" /> 
                    <span className="font-medium">الموظفين</span>
                  </>
                )}
              </NavLink>

              <NavLink 
                to="/staff" 
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                    isActive 
                      ? 'text-[#b4ff00]' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebarIndicator"
                        className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                    <Shield className="w-5 h-5" /> 
                    <span className="font-medium">صلاحيات النظام</span>
                  </>
                )}
              </NavLink>

              <NavLink 
                to="/cash-drawer-log" 
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                    isActive 
                      ? 'text-[#b4ff00]' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebarIndicator"
                        className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                    <WalletCards className="w-5 h-5" /> 
                    <span className="font-medium">خزينة الدرج</span>
                  </>
                )}
              </NavLink>

              <NavLink 
                to="/settings" 
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                    isActive 
                      ? 'text-[#b4ff00]' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebarIndicator"
                        className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                    <ClipboardList className="w-5 h-5" /> 
                    <span className="font-medium">إعدادات النظام</span>
                  </>
                )}
              </NavLink>
            </>
          )}

          <NavLink 
            to="/members" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                isActive 
                  ? 'text-[#b4ff00]' 
                  : 'text-gray-400 hover:text-white hover:bg-[#111]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div 
                    layoutId="sidebarIndicator"
                    className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                  />
                )}
                <Users className="w-5 h-5" /> 
                <span className="font-medium">إدارة الأعضاء</span>
              </>
            )}
          </NavLink>

          <NavLink 
            to="/reception" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                isActive 
                  ? 'text-[#b4ff00]' 
                  : 'text-gray-400 hover:text-white hover:bg-[#111]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div 
                    layoutId="sidebarIndicator"
                    className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                  />
                )}
                <ScanLine className="w-5 h-5" /> 
                <span className="font-medium">سجل الاستقبال</span>
              </>
            )}
          </NavLink>
          
          <NavLink 
            to="/cashier" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl relative group transition-colors ${
                isActive 
                  ? 'text-[#b4ff00]' 
                  : 'text-gray-400 hover:text-white hover:bg-[#111]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div 
                    layoutId="sidebarIndicator"
                    className="absolute inset-0 bg-[#1a1a1a] border border-[#333] rounded-xl -z-10"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
                  />
                )}
                <WalletCards className="w-5 h-5" /> 
                <span className="font-medium">الماليات</span>
              </>
            )}
          </NavLink>
        </nav>
        
        <div className="pt-6 border-t border-[#1a1a1a] space-y-4 shrink-0 mt-4">
          <button 
            onClick={() => checkForUpdates(false)}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-[#111] border border-[#222] text-xs text-gray-400 hover:text-[#b4ff00] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            البحث عن تحديثات
          </button>

          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-[#1a1a1a] border border-[#333] flex items-center justify-center text-[#b4ff00] text-sm font-bold uppercase">
              {user?.name.charAt(0) || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-bold text-white truncate">{user?.name || 'مستخدم غير معروف'}</div>
              <div className="text-[10px] text-gray-500 uppercase tracking-wider truncate">
                الصلاحية: {user?.role === 'ADMIN' ? 'مدير نظام' : 'استقبال'}
              </div>
            </div>
            <button 
              onClick={handleLogout} 
              className="text-gray-500 hover:text-red-400 p-2 rounded-lg hover:bg-[#200] cursor-pointer shrink-0"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Layout Content */}
      <UpdaterModal 
        isOpen={isUpdateAvailable}
        onClose={closeUpdateModal}
        onInstall={downloadAndInstall}
        updateInfo={updateInfo}
        isUpdating={isUpdating}
        error={error}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative z-0">
        <AnimatedBackground />
        <Outlet />
      </main>
    </div>
  );
}
