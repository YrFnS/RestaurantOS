'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { ChefHat, Delete, LogIn, AlertCircle, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRestaurantStore } from '@/lib/store';
import { PIN_HINTS } from '@/lib/permissions';

const MAX_PIN_LENGTH = 4;

export default function LoginScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);

  const login = useRestaurantStore((s) => s.login);
  const shakeControls = useAnimation();

  const handleDigit = useCallback((digit: string) => {
    if (loading) return;
    setError(false);
    setPin((prev) => {
      if (prev.length >= MAX_PIN_LENGTH) return prev;
      return prev + digit;
    });
  }, [loading]);

  const handleBackspace = useCallback(() => {
    if (loading) return;
    setError(false);
    setPin((prev) => prev.slice(0, -1));
  }, [loading]);

  const handleSubmit = useCallback(async () => {
    if (pin.length !== MAX_PIN_LENGTH || loading) return;
    setLoading(true);
    setError(false);

    const result = await login(pin);

    if (!result) {
      setError(true);
      shakeControls.start({
        x: [0, -12, 12, -10, 10, -6, 6, 0],
        transition: { duration: 0.5, ease: 'easeInOut' },
      });
      setTimeout(() => {
        setPin('');
        setError(false);
      }, 800);
    }

    setLoading(false);
  }, [pin, loading, login, shakeControls]);

  // Auto-submit when 4 digits entered
  useEffect(() => {
    if (pin.length === MAX_PIN_LENGTH) {
      const timer = setTimeout(() => handleSubmit(), 300);
      return () => clearTimeout(timer);
    }
  }, [pin, handleSubmit]);

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDigit, handleBackspace, handleSubmit]);

  const keypadNumbers = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-4 sm:p-6 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] bg-teal-400/15 rounded-full blur-3xl" />
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-emerald-300/10 rounded-full blur-2xl" />
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="relative z-10 w-full max-w-sm mx-auto">
        {/* Logo / Branding */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/15 backdrop-blur-sm rounded-2xl mb-4 shadow-lg border border-white/20">
            <ChefHat className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">RestaurantOS</h1>
          <p className="text-emerald-100/70 mt-1.5 text-sm font-medium">Enter your PIN to clock in</p>
        </motion.div>

        {/* Main card */}
        <motion.div
          className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/20"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
        >
          {/* PIN Display */}
          <motion.div
            className="flex items-center justify-center gap-4 mb-8"
            animate={shakeControls}
          >
            {Array.from({ length: MAX_PIN_LENGTH }).map((_, i) => {
              const isFilled = i < pin.length;
              const isError = error && isFilled;
              return (
                <motion.div
                  key={i}
                  className="relative"
                  initial={false}
                >
                  <motion.div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-colors duration-200 ${
                      isError
                        ? 'bg-red-500/20 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
                        : isFilled
                          ? 'bg-white/20 border-white/50 shadow-[0_0_15px_rgba(255,255,255,0.1)]'
                          : 'bg-white/5 border-white/20'
                    }`}
                    animate={
                      isError
                        ? { scale: [1, 1.05, 1], borderColor: '#f87171' }
                        : isFilled
                          ? { scale: [0.9, 1.1, 1] }
                          : {}
                    }
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    <AnimatePresence mode="wait">
                      {isFilled && (
                        <motion.span
                          key={`dot-${i}-${pin[i]}`}
                          className="text-2xl font-bold select-none"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ duration: 0.15, ease: 'easeOut' }}
                        >
                          {pinVisible ? (
                            <span className="text-white text-lg font-mono">{pin[i]}</span>
                          ) : (
                            <span className={isError ? 'text-red-300' : 'text-white'}>•</span>
                          )}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                className="flex items-center justify-center gap-2 mb-4 text-red-300"
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-sm font-medium">Invalid PIN. Please try again.</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PIN visibility toggle */}
          <div className="flex justify-center mb-4">
            <Button
              variant="ghost"
              size="sm"
              className="text-white/40 hover:text-white/70 hover:bg-white/10 h-7 text-xs gap-1.5"
              onClick={() => setPinVisible(!pinVisible)}
            >
              {pinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {pinVisible ? 'Hide' : 'Show'} PIN
            </Button>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-3 mb-2">
            {keypadNumbers.map((row, rowIndex) =>
              row.map((num) => (
                <KeypadButton
                  key={num}
                  value={num}
                  onClick={() => handleDigit(num)}
                  disabled={loading}
                  type="number"
                />
              ))
            )}

            {/* Bottom row: Backspace, 0, Enter */}
            <KeypadButton
              value="←"
              onClick={handleBackspace}
              disabled={loading || pin.length === 0}
              type="backspace"
            />
            <KeypadButton
              value="0"
              onClick={() => handleDigit('0')}
              disabled={loading}
              type="number"
            />
            <KeypadButton
              value="✓"
              onClick={handleSubmit}
              disabled={loading || pin.length !== MAX_PIN_LENGTH}
              type="enter"
              loading={loading}
            />
          </div>
        </motion.div>

        {/* Quick Reference Card */}
        <motion.div
          className="mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <button
            onClick={() => setShowHints(!showHints)}
            className="w-full flex items-center justify-center gap-2 text-white/50 hover:text-white/80 transition-colors text-sm font-medium py-2"
          >
            {showHints ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showHints ? 'Hide' : 'Show'} PIN Reference
          </button>

          <AnimatePresence>
            {showHints && (
              <motion.div
                className="mt-2 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/15 overflow-hidden shadow-xl"
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
              >
                <div className="p-3">
                  <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 gap-y-1 text-xs text-white/40 mb-2 px-1">
                    <span>Name</span>
                    <span className="w-12 text-center">PIN</span>
                    <span className="w-16 text-center">Role</span>
                    <span className="w-6 text-center"></span>
                  </div>
                  <div className="space-y-0.5">
                    {PIN_HINTS.map((hint, i) => (
                      <motion.div
                        key={hint.pin}
                        className="grid grid-cols-[1fr_auto_auto_auto] gap-x-3 items-center rounded-lg px-1 py-1.5 hover:bg-white/10 transition-colors cursor-pointer"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04, duration: 0.2 }}
                        onClick={() => {
                          setPin(hint.pin);
                          setError(false);
                        }}
                        title={`Click to fill PIN: ${hint.pin}`}
                      >
                        <span className="text-white/80 text-sm font-medium truncate">{hint.name}</span>
                        <span className="text-white/60 font-mono text-sm w-12 text-center">{hint.pin}</span>
                        <span className="text-white/40 text-xs w-16 text-center">{hint.role}</span>
                        <span className="w-6 text-center text-base">{hint.emoji}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Footer */}
        <p className="text-center text-white/20 text-xs mt-6">
          RestaurantOS v1.0 &middot; Secure POS System
        </p>
      </div>
    </div>
  );
}

// ============ Keypad Button Component ============
interface KeypadButtonProps {
  value: string;
  onClick: () => void;
  disabled?: boolean;
  type: 'number' | 'backspace' | 'enter';
  loading?: boolean;
}

function KeypadButton({ value, onClick, disabled, type, loading }: KeypadButtonProps) {
  const isNumber = type === 'number';
  const isBackspace = type === 'backspace';
  const isEnter = type === 'enter';

  return (
    <motion.button
      className={`
        relative overflow-hidden rounded-2xl font-semibold transition-colors
        flex items-center justify-center
        min-h-[64px] select-none
        focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50
        disabled:opacity-40 disabled:cursor-not-allowed
        ${
          isEnter
            ? 'bg-emerald-400/30 hover:bg-emerald-400/50 text-white border border-emerald-300/30 active:bg-emerald-400/60'
            : isBackspace
              ? 'bg-white/10 hover:bg-white/20 text-white/70 border border-white/10 active:bg-white/25'
              : 'bg-white/15 hover:bg-white/25 text-white border border-white/10 active:bg-white/30'
        }
      `}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.93 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
    >
      {/* Ripple effect placeholder — framer handles the tap animation */}
      {loading && isEnter ? (
        <motion.div
          className="w-5 h-5 border-2 border-white/60 border-t-white rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
        />
      ) : isBackspace ? (
        <Delete className="w-6 h-6" />
      ) : isEnter ? (
        <LogIn className="w-6 h-6" />
      ) : (
        <span className="text-2xl">{value}</span>
      )}
    </motion.button>
  );
}
