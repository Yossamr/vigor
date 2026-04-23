import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { GlobalScannerProvider } from './context/GlobalScannerProvider';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Members } from './pages/Members';
import { Reception } from './pages/Reception';
import { Cashier } from './pages/Cashier';
import { Employees } from './pages/Employees';
import { Staff } from './pages/Staff';
import { CashDrawerLog } from './pages/CashDrawerLog';
import { Settings } from './pages/Settings';
import { Activation } from './pages/Activation';
import { useAutoBackup } from './hooks/useAutoBackup';
import { useLicenseCheck } from './hooks/useLicenseCheck';
import { Toaster } from 'react-hot-toast';
import { SecurityGate } from './components/SecurityGate';

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.3, ease: 'easeOut' }}
    className="h-full w-full"
  >
    {children}
  </motion.div>
);

const AppRoutes = () => {
  useLicenseCheck(); // Listen to Tauri license events
  const location = useLocation();
  const [isAppUnlocked, setIsAppUnlocked] = React.useState(() => localStorage.getItem('app_globally_unlocked') === 'true');

  if (!isAppUnlocked) {
    return <SecurityGate onUnlock={() => setIsAppUnlocked(true)} />;
  }
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public / Unauthenticated Routes */}
        <Route path="/activate" element={<PageWrapper><Activation /></PageWrapper>} />
        <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />
        
        {/* Protected layout wraps the dashboard routes */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><PageWrapper><Dashboard /></PageWrapper></ProtectedRoute>} />
          <Route path="/members" element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST']}><PageWrapper><Members /></PageWrapper></ProtectedRoute>} />
          <Route path="/employees" element={<ProtectedRoute allowedRoles={['ADMIN']}><PageWrapper><Employees /></PageWrapper></ProtectedRoute>} />
          <Route path="/staff" element={<ProtectedRoute allowedRoles={['ADMIN']}><PageWrapper><Staff /></PageWrapper></ProtectedRoute>} />
          <Route path="/cash-drawer-log" element={<ProtectedRoute allowedRoles={['ADMIN']}><PageWrapper><CashDrawerLog /></PageWrapper></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><PageWrapper><Settings /></PageWrapper></ProtectedRoute>} />

          <Route path="/reception" element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST']}><PageWrapper><Reception /></PageWrapper></ProtectedRoute>} />
          <Route path="/cashier" element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST']}><PageWrapper><Cashier /></PageWrapper></ProtectedRoute>} />

          {/* Default redirect to login for anything else */}
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Route>
        
        {/* Unmatched routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

const AppContent = () => {
  useAutoBackup();
  
  return (
    <BrowserRouter>
      <Toaster position="top-center" reverseOrder={false} />
      <AppRoutes />
    </BrowserRouter>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <GlobalScannerProvider>
        <AppContent />
      </GlobalScannerProvider>
    </AuthProvider>
  );
}
