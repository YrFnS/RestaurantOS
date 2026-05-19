'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { io, Socket } from 'socket.io-client';
import { useRestaurantStore, Order, OrderItem } from '@/lib/store';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import {
  Flame,
  Clock,
  ChefHat,
  Beer,
  Salad,
  Check,
  X,
  Eye,
  Timer,
  UtensilsCrossed,
  Bike,
  Car,
  AlertCircle,
  RefreshCw,
  Volume2,
  VolumeX,
  RotateCcw,
  Zap,
  ArrowUpDown,
  Bell,
  BarChart3,
  Trophy,
  Maximize,
  Minimize,
  TrendingUp,
  TrendingDown,
  Activity,
  Snowflake,
  Wifi,
  WifiOff,
} from 'lucide-react';

// ============ STATION CONFIG ============
const STATIONS = ['All Stations', 'Grill', 'Prep', 'Bar'] as const;
type Station = (typeof STATIONS)[number];

const STATION_ICONS: Record<string, React.ReactNode> = {
  Grill: <Flame className="size-4" />,
  Prep: <Salad className="size-4" />,
  Bar: <Beer className="size-4" />,
};

const STATION_COLORS: Record<string, string> = {
  Grill: '#dc2626',
  Prep: '#16a34a',
  Bar: '#2563eb',
};

const STATION_CAPACITY = 8; // max items per station before critical

// ============ HELPERS ============
function getElapsedSeconds(createdAt: string): number {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function getTimerRingColor(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 5) return '#22c55e'; // green
  if (minutes < 10) return '#eab308'; // yellow
  if (minutes < 15) return '#f97316'; // orange
  return '#ef4444'; // red
}

function getTimerColor(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 5) return 'text-green-400';
  if (minutes < 10) return 'text-yellow-400';
  if (minutes < 15) return 'text-orange-400';
  return 'text-red-400';
}

function getTimerBg(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 5) return 'bg-green-500/10 border-green-500/20';
  if (minutes < 10) return 'bg-yellow-500/10 border-yellow-500/20';
  if (minutes < 15) return 'bg-orange-500/10 border-orange-500/20';
  return 'bg-red-500/10 border-red-500/20';
}

// Urgency color based on wait time (for left strip)
function getUrgencyStripColor(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 5) return 'border-l-green-500';
  if (minutes < 10) return 'border-l-yellow-500';
  if (minutes < 15) return 'border-l-orange-500';
  return 'border-l-red-500';
}

function getUrgencyBgGlow(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes >= 15) return 'animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)]';
  if (minutes >= 10) return 'shadow-[0_0_8px_rgba(249,115,22,0.2)]';
  return '';
}

// Web Audio API ding sound (more satisfying than bell)
function playDingSound() {
  try {
    const ctx = new AudioContext();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Two-tone ding
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1200, ctx.currentTime);
    osc1.frequency.setValueAtTime(1600, ctx.currentTime + 0.08);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(900, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.15);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);

    osc1.start(ctx.currentTime);
    osc2.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.8);
    osc2.stop(ctx.currentTime + 0.8);
  } catch {
    // Audio not supported
  }
}

// Web Audio API bell sound (for new orders)
function playBellSound() {
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, ctx.currentTime);
    oscillator.frequency.setValueAtTime(1320, ctx.currentTime + 0.05);
    oscillator.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.6, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.5);
  } catch {
    // Audio not supported
  }
}

function getStatusBadge(status: OrderItem['status']): {
  className: string;
  label: string;
} {
  switch (status) {
    case 'pending':
      return { className: 'bg-zinc-600 text-zinc-200', label: 'Pending' };
    case 'fired':
      return { className: 'bg-blue-600 text-white', label: 'Fired' };
    case 'preparing':
      return { className: 'bg-yellow-600 text-black', label: 'Prepping' };
    case 'ready':
      return { className: 'bg-green-600 text-white', label: 'Ready' };
    case 'served':
      return { className: 'bg-emerald-700 text-white', label: 'Served' };
    case 'cancelled':
      return { className: 'bg-red-800 text-red-200', label: 'Cancelled' };
    default:
      return { className: 'bg-zinc-600 text-zinc-200', label: status };
  }
}

function getOrderTypeBadge(type: Order['type']): {
  icon: React.ReactNode;
  label: string;
  className: string;
} {
  switch (type) {
    case 'takeout':
      return {
        icon: <UtensilsCrossed className="size-3" />,
        label: 'Takeout',
        className: 'bg-orange-600 text-white',
      };
    case 'delivery':
      return {
        icon: <Bike className="size-3" />,
        label: 'Delivery',
        className: 'bg-purple-600 text-white',
      };
    case 'drive_thru':
      return {
        icon: <Car className="size-3" />,
        label: 'Drive-Thru',
        className: 'bg-cyan-600 text-white',
      };
    default:
      return {
        icon: <UtensilsCrossed className="size-3" />,
        label: 'Dine-In',
        className: 'bg-zinc-600 text-zinc-200',
      };
  }
}

// ============ RECIPE DATA (placeholder) ============
interface RecipeData {
  name: string;
  ingredients: { name: string; quantity: string }[];
  instructions: string[];
  platingNotes: string;
}

function getPlaceholderRecipe(itemName: string): RecipeData {
  return {
    name: itemName,
    ingredients: [
      { name: 'Main protein', quantity: '8 oz' },
      { name: 'Seasoning blend', quantity: '2 tbsp' },
      { name: 'Fresh vegetables', quantity: '1 cup' },
      { name: 'Sauce', quantity: '3 oz' },
      { name: 'Garnish', quantity: 'As needed' },
    ],
    instructions: [
      'Prepare and portion all ingredients according to spec.',
      'Cook protein to proper internal temperature.',
      'Sauté vegetables until tender-crisp.',
      'Plate items according to presentation guide.',
      'Apply sauce and garnish as specified.',
      'Verify plate temperature and presentation before sending.',
    ],
    platingNotes:
      "Center protein on plate. Arrange vegetables at 2 o'clock. Sauce at 10 o'clock. Garnish over protein.",
  };
}

