import React from 'react';
import { Download, Rocket, X, AlertCircle, RefreshCw } from 'lucide-react';
import { UpdateInfo } from '../hooks/useUpdater';

interface UpdaterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstall: () => void;
  updateInfo: UpdateInfo | null;
  isUpdating: boolean;
  error: string | null;
}

export function UpdaterModal({
  isOpen,
  onClose,
  onInstall,
  updateInfo,
  isUpdating,
  error
}: UpdaterModalProps) {
  if (!isOpen || !updateInfo) return null;

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          onClick={onClose}
          className="absolute inset-0 bg-black/60"
        />

        {/* Modal content */}
        <div
          className="relative w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-3xl overflow-hidden shadow-2xl p-8 overflow-y-auto max-h-[90vh]"
        >
          {/* Neon accent top */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-[#b4ff00] to-transparent shadow-[0_0_15px_rgba(180,255,0,0.5)]"></div>

          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-[#b4ff00]/10 rounded-2xl flex items-center justify-center mb-6 border border-[#b4ff00]/20">
              <Rocket className="w-8 h-8 text-[#b4ff00]" />
            </div>

            <h2 className="text-2xl font-black text-white mb-2 tracking-tight">تحديث جديد متوفر!</h2>
            <div className="px-3 py-1 bg-[#b4ff00] text-black text-[10px] font-black rounded-full uppercase tracking-widest mb-6">
              v{updateInfo.version}
            </div>

            <div className="w-full text-right space-y-4">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5 max-h-48 overflow-y-auto custom-scrollbar">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">ما الجديد:</p>
                <div className="text-sm text-gray-300 leading-relaxed font-medium whitespace-pre-wrap">
                  {updateInfo.body}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <p className="text-xs font-bold">{error}</p>
                </div>
              )}
            </div>

            <div className="w-full mt-8 flex flex-col gap-3">
              <button
                onClick={onInstall}
                disabled={isUpdating}
                className="w-full bg-[#b4ff00] hover:bg-[#c9ff33] text-black h-14 rounded-2xl font-black flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_0_20px_rgba(180,255,0,0.2)]"
              >
                {isUpdating ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>جاري التثبيت...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span>استكمال وتثبيت التحديث</span>
                  </>
                )}
              </button>
              
              <button
                onClick={onClose}
                disabled={isUpdating}
                className="w-full h-14 bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 rounded-2xl font-bold transition-all"
              >
                تحديث لاحقاً
              </button>
            </div>
            
            <p className="text-[9px] text-gray-600 mt-6 font-bold uppercase tracking-widest">
              سيقوم التطبيق بإعادة التشغيل تلقائياً بعد التثبيت
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
