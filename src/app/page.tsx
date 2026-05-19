'use client';

import { useEffect, useState, useMemo, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useRestaurantStore } from '@/lib/store';
import POSTerminal from '@/components/restaurant/pos/POSTerminal';
import KitchenDisplay from '@/components/restaurant/kitchen/KitchenDisplay';
import AdminPanel from '@/components/restaurant/admin/AdminPanel';
import CustomerFacing from '@/components/restaurant/customer/CustomerFacing';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  Bell,
  Loader2,
  Monitor,
  UtensilsCrossed,
  ChefHat,
  Settings,
  Users,
  Database,
  LayoutDashboard,
  DollarSign,
  ShoppingBag,
  Armchair,
  UserCheck,
  Clock,
  TrendingUp,
  ArrowRight,
  Flame,
  Star,
  Utensils,
  Activity,
  Thermometer,
  Zap,
  Wifi,
  RefreshCw,
  Server,
  HardDrive,
  Trophy,
  ChevronRight,
  Pause,
  Play,
  LogOut,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Home,
  LogIn,
} from 'lucide-react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'framer-motion';
import LoginScreen from '@/components/auth/LoginScreen';
import { canAccessSection, getAccessibleSections, getRoleInfo, getKDSStations, type UserRole, type AppSection } from '@/lib/permissions';
import { useInactivityTimeout } from '@/lib/hooks';

// ─── Seeded random number generator for consistent mock data ──
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

// ─── Animated Number Hook ──────────────────────────────────────
function useAnimatedValue(target: number, duration: number = 800) {
  const motionVal = useMotionValue(0);
  const display = useTransform(motionVal, (v: number) => {
    if (Number.isInteger(target)) return Math.round(v).toString();
    return v.toFixed(2);
  });
  const [displayValue, setDisplayValue] = useState('0');

  useEffect(() => {
    const unsubscribe = display.on('change', (v: string) => {
      setDisplayValue(v);
    });
    const controls = animate(motionVal, target, {
      duration: duration / 1000,
      ease: [0.25, 0.1, 0.25, 1],
    });
    return () => {
      controls.stop();
      unsubscribe();
    };
  }, [target, duration, motionVal, display]);

  return displayValue;
}

