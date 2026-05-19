'use client';

import { useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';

/**
 * useInactivityTimeout - Auto-logout after a period of inactivity.
 *
 * Resets the timer on any user interaction (click, keypress, touch, scroll).
 * Shows a warning toast 1 minute before timeout.
 *
 * @param options.timeout - Total inactivity duration in ms (default: 5 minutes)
 * @param options.warningAt - Time in ms at which to show warning (default: 4 minutes)
 * @param options.onTimeout - Callback when the timeout fires (e.g. logout)
 * @param options.enabled - Whether the hook is active (default: true)
 */
export function useInactivityTimeout({
  timeout = 5 * 60 * 1000, // 5 minutes
  warningAt = 4 * 60 * 1000, // 4 minutes (warning 1 min before)
  onTimeout,
  enabled = true,
}: {
  timeout?: number;
  warningAt?: number;
  onTimeout: () => void;
  enabled?: boolean;
}) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningShownRef = useRef(false);
  const onTimeoutRef = useRef(onTimeout);

  // Keep onTimeout ref up to date
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const resetTimer = useCallback(() => {
    // Clear existing timers
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (warningRef.current) {
      clearTimeout(warningRef.current);
      warningRef.current = null;
    }
    warningShownRef.current = false;

    if (!enabled) return;

    // Set warning timer
    warningRef.current = setTimeout(() => {
      if (!warningShownRef.current) {
        warningShownRef.current = true;
        toast.warning('Auto-logout in 1 minute due to inactivity', {
          duration: 10000,
          id: 'inactivity-warning',
        });
      }
    }, warningAt);

    // Set timeout timer
    timeoutRef.current = setTimeout(() => {
      onTimeoutRef.current();
    }, timeout);
  }, [timeout, warningAt, enabled]);

  useEffect(() => {
    if (!enabled) {
      // Clear timers if disabled
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (warningRef.current) {
        clearTimeout(warningRef.current);
        warningRef.current = null;
      }
      return;
    }

    resetTimer();

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    const handleActivity = () => resetTimer();

    events.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (warningRef.current) {
        clearTimeout(warningRef.current);
        warningRef.current = null;
      }
      events.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [resetTimer, enabled]);
}
