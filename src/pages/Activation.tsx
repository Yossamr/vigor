import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Copy, CheckCircle, AlertTriangle, Key, Cpu } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';

// Safely import Tauri's invoke API. If it's running in a normal web browser, it will fail gracefully.
let invoke: any;
try {
  // Using dynamic import or requiring it conditionally (usually Vite handles tree-shaking but this works safely)
  invoke = require('@tauri-apps/api/tauri').invoke;
} catch (e) {
  invoke = null;
}

const invokeTauri = async (command: string, args?: Record<string, any>) => {
  if (window.__TAURI_IPC__ || window.__TAURI__) {
    // If Tauri IPC channel exists, we are in the real desktop app.
    // Try to import dynamically if require failed
    if (!invoke) {
       const tauriApi = await import('@tauri-apps/api/tauri');
       invoke = tauriApi.invoke;
    }
    return invoke(command, args);
  } else {
    // If we are in Google Chrome / Web Browser, use the Mock for testing UI
    console.warn(`[Web Browser Preview] Mocking Tauri command: ${command}. Run via 'npm run tauri dev' for REAL execution.`);
    return new Promise((resolve) => setTimeout(() => {
      if (command === 'get_hwid') resolve("a1b2c3d4-web-mock-hwid-5678");
      if (command === 'verify_license') {
        if (args?.keyContent?.includes('mock') || args?.keyContent?.length > 10) resolve(true);
        resolve(false);
      }
    }, 800));
  }
};

export function Activation() {
  const navigate = useNavigate();
  const [hwid, setHwid] = useState<string>('جاري التحميل...');
  const [licenseKey, setLicenseKey] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  
  // Toast State
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    // Fetch HWID on mount
    invokeTauri('get_hwid')
      .then((id) => setHwid(id as string))
      .catch((err) => {
        setHwid('ERROR-FAILED-TO-READ-HWID');
        console.error(err);
      });
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(hwid);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setFeedback({ type: 'error', message: 'يرجى إدخال مفتاح ترخيص صالح.' });
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      // In Rust, we defined: verify_license(app_handle: AppHandle, key_content: String)
      // Tauri automatically converts camelCase JS payload to snake_case Rust payload if using newer APIs, 
      // but to be safe, we explicitly pass the exact snake_case expectation of the Rust payload or match it.
      const isValid = await invokeTauri('verify_license', { keyContent: licenseKey });

      if (isValid) {
        setFeedback({ type: 'success', message: 'تم التفعيل بنجاح! جاري التوجيه...' });
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setFeedback({ type: 'error', message: 'مفتاح الترخيص غير صالح أو منتهي الصلاحية.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.toString() || 'فشل التحقق.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden text-white font-sans">
      
      {/* Background Gradients */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[#b4ff00]/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div
        className="w-full max-w-lg z-10"
      >
        <GlassCard className="p-8 border-t-[#b4ff00]/30 shadow-2xl relative overflow-hidden">
          {/* Top Lock Icon */}
          <div className="flex flex-col items-center justify-center text-center mb-8 pt-4">
             <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(255,255,255,0.05)] relative">
                <div className="absolute inset-0 rounded-full border border-[#b4ff00]/50 animate-ping opacity-20"></div>
                <Lock className="w-10 h-10 text-gray-400" />
             </div>
             <h1 className="text-2xl font-black tracking-tight mb-2 uppercase leading-none">فيجور <span className="text-[#b4ff00]">جيم</span></h1>
             <p className="text-gray-400 text-xs font-bold">مطلوب تفعيل نظام مرتبط بالجهاز للمتابعة.</p>
          </div>

          <form onSubmit={handleActivate} className="space-y-6">
            
            {/* HWID Section */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-gray-500 font-bold flex items-center gap-1.5 mr-1" dir="rtl">
                <Cpu className="w-3 h-3" /> معرف الجهاز (HWID)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-colors cursor-pointer flex items-center justify-center text-gray-300 hover:text-[#b4ff00]"
                  title="نسخ معرف الجهاز"
                >
                  {copied ? <CheckCircle className="w-5 h-5 text-[#b4ff00]" /> : <Copy className="w-5 h-5" />}
                </button>
                <input
                  type="text"
                  readOnly
                  value={hwid}
                  className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white font-mono text-xs focus:outline-none opacity-80 text-left"
                  dir="ltr"
                />
              </div>
              <p className="text-[10px] text-gray-500 mr-1 font-bold">أرسل هذا المعرف للمسؤول للحصول على مفتاح الترخيص.</p>
            </div>

            {/* License Key Section */}
            <div className="space-y-1 pt-4 border-t border-white/5">
              <label className="text-[10px] uppercase tracking-widest text-[#b4ff00] font-bold flex items-center gap-1.5 mr-1" dir="rtl">
                <Key className="w-3 h-3" /> مفتاح الترخيص
              </label>
              <textarea
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
                placeholder="الصق مفتاح التفعيل هنا..."
                className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white font-mono text-xs focus:border-[#b4ff00]/50 outline-none resize-none h-24 transition-colors text-left"
                dir="ltr"
                spellCheck={false}
              ></textarea>
            </div>

            {/* Feedback Toast Inline */}
            <>
              {feedback && (
                <div
                  className={`p-4 rounded-xl flex items-start gap-3 border text-sm font-bold mt-4 ${
                    feedback.type === 'success' 
                      ? 'bg-[#b4ff00]/10 border-[#b4ff00]/30 text-[#b4ff00]' 
                      : 'bg-red-500/10 border-red-500/30 text-red-400'
                  }`}
                  dir="rtl"
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  <p className="text-right">{feedback.message}</p>
                </div>
              )}
            </>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full mt-4 py-4 rounded-xl font-bold flex items-center justify-center gap-2 uppercase tracking-widest text-sm transition-all
                ${isLoading 
                  ? 'bg-white/10 text-gray-400 cursor-not-allowed' 
                  : 'bg-[#b4ff00] hover:bg-[#c9ff33] text-black cursor-pointer'
                }
              `}
              dir="rtl"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                  جاري التحقق...
                </>
              ) : (
                'تفعيل البرنامج'
              )}
            </button>
            
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