// ─── Sparkline Component ───────────────────────────────────────
function StatSparkline({
  data,
  gradientId,
  color,
}: {
  data: number[];
  gradientId: string;
  color: string;
}) {
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div style={{ width: 80, height: 30 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#${gradientId})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── SVG Circular Gauge Component ──────────────────────────────
function CircularGauge({
  value,
  max = 100,
  label,
  size = 120,
  strokeWidth = 10,
  colorStops,
  icon: Icon,
}: {
  value: number;
  max?: number;
  label: string;
  size?: number;
  strokeWidth?: number;
  colorStops: { threshold: number; color: string }[];
  icon: typeof Activity;
}) {
  const pct = Math.min(value / max, 1);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);

  // Determine color based on thresholds
  const color = useMemo(() => {
    for (let i = colorStops.length - 1; i >= 0; i--) {
      if (pct * 100 >= colorStops[i].threshold) return colorStops[i].color;
    }
    return colorStops[0].color;
  }, [pct, colorStops]);

  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Animated fill */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
            style={{ filter: `drop-shadow(0 0 4px ${color}40)` }}
          />
        </svg>
        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon className="w-4 h-4 mb-0.5" style={{ color }} />
          <span className="text-2xl font-bold text-gray-900 tabular-nums">
            {Math.round(pct * 100)}%
          </span>
        </div>
      </div>
      <span className="text-xs font-medium text-gray-500 text-center">{label}</span>
    </motion.div>
  );
}

// ─── Dashboard Component ───────────────────────────────────────
function DashboardView() {
  const {
    categories,
    orders,
    tables,
    employees,
    ingredients,
    setActiveSection,
    currentUser,
  } = useRestaurantStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [tickerPaused, setTickerPaused] = useState(false);
  const tickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll ticker
  useEffect(() => {
    if (tickerPaused || !tickerRef.current) return;
    const el = tickerRef.current;
    let animFrame: number;
    let lastTime = 0;
    const speed = 0.5; // pixels per frame

    const scroll = (timestamp: number) => {
      if (lastTime) {
        el.scrollLeft += speed;
        if (el.scrollLeft >= el.scrollWidth - el.clientWidth) {
          el.scrollLeft = 0;
        }
      }
      lastTime = timestamp;
      animFrame = requestAnimationFrame(scroll);
    };

    animFrame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(animFrame);
  }, [tickerPaused]);

  const activeOrders = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  );
  const occupiedTables = tables.filter(
    (t) => t.status === 'occupied' || t.status === 'bill_printed'
  );
  const openTables = tables.filter((t) => t.status === 'open');
  const activeEmployees = employees.filter((e) => e.isActive);

  // Today's revenue
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter((o) => {
    const created = new Date(o.createdAt);
    return created >= todayStart && o.paymentStatus === 'paid';
  });
  const todayRevenue = todayOrders.reduce((sum, o) => sum + o.total, 0);

  // Recent activity — last 5 orders sorted by createdAt desc
  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5),
    [orders]
  );

  // ─── Ticker orders — last 10 orders chronologically ───────
  const tickerOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10),
    [orders]
  );

  // Today's Specials — pick 3-4 featured items from various categories
  const todaysSpecials = useMemo(() => {
    const allItems = categories.flatMap((c) => c.items);
    const featured = allItems.filter(
      (i) => i.isAvailable && i.description
    );
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) /
        86400000
    );
    const pick = (arr: typeof featured, count: number) => {
      const result: typeof featured = [];
      const used = new Set<number>();
      let seed = dayOfYear;
      while (result.length < count && result.length < arr.length) {
        seed = (seed * 16807 + 7) % 2147483647;
        const idx = seed % arr.length;
        if (!used.has(idx)) {
          used.add(idx);
          result.push(arr[idx]);
        }
      }
      return result;
    };
    return pick(featured, 4);
  }, [categories]);

  // Pending kitchen items count
  const pendingKitchenItems = orders
    .filter((o) => o.status === 'pending' || o.status === 'fired' || o.status === 'preparing')
    .reduce((sum, o) => sum + o.items.filter((i) => i.status === 'pending' || i.status === 'fired').length, 0);

  // ─── 7-day sparkline data (seeded by day) ──────────────────
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );

  const sparklineData = useMemo(() => {
    const revenue: number[] = [];
    const orderCounts: number[] = [];
    const tableUtil: number[] = [];
    const staffCounts: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const seed = dayOfYear - i;
      revenue.push(Math.max(0, todayRevenue * (0.7 + seededRandom(seed * 3) * 0.6)));
      orderCounts.push(Math.max(0, Math.round(activeOrders.length * (0.6 + seededRandom(seed * 7) * 0.8))));
      tableUtil.push(Math.max(0, Math.round((occupiedTables.length / Math.max(tables.length, 1)) * 100 * (0.7 + seededRandom(seed * 11) * 0.6))));
      staffCounts.push(Math.max(1, Math.round(activeEmployees.length * (0.8 + seededRandom(seed * 13) * 0.4))));
    }
    return { revenue, orderCounts, tableUtil, staffCounts };
  }, [dayOfYear, todayRevenue, activeOrders.length, occupiedTables.length, tables.length, activeEmployees.length]);

  // ─── Hourly revenue data ───────────────────────────────────
  const hourlyRevenueData = useMemo(() => {
    const hours = [];
    const currentHour = currentTime.getHours();
    for (let h = 8; h <= 22; h++) {
      const seed = dayOfYear * 100 + h;
      const lunchBump = Math.exp(-Math.pow(h - 12, 2) / 8);
      const dinnerBump = Math.exp(-Math.pow(h - 19, 2) / 8);
      const base = todayRevenue / 14;
      const hourRevenue = h <= currentHour
        ? Math.max(0, base * (0.3 + lunchBump * 1.5 + dinnerBump * 2 + seededRandom(seed) * 0.5))
        : 0;
      hours.push({
        hour: h <= 12 ? `${h}AM` : `${h - (h > 12 ? 12 : 0)}PM`,
        hourLabel: h === 8 ? '8AM' : h === 12 ? '12PM' : h === 17 ? '5PM' : h === 22 ? '10PM' : '',
        revenue: Math.round(hourRevenue * 100) / 100,
      });
    }
    hours.forEach((h, i) => {
      const hr = i + 8;
      if (hr < 12) h.hour = `${hr}AM`;
      else if (hr === 12) h.hour = '12PM';
      else h.hour = `${hr - 12}PM`;
    });
    return hours;
  }, [dayOfYear, todayRevenue, currentTime]);

  const peakHour = useMemo(() => {
    let max = 0;
    let maxIdx = 0;
    hourlyRevenueData.forEach((h, i) => {
      if (h.revenue > max) {
        max = h.revenue;
        maxIdx = i;
      }
    });
    return { index: maxIdx, revenue: max, label: hourlyRevenueData[maxIdx]?.hour || '' };
  }, [hourlyRevenueData]);

  // ─── Weather-style status ──────────────────────────────────
  const restaurantStatus = useMemo(() => {
    const orderCount = activeOrders.length;
    if (orderCount >= 8) return { label: 'Rush Hour', emoji: '🔴', color: 'text-red-600', bg: 'bg-red-50', waitMin: 25, waitMax: 40 };
    if (orderCount >= 4) return { label: 'Moderate', emoji: '🟡', color: 'text-amber-600', bg: 'bg-amber-50', waitMin: 10, waitMax: 20 };
    return { label: 'Quiet', emoji: '🔵', color: 'text-sky-600', bg: 'bg-sky-50', waitMin: 5, waitMax: 10 };
  }, [activeOrders.length]);

  const kitchenTemp = useMemo(() => {
    const activeItems = pendingKitchenItems;
    if (activeItems >= 20) return { label: '🔥 Hot', value: activeItems };
    if (activeItems >= 10) return { label: '♨️ Warm', value: activeItems };
    return { label: '❄️ Cool', value: activeItems };
  }, [pendingKitchenItems]);

  // ─── Quick access busyness percentages ─────────────────────
  const busynessPcts = useMemo(() => ({
    pos: tables.length > 0 ? Math.round((occupiedTables.length / tables.length) * 100) : 0,
    kitchen: Math.min(100, Math.round((pendingKitchenItems / 30) * 100)),
    admin: ingredients.length > 0 ? Math.round((ingredients.filter((ing) => ing.quantity <= ing.lowThreshold).length / ingredients.length) * 100) : 0,
    customer: orders.length > 0 ? Math.round((orders.filter((o) => o.type === 'takeout' || o.type === 'delivery').length / Math.max(orders.length, 1)) * 100) : 0,
  }), [occupiedTables.length, tables.length, pendingKitchenItems, ingredients, orders]);

  // ─── KPI Gauge values ──────────────────────────────────────
  const kitchenLoad = useMemo(() => {
    const kitchenCapacity = 30; // max items kitchen can handle
    return Math.min(100, Math.round((pendingKitchenItems / kitchenCapacity) * 100));
  }, [pendingKitchenItems]);

  const tableUtilization = useMemo(() => {
    if (tables.length === 0) return 0;
    return Math.round(((occupiedTables.length) / tables.length) * 100);
  }, [occupiedTables.length, tables.length]);

  const staffCoverage = useMemo(() => {
    const neededStaff = 8; // ideal staffing level
    return Math.min(100, Math.round((activeEmployees.length / neededStaff) * 100));
  }, [activeEmployees.length]);

  // ─── Sales Leaderboard ─────────────────────────────────────
  const salesLeaderboard = useMemo(() => {
    const itemMap = new Map<string, { name: string; category: string; units: number; revenue: number }>();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const key = item.menuItemId;
        const existing = itemMap.get(key);
        const cat = categories.find((c) => c.items.some((i) => i.id === item.menuItemId));
        if (existing) {
          existing.units += item.quantity;
          existing.revenue += item.quantity * item.unitPrice;
        } else {
          itemMap.set(key, {
            name: item.menuItem?.name || 'Unknown',
            category: cat?.name || 'Other',
            units: item.quantity,
            revenue: item.quantity * item.unitPrice,
          });
        }
      });
    });
    return [...itemMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [orders, categories]);

  const maxLeaderRevenue = salesLeaderboard.length > 0 ? salesLeaderboard[0].revenue : 1;

  // ─── Animated number values ────────────────────────────────
  const animatedRevenue = useAnimatedValue(todayRevenue, 800);
  const animatedOrders = useAnimatedValue(activeOrders.length, 600);
  const animatedTables = useAnimatedValue(openTables.length, 600);
  const animatedStaff = useAnimatedValue(activeEmployees.length, 600);

  const stats = [
    {
      label: "Today's Revenue",
      rawValue: todayRevenue,
      value: `$${animatedRevenue}`,
      icon: DollarSign,
      color: 'from-emerald-500 to-emerald-600',
      bgLight: 'bg-emerald-50',
      textColor: 'text-emerald-700',
      trend: '+12%',
      sparkData: sparklineData.revenue,
      sparkColor: '#10b981',
      sparkGradId: 'sparkRevenue',
    },
    {
      label: 'Active Orders',
      rawValue: activeOrders.length,
      value: animatedOrders,
      icon: ShoppingBag,
      color: 'from-amber-500 to-amber-600',
      bgLight: 'bg-amber-50',
      textColor: 'text-amber-700',
      trend: `${activeOrders.filter((o) => o.status === 'pending').length} pending`,
      sparkData: sparklineData.orderCounts,
      sparkColor: '#f59e0b',
      sparkGradId: 'sparkOrders',
    },
    {
      label: 'Open Tables',
      rawValue: openTables.length,
      value: animatedTables,
      icon: Armchair,
      color: 'from-sky-500 to-sky-600',
      bgLight: 'bg-sky-50',
      textColor: 'text-sky-700',
      trend: `${occupiedTables.length} occupied`,
      sparkData: sparklineData.tableUtil,
      sparkColor: '#0ea5e9',
      sparkGradId: 'sparkTables',
    },
    {
      label: 'Staff On Duty',
      rawValue: activeEmployees.length,
      value: animatedStaff,
      icon: UserCheck,
      color: 'from-violet-500 to-violet-600',
      bgLight: 'bg-violet-50',
      textColor: 'text-violet-700',
      trend: `${employees.length} total`,
      sparkData: sparklineData.staffCounts,
      sparkColor: '#8b5cf6',
      sparkGradId: 'sparkStaff',
    },
  ];

  const sectionCards = [
    {
      id: 'pos' as const,
      label: 'POS Terminal',
      icon: Monitor,
      description: 'Take orders & process payments',
      gradient: 'from-emerald-500 via-emerald-600 to-teal-700',
      keyStat: `${activeOrders.length} active orders`,
      keyStatIcon: ShoppingBag,
      busyness: busynessPcts.pos,
      busynessColor: 'bg-emerald-400',
    },
    {
      id: 'kitchen' as const,
      label: 'Kitchen Display',
      icon: ChefHat,
      description: 'KDS & order queue management',
      gradient: 'from-amber-500 via-orange-500 to-red-500',
      keyStat: `${pendingKitchenItems} pending items`,
      keyStatIcon: Flame,
      busyness: busynessPcts.kitchen,
      busynessColor: 'bg-amber-400',
    },
    {
      id: 'admin' as const,
      label: 'Back Office',
      icon: Settings,
      description: 'Menu, inventory, reports & staff',
      gradient: 'from-slate-600 via-slate-700 to-gray-800',
      keyStat: `${categories.length} menu categories`,
      keyStatIcon: UtensilsCrossed,
      busyness: busynessPcts.admin,
      busynessColor: 'bg-slate-400',
    },
    {
      id: 'customer' as const,
      label: 'Customer Portal',
      icon: Users,
      description: 'Digital menu, ordering & loyalty',
      gradient: 'from-violet-500 via-purple-500 to-fuchsia-600',
      keyStat: `${orders.filter((o) => o.type === 'takeout' || o.type === 'delivery').length} online orders`,
      keyStatIcon: Star,
      busyness: busynessPcts.customer,
      busynessColor: 'bg-violet-400',
    },
  ];

  const orderStatusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    fired: 'bg-orange-100 text-orange-700',
    preparing: 'bg-sky-100 text-sky-700',
    ready: 'bg-emerald-100 text-emerald-700',
    completed: 'bg-gray-100 text-gray-600',
    cancelled: 'bg-red-100 text-red-700',
  };

  // ─── Order type color mapping for ticker ───────────────────
  const orderTypeColors: Record<string, { bg: string; text: string; border: string; dot: string }> = {
    dine_in: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
    takeout: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    delivery: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', dot: 'bg-sky-500' },
    drive_thru: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', dot: 'bg-violet-500' },
  };

  const orderTypeLabel: Record<string, string> = {
    dine_in: 'Dine-In',
    takeout: 'Takeout',
    delivery: 'Delivery',
    drive_thru: 'Drive-Thru',
  };

  const hasPendingOrders = activeOrders.some(
    (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'fired'
  );

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

  // Filter section cards based on user permissions
  const accessibleSectionCards = sectionCards.filter(card =>
    currentUser ? canAccessSection(currentUser.role as UserRole, card.id) : true
  );

  // ─── Medal emojis for leaderboard ──────────────────────────
  const medals = ['🥇', '🥈', '🥉', '4', '5'];

  return (
    <div className="min-h-full flex flex-col">
      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Header with Time + Status Widget */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Good {currentTime.getHours() < 12 ? 'Morning' : currentTime.getHours() < 17 ? 'Afternoon' : 'Evening'} 👋
              </h1>
              <p className="text-gray-500 mt-1">{formatDate(currentTime)}</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Weather-Style Status Widget */}
              <motion.div
                className={`flex items-center gap-2.5 ${restaurantStatus.bg} border border-gray-200/60 rounded-2xl px-4 py-2.5 shadow-sm`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
              >
                <span className="text-lg">{restaurantStatus.emoji}</span>
                <div className="flex flex-col">
                  <span className={`text-sm font-bold ${restaurantStatus.color}`}>
                    {restaurantStatus.label}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-gray-500">
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      ~{restaurantStatus.waitMin}-{restaurantStatus.waitMax}m wait
                    </span>
                    <span className="text-gray-300">·</span>
                    <span className="flex items-center gap-0.5">
                      <Thermometer className="w-2.5 h-2.5" />
                      {kitchenTemp.label} ({kitchenTemp.value}/hr)
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Live Clock */}
              <motion.div
                className="flex items-center gap-3 bg-white/80 backdrop-blur-md border border-gray-200 rounded-2xl px-5 py-3 shadow-sm"
                whileHover={{ scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              >
                <Clock className="w-5 h-5 text-emerald-600" />
                <span className="text-2xl font-mono font-bold text-gray-900 tabular-nums">
                  {formatTime(currentTime)}
                </span>
              </motion.div>
            </div>
          </motion.div>

          {/* ─── LIVE ORDER TICKER ──────────────────────────────── */}
          {tickerOrders.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="relative"
            >
              {/* Desktop: horizontal ticker */}
              <div className="hidden sm:block">
                <div className="flex items-center gap-3 bg-gray-900 rounded-2xl px-4 py-2.5 overflow-hidden">
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <motion.span
                      className="relative flex h-2.5 w-2.5"
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                    </motion.span>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Live Orders</span>
                    <button
                      onClick={() => setTickerPaused(!tickerPaused)}
                      className="ml-1 p-0.5 rounded hover:bg-white/10 transition-colors"
                    >
                      {tickerPaused ? (
                        <Play className="w-3 h-3 text-gray-400" />
                      ) : (
                        <Pause className="w-3 h-3 text-gray-400" />
                      )}
                    </button>
                  </div>
                  <div
                    ref={tickerRef}
                    className="flex-1 overflow-hidden"
                    onMouseEnter={() => setTickerPaused(true)}
                    onMouseLeave={() => setTickerPaused(false)}
                  >
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <AnimatePresence mode="popLayout">
                        {tickerOrders.map((order, idx) => {
                          const typeColor = orderTypeColors[order.type] || orderTypeColors.dine_in;
                          return (
                            <motion.div
                              key={order.id}
                              initial={{ opacity: 0, x: 40 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -40 }}
                              transition={{ delay: idx * 0.05, duration: 0.3 }}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${typeColor.bg} ${typeColor.border}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${typeColor.dot}`} />
                              <span className={`text-xs font-semibold ${typeColor.text}`}>
                                #{order.orderNumber}
                              </span>
                              <span className="text-xs text-gray-500">
                                {orderTypeLabel[order.type] || order.type}
                                {order.table ? ` · Table ${order.table.number}` : ''}
                              </span>
                              <span className="text-xs font-bold text-gray-900">
                                ${order.total.toFixed(2)}
                              </span>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </div>
              {/* Mobile: vertical ticker */}
              <div className="sm:hidden">
                <div className="bg-gray-900 rounded-2xl px-3 py-2.5">
                  <div className="flex items-center gap-2 mb-2">
                    <motion.span
                      className="relative flex h-2 w-2"
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </motion.span>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Live Orders</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                    {tickerOrders.map((order, idx) => {
                      const typeColor = orderTypeColors[order.type] || orderTypeColors.dine_in;
                      return (
                        <motion.div
                          key={order.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05, duration: 0.2 }}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${typeColor.bg} ${typeColor.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${typeColor.dot}`} />
                          <span className={`text-[11px] font-semibold ${typeColor.text}`}>
                            #{order.orderNumber}
                          </span>
                          <span className="text-[11px] text-gray-500 truncate">
                            {orderTypeLabel[order.type] || order.type}
                            {order.table ? ` · T${order.table.number}` : ''}
                          </span>
                          <span className="text-[11px] font-bold text-gray-900 ml-auto flex-shrink-0">
                            ${order.total.toFixed(2)}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Stats Bar with Sparklines — mobile: horizontal scroll, desktop: grid */}
          <div className="flex lg:grid lg:grid-cols-4 gap-4 overflow-x-auto pb-2 lg:pb-0 snap-x snap-mandatory custom-scrollbar">
            {stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1, duration: 0.4 }}
                className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow min-w-[200px] lg:min-w-0 snap-start"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">
                      {stat.label}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                      {stat.value}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatSparkline
                      data={stat.sparkData}
                      gradientId={stat.sparkGradId}
                      color={stat.sparkColor}
                    />
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md`}
                    >
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-3">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  <span className={`text-xs font-medium ${stat.textColor}`}>
                    {stat.trend}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ─── KPI GAUGES ─────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5 }}
            className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Real-Time KPIs
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div className="flex flex-col items-center">
                <CircularGauge
                  value={kitchenLoad}
                  label="Kitchen Load"
                  icon={Flame}
                  colorStops={[
                    { threshold: 0, color: '#10b981' },
                    { threshold: 50, color: '#f59e0b' },
                    { threshold: 80, color: '#ef4444' },
                  ]}
                />
                <p className="text-[10px] text-gray-400 mt-1">{pendingKitchenItems} items pending</p>
              </div>
              <div className="flex flex-col items-center">
                <CircularGauge
                  value={tableUtilization}
                  label="Table Utilization"
                  icon={Armchair}
                  colorStops={[
                    { threshold: 0, color: '#10b981' },
                    { threshold: 70, color: '#f59e0b' },
                    { threshold: 90, color: '#ef4444' },
                  ]}
                />
                <p className="text-[10px] text-gray-400 mt-1">{occupiedTables.length}/{tables.length} tables</p>
              </div>
              <div className="flex flex-col items-center">
                <CircularGauge
                  value={staffCoverage}
                  label="Staff Coverage"
                  icon={UserCheck}
                  colorStops={[
                    { threshold: 0, color: '#ef4444' },
                    { threshold: 60, color: '#f59e0b' },
                    { threshold: 80, color: '#10b981' },
                  ]}
                />
                <p className="text-[10px] text-gray-400 mt-1">{activeEmployees.length} active / 8 needed</p>
              </div>
            </div>
          </motion.div>

          {/* Quick Access Section Cards with Gradient Shift + Progress Bars */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-emerald-600" />
              Quick Access
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {accessibleSectionCards.map((card, idx) => (
                <motion.button
                  key={card.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1, duration: 0.4 }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveSection(card.id)}
                  className="relative overflow-hidden rounded-2xl text-left shadow-md hover:shadow-xl transition-shadow group"
                >
                  <div
                    className={`bg-gradient-to-br ${card.gradient} p-5 sm:p-6 text-white min-h-[160px] flex flex-col justify-between animate-gradient-shift`}
                    style={{
                      backgroundSize: '200% 200%',
                      animation: `gradientShift ${6 + idx * 2}s ease infinite`,
                    }}
                  >
                    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
                    <div className="absolute -right-2 -bottom-8 w-20 h-20 rounded-full bg-white/5" />

                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                          <card.icon className="w-5 h-5" />
                        </div>
                        <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-0 group-hover:translate-x-1 transition-transform" />
                      </div>
                      <h3 className="text-lg font-bold">{card.label}</h3>
                      <p className="text-sm text-white/80 mt-1">
                        {card.description}
                      </p>
                    </div>

                    <div className="relative z-10 mt-3 flex flex-col gap-2">
                      <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-2">
                        <card.keyStatIcon className="w-3.5 h-3.5" />
                        <span className="text-sm font-medium">{card.keyStat}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                          <motion.div
                            className={`h-full ${card.busynessColor} rounded-full`}
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(card.busyness, 100)}%` }}
                            transition={{ delay: 0.5 + idx * 0.1, duration: 0.8, ease: 'easeOut' }}
                          />
                        </div>
                        <span className="text-[10px] text-white/60 font-medium">
                          {card.busyness}%
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Hourly Revenue Mini-Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5 }}
            className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                Hourly Revenue
              </h2>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Today</span>
                <span className="text-emerald-600 font-semibold">${todayRevenue.toFixed(2)}</span>
              </div>
            </div>
            <div className="h-36 sm:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyRevenueData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="hourlyRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `$${v}`}
                    width={45}
                  />
                  <RechartsTooltip
                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Revenue']}
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 12,
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#hourlyRevenueGrad)"
                    dot={false}
                    activeDot={{
                      r: 5,
                      fill: '#10b981',
                      stroke: '#fff',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {peakHour.revenue > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-1 text-xs font-medium">
                  <Zap className="w-3 h-3" />
                  Peak: {peakHour.label} (${peakHour.revenue.toFixed(2)})
                </div>
              </div>
            )}
          </motion.div>

          {/* ─── Recent Activity + Today's Specials + Sales Leaderboard ─── */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Recent Activity Feed */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-3"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-500" />
                Recent Activity
                {hasPendingOrders && (
                  <motion.span
                    className="relative flex h-3 w-3"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500" />
                  </motion.span>
                )}
                {hasPendingOrders && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="inline-flex items-center gap-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                  >
                    <Wifi className="w-2 h-2" />
                    LIVE
                  </motion.span>
                )}
              </h2>
              <div className="relative bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {hasPendingOrders && (
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <motion.div
                      className="absolute inset-0 opacity-[0.02]"
                      style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1px, transparent 0)`,
                        backgroundSize: '24px 24px',
                      }}
                      animate={{
                        backgroundPositionX: ['0px', '24px'],
                        backgroundPositionY: ['0px', '24px'],
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                    />
                  </div>
                )}
                {recentOrders.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 relative z-10">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>No orders yet today</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-50 relative z-10">
                    {recentOrders.map((order, idx) => (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + idx * 0.08, duration: 0.3 }}
                        className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${
                            order.type === 'dine_in'
                              ? 'bg-emerald-100 text-emerald-700'
                              : order.type === 'takeout'
                              ? 'bg-amber-100 text-amber-700'
                              : order.type === 'delivery'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-violet-100 text-violet-700'
                          }`}
                        >
                          #
                          {order.orderNumber}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 text-sm">
                              {order.type === 'dine_in'
                                ? 'Dine-In'
                                : order.type === 'takeout'
                                ? 'Takeout'
                                : order.type === 'delivery'
                                ? 'Delivery'
                                : 'Drive-Thru'}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                orderStatusColors[order.status] ||
                                'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {order.status.charAt(0).toUpperCase() +
                                order.status.slice(1)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {order.items.length} item
                            {order.items.length !== 1 ? 's' : ''}
                            {order.table
                              ? ` · Table ${order.table.number}`
                              : ''}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-semibold text-gray-900 text-sm">
                            ${order.total.toFixed(2)}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {new Date(order.createdAt).toLocaleTimeString(
                              'en-US',
                              { hour: '2-digit', minute: '2-digit' }
                            )}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
                {recentOrders.length > 0 && (
                  <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 relative z-10">
                    <button
                      onClick={() => setActiveSection('admin')}
                      className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                    >
                      View all orders
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right column: Today's Specials + Sales Leaderboard */}
            <div className="lg:col-span-2 space-y-6">
              {/* Today's Specials */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5 }}
              >
                <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-red-500" />
                  Today&apos;s Specials
                </h2>
                <div className="space-y-3">
                  {todaysSpecials.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.08, duration: 0.3 }}
                      className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                          <Utensils className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-semibold text-gray-900 text-sm truncate">
                              {item.name}
                            </h3>
                            <span className="text-sm font-bold text-emerald-600 whitespace-nowrap">
                              ${item.price.toFixed(2)}
                            </span>
                          </div>
                          {item.description && (
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 mt-2">
                            <Clock className="w-3 h-3 text-gray-400" />
                            <span className="text-[10px] text-gray-400">
                              {item.preparationTime} min
                            </span>
                            {item.allergens && (
                              <span className="text-[10px] text-amber-500 ml-2">
                                ⚠ Allergens
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {todaysSpecials.length === 0 && (
                    <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm p-8 text-center text-gray-400">
                      <Utensils className="w-10 h-10 mx-auto mb-2 opacity-50" />
                      <p>No specials today</p>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* ─── SALES LEADERBOARD ─────────────────────────────── */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  Top Sellers
                </h2>
                <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
                  {salesLeaderboard.length === 0 ? (
                    <div className="text-center text-gray-400 py-6">
                      <Trophy className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No sales data yet</p>
                    </div>
                  ) : (
                    salesLeaderboard.map((item, idx) => (
                      <motion.div
                        key={item.name}
                        initial={{ opacity: 0, x: 15 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.08, duration: 0.3 }}
                        className="flex items-center gap-3"
                      >
                        {/* Rank / Medal */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                          idx === 0 ? 'bg-amber-100 text-amber-700' :
                          idx === 1 ? 'bg-gray-100 text-gray-600' :
                          idx === 2 ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-50 text-gray-400'
                        }`}>
                          {idx < 3 ? medals[idx] : medals[idx]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-gray-900 truncate">{item.name}</span>
                            <span className="text-xs font-bold text-emerald-600 flex-shrink-0">${item.revenue.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-gray-400">{item.category}</span>
                            <span className="text-[10px] text-gray-300">·</span>
                            <span className="text-[10px] text-gray-400">{item.units} sold</span>
                          </div>
                          {/* Relative sales bar */}
                          <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full"
                              initial={{ width: 0 }}
                              whileInView={{ width: `${(item.revenue / maxLeaderRevenue) * 100}%` }}
                              viewport={{ once: true }}
                              transition={{ delay: 0.3 + idx * 0.1, duration: 0.6, ease: 'easeOut' }}
                            />
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── ENHANCED FOOTER ──────────────────────────────────────── */}
      <footer className="mt-auto border-t border-gray-100 bg-white/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[10px] sm:text-xs text-gray-400">
            {/* Left: System status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <motion.span
                  className="w-2 h-2 rounded-full bg-emerald-500"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="font-medium text-emerald-600">All Systems Operational</span>
              </div>
              <div className="hidden sm:flex items-center gap-1">
                <Server className="w-3 h-3" />
                <span>API: <span className="text-emerald-500 font-medium">~22ms</span></span>
              </div>
            </div>
            {/* Right: Sync info + version */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                <span>Synced {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1">
                <HardDrive className="w-3 h-3" />
                <span>DB: 2.4 MB</span>
              </div>
              <span className="text-gray-300">v2.1.0</span>
            </div>
          </div>
        </div>
      </footer>

      {/* CSS animations */}
      <style jsx global>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
      `}</style>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────
// ─── Helper: Get the default section for a role after login ───
function getDefaultSectionForRole(role: UserRole, kdsStation?: string | null): {
  section: AppSection;
  station?: string | null;
} {
  switch (role) {
    case 'owner':
    case 'admin':
    case 'manager':
      return { section: 'dashboard' };
    case 'cashier':
      return { section: 'pos' };
    case 'server':
      return { section: 'pos' };
    case 'chef':
      return { section: 'kitchen', station: kdsStation || 'grill' };
    case 'bartender':
      return { section: 'kitchen', station: 'bar' };
    case 'host':
      return { section: 'customer' };
    case 'expeditor':
      return { section: 'kitchen', station: 'all' };
    default:
      return { section: 'dashboard' };
  }
}

// ─── Access Denied View ────────────────────────────────────────
function AccessDeniedView({
  role,
  section,
  onGoDashboard,
  onLogout,
}: {
  role: UserRole;
  section: AppSection;
  onGoDashboard: () => void;
  onLogout: () => void;
}) {
  const roleInfo = getRoleInfo(role);
  const sectionLabels: Record<AppSection, string> = {
    dashboard: 'Dashboard',
    pos: 'POS Terminal',
    kitchen: 'Kitchen Display',
    admin: 'Admin Panel',
    customer: 'Customer Portal',
  };

  return (
    <div className="h-full flex items-center justify-center bg-gray-50 p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full text-center"
      >
        <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <ShieldAlert className="w-10 h-10 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-500 mb-6">
          Your role ({roleInfo.emoji} {roleInfo.label}) does not have access to the{' '}
          <span className="font-semibold text-gray-700">{sectionLabels[section]}</span>.
          Contact your manager for assistance.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={onGoDashboard}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
          >
            <Home className="w-4 h-4" />
            Go to Dashboard
          </Button>
          <Button
            variant="outline"
            onClick={onLogout}
            className="gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Page wrapper with Suspense for useSearchParams ──────────────
export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-gray-50">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            <span className="text-sm text-gray-500">Loading RestaurantOS...</span>
          </div>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const {
    activeSection,
    setActiveSection,
    isLoading,
    fetchAllData,
    seedDatabase,
    notifications,
    categories,
    orders,
    tables,
    employees,
    isAuthenticated,
    currentUser,
    logout,
    kdsStationOverride,
    setKdsStationOverride,
    login,
  } = useRestaurantStore();

  const [isSeeded, setIsSeeded] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isKdsFullscreen, setIsKdsFullscreen] = useState(() => {
    // Auto-enter KDS fullscreen if ?fullscreen=true
    try {
      return searchParams.get('fullscreen') === 'true';
    } catch { return false; }
  });
  const [showStaffLogin, setShowStaffLogin] = useState(false);
  const hasRedirectedRef = useRef(false);

  // ─── Read URL params on mount and when they change ─────────
  const viewParam = searchParams.get('view') as AppSection | null;
  const stationParam = searchParams.get('station');
  const fullscreenParam = searchParams.get('fullscreen');

  // Determine if this is a customer-only public access
  const isCustomerPublicAccess = viewParam === 'customer' && !isAuthenticated;

  // Sync URL params to store on initial load / param change
  useEffect(() => {
    if (!viewParam) return;
    const validViews: AppSection[] = ['dashboard', 'pos', 'kitchen', 'admin', 'customer'];
    if (validViews.includes(viewParam)) {
      setActiveSection(viewParam);
    }
    if (stationParam) {
      setKdsStationOverride(stationParam);
    }
  }, [viewParam, stationParam, setActiveSection, setKdsStationOverride]);

  // Sync store activeSection back to URL when changed by internal components (e.g. DashboardView)
  const prevSectionRef = useRef(activeSection);
  useEffect(() => {
    if (prevSectionRef.current === activeSection) return;
    prevSectionRef.current = activeSection;
    // Only update URL if the URL doesn't already match
    if (viewParam !== activeSection) {
      const params = new URLSearchParams();
      params.set('view', activeSection);
      if (activeSection === 'kitchen' && kdsStationOverride) {
        params.set('station', kdsStationOverride);
      }
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }, [activeSection, kdsStationOverride, viewParam, router]);

  // Request browser fullscreen when KDS fullscreen mode is active
  useEffect(() => {
    if (isKdsFullscreen && !document.fullscreenElement) {
      try {
        document.documentElement.requestFullscreen?.();
      } catch {
        // Browser may reject without user gesture, that's OK
      }
    }
  }, [isKdsFullscreen]);

  // ─── Reset redirect ref on logout ─────────────────────────
  useEffect(() => {
    if (!isAuthenticated) {
      hasRedirectedRef.current = false;
    }
  }, [isAuthenticated]);

  // ─── Auto-redirect after login based on role ───────────────
  useEffect(() => {
    if (!isAuthenticated || !currentUser || hasRedirectedRef.current) return;

    // If URL already specifies a view, respect it
    if (viewParam) {
      hasRedirectedRef.current = true;
      return;
    }

    const { section, station } = getDefaultSectionForRole(
      currentUser.role as UserRole,
      currentUser.kdsStation
    );

    // Set the section in the store
    setActiveSection(section);
    if (station) {
      setKdsStationOverride(station);
    }

    // Update URL to reflect the redirect
    const params = new URLSearchParams();
    params.set('view', section);
    if (station) params.set('station', station);
    router.replace(`?${params.toString()}`, { scroll: false });

    hasRedirectedRef.current = true;
  }, [isAuthenticated, currentUser, viewParam, setActiveSection, setKdsStationOverride, router]);

  // ─── Sync store changes back to URL ───────────────────────
  const handleSetActiveSection = useCallback(
    (section: AppSection) => {
      setActiveSection(section);
      const params = new URLSearchParams();
      params.set('view', section);
      if (section === 'kitchen' && kdsStationOverride) {
        params.set('station', kdsStationOverride);
      }
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [setActiveSection, kdsStationOverride, router]
  );

  // ─── Inactivity auto-logout ───────────────────────────────
  const handleInactivityLogout = useCallback(() => {
    logout();
    // Clear URL params back to just /
    router.replace('/', { scroll: false });
  }, [logout, router]);

  useInactivityTimeout({
    timeout: 5 * 60 * 1000,
    warningAt: 4 * 60 * 1000,
    onTimeout: handleInactivityLogout,
    enabled: isAuthenticated && !isCustomerPublicAccess,
  });

  // ─── KDS Fullscreen toggle ────────────────────────────────
  const toggleKdsFullscreen = useCallback(() => {
    if (!isKdsFullscreen) {
      setIsKdsFullscreen(true);
      try {
        document.documentElement.requestFullscreen?.();
      } catch {
        // May fail without user gesture
      }
    } else {
      setIsKdsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
    }
  }, [isKdsFullscreen]);

  // Listen for browser fullscreen exit (e.g. user presses Esc)
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isKdsFullscreen) {
        setIsKdsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [isKdsFullscreen]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    // Only fetch data after user is authenticated
    if (!isAuthenticated) return;
    const init = async () => {
      await fetchAllData();
      const state = useRestaurantStore.getState();
      if (state.categories.length === 0) {
        setIsSeeded(false);
      } else {
        setIsSeeded(true);
      }
    };
    init();
  }, [isAuthenticated, fetchAllData]);

  const handleSeed = async () => {
    setIsSeeding(true);
    await seedDatabase();
    setIsSeeded(true);
    setIsSeeding(false);
  };

  const handleLogout = useCallback(() => {
    logout();
    router.replace('/', { scroll: false });
  }, [logout, router]);

  // ─── CUSTOMER PUBLIC ACCESS MODE ──────────────────────────
  // If ?view=customer and not authenticated, show CustomerFacing without login
  if (isCustomerPublicAccess && !showStaffLogin) {
    return (
      <div className="h-screen flex flex-col relative">
        <div className="flex-1 overflow-auto">
          <CustomerFacing />
        </div>
        {/* Small "Staff Login" button in corner */}
        <button
          onClick={() => setShowStaffLogin(true)}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full shadow-lg text-gray-500 hover:text-gray-700 hover:bg-white transition-all text-xs font-medium"
        >
          <LogIn className="w-3.5 h-3.5" />
          Staff Login
        </button>
      </div>
    );
  }

  // ─── KDS STANDALONE FULLSCREEN MODE ───────────────────────
  if (isKdsFullscreen && activeSection === 'kitchen') {
    return (
      <div className="h-screen w-screen bg-zinc-950 relative overflow-hidden">
        <KitchenDisplay
          stationOverride={kdsStationOverride || (currentUser?.kdsStation ?? null)}
          userRole={currentUser?.role as UserRole ?? 'server'}
        />
        {/* Small floating exit button */}
        <button
          onClick={toggleKdsFullscreen}
          className="fixed top-4 right-4 z-[100] flex items-center gap-2 px-3 py-2 bg-zinc-800/90 backdrop-blur-sm border border-zinc-700 rounded-lg shadow-xl text-zinc-300 hover:text-white hover:bg-zinc-700 transition-all text-sm font-medium"
        >
          <Minimize2 className="w-4 h-4" />
          Exit Fullscreen
        </button>
      </div>
    );
  }

  // ─── Auth gate: if not authenticated, show login screen ───
  if (!isAuthenticated || !currentUser) {
    return <LoginScreen />;
  }

  // ─── Show seed prompt if no data (after auth) ─────────────
  if (!isSeeded && !isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50">
        <div className="text-center max-w-md p-8">
          <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <UtensilsCrossed className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            RestaurantOS
          </h1>
          <p className="text-gray-500 mb-8">
            Complete Restaurant Management System
          </p>
          <p className="text-sm text-gray-400 mb-6">
            No menu data found. Click below to seed the database with sample
            restaurant data including menu items, tables, employees, orders, and
            more.
          </p>
          <Button
            size="lg"
            onClick={handleSeed}
            disabled={isSeeding}
            className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white px-8 py-6 text-lg shadow-lg"
          >
            {isSeeding ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Seeding Database...
              </>
            ) : (
              <>
                <Database className="w-5 h-5 mr-2" />
                Seed Sample Data
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // ─── Access check: does the user have permission for this section? ──
  const hasAccess = activeSection === 'dashboard' || canAccessSection(currentUser.role as UserRole, activeSection);

  type SectionId = 'dashboard' | 'pos' | 'kitchen' | 'admin' | 'customer';
  const allNavItems: {
    id: SectionId;
    label: string;
    icon: typeof LayoutDashboard;
    color: string;
    desc: string;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      color: 'emerald',
      desc: 'Overview & stats',
    },
    {
      id: 'pos',
      label: 'POS Terminal',
      icon: Monitor,
      color: 'emerald',
      desc: 'Take orders & payments',
    },
    {
      id: 'kitchen',
      label: 'Kitchen',
      icon: ChefHat,
      color: 'amber',
      desc: 'KDS & order queue',
    },
    {
      id: 'admin',
      label: 'Admin',
      icon: Settings,
      color: 'slate',
      desc: 'Back-office management',
    },
    {
      id: 'customer',
      label: 'Customer',
      icon: Users,
      color: 'violet',
      desc: 'Menu & reservations',
    },
  ];

  // Filter nav items based on user permissions (dashboard always visible)
  const navItems = allNavItems.filter(item =>
    item.id === 'dashboard' || canAccessSection(currentUser.role as UserRole, item.id as AppSection)
  );

  const colorMap: Record<
    string,
    { bg: string; active: string; hover: string; text: string; pill: string }
  > = {
    emerald: {
      bg: 'bg-emerald-50',
      active: 'bg-emerald-600 text-white',
      hover: 'hover:bg-emerald-100',
      text: 'text-emerald-700',
      pill: 'bg-emerald-500',
    },
    amber: {
      bg: 'bg-amber-50',
      active: 'bg-amber-600 text-white',
      hover: 'hover:bg-amber-100',
      text: 'text-amber-700',
      pill: 'bg-amber-500',
    },
    slate: {
      bg: 'bg-slate-50',
      active: 'bg-slate-700 text-white',
      hover: 'hover:bg-slate-100',
      text: 'text-slate-700',
      pill: 'bg-slate-600',
    },
    violet: {
      bg: 'bg-violet-50',
      active: 'bg-violet-600 text-white',
      hover: 'hover:bg-violet-100',
      text: 'text-violet-700',
      pill: 'bg-violet-500',
    },
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* User Info Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-1.5 bg-emerald-700 text-white text-sm z-30 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
            {currentUser.name.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-white/90">{currentUser.name}</span>
          <span className="text-xs bg-white/15 rounded-full px-2 py-0.5">
            {getRoleInfo(currentUser.role as UserRole).emoji} {getRoleInfo(currentUser.role as UserRole).label}
          </span>
          <span className="flex items-center gap-1 text-xs text-white/60">
            <span className={`w-1.5 h-1.5 rounded-full ${currentUser.isClockedIn ? 'bg-emerald-300' : 'bg-red-300'}`} />
            {currentUser.isClockedIn ? 'Clocked In' : 'Off Clock'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* KDS Fullscreen button - prominent in header */}
          {activeSection === 'kitchen' && (
            <button
              onClick={toggleKdsFullscreen}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 transition-colors text-white font-medium text-xs shadow-md"
              title="Fullscreen KDS Mode"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fullscreen KDS</span>
            </button>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white/10 transition-colors text-white/80 hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-xs font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 bg-white/80 backdrop-blur-md border-b border-gray-200/80 z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleSetActiveSection('dashboard')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-amber-500 rounded-lg flex items-center justify-center shadow-sm">
              <UtensilsCrossed className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-gray-900 hidden sm:block">
              RestaurantOS
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Notifications Dropdown */}
      {showNotifications && (
        <div className="absolute top-14 right-4 w-80 max-h-96 overflow-y-auto bg-white/95 backdrop-blur-md rounded-xl border border-gray-200 shadow-xl z-30">
          <div className="p-3 border-b border-gray-100">
            <h3 className="font-semibold text-sm text-gray-900">
              Notifications
            </h3>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No notifications
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {notifications.slice(0, 10).map((n) => (
                <div
                  key={n.id}
                  className={`px-3 py-2.5 text-sm ${
                    n.isRead ? 'bg-white' : 'bg-emerald-50/50'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && (
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-1.5 flex-shrink-0" />
                    )}
                    <div className={n.isRead ? 'ml-3.5' : ''}>
                      <p className="font-medium text-gray-900 text-xs">
                        {n.title}
                      </p>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        {n.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {!hasAccess ? (
            <motion.div
              key="access-denied"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              <AccessDeniedView
                role={currentUser.role as UserRole}
                section={activeSection}
                onGoDashboard={() => handleSetActiveSection('dashboard')}
                onLogout={handleLogout}
              />
            </motion.div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full overflow-y-auto"
                >
                  <DashboardView />
                </motion.div>
              )}
              {activeSection === 'pos' && (
                <motion.div
                  key="pos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full overflow-auto"
                >
                  <POSTerminal />
                </motion.div>
              )}
              {activeSection === 'kitchen' && (
                <motion.div
                  key="kitchen"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  <KitchenDisplay
                    stationOverride={kdsStationOverride || (currentUser?.kdsStation ?? null)}
                    userRole={currentUser?.role as UserRole ?? 'server'}
                  />
                </motion.div>
              )}
              {activeSection === 'admin' && (
                <motion.div
                  key="admin"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  <AdminPanel />
                </motion.div>
              )}
              {activeSection === 'customer' && (
                <motion.div
                  key="customer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full overflow-auto"
                >
                  <CustomerFacing />
                </motion.div>
              )}
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation */}
      <nav className="flex-shrink-0 bg-gray-100/80 backdrop-blur-sm border-t border-gray-200 px-2 py-1.5 z-20">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            const colors = colorMap[item.color];
            const kitchenActiveOrders = orders.filter(
              (o) =>
                o.status !== 'completed' &&
                o.status !== 'cancelled'
            ).length;

            return (
              <button
                key={item.id}
                onClick={() => handleSetActiveSection(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all text-[10px] sm:text-xs relative ${
                  isActive
                    ? colors.active + ' shadow-sm'
                    : colors.text + ' ' + colors.hover
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">
                  {item.id === 'dashboard' ? 'Home' : item.label}
                </span>
                {item.id === 'kitchen' && kitchenActiveOrders > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                    {kitchenActiveOrders > 9 ? '9+' : kitchenActiveOrders}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
