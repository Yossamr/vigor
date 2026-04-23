import { useEffect } from 'react';
import { BaseDirectory, writeTextFile } from '@tauri-apps/api/fs';
import { useAppStore } from '../store/useAppStore';

export function useAutoBackup() {
  useEffect(() => {
    // We only want this in Tauri, but checking window.__TAURI_IPC__ is the easiest way.
    const isTauri = typeof window !== 'undefined' && (window as any).__TAURI_IPC__ !== undefined;

    const backupData = async () => {
      try {
        const state = useAppStore.getState();
        const exportData = {
          members: state.members,
          staff: state.staff,
          shifts: state.shifts,
          transactions: state.transactions,
          attendanceLog: state.attendanceLog,
          barcodeSequence: state.barcodeSequence,
          timestamp: new Date().toISOString()
        };

        const json = JSON.stringify(exportData, null, 2);
        
        if (isTauri) {
          // In Desktop App: Save to AppData transparently
          const fileName = `VigorGym_Backup_Latest.json`;
          
          await writeTextFile(fileName, json, { 
            dir: BaseDirectory.AppData 
          }).catch(async () => {
             // Fallback to Documents if AppData is not available
             await writeTextFile(fileName, json, { dir: BaseDirectory.Document }).catch(e => console.error("Backup failed", e));
          });
          
          console.log(`[AutoBackup] State saved locally at ${new Date().toLocaleTimeString()}`);
        } else {
          // Development/Web Preview safe fallback (LocalStorage already handles small persistence)
          // For web, we can also use IndexedDB via a simple mechanism or just console.log to prove the loop is running
          console.log(`[AutoBackup] Web Environment - LocalStorage handles state. Simulated backup at ${new Date().toLocaleTimeString()}`);
        }
      } catch (error) {
        console.error('[AutoBackup] Error during backup cycle:', error);
      }
    };

    // Initial backup on load
    backupData();

    // Loop every 5 minutes (300,000 ms)
    const intervalId = setInterval(backupData, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);
}