// ============ CIRCULAR TIMER COMPONENT ============
function CircularTimer({ createdAt, targetMinutes = 20 }: { createdAt: string; targetMinutes?: number }) {
  const [seconds, setSeconds] = useState(getElapsedSeconds(createdAt));

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(getElapsedSeconds(createdAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const size = 56;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetSeconds = targetMinutes * 60;
  const elapsedProgress = Math.min(seconds / targetSeconds, 1);
  const ringColor = getTimerRingColor(seconds);
  const isOverTarget = seconds > targetSeconds;
  const isPulsing = seconds / 60 > 15;

  return (
    <div className={`relative inline-flex items-center justify-center ${isPulsing ? 'animate-pulse' : ''}`}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background ring (gray target) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        {/* Target ring (gray) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={0}
          strokeLinecap="round"
        />
        {/* Elapsed ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isOverTarget ? '#ef4444' : ringColor}
          strokeWidth={strokeWidth + 1}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - elapsedProgress * circumference}
          strokeLinecap="round"
          className={`transition-all duration-1000 ${isOverTarget ? 'animate-pulse' : ''}`}
        />
      </svg>
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono text-xs font-bold leading-none ${getTimerColor(seconds)}`}>
          {formatElapsed(seconds)}
        </span>
        <Clock className={`size-2.5 mt-0.5 ${getTimerColor(seconds)}`} />
      </div>
    </div>
  );
}

// ============ FLOATING +1 COUNTER ============
function FloatingCounter({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: 1 }}
      animate={{ opacity: 0, y: -40, scale: 1.5 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="absolute -top-2 right-2 text-emerald-400 font-black text-xl pointer-events-none z-20"
    >
      +1
    </motion.div>
  );
}

// ============ GREEN PARTICLE EFFECT ============
function GreenParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
      {Array.from({ length: 6 }).map((_, i) => (
        <motion.div
          key={i}
          initial={{
            opacity: 0.8,
            y: '100%',
            x: `${20 + i * 12}%`,
            scale: 1,
          }}
          animate={{
            opacity: 0,
            y: '-20%',
            scale: 0.3,
          }}
          transition={{
            duration: 1.5,
            delay: i * 0.12,
            ease: 'easeOut',
          }}
          className="absolute w-2 h-2 rounded-full bg-green-400"
        />
      ))}
    </div>
  );
}

// ============ SPARKLINE CHART ============
function SparklineChart({ data, color = '#22c55e', height = 24, width = 60 }: { data: number[]; color?: string; height?: number; width?: number }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const step = width / (data.length - 1);

  const points = data.map((v, i) => `${i * step},${height - ((v - min) / range) * (height - 4) - 2}`).join(' ');

  return (
    <svg width={width} height={height} className="opacity-70">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ============ CIRCULAR GAUGE ============
function CircularGauge({ value, max, label, color, size = 44 }: { value: number; max: number; label: string; color: string; size?: number }) {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(value / max, 1);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress * circumference}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] font-bold text-white">{Math.round(progress * 100)}%</span>
        </div>
      </div>
      <span className="text-[10px] text-zinc-400 text-center leading-tight">{label}</span>
    </div>
  );
}

// ============ RECIPE VIEWER SHEET ============
function RecipeViewer({
  item,
  open,
  onOpenChange,
}: {
  item: OrderItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!item) return null;

  const recipe = getPlaceholderRecipe(item.menuItem.name);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="bg-zinc-900 border-zinc-700 text-zinc-100 w-full sm:max-w-lg overflow-y-auto"
      >
        <SheetHeader className="pb-4">
          <SheetTitle className="text-2xl text-white flex items-center gap-2">
            <ChefHat className="size-6 text-amber-400" />
            {recipe.name}
          </SheetTitle>
          <SheetDescription className="text-zinc-400 text-base">
            Recipe & Preparation Guide
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-8">
          <div className="w-full aspect-video bg-zinc-800 rounded-lg border border-zinc-700 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-zinc-500">
              <Eye className="size-10" />
              <span className="text-sm">Dish Photo</span>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-amber-400 mb-3 flex items-center gap-2">
              <Salad className="size-5" />
              Ingredients
            </h3>
            <div className="bg-zinc-800 rounded-lg border border-zinc-700 p-3">
              {recipe.ingredients.map((ing, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center py-2 border-b border-zinc-700 last:border-b-0"
                >
                  <span className="text-base text-zinc-200">{ing.name}</span>
                  <span className="text-base font-mono text-zinc-400">
                    {ing.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-amber-400 mb-3 flex items-center gap-2">
              <Flame className="size-5" />
              Preparation Instructions
            </h3>
            <div className="bg-zinc-800 rounded-lg border border-zinc-700 p-3">
              <ol className="space-y-3">
                {recipe.instructions.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-amber-600 text-white flex items-center justify-center text-sm font-bold">
                      {i + 1}
                    </span>
                    <span className="text-base text-zinc-200 pt-0.5">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-amber-400 mb-3 flex items-center gap-2">
              <ChefHat className="size-5" />
              Plating Guide
            </h3>
            <div className="w-full aspect-video bg-zinc-800 rounded-lg border border-zinc-700 flex items-center justify-center mb-3">
              <div className="flex flex-col items-center gap-2 text-zinc-500">
                <Eye className="size-10" />
                <span className="text-sm">Plating Photo</span>
              </div>
            </div>
            <div className="bg-zinc-800 rounded-lg border border-zinc-700 p-3">
              <p className="text-base text-zinc-200">{recipe.platingNotes}</p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ============ ORDER ITEM ROW ============
function OrderItemRow({
  item,
  onBump,
  onFire,
  onViewRecipe,
  onRecall,
  recentlyBumpedIds,
  bumpingItemId,
  firedItemId,
}: {
  item: OrderItem;
  onBump: (id: string) => void;
  onFire: (id: string) => void;
  onViewRecipe: (item: OrderItem) => void;
  onRecall: (itemId: string) => void;
  recentlyBumpedIds: Set<string>;
  bumpingItemId: string | null;
  firedItemId: string | null;
}) {
  const statusInfo = getStatusBadge(item.status);
  const isHeld = item.hold;
  const isReady = item.status === 'ready' || item.status === 'served';
  const isCancelled = item.status === 'cancelled';
  const canRecall = isReady && recentlyBumpedIds.has(item.id);
  const isBumping = bumpingItemId === item.id;
  const isFiring = firedItemId === item.id;
  const [showPlusOne, setShowPlusOne] = useState(false);

  let modifiers: string[] = [];
  try {
    if (item.modifiers) {
      modifiers = JSON.parse(item.modifiers);
    }
  } catch {
    if (item.modifiers) modifiers = [item.modifiers];
  }

  const handleBumpClick = () => {
    setShowPlusOne(true);
    onBump(item.id);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{
        opacity: isBumping ? 0 : 1,
        scale: isBumping ? 0.95 : 1,
        x: 0,
      }}
      exit={{ opacity: 0, scale: 0.8, y: -10 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className={`relative py-3 px-3 rounded-lg overflow-hidden ${
        isHeld
          ? 'border-2 border-dashed border-amber-500/60 bg-amber-500/5'
          : isReady
            ? 'bg-green-500/5 border border-green-500/20'
            : isCancelled
              ? 'bg-red-500/5 border border-red-500/20 opacity-60'
              : 'bg-zinc-700/30 border border-zinc-700/50'
      }`}
    >
      {/* Frost border animation for held items */}
      {isHeld && (
        <motion.div
          className="absolute inset-0 rounded-lg pointer-events-none"
          animate={{
            borderColor: ['rgba(56,189,248,0.3)', 'rgba(56,189,248,0.1)', 'rgba(56,189,248,0.3)'],
          }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ border: '2px solid rgba(56,189,248,0.2)' }}
        />
      )}

      {/* Fire glow animation for fired items */}
      {isFiring && (
        <motion.div
          className="absolute inset-0 rounded-lg pointer-events-none"
          initial={{ boxShadow: '0 0 0px rgba(249,115,22,0)' }}
          animate={{
            boxShadow: [
              '0 0 0px rgba(249,115,22,0)',
              '0 0 20px rgba(249,115,22,0.6)',
              '0 0 10px rgba(249,115,22,0.3)',
              '0 0 0px rgba(249,115,22,0)',
            ],
          }}
          transition={{ duration: 1 }}
        />
      )}

      {/* Bump flash overlay */}
      {isBumping && (
        <motion.div
          className="absolute inset-0 bg-emerald-500/30 rounded-lg flex items-center justify-center z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{ duration: 0.6, times: [0, 0.2, 0.8, 1] }}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
          >
            <Check className="size-8 text-emerald-300" />
          </motion.div>
        </motion.div>
      )}

      {/* Floating +1 counter */}
      {showPlusOne && (
        <FloatingCounter onComplete={() => setShowPlusOne(false)} />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onViewRecipe(item)}
              className="text-lg font-bold text-white hover:text-amber-400 transition-colors text-left cursor-pointer"
            >
              {item.menuItem.name}
            </button>
            {item.quantity > 1 && (
              <Badge className="bg-amber-600 text-white text-base px-2 py-0.5 font-bold">
                ×{item.quantity}
              </Badge>
            )}
          </div>

          {modifiers.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {modifiers.map((mod: { name?: string } | string, i: number) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="text-sm border-zinc-500 text-zinc-300"
                >
                  {typeof mod === 'string' ? mod : mod.name || ''}
                </Badge>
              ))}
            </div>
          )}

          {item.notes && (
            <p className="text-sm text-zinc-400 mt-1 italic">📝 {item.notes}</p>
          )}

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {item.seatNumber && (
              <Badge className="bg-zinc-600 text-zinc-200 text-sm">
                Seat {item.seatNumber}
              </Badge>
            )}

            {item.station && (
              <Badge
                className={`text-sm ${
                  item.station === 'Grill'
                    ? 'bg-red-700 text-red-100'
                    : item.station === 'Prep'
                      ? 'bg-green-700 text-green-100'
                      : item.station === 'Bar'
                        ? 'bg-blue-700 text-blue-100'
                        : 'bg-zinc-600 text-zinc-200'
                }`}
              >
                {STATION_ICONS[item.station] || null}
                {item.station}
              </Badge>
            )}

            <Badge className={`text-sm ${statusInfo.className}`}>
              {statusInfo.label}
            </Badge>

            {isHeld && (
              <Badge className="bg-amber-600 text-white text-sm animate-pulse">
                <AlertCircle className="size-3 mr-1" />
                HOLD
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 flex-shrink-0">
          {isHeld && !isReady && !isCancelled && (
            <Button
              size="lg"
              className="bg-orange-600 hover:bg-orange-500 text-white font-bold text-base min-h-[48px] min-w-[80px]"
              onClick={() => onFire(item.id)}
            >
              <Flame className="size-5 mr-1" />
              FIRE
            </Button>
          )}
          {!isReady && !isCancelled && !isHeld && (
            <Button
              size="lg"
              className="bg-green-600 hover:bg-green-500 text-white font-bold text-base min-h-[48px] min-w-[80px]"
              onClick={handleBumpClick}
            >
              <Check className="size-5 mr-1" />
              BUMP
            </Button>
          )}
          {isReady && !canRecall && (
            <div className="flex items-center justify-center min-h-[48px] min-w-[80px] bg-green-600/20 rounded-md">
              <Check className="size-6 text-green-400" />
            </div>
          )}
          {canRecall && (
            <motion.div
              animate={{ rotate: [0, -15, 0, 15, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Button
                size="lg"
                variant="outline"
                className="bg-amber-700 hover:bg-amber-600 text-white font-bold text-sm min-h-[48px] min-w-[80px] border-amber-500"
                onClick={() => onRecall(item.id)}
              >
                <RotateCcw className="size-4 mr-1" />
                RECALL
              </Button>
            </motion.div>
          )}
          {isCancelled && (
            <div className="flex items-center justify-center min-h-[48px] min-w-[80px] bg-red-600/20 rounded-md">
              <X className="size-6 text-red-400" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ============ ORDER TICKET CARD ============
function OrderTicketCard({
  order,
  stationFilter,
  onBump,
  onFire,
  onBumpAll,
  onViewRecipe,
  onRecall,
  recentlyBumpedIds,
  bumpingItemId,
  firedItemId,
  orderIndex,
}: {
  order: Order;
  stationFilter: Station;
  onBump: (id: string) => void;
  onFire: (id: string) => void;
  onBumpAll: (order: Order) => void;
  onViewRecipe: (item: OrderItem) => void;
  onRecall: (itemId: string) => void;
  recentlyBumpedIds: Set<string>;
  bumpingItemId: string | null;
  firedItemId: string | null;
  orderIndex: number;
}) {
  const filteredItems = useMemo(() => {
    if (stationFilter === 'All Stations') return order.items;
    return order.items.filter((item) => item.station === stationFilter);
  }, [order.items, stationFilter]);

  const heldItems = filteredItems.filter((item) => item.hold);
  const activeItems = filteredItems.filter((item) => !item.hold);

  const hasBumpableItems = filteredItems.some(
    (item) =>
      item.status !== 'ready' &&
      item.status !== 'served' &&
      item.status !== 'cancelled'
  );

  const elapsedSeconds = getElapsedSeconds(order.createdAt);
  const urgencyStrip = getUrgencyStripColor(elapsedSeconds);
  const urgencyGlow = getUrgencyBgGlow(elapsedSeconds);

  const hasReadyItems = filteredItems.some(
    (item) => item.status === 'ready' || item.status === 'served'
  );
  const hasCookingItems = filteredItems.some(
    (item) =>
      item.status !== 'ready' &&
      item.status !== 'served' &&
      item.status !== 'cancelled'
  );
  const isPriority = hasReadyItems && hasCookingItems;

  const allReady = filteredItems
    .filter((item) => item.status !== 'cancelled')
    .every((item) => item.status === 'ready' || item.status === 'served');

  // Multiple ready items for BUMP ALL pulse
  const readyCount = filteredItems.filter(
    (item) => item.status === 'ready' || item.status === 'served'
  ).length;
  const bumpAllPulse = readyCount >= 2;

  if (filteredItems.length === 0) return null;

  const orderTypeBadge = getOrderTypeBadge(order.type);

  return (
    <motion.div
      initial={{ opacity: 0, x: 60, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, y: -20 }}
      transition={{
        type: 'spring',
        stiffness: 200,
        damping: 20,
        delay: orderIndex * 0.05,
      }}
      layout
    >
      <Card className={`bg-zinc-800 border-zinc-700 shadow-lg border-l-4 ${urgencyStrip} ${urgencyGlow}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-black text-white">
                #{order.orderNumber}
              </span>

              {order.type === 'dine_in' && order.table ? (
                <Badge className="bg-teal-700 text-teal-100 text-base px-3 py-1 font-bold">
                  Table {order.table.number}
                </Badge>
              ) : (
                <Badge
                  className={`text-base px-3 py-1 font-bold ${orderTypeBadge.className}`}
                >
                  {orderTypeBadge.icon}
                  <span className="ml-1">{orderTypeBadge.label}</span>
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isPriority && (
                <Badge className="bg-orange-600 text-white text-sm font-bold animate-pulse">
                  <Zap className="size-3 mr-1" />
                  PRIORITY
                </Badge>
              )}
              <CircularTimer createdAt={order.createdAt} />
            </div>
          </div>

          {order.notes && (
            <p className="text-sm text-zinc-400 mt-1 italic">📝 {order.notes}</p>
          )}
        </CardHeader>

        <Separator className="bg-zinc-700" />

        {/* ALL READY banner with green particle effect */}
        {allReady && (
          <div className="relative mx-4 mt-3 mb-1 py-2 px-4 bg-green-600/20 border border-green-500/40 rounded-lg text-center overflow-hidden">
            <GreenParticles />
            <motion.span
              className="text-green-400 font-black text-lg tracking-wider flex items-center justify-center gap-2 relative z-10"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Trophy className="size-5" />
              ALL READY
              <Trophy className="size-5" />
            </motion.span>
          </div>
        )}

        <CardContent className="pt-4 space-y-4">
          {activeItems.length > 0 && (
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {activeItems.map((item) => (
                  <OrderItemRow
                    key={item.id}
                    item={item}
                    onBump={onBump}
                    onFire={onFire}
                    onViewRecipe={onViewRecipe}
                    onRecall={onRecall}
                    recentlyBumpedIds={recentlyBumpedIds}
                    bumpingItemId={bumpingItemId}
                    firedItemId={firedItemId}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          {heldItems.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2">
                <Snowflake className="size-5 text-sky-400" />
                <span className="text-lg font-bold text-amber-400">
                  ON HOLD ({heldItems.length})
                </span>
              </div>
              <div className="space-y-2">
                {heldItems.map((item) => (
                  <OrderItemRow
                    key={item.id}
                    item={item}
                    onBump={onBump}
                    onFire={onFire}
                    onViewRecipe={onViewRecipe}
                    onRecall={onRecall}
                    recentlyBumpedIds={recentlyBumpedIds}
                    bumpingItemId={bumpingItemId}
                    firedItemId={firedItemId}
                  />
                ))}
              </div>
            </div>
          )}

          {hasBumpableItems && (
            <div className="pt-2">
              <motion.div
                animate={bumpAllPulse ? { scale: [1, 1.02, 1] } : {}}
                transition={{ duration: 1, repeat: bumpAllPulse ? Infinity : 0, ease: 'easeInOut' }}
              >
                <Button
                  size="lg"
                  className="w-full bg-green-700 hover:bg-green-600 text-white font-black text-lg min-h-[56px] tracking-wide"
                  onClick={() => onBumpAll(order)}
                >
                  <Check className="size-6 mr-2" />
                  BUMP ALL
                </Button>
              </motion.div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ============ DONUT CHART (for capacity) ============
function CapacityDonut({ stationCounts, size = 36 }: { stationCounts: Record<string, number>; size?: number }) {
  const total = Object.values(stationCounts).reduce((a, b) => a + b, 0);
  const maxCapacity = STATION_CAPACITY * 3;
  const pct = maxCapacity > 0 ? total / maxCapacity : 0;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const color = pct > 0.8 ? '#ef4444' : pct > 0.5 ? '#f97316' : '#22c55e';

  // Build segments for each station
  const segments: { color: string; proportion: number }[] = [];
  if (total > 0) {
    (['Grill', 'Prep', 'Bar'] as const).forEach((s) => {
      const count = stationCounts[s] || 0;
      if (count > 0) {
        segments.push({ color: STATION_COLORS[s], proportion: count / maxCapacity });
      }
    });
  }

  let offsetAcc = 0;
  const segmentElements = segments.map((seg, i) => {
    const dashLen = seg.proportion * circumference;
    const offset = offsetAcc * circumference;
    offsetAcc += seg.proportion;
    return (
      <circle
        key={i}
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={seg.color}
        strokeWidth={strokeWidth}
        strokeDasharray={`${dashLen} ${circumference - dashLen}`}
        strokeDashoffset={-offset}
        strokeLinecap="round"
        className="transition-all duration-500"
      />
    );
  });

  return (
    <div className="relative">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        {segmentElements}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[10px] font-bold text-white">{total}</span>
      </div>
    </div>
  );
}

// ============ MAIN KITCHEN DISPLAY ============
export default function KitchenDisplay({
  stationOverride = null,
  userRole = 'server',
}: {
  stationOverride?: string | null;
  userRole?: string;
}) {
  const { orders, fetchOrders } = useRestaurantStore();
  const [activeStation, setActiveStation] = useState<Station>('All Stations');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [recipeItem, setRecipeItem] = useState<OrderItem | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sound alert system
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderFlash, setNewOrderFlash] = useState(false);
  const prevOrderCountRef = useRef(0);

  // Sort system
  const [sortBy, setSortBy] = useState<'time' | 'priority' | 'table'>('time');

  // Apply station override from URL params or user profile
  useEffect(() => {
    if (stationOverride) {
      const match = STATIONS.find(s => s.toLowerCase() === stationOverride.toLowerCase());
      if (match) setActiveStation(match);
    }
  }, [stationOverride]);

  // Recall/undo bump system
  const [recentlyBumped, setRecentlyBumped] = useState<
    Array<{ itemId: string; originalStatus: string; itemName: string; bumpedAt: Date }>
  >([]);

  // Bump history for performance stats
  const [bumpHistory, setBumpHistory] = useState<
    Array<{ itemId: string; orderCreatedAt: string; bumpedAt: Date }>
  >([]);

  // Bump/Fire animation tracking
  const [bumpingItemId, setBumpingItemId] = useState<string | null>(null);
  const [firedItemId, setFiredItemId] = useState<string | null>(null);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Digital clock
  const [currentTime, setCurrentTime] = useState(new Date());

  // Sparkline data
  const [sparklineData, setSparklineData] = useState<number[]>([]);

  // Socket.io connection state
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Build a set of recently bumped IDs for quick lookup
  const recentlyBumpedIds = useMemo(() => {
    return new Set(recentlyBumped.map((b) => b.itemId));
  }, [recentlyBumped]);

  // Filter orders: only show non-completed, non-cancelled orders
  const activeOrders = useMemo(() => {
    return orders.filter(
      (order) =>
        order.status !== 'completed' &&
        order.status !== 'cancelled'
    );
  }, [orders]);

  // Count pending items per station
  const stationCounts = useMemo(() => {
    const counts: Record<string, number> = { Grill: 0, Prep: 0, Bar: 0 };
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        if (
          item.station &&
          item.status !== 'ready' &&
          item.status !== 'served' &&
          item.status !== 'cancelled'
        ) {
          counts[item.station] = (counts[item.station] || 0) + 1;
        }
      });
    });
    return counts;
  }, [activeOrders]);

  // Total pending across all stations
  const totalPending = useMemo(() => {
    return Object.values(stationCounts).reduce((a, b) => a + b, 0);
  }, [stationCounts]);

  // Stats bar computed values
  const orderStats = useMemo(() => {
    const totalItems = activeOrders.reduce(
      (sum, o) => sum + o.items.filter((i) => i.status !== 'cancelled').length,
      0
    );
    const completedItems = activeOrders.reduce(
      (sum, o) =>
        sum +
        o.items.filter(
          (i) => i.status === 'ready' || i.status === 'served'
        ).length,
      0
    );
    const avgWaitSeconds =
      activeOrders.length > 0
        ? activeOrders.reduce(
            (sum, o) => sum + getElapsedSeconds(o.createdAt),
            0
          ) / activeOrders.length
        : 0;
    const priorityAlerts = activeOrders.filter(
      (o) => getElapsedSeconds(o.createdAt) > 15 * 60
    ).length;
    return {
      totalActive: activeOrders.length,
      avgWait: avgWaitSeconds,
      completedItems,
      totalItems,
      priorityAlerts,
    };
  }, [activeOrders]);

  // Performance stats for bottom bar
  const performanceStats = useMemo(() => {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentBumps = bumpHistory.filter(
      (b) => b.bumpedAt > oneHourAgo
    );
    const itemsBumpedLastHour = recentBumps.length;
    const avgBumpTimeSeconds =
      recentBumps.length > 0
        ? recentBumps.reduce((sum, b) => {
            const orderCreated = new Date(b.orderCreatedAt).getTime();
            const bumpedAt = b.bumpedAt.getTime();
            return sum + (bumpedAt - orderCreated) / 1000;
          }, 0) / recentBumps.length
        : 0;

    // Efficiency: items bumped within target time / total bumped
    const targetSeconds = 20 * 60;
    const onTime = recentBumps.filter((b) => {
      const elapsed = (b.bumpedAt.getTime() - new Date(b.orderCreatedAt).getTime()) / 1000;
      return elapsed <= targetSeconds;
    }).length;
    const efficiency = recentBumps.length > 0 ? (onTime / recentBumps.length) * 100 : 0;

    // Trend: compare last 5 vs previous 5
    const last10 = recentBumps.slice(-10);
    const first5 = last10.slice(0, 5);
    const last5 = last10.slice(5);
    const avgFirst5 = first5.length > 0
      ? first5.reduce((sum, b) => sum + (b.bumpedAt.getTime() - new Date(b.orderCreatedAt).getTime()) / 1000, 0) / first5.length
      : 0;
    const avgLast5 = last5.length > 0
      ? last5.reduce((sum, b) => sum + (b.bumpedAt.getTime() - new Date(b.orderCreatedAt).getTime()) / 1000, 0) / last5.length
      : 0;
    const trend: 'improving' | 'declining' | 'stable' =
      last10.length >= 6
        ? avgLast5 < avgFirst5 * 0.95
          ? 'improving'
          : avgLast5 > avgFirst5 * 1.05
            ? 'declining'
            : 'stable'
        : 'stable';

    return {
      itemsBumpedLastHour,
      avgBumpTimeSeconds,
      stationCounts,
      efficiency,
      trend,
    };
  }, [bumpHistory, stationCounts]);

  // Sorted orders
  const sortedOrders = useMemo(() => {
    return [...activeOrders].sort((a, b) => {
      switch (sortBy) {
        case 'priority': {
          const aElapsed = getElapsedSeconds(a.createdAt);
          const bElapsed = getElapsedSeconds(b.createdAt);
          return bElapsed - aElapsed;
        }
        case 'table': {
          const aTable = a.table?.number ?? 9999;
          const bTable = b.table?.number ?? 9999;
          return aTable - bTable;
        }
        case 'time':
        default: {
          const aHasHold = a.items.some((i) => i.hold);
          const bHasHold = b.items.some((i) => i.hold);
          if (aHasHold && !bHasHold) return 1;
          if (!aHasHold && bHasHold) return -1;
          return (
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
          );
        }
      }
    });
  }, [activeOrders, sortBy]);

  // Kitchen temperature gauge
  const kitchenTemp = useMemo(() => {
    const itemsPerHour = performanceStats.itemsBumpedLastHour;
    if (itemsPerHour >= 15) return { label: '🔥 Hot', color: 'text-red-400' };
    if (itemsPerHour >= 8) return { label: '♨️ Warm', color: 'text-orange-400' };
    return { label: '❄️ Cool', color: 'text-sky-400' };
  }, [performanceStats.itemsBumpedLastHour]);

  // Any station critical (>5 items)
  const isCritical = useMemo(() => {
    return Object.values(stationCounts).some((c) => c > 5);
  }, [stationCounts]);

  // Auto-refresh every 30 seconds (fallback only; primary updates via WebSocket)
  const refreshOrders = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchOrders();
      setLastUpdated(new Date());
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchOrders]);

  useEffect(() => {
    refreshOrders();
    const interval = setInterval(() => {
      refreshOrders();
    }, 30000);
    return () => clearInterval(interval);
  }, [refreshOrders]);

  // Socket.io real-time connection
  useEffect(() => {
    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[KDS] Socket connected:', socket.id);
      setSocketConnected(true);
      // Join station rooms
      socket.emit('join:station', 'all');
      socket.emit('join:station', 'grill');
      socket.emit('join:station', 'prep');
      socket.emit('join:station', 'bar');
    });

    socket.on('disconnect', () => {
      console.log('[KDS] Socket disconnected');
      setSocketConnected(false);
    });

    socket.on('connect_error', () => {
      setSocketConnected(false);
    });

    // Real-time event handlers
    socket.on('order:new', () => {
      console.log('[KDS] order:new received via WebSocket');
      // Play bell sound and flash NEW ORDER
      if (soundEnabled) {
        playBellSound();
      }
      setNewOrderFlash(true);
      setTimeout(() => setNewOrderFlash(false), 2000);
      // Refresh orders from store
      fetchOrders();
      setLastUpdated(new Date());
    });

    socket.on('order:updated', () => {
      console.log('[KDS] order:updated received via WebSocket');
      fetchOrders();
      setLastUpdated(new Date());
    });

    socket.on('item:bumped', () => {
      console.log('[KDS] item:bumped received via WebSocket');
      fetchOrders();
      setLastUpdated(new Date());
    });

    socket.on('item:fired', () => {
      console.log('[KDS] item:fired received via WebSocket');
      fetchOrders();
      setLastUpdated(new Date());
    });

    socket.on('item:recalled', () => {
      console.log('[KDS] item:recalled received via WebSocket');
      fetchOrders();
      setLastUpdated(new Date());
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [fetchOrders, soundEnabled]);

  // Digital clock update
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sparkline data update every 5 minutes
  useEffect(() => {
    const updateSparkline = () => {
      setSparklineData((prev) => {
        const newVal = performanceStats.itemsBumpedLastHour;
        const next = [...prev, newVal].slice(-12);
        return next;
      });
    };
    updateSparkline();
    const interval = setInterval(updateSparkline, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [performanceStats.itemsBumpedLastHour]);

  // Detect new orders and play sound
  useEffect(() => {
    const currentCount = activeOrders.length;
    if (
      prevOrderCountRef.current > 0 &&
      currentCount > prevOrderCountRef.current &&
      soundEnabled
    ) {
      playBellSound();
      setNewOrderFlash(true);
      setTimeout(() => setNewOrderFlash(false), 2000);
    }
    prevOrderCountRef.current = currentCount;
  }, [activeOrders.length, soundEnabled]);

  // Clean up recently bumped items after 5 seconds
  useEffect(() => {
    if (recentlyBumped.length === 0) return;
    const timer = setTimeout(() => {
      const now = Date.now();
      setRecentlyBumped((prev) =>
        prev.filter((b) => now - b.bumpedAt.getTime() < 5000)
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [recentlyBumped]);

  // Fullscreen toggle
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  // API actions
  const handleBump = useCallback(
    async (itemId: string) => {
      let originalStatus = 'pending';
      let itemName = 'Unknown';
      let orderCreatedAt = '';
      for (const order of orders) {
        const item = order.items.find((i) => i.id === itemId);
        if (item) {
          originalStatus = item.status;
          itemName = item.menuItem.name;
          orderCreatedAt = order.createdAt;
          break;
        }
      }
      // Trigger bump animation
      setBumpingItemId(itemId);
      if (soundEnabled) playDingSound();
      setTimeout(() => setBumpingItemId(null), 600);

      try {
        await fetch(`/api/orders/items/${itemId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'bump', status: 'ready' }),
        });
        setRecentlyBumped((prev) => [
          ...prev,
          {
            itemId,
            originalStatus,
            itemName,
            bumpedAt: new Date(),
          },
        ]);
        setBumpHistory((prev) => [
          ...prev,
          { itemId, orderCreatedAt, bumpedAt: new Date() },
        ]);
        await fetchOrders();
        setLastUpdated(new Date());
      } catch (e) {
        console.error('Failed to bump item:', e);
      }
    },
    [fetchOrders, orders, soundEnabled]
  );

  const handleFire = useCallback(async (itemId: string) => {
    setFiredItemId(itemId);
    setTimeout(() => setFiredItemId(null), 1000);

    try {
      await fetch(`/api/orders/items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'fire', hold: false, status: 'fired' }),
      });
      await fetchOrders();
      setLastUpdated(new Date());
    } catch (e) {
      console.error('Failed to fire item:', e);
    }
  }, [fetchOrders]);

  const handleBumpAll = useCallback(
    async (order: Order) => {
      try {
        const bumpableItems = order.items.filter(
          (item) =>
            item.status !== 'ready' &&
            item.status !== 'served' &&
            item.status !== 'cancelled'
        );
        if (soundEnabled) playDingSound();

        await Promise.all(
          bumpableItems.map((item) =>
            fetch(`/api/orders/items/${item.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'bump', status: 'ready' }),
            })
          )
        );
        const now = new Date();
        setRecentlyBumped((prev) => [
          ...prev,
          ...bumpableItems.map((item) => ({
            itemId: item.id,
            originalStatus: item.status,
            itemName: item.menuItem.name,
            bumpedAt: now,
          })),
        ]);
        setBumpHistory((prev) => [
          ...prev,
          ...bumpableItems.map((item) => ({
            itemId: item.id,
            orderCreatedAt: order.createdAt,
            bumpedAt: now,
          })),
        ]);
        await fetchOrders();
        setLastUpdated(new Date());
      } catch (e) {
        console.error('Failed to bump all items:', e);
      }
    },
    [fetchOrders, soundEnabled]
  );

  const handleRecall = useCallback(
    async (itemId: string) => {
      const bumped = recentlyBumped.find((b) => b.itemId === itemId);
      if (!bumped) return;
      try {
        await fetch(`/api/orders/items/${itemId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'recall', status: bumped.originalStatus }),
        });
        setRecentlyBumped((prev) =>
          prev.filter((b) => b.itemId !== itemId)
        );
        await fetchOrders();
        setLastUpdated(new Date());
      } catch (e) {
        console.error('Failed to recall item:', e);
      }
    },
    [fetchOrders, recentlyBumped]
  );

  const handleViewRecipe = useCallback((item: OrderItem) => {
    setRecipeItem(item);
    setRecipeOpen(true);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-zinc-900 text-white overflow-hidden relative">
      {/* ===== NEW ORDER FLASH OVERLAY ===== */}
      <AnimatePresence>
        {newOrderFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 pointer-events-none bg-amber-500/10 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.2, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="bg-amber-600 text-white px-8 py-4 rounded-xl text-3xl font-black tracking-widest shadow-2xl shadow-amber-500/50"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 0.6, repeat: 3, ease: 'easeInOut' }}
                className="flex items-center gap-3"
              >
                <Bell className="size-8" />
                NEW ORDER
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ENHANCED HEADER BAR ===== */}
      <div className="flex-shrink-0 bg-zinc-950 border-b border-zinc-700 px-4 py-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <ChefHat className="size-8 text-amber-400" />
            <h1 className="text-2xl font-black tracking-tight">
              Kitchen Display
            </h1>
            {/* LIVE / RECONNECTING indicator */}
            {socketConnected ? (
              <motion.div
                className="flex items-center gap-1.5 bg-green-600/20 border border-green-500/40 rounded-full px-3 py-1"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <motion.div
                  className="w-2 h-2 rounded-full bg-green-400"
                  animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <span className="text-green-400 text-xs font-black tracking-wider">LIVE</span>
              </motion.div>
            ) : (
              <motion.div
                className="flex items-center gap-1.5 bg-amber-600/20 border border-amber-500/40 rounded-full px-3 py-1"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <WifiOff className="w-3 h-3 text-amber-400" />
                <motion.span
                  className="text-amber-400 text-xs font-black tracking-wider"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  RECONNECTING...
                </motion.span>
              </motion.div>
            )}
            <Badge className="bg-amber-600 text-white text-sm font-bold px-3 py-1 ml-2">
              {totalPending} Pending
            </Badge>
            {/* Kitchen Temperature */}
            <span className={`text-sm font-bold ${kitchenTemp.color}`}>
              {kitchenTemp.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Digital Clock with seconds */}
            <div className="hidden sm:flex items-center gap-1.5 bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-700">
              <Clock className="size-4 text-amber-400" />
              <span className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                {currentTime.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>

            {/* Capacity Donut */}
            <div className="hidden sm:flex items-center gap-2">
              <CapacityDonut stationCounts={stationCounts} />
            </div>

            {/* Sort buttons */}
            <div className="flex items-center gap-1 bg-zinc-800 rounded-lg p-1">
              <ArrowUpDown className="size-4 text-zinc-400 ml-2" />
              {(
                [
                  { key: 'time', label: 'Time' },
                  { key: 'priority', label: 'Priority' },
                  { key: 'table', label: 'Table' },
                ] as const
              ).map((opt) => (
                <Button
                  key={opt.key}
                  size="sm"
                  variant="ghost"
                  className={`h-7 px-2.5 text-xs font-bold ${
                    sortBy === opt.key
                      ? 'bg-amber-600 text-white hover:bg-amber-500'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-700'
                  }`}
                  onClick={() => setSortBy(opt.key)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            {/* Sound toggle */}
            <Button
              variant="ghost"
              size="sm"
              className={`text-zinc-400 hover:text-white hover:bg-zinc-800 ${soundEnabled ? 'text-amber-400' : ''}`}
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? (
                <Volume2 className="size-4 mr-1" />
              ) : (
                <VolumeX className="size-4 mr-1" />
              )}
              {soundEnabled ? 'On' : 'Off'}
            </Button>

            {/* Refresh */}
            <Button
              variant="ghost"
              size="sm"
              className="text-zinc-400 hover:text-white hover:bg-zinc-800"
              onClick={refreshOrders}
              disabled={isRefreshing}
            >
              <RefreshCw
                className={`size-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`}
              />
            </Button>

            {/* Fullscreen */}
            <Button
              variant="ghost"
              size="sm"
              className="text-zinc-400 hover:text-white hover:bg-zinc-800"
              onClick={toggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize className="size-4" />
              ) : (
                <Maximize className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ===== ENHANCED STATION TABS ===== */}
      <div className="flex-shrink-0 bg-zinc-950/50 border-b border-zinc-700 px-4">
        <Tabs
          value={activeStation}
          onValueChange={(v) => setActiveStation(v as Station)}
        >
          <TabsList className="bg-zinc-800 h-auto p-1 rounded-lg">
            {STATIONS.map((station) => {
              const count =
                station === 'All Stations'
                  ? totalPending
                  : stationCounts[station] || 0;
              const isStationCritical = station !== 'All Stations' && count > 5;
              const capacity = station !== 'All Stations' ? count / STATION_CAPACITY : 0;

              return (
                <div key={station} className="flex flex-col">
                  <TabsTrigger
                    value={station}
                    className="h-10 px-4 text-base font-bold data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-md relative"
                  >
                    {station !== 'All Stations' && STATION_ICONS[station]}
                    <span>{station}</span>
                    {count > 0 && (
                      <motion.div
                        key={count}
                        initial={{ scale: 1.5 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      >
                        <Badge className="ml-1.5 bg-red-600 text-white text-xs font-bold min-w-[20px] h-5 flex items-center justify-center">
                          {count}
                        </Badge>
                      </motion.div>
                    )}
                    {isStationCritical && (
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <Badge className="ml-1 bg-red-500 text-white text-[9px] font-black px-1.5 py-0 uppercase">
                          Critical
                        </Badge>
                      </motion.div>
                    )}
                  </TabsTrigger>
                  {/* Workload progress bar under tab */}
                  {station !== 'All Stations' && (
                    <div className="h-1 mx-2 mt-0.5 rounded-full bg-zinc-700 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: STATION_COLORS[station],
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(capacity * 100, 100)}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </TabsList>
        </Tabs>
      </div>

      {/* ===== ORDER QUEUE VISUALIZATION ===== */}
      {sortedOrders.length > 0 && (
        <div className="flex-shrink-0 bg-zinc-950/70 border-b border-zinc-700/50 px-4 py-2">
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500 font-bold flex-shrink-0">QUEUE:</span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {sortedOrders.map((order, idx) => {
                const elapsed = getElapsedSeconds(order.createdAt);
                const color = getTimerRingColor(elapsed);
                const minutes = elapsed / 60;
                const isActive = idx === 0;
                return (
                  <motion.div
                    key={order.id}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: idx * 0.03, type: 'spring', stiffness: 300, damping: 20 }}
                    className={`relative flex items-center justify-center flex-shrink-0 ${
                      isActive ? 'z-10' : ''
                    }`}
                    title={`Order #${order.orderNumber} - ${formatElapsed(elapsed)}`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 ${
                        minutes > 15
                          ? 'bg-red-500/20 border-red-500 text-red-400'
                          : minutes > 10
                            ? 'bg-orange-500/20 border-orange-500 text-orange-400'
                            : minutes > 5
                              ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400'
                              : 'bg-green-500/20 border-green-500 text-green-400'
                      }`}
                    >
                      {order.orderNumber}
                    </div>
                    {isActive && (
                      <motion.div
                        className="absolute -inset-1 rounded-full border-2 border-amber-400"
                        animate={{ scale: [1, 1.15, 1], opacity: [0.8, 0.3, 0.8] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
            <div className="flex-shrink-0 text-[10px] text-zinc-500">
              Est: ~{sortedOrders.length > 0 ? Math.ceil(Math.max(...sortedOrders.map(o => getElapsedSeconds(o.createdAt))) / 60 + 10) : 0}min
            </div>
          </div>
        </div>
      )}

      {/* ===== ORDER SUMMARY STATS BAR ===== */}
      <div className="flex-shrink-0 bg-zinc-950/70 border-b border-zinc-700/50 px-4 py-2">
        <div className="flex items-center gap-6 text-sm overflow-x-auto">
          <div className="flex items-center gap-2 flex-shrink-0">
            <ChefHat className="size-4 text-amber-400" />
            <span className="text-zinc-400">Active Orders:</span>
            <span className="text-white font-bold text-base">
              {orderStats.totalActive}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Timer className="size-4 text-sky-400" />
            <span className="text-zinc-400">Avg Wait:</span>
            <span
              className={`font-bold text-base ${
                orderStats.avgWait / 60 > 15
                  ? 'text-red-400'
                  : orderStats.avgWait / 60 > 10
                    ? 'text-yellow-400'
                    : 'text-green-400'
              }`}
            >
              {formatElapsed(Math.floor(orderStats.avgWait))}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 flex-1 min-w-[200px] max-w-[300px]">
            <Check className="size-4 text-green-400" />
            <span className="text-zinc-400">Items:</span>
            <span className="text-white font-bold">
              {orderStats.completedItems}/{orderStats.totalItems}
            </span>
            <Progress
              value={
                orderStats.totalItems > 0
                  ? (orderStats.completedItems / orderStats.totalItems) * 100
                  : 0
              }
              className="h-2.5 flex-1 bg-zinc-700 [&>[data-slot=progress-indicator]]:bg-green-500"
            />
          </div>

          {orderStats.priorityAlerts > 0 && (
            <div className="flex items-center gap-2 flex-shrink-0 animate-pulse">
              <AlertCircle className="size-4 text-red-400" />
              <span className="text-zinc-400">Priority:</span>
              <Badge className="bg-red-600 text-white text-sm font-bold">
                {orderStats.priorityAlerts} {'>'}15min
              </Badge>
            </div>
          )}

          {isCritical && (
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Badge className="bg-red-600 text-white text-sm font-bold animate-pulse">
                ⚠️ STATION CRITICAL
              </Badge>
            </motion.div>
          )}
        </div>
      </div>

      {/* ===== ORDER TICKETS GRID ===== */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 auto-rows-min">
            {sortedOrders.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-zinc-500">
                <ChefHat className="size-16 mb-4 opacity-50" />
                <p className="text-2xl font-bold">No Active Orders</p>
                <p className="text-lg mt-1">
                  Waiting for new orders to come in...
                </p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {sortedOrders.map((order, idx) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    stationFilter={activeStation}
                    onBump={handleBump}
                    onFire={handleFire}
                    onBumpAll={handleBumpAll}
                    onViewRecipe={handleViewRecipe}
                    onRecall={handleRecall}
                    recentlyBumpedIds={recentlyBumpedIds}
                    bumpingItemId={bumpingItemId}
                    firedItemId={firedItemId}
                    orderIndex={idx}
                  />
                ))}
              </AnimatePresence>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* ===== RECENTLY BUMPED SECTION ===== */}
      <AnimatePresence>
        {recentlyBumped.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex-shrink-0 bg-zinc-950/80 border-t border-amber-500/30 px-4 py-2 overflow-hidden"
          >
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="text-amber-400 font-bold text-sm flex items-center gap-1.5 flex-shrink-0">
                <RotateCcw className="size-4" />
                Recently Bumped:
              </span>
              {recentlyBumped.map((b) => {
                const elapsed = Math.floor(
                  (Date.now() - b.bumpedAt.getTime()) / 1000
                );
                const remaining = Math.max(0, 5 - elapsed);
                return (
                  <div
                    key={b.itemId}
                    className="flex items-center gap-2 bg-zinc-800 rounded-md px-3 py-1.5 flex-shrink-0"
                  >
                    <span className="text-sm text-zinc-200">{b.itemName}</span>
                    <span className="text-xs text-zinc-500">
                      {remaining}s recall
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-500/10"
                      onClick={() => handleRecall(b.itemId)}
                    >
                      <RotateCcw className="size-3 mr-1" />
                      Undo
                    </Button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ENHANCED KITCHEN PERFORMANCE DASHBOARD ===== */}
      <div className="flex-shrink-0 bg-zinc-950 border-t border-zinc-700 px-4 py-2">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {/* Circular gauges */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <CircularGauge
              value={performanceStats.itemsBumpedLastHour}
              max={30}
              label="Items/hr"
              color="#22c55e"
              size={40}
            />
            <CircularGauge
              value={performanceStats.avgBumpTimeSeconds > 0 ? 20 * 60 - performanceStats.avgBumpTimeSeconds : 0}
              max={20 * 60}
              label="Avg Time"
              color={performanceStats.avgBumpTimeSeconds > 15 * 60 ? '#ef4444' : performanceStats.avgBumpTimeSeconds > 10 * 60 ? '#f97316' : '#3b82f6'}
              size={40}
            />
            <CircularGauge
              value={performanceStats.efficiency}
              max={100}
              label="Efficiency"
              color={performanceStats.efficiency >= 80 ? '#22c55e' : performanceStats.efficiency >= 50 ? '#f97316' : '#ef4444'}
              size={40}
            />
          </div>

          <Separator orientation="vertical" className="h-8 bg-zinc-700" />

          {/* Trend indicator */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <Activity className="size-4 text-zinc-400" />
            <span className="text-zinc-400">Trend:</span>
            {performanceStats.trend === 'improving' && (
              <span className="text-green-400 font-bold flex items-center gap-1">
                <TrendingUp className="size-4" />
                Improving
              </span>
            )}
            {performanceStats.trend === 'declining' && (
              <span className="text-red-400 font-bold flex items-center gap-1">
                <TrendingDown className="size-4" />
                Declining
              </span>
            )}
            {performanceStats.trend === 'stable' && (
              <span className="text-zinc-400 font-bold">Stable</span>
            )}
          </div>

          <Separator orientation="vertical" className="h-8 bg-zinc-700" />

          {/* Sparkline */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-zinc-400 text-xs">Activity:</span>
            <SparklineChart data={sparklineData} color="#22c55e" />
          </div>

          <Separator orientation="vertical" className="h-8 bg-zinc-700" />

          {/* Station workload breakdown */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-zinc-400">Workload:</span>
            <div className="flex items-center gap-2">
              {(['Grill', 'Prep', 'Bar'] as const).map((station) => {
                const count = performanceStats.stationCounts[station] || 0;
                return (
                  <Badge
                    key={station}
                    className={`text-xs font-bold ${
                      station === 'Grill'
                        ? 'bg-red-700/80 text-red-100'
                        : station === 'Prep'
                          ? 'bg-green-700/80 text-green-100'
                          : 'bg-blue-700/80 text-blue-100'
                    }`}
                  >
                    {STATION_ICONS[station]}
                    {station}: {count}
                  </Badge>
                );
              })}
            </div>
          </div>

          {/* Last updated time */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 flex-shrink-0 ml-auto">
            <Clock className="size-3" />
            <span>
              {lastUpdated.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </div>
        </div>
      </div>

      {/* ===== RECIPE VIEWER SHEET ===== */}
      <RecipeViewer
        item={recipeItem}
        open={recipeOpen}
        onOpenChange={setRecipeOpen}
      />
    </div>
  );
}
