import { useEffect } from 'react';

/**
 * A hook that fires a callback when the Escape key is pressed.
 * Useful for closing modals using the keyboard.
 */
export function useEscapeKey(onEscape: () => void, isEnabled: boolean = true) {
  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onEscape, isEnabled]);
}
