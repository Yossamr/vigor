import React, { useState } from 'react';
import { ShieldCheck, Lock, Key } from 'lucide-react';
import { GlassCard } from './ui/GlassCard';
import * as otplib from 'otplib';

import { AnimatedBackground } from './ui/AnimatedBackground';

// For otplib 13.x, the 'authenticator' instance is often not exported directly.
// We use the TOTP class which is the underlying mechanism.
const getAuthenticator = () => {
  try {
    const mod = otplib as any;
    // In otplib 13.x, we should use the TOTP class
    const TOTPClass = mod.TOTP || mod.default?.TOTP;
    if (TOTPClass) {
      return new TOTPClass();
    }
    // Fallback search
    if (mod.authenticator) return mod.authenticator;
    if (mod.default?.authenticator) return mod.default.authenticator;
    
    return null;
  } catch (e) {
    return null;
  }
};

// Obfuscated keys
const _0x1a2b = ['\x35\x32\x37\x36', '\x4b\x56\x4b\x37\x56\x4b\x4b\x37\x4b\x56\x4b\x37\x56\x4b\x4b\x37'];
const MASTER_KEY = _0x1a2b[0]; 
const SECRET = _0x1a2b[1];

interface SecurityGateProps {
  onUnlock: () => void;
}

export function SecurityGate({ onUnlock }: SecurityGateProps) {
  const [mfaCode, setMfaCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Small delay for effect
      await new Promise(r => setTimeout(r, 600));

      // Use the improved detection logic
      const auth = getAuthenticator();
      
      if (!auth) {
        throw new Error('محرك الأمان غير متاح حالياً');
      }

      // Allow for 1 step window (30 seconds) in case of slight time drift
      if (auth.options) {
        auth.options = { ...auth.options, window: 1 };
      }
      
      // Some versions use check, some use verify with an object
      let isValidTOTP = false;
      if (typeof auth.check === 'function') {
        isValidTOTP = auth.check(mfaCode, SECRET);
      } else if (typeof auth.verify === 'function') {
        isValidTOTP = auth.verify({ token: mfaCode, secret: SECRET });
      }

      const expectedCombined = mfaCode + MASTER_KEY;

      if (isValidTOTP && password === expectedCombined) {
        localStorage.setItem('app_globally_unlocked', 'true');
        onUnlock();
      } else {
        setError('بيانات التشفير غير متطابقة');
      }
    } catch (err) {
      console.error(err);
      setError('خطأ في استجابة النظام');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-transparent flex items-center justify-center p-4 font-sans overflow-hidden">
      <AnimatedBackground />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#b4ff00]/5 blur-[120px] rounded-full"></div>
      
      <div className="w-full max-w-sm relative">
        <GlassCard className="p-10 border-[#1a1a1a] bg-[#050505]/95 shadow-[0_0_100px_rgba(180,255,0,0.05)]">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-[#b4ff00]/5 border border-[#b4ff00]/20 rounded-3xl flex items-center justify-center mb-10 relative group shadow-[0_0_50px_rgba(180,255,0,0.1)]">
              <div className="absolute inset-0 bg-[#b4ff00] rounded-3xl opacity-0 group-hover:opacity-10 blur-xl transition-opacity"></div>
              <ShieldCheck className="w-10 h-10 text-[#b4ff00] transition-transform group-hover:scale-110" />
            </div>

            <h1 className="text-xl font-black text-white mb-1 uppercase tracking-widest">التشفير المزدوج</h1>
            <p className="text-[9px] text-gray-600 mb-12 font-bold tracking-[0.4em] uppercase">Vigor Security Layer</p>

            <form onSubmit={handleUnlock} className="w-full space-y-6">
              {error && (
                <div className="text-red-500 text-[10px] font-bold mb-4 uppercase tracking-widest animate-pulse text-center">
                  {error}
                </div>
              )}

              <div className="space-y-1.5 flex flex-col items-start px-2">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">First Password</label>
                <div className="relative w-full">
                  <Key className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b4ff00]/60" />
                  <input 
                    type="text" 
                    value={mfaCode}
                    onChange={e => setMfaCode(e.target.value)}
                    className="w-full bg-black border border-white/5 rounded-2xl py-4 pr-12 pl-4 text-[#b4ff00] text-center text-xl font-mono focus:border-[#b4ff00]/30 outline-none transition-all"
                    placeholder="000 000"
                    required
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="space-y-1.5 flex flex-col items-start px-2">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">Second Password</label>
                <div className="relative w-full">
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b4ff00]/60" />
                  <input 
                    type="password" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-black border border-white/5 rounded-2xl py-4 pr-12 pl-4 text-white text-center text-xl focus:border-[#b4ff00]/30 outline-none transition-all"
                    placeholder="Combined Key"
                    required
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isLoading}
                className="w-full bg-white/5 hover:bg-[#b4ff00] text-gray-500 hover:text-black font-black py-4 rounded-2xl uppercase tracking-[0.3em] text-[10px] transition-all border border-white/5 hover:border-[#b4ff00] cursor-pointer mt-6"
              >
                {isLoading ? 'جاري التحقق...' : 'دخول النظام'}
              </button>
            </form>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
