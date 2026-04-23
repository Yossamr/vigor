import { useEffect, useRef } from 'react';

interface ScannerOptions {
  onScan: (barcode: string) => void;
  minScannerSpeed?: number; // ms between keystrokes
  minCharacters?: number;
}

/**
 * A hook that listens for rapid keystrokes (typical of barcode scanners emulation keyboards).
 * It intercepts the keys and prevents them from reaching focused inputs if a scan is detected.
 */
export function useGlobalScanner({
  onScan,
  minScannerSpeed = 50,
  minCharacters = 3,
}: ScannerOptions) {
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      const diff = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      // Enter is the standard suffix for HID scanners
      if (e.key === 'Enter') {
        if (bufferRef.current.length >= minCharacters) {
          // If we have a non-empty buffer, assume it's a scan regardless of speed for the last key
          const scannedData = bufferRef.current;
          bufferRef.current = '';
          
          // Execute callback
          onScan(scannedData);
          
          // Prevent the Enter key from submitting forms or adding newlines
          e.preventDefault();
          e.stopPropagation();
        } else {
          // Reset if it was just a manual enter
          bufferRef.current = '';
        }
        return;
      }

      // Ignore modifier keys
      if (e.key.length > 1) return;

      // Speed check: If the delay between keys is small, it's likely a scanner
      // We also check if the buffer is empty to allow the first character to start the timer
      if (diff < minScannerSpeed || bufferRef.current === '') {
        bufferRef.current += e.key;

        // CRITICAL UX: If we are confident this is a scanner (length > 1 and high speed),
        // we prevent the character from appearing in any focused input.
        if (bufferRef.current.length > 1 && diff < minScannerSpeed) {
          e.preventDefault();
          e.stopPropagation();
        }
      } else {
        // Too slow, probably a human typing, reset buffer
        bufferRef.current = e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true); // Use capture phase to intercept early

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [onScan, minScannerSpeed, minCharacters]);
}
