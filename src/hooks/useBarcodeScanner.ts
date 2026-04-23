import { useEffect, useRef } from 'react';

interface UseBarcodeScannerProps {
  onScan: (barcode: string) => void;
  // Maximum time between keystrokes to be considered a scanner.
  // Normal typing is usually slower than 30-50ms per char.
  timeout?: number;
}

export function useBarcodeScanner({ onScan, timeout = 50 }: UseBarcodeScannerProps) {
  const buffer = useRef<string>('');
  const lastKeyTime = useRef<number>(Date.now());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if focus is inside an input field (optional, but good practice so we don't steal input typing)
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
         // But what if the scanner forces focus on a hidden input? 
         // In many cases, we want global scanning. For true global scanning, we don't prevent focus.
         // Let's just monitor keystroke speeds.
      }

      const currentTime = Date.now();
      
      // If time between keys > timeout, it's probably manual typing. Reset buffer.
      if (currentTime - lastKeyTime.current > timeout) {
        buffer.current = '';
      }

      if (e.key === 'Enter') {
        if (buffer.current.length > 2) { // Barcodes usually have more than 2 chars
          onScan(buffer.current);
          buffer.current = '';
          e.preventDefault();
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Collect printable characters
        buffer.current += e.key;
      }
      
      lastKeyTime.current = currentTime;
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onScan, timeout]);
}
