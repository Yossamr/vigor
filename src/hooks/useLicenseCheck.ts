import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export function useLicenseCheck() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const checkLicenseAndListen = async () => {
      // Check if we're running inside Tauri. If not, bypass for web preview gracefully.
      if (typeof window !== 'undefined' && (window as any).__TAURI_IPC__) {
        try {
          const { invoke } = await import('@tauri-apps/api/tauri');
          const { listen } = await import('@tauri-apps/api/event');
          
          // 1. Explicit Immediate Check (Catch cases where setup event was missed)
          const isValid = await invoke('is_license_valid') as boolean;
          if (!isValid && location.pathname !== '/activate') {
            console.warn("[Licensing] Strict Check Failed. Redirecting to activation.");
            navigate('/activate', { replace: true });
          } else if (isValid && location.pathname === '/activate') {
             navigate('/login', { replace: true });
          }

          // 2. Listen to dynamic changes
          unlisten = await listen('license-status', (event) => {
            const isLicensed = event.payload as boolean;
            
            if (!isLicensed && location.pathname !== '/activate') {
              console.warn("[Licensing] Application is not licensed. Redirecting to activation.");
              navigate('/activate', { replace: true });
            } else if (isLicensed && location.pathname === '/activate') {
              navigate('/login', { replace: true });
            }
          });
          
        } catch (error) {
          console.error("Failed to check license or setup listener:", error);
        }
      } else {
        // We are in Web Browser preview. Bypass licensing.
        if (location.pathname === '/activate' || location.pathname === '/') {
          navigate('/login', { replace: true });
        }
        console.log("Web Preview: Bypassing strict license enforcement.");
      }
    };

    checkLicenseAndListen();

    return () => {
      if (unlisten) {
        unlisten();
      }
    };
  }, [navigate, location.pathname]);
}
