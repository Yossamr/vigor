import { useState, useEffect, useCallback } from 'react';
import { checkUpdate, installUpdate } from '@tauri-apps/api/updater';
import { relaunch } from '@tauri-apps/api/process';

export interface UpdateInfo {
  version: string;
  body: string;
  date: string;
}

export function useUpdater() {
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkForUpdates = useCallback(async (silent = false) => {
    try {
      // Guard for non-tauri environment (browser preview)
      if (!(window as any).__TAURI__) {
        console.warn('Updater: Not running in Tauri environment.');
        return;
      }

      const { shouldUpdate, manifest } = await checkUpdate();
      
      if (shouldUpdate && manifest) {
        setIsUpdateAvailable(true);
        setUpdateInfo({
          version: manifest.version,
          body: manifest.body || 'New features and improvements.',
          date: manifest.date || new Date().toISOString()
        });
      } else if (!silent) {
        // You could trigger a toast here saying "App is up to date"
      }
    } catch (err: any) {
      console.error('Update check failed:', err);
      setError(err.toString());
    }
  }, []);

  const downloadAndInstall = async () => {
    try {
      setIsUpdating(true);
      await installUpdate();
      await relaunch();
    } catch (err: any) {
      console.error('Installation failed:', err);
      setError('فشل تثبيت التحديث. الرجاء المحاولة يدوياً.');
      setIsUpdating(false);
    }
  };

  const closeUpdateModal = () => {
    setIsUpdateAvailable(false);
  };

  // Auto check on mount
  useEffect(() => {
    checkForUpdates(true);
  }, [checkForUpdates]);

  return {
    isUpdateAvailable,
    updateInfo,
    isUpdating,
    error,
    checkForUpdates,
    downloadAndInstall,
    closeUpdateModal
  };
}
