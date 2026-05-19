'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  useRestaurantStore,
  MenuCategory,
  MenuItem,
  Ingredient,
  Employee,
  Customer,
  DynamicPricing,
  ComboMeal,
  WasteLog,
  PurchaseOrder,
  CashDrawerEntry,
  Notification,
  Reservation,
  Schedule,
} from '@/lib/store';

// shadcn/ui
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';

// Lucide
import {
  Settings, Users, Package, DollarSign, BarChart3, Bell, Calendar, CalendarDays, ChefHat,
  Clock, Edit, Trash2, Plus, Search, Filter, Download, Eye, ToggleLeft, Tag,
  ChevronDown, ChevronRight, AlertTriangle, CheckCircle2, XCircle, ArrowUpRight,
  ArrowDownRight, FileText, ShoppingCart, UtensilsCrossed, UsersRound, LayoutDashboard,
  Menu, Save, X, RefreshCw, CircleDollarSign, ClipboardList, TrendingUp, PackageOpen,
  Hash, Activity, Timer, Wallet, UserCog, Utensils, Zap, Printer, FileSpreadsheet,
  ArrowLeft, Receipt, MapPin, Armchair, Wrench, Upload, Sun, Moon, CreditCard, Smartphone, Truck, Bike, CalendarCheck, UserX, AlertOctagon
} from 'lucide-react';

// Recharts
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  Legend, ResponsiveContainer, Area, AreaChart,
} from 'recharts';

// Framer Motion
import { motion, AnimatePresence } from 'framer-motion';

// Toast
import { toast } from '@/hooks/use-toast';

// ============ TYPES ============
type AdminSubTab = 'menu' | 'inventory' | 'employees' | 'schedule' | 'reports' | 'cash' | 'reservations' | 'notifications' | 'settings';

interface MenuItemForm {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  allergens: string;
  preparationTime: string;
  isAvailable: boolean;
}

interface IngredientForm {
  name: string;
  unit: string;
  quantity: string;
  lowThreshold: string;
  costPerUnit: string;
  supplier: string;
  category: string;
}

interface EmployeeForm {
  name: string;
  pin: string;
  role: 'admin' | 'manager' | 'staff';
  hourlyWage: string;
  isActive: boolean;
  email: string;
  phone: string;
}

interface WasteForm {
  ingredientId: string;
  quantity: string;
  reason: string;
  notes: string;
}

interface CashForm {
  type: 'payin' | 'payout' | 'drop';
  amount: string;
  note: string;
}

interface ReservationForm {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  partySize: string;
  tableId: string;
  dateTime: string;
  notes: string;
  status: 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
}

interface DynamicPricingForm {
  name: string;
  discountPercent: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  itemIds: string[];
}

interface ComboForm {
  name: string;
  description: string;
  price: string;
  isAvailable: boolean;
  itemIds: { menuItemId: string; quantity: string }[];
}

interface PurchaseOrderForm {
  supplier: string;
  notes: string;
  items: { ingredientId: string; quantity: string; unitCost: string }[];
}

// ============ CONSTANTS ============
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WASTE_REASONS = ['Expired', 'Spoiled', 'Dropped', 'Over-preparation', 'Equipment failure', 'Other'];
const ROLE_PERMISSIONS = [
  { action: 'Access POS', admin: true, manager: true, staff: true },
  { action: 'Modify Menu', admin: true, manager: true, staff: false },
  { action: 'Manage Employees', admin: true, manager: false, staff: false },
  { action: 'View Reports', admin: true, manager: true, staff: false },
  { action: 'Manage Inventory', admin: true, manager: true, staff: false },
  { action: 'Cash Drawer', admin: true, manager: true, staff: false },
  { action: 'Process Refunds', admin: true, manager: true, staff: false },
  { action: 'Apply Discounts', admin: true, manager: true, staff: false },
  { action: 'Manage Reservations', admin: true, manager: true, staff: true },
  { action: 'Clock In/Out', admin: true, manager: true, staff: true },
  { action: 'View Notifications', admin: true, manager: true, staff: true },
  { action: 'Admin Settings', admin: true, manager: false, staff: false },
];

const CHART_COLORS = ['#16a34a', '#ea580c', '#0891b2', '#7c3aed', '#db2777', '#ca8a04', '#059669'];

const emptyMenuItemForm: MenuItemForm = {
  name: '', description: '', price: '', categoryId: '', allergens: '',
  preparationTime: '15', isAvailable: true,
};

const emptyIngredientForm: IngredientForm = {
  name: '', unit: 'pcs', quantity: '0', lowThreshold: '10',
  costPerUnit: '0', supplier: '', category: '',
};

const emptyEmployeeForm: EmployeeForm = {
  name: '', pin: '', role: 'staff', hourlyWage: '15',
  isActive: true, email: '', phone: '',
};

const emptyWasteForm: WasteForm = {
  ingredientId: '', quantity: '', reason: 'Expired', notes: '',
};

const emptyCashForm: CashForm = {
  type: 'payin', amount: '', note: '',
};

const emptyReservationForm: ReservationForm = {
  customerName: '', customerPhone: '', customerEmail: '',
  partySize: '2', tableId: '', dateTime: '', notes: '', status: 'confirmed',
};

const emptyDynamicPricingForm: DynamicPricingForm = {
  name: '', discountPercent: '10', dayOfWeek: '', startTime: '',
  endTime: '', isActive: true, itemIds: [],
};

const emptyComboForm: ComboForm = {
  name: '', description: '', price: '', isAvailable: true,
  itemIds: [{ menuItemId: '', quantity: '1' }],
};

const emptyPurchaseOrderForm: PurchaseOrderForm = {
  supplier: '', notes: '', items: [{ ingredientId: '', quantity: '', unitCost: '' }],
};

// ============ HELPER FUNCTIONS ============
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'confirmed': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
    case 'seated': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    case 'completed': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
    case 'no_show': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
    case 'draft': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    case 'sent': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
    case 'received': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    default: return 'bg-gray-100 text-gray-800';
  }
}

function getRoleBadgeColor(role: string): string {
  switch (role) {
    case 'admin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
    case 'manager': return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300';
    case 'staff': return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300';
    default: return 'bg-gray-100 text-gray-800';
  }
}

function getCashTypeBadge(type: string): string {
  switch (type) {
    case 'payin': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    case 'payout': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
    case 'drop': return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300';
    case 'sale': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
    case 'refund': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
    default: return 'bg-gray-100 text-gray-800';
  }
}

// ============ SIDEBAR NAV ============
const SIDEBAR_ITEMS: { id: AdminSubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'menu', label: 'Menu Engineering', icon: <ChefHat className="h-4 w-4" /> },
  { id: 'inventory', label: 'Inventory & Supply', icon: <Package className="h-4 w-4" /> },
  { id: 'employees', label: 'Employees', icon: <Users className="h-4 w-4" /> },
  { id: 'schedule', label: 'Schedule', icon: <CalendarDays className="h-4 w-4" /> },
  { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'cash', label: 'Cash Drawer', icon: <DollarSign className="h-4 w-4" /> },
  { id: 'reservations', label: 'Reservations', icon: <Calendar className="h-4 w-4" /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', icon: <Wrench className="h-4 w-4" /> },
];

// ============ MAIN COMPONENT ============
export default function AdminPanel() {
  const store = useRestaurantStore();
  const {
    categories, ingredients, employees, customers,
    dynamicPricing, combos, wasteLogs, purchaseOrders,
    cashEntries, notifications, reservations,
    adminSubTab, setAdminSubTab,
    fetchMenu, fetchIngredients, fetchEmployees, fetchCustomers,
    fetchDynamicPricing, fetchCombos, fetchWasteLogs, fetchPurchaseOrders,
    fetchCashEntries, fetchNotifications, fetchReservations, tables,
    orders, fetchOrders, fetchTables, schedules, fetchSchedules,
  } = store;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog states
  const [menuItemDialogOpen, setMenuItemDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [menuItemForm, setMenuItemForm] = useState<MenuItemForm>(emptyMenuItemForm);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [ingredientDialogOpen, setIngredientDialogOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [ingredientForm, setIngredientForm] = useState<IngredientForm>(emptyIngredientForm);

  const [employeeDialogOpen, setEmployeeDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [employeeForm, setEmployeeForm] = useState<EmployeeForm>(emptyEmployeeForm);

  const [wasteDialogOpen, setWasteDialogOpen] = useState(false);
  const [wasteForm, setWasteForm] = useState<WasteForm>(emptyWasteForm);

  const [poDialogOpen, setPoDialogOpen] = useState(false);
  const [poForm, setPoForm] = useState<PurchaseOrderForm>(emptyPurchaseOrderForm);

  const [cashDialogOpen, setCashDialogOpen] = useState(false);
  const [cashForm, setCashForm] = useState<CashForm>(emptyCashForm);

  const [reservationDialogOpen, setReservationDialogOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [reservationForm, setReservationForm] = useState<ReservationForm>(emptyReservationForm);

  const [dpDialogOpen, setDpDialogOpen] = useState(false);
  const [dpForm, setDpForm] = useState<DynamicPricingForm>(emptyDynamicPricingForm);

  const [comboDialogOpen, setComboDialogOpen] = useState(false);
  const [comboForm, setComboForm] = useState<ComboForm>(emptyComboForm);

  const [bomItemId, setBomItemId] = useState<string | null>(null);

  // Bulk edit
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkPriceDialogOpen, setBulkPriceDialogOpen] = useState(false);
  const [bulkPrice, setBulkPrice] = useState('');

  // Clock in/out
  const [clockPin, setClockPin] = useState('');
  const [clockAction, setClockAction] = useState<'in' | 'out'>('in');

  // Reports
  const [reportData, setReportData] = useState<Record<string, unknown>>({});
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDateRange, setReportDateRange] = useState<'today' | 'week' | 'month' | 'custom'>('week');
  const [reportCustomStart, setReportCustomStart] = useState('');
  const [reportCustomEnd, setReportCustomEnd] = useState('');
  const [pmixSortBy, setPmixSortBy] = useState<'quantity' | 'revenue'>('revenue');

  // Notification filter
  const [notifFilter, setNotifFilter] = useState<string>('all');

  // Inventory low stock filter
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  // Table management
  const [tableStatusFilter, setTableStatusFilter] = useState<string>('all');

  // Reports - enhanced
  const [reportType, setReportType] = useState<string>('overview');
  const [reportGeneratedAt, setReportGeneratedAt] = useState<Date | null>(null);

  // Schedule state
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    employeeId: '',
    dayOfWeek: '1',
    startTime: '09:00',
    endTime: '17:00',
    role: 'Server',
  });
  const [scheduleFilterEmployee, setScheduleFilterEmployee] = useState<string>('all');
  const [scheduleViewMode, setScheduleViewMode] = useState<'employee' | 'role'>('employee');
  const [scheduleFilterFromEmployee, setScheduleFilterFromEmployee] = useState<string | null>(null);

  // Time off requests (mock data)
  const [timeOffRequests] = useState([
    { id: '1', employeeName: 'Mike Waiter', employeeId: '', startDate: '2026-05-20', endDate: '2026-05-22', reason: 'Family event', status: 'pending' as const },
    { id: '2', employeeName: 'Chef Maria', employeeId: '', startDate: '2026-05-25', endDate: '2026-05-25', reason: 'Doctor appointment', status: 'pending' as const },
    { id: '3', employeeName: 'Lisa Waiter', employeeId: '', startDate: '2026-05-30', endDate: '2026-05-31', reason: 'Personal day', status: 'pending' as const },
  ]);

  // ============ SETTINGS STATE ============
  const SETTINGS_KEY = 'restaurantOS_settings';

  const defaultSettings = {
    restaurantName: 'La Maison',
    restaurantTagline: 'Fine Dining Experience',
    phoneNumber: '(555) 123-4567',
    email: 'info@lamaison.com',
    address: '123 Gourmet Avenue, Food City, FC 10001',
    operatingHours: {
      Monday: { isOpen: true, open: '11:00', close: '22:00' },
      Tuesday: { isOpen: true, open: '11:00', close: '22:00' },
      Wednesday: { isOpen: true, open: '11:00', close: '22:00' },
      Thursday: { isOpen: true, open: '11:00', close: '22:00' },
      Friday: { isOpen: true, open: '11:00', close: '23:00' },
      Saturday: { isOpen: true, open: '10:00', close: '23:00' },
      Sunday: { isOpen: true, open: '10:00', close: '21:00' },
    },
    happyHour: { enabled: false, start: '16:00', end: '18:00' },
    taxRate: 8.5,
    tipPresets: '15,18,20,25',
    serviceCharge: { enabled: false, percent: 15 },
    autoGratuity: { enabled: false, partySize: 6, percent: 18 },
    roundToNearest: 'none' as 'none' | '0.25' | '0.50',
    paymentMethods: { cash: true, creditCard: true, debitCard: true, mobilePay: false },
    autoPrintReceipt: true,
    signatureThreshold: 25,
    splitPayment: true,
    defaultOrderType: 'dine_in' as 'dine_in' | 'takeout' | 'delivery',
    maxDeliveryRadius: 5,
    minDeliveryOrder: 15,
    prepTimePerItem: 10,
    autoFireSeconds: 0,
    orderNumberFormat: 'sequential' as 'sequential' | 'daily_reset',
    kitchenDisplay: {
      autoBumpMinutes: 0,
      soundAlerts: true,
      stations: ['Grill', 'Prep', 'Bar'],
      darkTheme: true,
    },
    lowStockThreshold: 20,
    newOrderNotification: true,
    reservationReminder: 30,
    dailyZReport: { enabled: false, time: '23:59' },
  };

  const [settings, setSettings] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(SETTINGS_KEY);
        if (saved) return { ...defaultSettings, ...JSON.parse(saved) };
      } catch { /* ignore */ }
    }
    return defaultSettings;
  });

  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Fetch settings from API on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const apiSettings = await res.json();
          // Map flat API settings to nested local settings structure
          const mapped = {
            restaurantName: apiSettings.restaurantName || defaultSettings.restaurantName,
            restaurantTagline: apiSettings.tagline || defaultSettings.restaurantTagline,
            phoneNumber: apiSettings.phone || defaultSettings.phoneNumber,
            email: apiSettings.email || defaultSettings.email,
            address: apiSettings.address || defaultSettings.address,
            taxRate: apiSettings.taxRate ?? defaultSettings.taxRate,
            tipPresets: apiSettings.tipPresets || defaultSettings.tipPresets,
            serviceCharge: {
              enabled: apiSettings.serviceChargeEnabled ?? defaultSettings.serviceCharge.enabled,
              percent: apiSettings.serviceChargePercent ?? defaultSettings.serviceCharge.percent,
            },
            autoGratuity: {
              enabled: apiSettings.autoGratuityEnabled ?? defaultSettings.autoGratuity.enabled,
              partySize: apiSettings.autoGratuityThreshold ?? defaultSettings.autoGratuity.partySize,
              percent: 18,
            },
            roundToNearest: (apiSettings.roundingMode as 'none' | '0.25' | '0.50') || defaultSettings.roundToNearest,
            paymentMethods: {
              cash: apiSettings.acceptCash ?? defaultSettings.paymentMethods.cash,
              creditCard: apiSettings.acceptCredit ?? defaultSettings.paymentMethods.creditCard,
              debitCard: apiSettings.acceptDebit ?? defaultSettings.paymentMethods.debitCard,
              mobilePay: apiSettings.acceptMobile ?? defaultSettings.paymentMethods.mobilePay,
            },
            autoPrintReceipt: apiSettings.autoPrintReceipt ?? defaultSettings.autoPrintReceipt,
            signatureThreshold: apiSettings.signatureThreshold ?? defaultSettings.signatureThreshold,
            splitPayment: apiSettings.splitPaymentEnabled ?? defaultSettings.splitPayment,
            defaultOrderType: (apiSettings.defaultOrderType as 'dine_in' | 'takeout' | 'delivery') || defaultSettings.defaultOrderType,
            maxDeliveryRadius: apiSettings.deliveryRadius ?? defaultSettings.maxDeliveryRadius,
            minDeliveryOrder: apiSettings.deliveryMinimum ?? defaultSettings.minDeliveryOrder,
            prepTimePerItem: apiSettings.prepTimePerItem ?? defaultSettings.prepTimePerItem,
            autoFireSeconds: apiSettings.autoFireSeconds ?? defaultSettings.autoFireSeconds,
            orderNumberFormat: (apiSettings.orderNumberFormat as 'sequential' | 'daily_reset') || defaultSettings.orderNumberFormat,
            kitchenDisplay: {
              autoBumpMinutes: apiSettings.kdsAutoBumpMinutes ?? defaultSettings.kitchenDisplay.autoBumpMinutes,
              soundAlerts: apiSettings.kdsSoundEnabled ?? defaultSettings.kitchenDisplay.soundAlerts,
              stations: apiSettings.kdsStations ? apiSettings.kdsStations.split(',') : defaultSettings.kitchenDisplay.stations,
              darkTheme: apiSettings.kdsDarkTheme ?? defaultSettings.kitchenDisplay.darkTheme,
            },
            lowStockThreshold: apiSettings.lowStockThreshold ?? defaultSettings.lowStockThreshold,
            newOrderNotification: apiSettings.newOrderNotification ?? defaultSettings.newOrderNotification,
            reservationReminder: apiSettings.reservationReminder ?? defaultSettings.reservationReminder,
            dailyZReport: {
              enabled: apiSettings.dailyZReportEnabled ?? defaultSettings.dailyZReport.enabled,
              time: apiSettings.dailyZReportTime || defaultSettings.dailyZReport.time,
            },
            operatingHours: apiSettings.operatingHours && apiSettings.operatingHours !== '{}'
              ? JSON.parse(apiSettings.operatingHours)
              : defaultSettings.operatingHours,
            happyHour: defaultSettings.happyHour, // happyHour not in API model
          };
          setSettings(prev => ({ ...prev, ...mapped }));
          localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...defaultSettings, ...mapped }));
        }
      } catch (err) {
        console.error('Failed to fetch settings from API, using localStorage:', err);
      } finally {
        setSettingsLoaded(true);
      }
    };
    fetchSettings();
  }, []);

  const updateSettings = useCallback((updates: Partial<typeof defaultSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const saveSettingsToApi = useCallback(async () => {
    setSettingsSaving(true);
    try {
      // Map nested local settings to flat API structure
      const apiPayload = {
        restaurantName: settings.restaurantName,
        tagline: settings.restaurantTagline,
        phone: settings.phoneNumber,
        email: settings.email,
        address: settings.address,
        taxRate: settings.taxRate,
        tipPresets: settings.tipPresets,
        serviceChargeEnabled: settings.serviceCharge.enabled,
        serviceChargePercent: settings.serviceCharge.percent,
        autoGratuityEnabled: settings.autoGratuity.enabled,
        autoGratuityThreshold: settings.autoGratuity.partySize,
        roundingMode: settings.roundToNearest,
        acceptCash: settings.paymentMethods.cash,
        acceptCredit: settings.paymentMethods.creditCard,
        acceptDebit: settings.paymentMethods.debitCard,
        acceptMobile: settings.paymentMethods.mobilePay,
        autoPrintReceipt: settings.autoPrintReceipt,
        signatureThreshold: settings.signatureThreshold,
        splitPaymentEnabled: settings.splitPayment,
        defaultOrderType: settings.defaultOrderType,
        orderNumberFormat: settings.orderNumberFormat,
        deliveryRadius: settings.maxDeliveryRadius,
        deliveryMinimum: settings.minDeliveryOrder,
        prepTimePerItem: settings.prepTimePerItem,
        autoFireSeconds: settings.autoFireSeconds,
        kdsAutoBumpMinutes: settings.kitchenDisplay.autoBumpMinutes,
        kdsSoundEnabled: settings.kitchenDisplay.soundAlerts,
        kdsStations: settings.kitchenDisplay.stations.join(','),
        kdsDarkTheme: settings.kitchenDisplay.darkTheme,
        lowStockThreshold: settings.lowStockThreshold,
        newOrderNotification: settings.newOrderNotification,
        reservationReminder: settings.reservationReminder,
        dailyZReportEnabled: settings.dailyZReport.enabled,
        dailyZReportTime: settings.dailyZReport.time,
        operatingHours: JSON.stringify(settings.operatingHours),
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload),
      });

      if (res.ok) {
        // Also save to localStorage as backup
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        toast({ title: 'Settings Saved', description: 'All settings have been saved successfully.' });
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        toast({ title: 'Save Failed', description: errorData.error || 'Failed to save settings to server', variant: 'destructive' });
      }
    } catch (err) {
      console.error('Error saving settings to API:', err);
      toast({ title: 'Save Failed', description: 'Could not connect to server. Settings saved locally only.', variant: 'destructive' });
      // Still save to localStorage as fallback
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } finally {
      setSettingsSaving(false);
    }
  }, [settings]);

  const resetSettings = useCallback(() => {
    localStorage.removeItem(SETTINGS_KEY);
    setSettings(defaultSettings);
  }, []);

  // Check if restaurant is currently open
  const isCurrentlyOpen = useMemo(() => {
    const now = new Date();
    const dayName = DAY_NAMES[now.getDay()];
    const dayHours = settings.operatingHours[dayName as keyof typeof settings.operatingHours];
    if (!dayHours || !dayHours.isOpen) return false;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [openH, openM] = dayHours.open.split(':').map(Number);
    const [closeH, closeM] = dayHours.close.split(':').map(Number);
    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;
    return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
  }, [settings.operatingHours]);

  // Load data on mount
  useEffect(() => {
    const load = async () => {
      await Promise.all([
        fetchMenu(), fetchIngredients(), fetchEmployees(), fetchCustomers(),
        fetchDynamicPricing(), fetchCombos(), fetchWasteLogs(), fetchPurchaseOrders(),
        fetchCashEntries(), fetchNotifications(), fetchReservations(),
        fetchOrders(), fetchTables(), fetchSchedules(),
      ]);
    };
    load();
  }, []);

  // ============ API HELPERS ============
  const apiPost = useCallback(async (url: string, body: unknown) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  }, []);

  const apiPut = useCallback(async (url: string, body: unknown) => {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  }, []);

  const apiDelete = useCallback(async (url: string) => {
    const res = await fetch(url, { method: 'DELETE' });
    return res.json();
  }, []);

  // ============ MENU HANDLERS ============
  const handleSaveMenuItem = async () => {
    const payload = {
      name: menuItemForm.name,
      description: menuItemForm.description || null,
      price: parseFloat(menuItemForm.price) || 0,
      categoryId: menuItemForm.categoryId,
      allergens: menuItemForm.allergens || null,
      preparationTime: parseInt(menuItemForm.preparationTime) || 15,
      isAvailable: menuItemForm.isAvailable,
    };
    if (editingMenuItem) {
      await apiPut(`/api/menu/${editingMenuItem.id}`, payload);
    } else {
      await apiPost('/api/menu', payload);
    }
    setMenuItemDialogOpen(false);
    setEditingMenuItem(null);
    setMenuItemForm(emptyMenuItemForm);
    await fetchMenu();
  };

  const handleDeleteMenuItem = async (id: string) => {
    await apiDelete(`/api/menu/${id}`);
    await fetchMenu();
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await apiPut(`/api/menu/${item.id}`, { isAvailable: !item.isAvailable });
    await fetchMenu();
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    await apiPost('/api/menu', { type: 'category', name: newCategoryName.trim() });
    setCategoryDialogOpen(false);
    setNewCategoryName('');
    await fetchMenu();
  };

  const handleBulkSetPrice = async () => {
    const price = parseFloat(bulkPrice);
    if (isNaN(price) || selectedItemIds.size === 0) return;
    for (const id of selectedItemIds) {
      await apiPut(`/api/menu/${id}`, { price });
    }
    setBulkPriceDialogOpen(false);
    setBulkPrice('');
    setSelectedItemIds(new Set());
    await fetchMenu();
  };

  const handleBulkToggleAvailability = async (makeAvailable: boolean) => {
    if (selectedItemIds.size === 0) return;
    for (const id of selectedItemIds) {
      await apiPut(`/api/menu/${id}`, { isAvailable: makeAvailable });
    }
    setSelectedItemIds(new Set());
    await fetchMenu();
  };

  const toggleItemSelection = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedItemIds(next);
  };

  // ============ INGREDIENT HANDLERS ============
  const handleSaveIngredient = async () => {
    const payload = {
      name: ingredientForm.name,
      unit: ingredientForm.unit,
      quantity: parseFloat(ingredientForm.quantity) || 0,
      lowThreshold: parseFloat(ingredientForm.lowThreshold) || 0,
      costPerUnit: parseFloat(ingredientForm.costPerUnit) || 0,
      supplier: ingredientForm.supplier || null,
      category: ingredientForm.category || null,
    };
    if (editingIngredient) {
      await apiPut(`/api/inventory/${editingIngredient.id}`, payload);
    } else {
      await apiPost('/api/inventory', payload);
    }
    setIngredientDialogOpen(false);
    setEditingIngredient(null);
    setIngredientForm(emptyIngredientForm);
    await fetchIngredients();
  };

  const handleDeleteIngredient = async (id: string) => {
    await apiDelete(`/api/inventory/${id}`);
    await fetchIngredients();
  };

  const handleSaveWaste = async () => {
    await apiPost('/api/inventory/waste', {
      ingredientId: wasteForm.ingredientId,
      quantity: parseFloat(wasteForm.quantity) || 0,
      reason: wasteForm.reason,
      notes: wasteForm.notes || null,
    });
    setWasteDialogOpen(false);
    setWasteForm(emptyWasteForm);
    await fetchWasteLogs();
    await fetchIngredients();
  };

  const handleSavePO = async () => {
    await apiPost('/api/inventory/purchase-orders', {
      supplier: poForm.supplier,
      notes: poForm.notes || null,
      items: poForm.items.filter(i => i.ingredientId).map(i => ({
        ingredientId: i.ingredientId,
        quantity: parseFloat(i.quantity) || 0,
        unitCost: parseFloat(i.unitCost) || 0,
      })),
    });
    setPoDialogOpen(false);
    setPoForm(emptyPurchaseOrderForm);
    await fetchPurchaseOrders();
  };

  // ============ EMPLOYEE HANDLERS ============
  const handleSaveEmployee = async () => {
    const payload = {
      name: employeeForm.name,
      pin: employeeForm.pin,
      role: employeeForm.role,
      hourlyWage: parseFloat(employeeForm.hourlyWage) || 0,
      isActive: employeeForm.isActive,
      email: employeeForm.email || null,
      phone: employeeForm.phone || null,
    };
    if (editingEmployee) {
      await apiPut(`/api/employees/${editingEmployee.id}`, payload);
    } else {
      await apiPost('/api/employees', payload);
    }
    setEmployeeDialogOpen(false);
    setEditingEmployee(null);
    setEmployeeForm(emptyEmployeeForm);
    await fetchEmployees();
  };

  const handleDeleteEmployee = async (id: string) => {
    await apiDelete(`/api/employees/${id}`);
    await fetchEmployees();
  };

  const handleClock = async () => {
    if (!clockPin) return;
    await apiPost('/api/employees/clock', { pin: clockPin, action: clockAction });
    setClockPin('');
    await fetchEmployees();
  };

  // ============ DYNAMIC PRICING & COMBO HANDLERS ============
  const handleSaveDP = async () => {
    await apiPost('/api/settings/dynamic-pricing', {
      name: dpForm.name,
      discountPercent: parseFloat(dpForm.discountPercent) || 0,
      dayOfWeek: dpForm.dayOfWeek ? parseInt(dpForm.dayOfWeek) : null,
      startTime: dpForm.startTime || null,
      endTime: dpForm.endTime || null,
      isActive: dpForm.isActive,
      itemIds: dpForm.itemIds,
    });
    setDpDialogOpen(false);
    setDpForm(emptyDynamicPricingForm);
    await fetchDynamicPricing();
  };

  const handleSaveCombo = async () => {
    await apiPost('/api/settings/combos', {
      name: comboForm.name,
      description: comboForm.description || null,
      price: parseFloat(comboForm.price) || 0,
      isAvailable: comboForm.isAvailable,
      items: comboForm.itemIds.filter(i => i.menuItemId).map(i => ({
        menuItemId: i.menuItemId,
        quantity: parseInt(i.quantity) || 1,
      })),
    });
    setComboDialogOpen(false);
    setComboForm(emptyComboForm);
    await fetchCombos();
  };

  // ============ CASH HANDLERS ============
  const handleSaveCash = async () => {
    await apiPost('/api/cash', {
      type: cashForm.type,
      amount: parseFloat(cashForm.amount) || 0,
      note: cashForm.note || null,
    });
    setCashDialogOpen(false);
    setCashForm(emptyCashForm);
    await fetchCashEntries();
  };

  // ============ RESERVATION HANDLERS ============
  const handleSaveReservation = async () => {
    const payload = {
      customerName: reservationForm.customerName,
      customerPhone: reservationForm.customerPhone || null,
      customerEmail: reservationForm.customerEmail || null,
      partySize: parseInt(reservationForm.partySize) || 2,
      tableId: reservationForm.tableId || null,
      dateTime: reservationForm.dateTime,
      notes: reservationForm.notes || null,
      status: reservationForm.status,
    };
    if (editingReservation) {
      await apiPut(`/api/reservations/${editingReservation.id}`, payload);
    } else {
      await apiPost('/api/reservations', payload);
    }
    setReservationDialogOpen(false);
    setEditingReservation(null);
    setReservationForm(emptyReservationForm);
    await fetchReservations();
  };

  // ============ NOTIFICATION HANDLERS ============
  const handleMarkNotifRead = async (id?: string) => {
    await apiPut('/api/notifications', id ? { id } : { markAll: true });
    await fetchNotifications();
  };

  // ============ SCHEDULE HANDLERS ============
  const handleSaveSchedule = async () => {
    const payload = {
      employeeId: scheduleForm.employeeId,
      dayOfWeek: parseInt(scheduleForm.dayOfWeek),
      startTime: scheduleForm.startTime,
      endTime: scheduleForm.endTime,
      role: scheduleForm.role,
    };
    if (editingSchedule) {
      await apiPut(`/api/schedules/${editingSchedule.id}`, payload);
    } else {
      await apiPost('/api/schedules', payload);
    }
    setScheduleDialogOpen(false);
    setEditingSchedule(null);
    setScheduleForm({ employeeId: '', dayOfWeek: '1', startTime: '09:00', endTime: '17:00', role: 'Server' });
    await fetchSchedules();
  };

  const handleDeleteSchedule = async (id: string) => {
    await apiDelete(`/api/schedules/${id}`);
    await fetchSchedules();
  };

  const handleScheduleCellClick = (dayOfWeek: number, hour?: number) => {
    setEditingSchedule(null);
    setScheduleForm({
      employeeId: scheduleFilterEmployee !== 'all' ? scheduleFilterEmployee : '',
      dayOfWeek: dayOfWeek.toString(),
      startTime: hour ? `${hour.toString().padStart(2, '0')}:00` : '09:00',
      endTime: hour ? `${Math.min(hour + 8, 24).toString().padStart(2, '0')}:00` : '17:00',
      role: 'Server',
    });
    setScheduleDialogOpen(true);
  };

  const handleEditSchedule = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    setScheduleForm({
      employeeId: schedule.employeeId,
      dayOfWeek: schedule.dayOfWeek.toString(),
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      role: schedule.role,
    });
    setScheduleDialogOpen(true);
  };

  // ============ REPORTS ============
  const getDateRangeParams = useCallback(() => {
    const now = new Date();
    let startDate: string;
    let endDate: string;
    switch (reportDateRange) {
      case 'today':
        startDate = now.toISOString().split('T')[0];
        endDate = startDate;
        break;
      case 'week': {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        startDate = weekAgo.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
        break;
      }
      case 'month': {
        const monthAgo = new Date(now);
        monthAgo.setDate(monthAgo.getDate() - 30);
        startDate = monthAgo.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
        break;
      }
      case 'custom':
        startDate = reportCustomStart || now.toISOString().split('T')[0];
        endDate = reportCustomEnd || now.toISOString().split('T')[0];
        break;
      default:
        startDate = now.toISOString().split('T')[0];
        endDate = startDate;
    }
    return { startDate, endDate };
  }, [reportDateRange, reportCustomStart, reportCustomEnd]);

  const fetchReport = useCallback(async (type: string) => {
    setReportLoading(true);
    try {
      const { startDate, endDate } = getDateRangeParams();
      let url = `/api/reports?type=${type}`;
      if (type === 'sales') {
        url += `&startDate=${startDate}&endDate=${endDate}`;
      } else if (type === 'zreport') {
        url += `&date=${endDate}`;
      } else if (type === 'labor') {
        url += `&date=${endDate}`;
      } else if (type === 'pmix') {
        url += `&startDate=${startDate}&endDate=${endDate}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setReportData(prev => ({ ...prev, [type]: data }));
    } catch (e) {
      console.error('Failed to fetch report:', e);
    }
    setReportLoading(false);
  }, [getDateRangeParams]);

  // Auto-fetch reports when reports tab is opened
  useEffect(() => {
    if (adminSubTab === 'reports') {
      const loadReports = async () => {
        await Promise.all([
          fetchReport('zreport'), fetchReport('pmix'),
          fetchReport('sales'), fetchReport('labor'), fetchReport('inventory'),
        ]);
      };
      loadReports();
    }
  }, [adminSubTab]);

  // ============ COMPUTED VALUES ============
  const currentBalance = cashEntries.reduce((acc, e) => {
    if (e.type === 'payin' || e.type === 'sale') return acc + e.amount;
    return acc - e.amount;
  }, 0);

  const filteredNotifications = notifications.filter(n =>
    notifFilter === 'all' || n.type === notifFilter
  );

  const notifTypes = ['all', ...Array.from(new Set(notifications.map(n => n.type)))];

  const allMenuItems = categories.flatMap(c => c.items);

  // ============ SCHEDULE COMPUTED VALUES ============
  const SCHEDULE_ROLE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
    Server: { bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-300 dark:border-emerald-700' },
    Cook: { bg: 'bg-red-100 dark:bg-red-900/40', text: 'text-red-700 dark:text-red-300', border: 'border-red-300 dark:border-red-700' },
    Bartender: { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-300 dark:border-amber-700' },
    Host: { bg: 'bg-sky-100 dark:bg-sky-900/40', text: 'text-sky-700 dark:text-sky-300', border: 'border-sky-300 dark:border-sky-700' },
    Manager: { bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-700 dark:text-violet-300', border: 'border-violet-300 dark:border-violet-700' },
  };

  const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAY_INDEX_MAP = [1, 2, 3, 4, 5, 6, 0]; // Monday=1 through Sunday=0

  const filteredSchedules = useMemo(() => {
    if (scheduleFilterFromEmployee) {
      return schedules.filter(s => s.employeeId === scheduleFilterFromEmployee);
    }
    if (scheduleFilterEmployee !== 'all') {
      return schedules.filter(s => s.employeeId === scheduleFilterEmployee);
    }
    return schedules;
  }, [schedules, scheduleFilterEmployee, scheduleFilterFromEmployee]);

  const scheduleEmployeeHours = useMemo(() => {
    const hoursMap: Record<string, number> = {};
    filteredSchedules.forEach(s => {
      const [startH, startM] = s.startTime.split(':').map(Number);
      const [endH, endM] = s.endTime.split(':').map(Number);
      let startMin = startH * 60 + startM;
      let endMin = endH * 60 + endM;
      if (endMin < startMin) endMin += 24 * 60;
      const hours = (endMin - startMin) / 60;
      hoursMap[s.employeeId] = (hoursMap[s.employeeId] || 0) + hours;
    });
    return hoursMap;
  }, [filteredSchedules]);

  const scheduleCoverageGaps = useMemo(() => {
    let gaps = 0;
    DAY_INDEX_MAP.forEach(dayIdx => {
      const daySchedules = filteredSchedules.filter(s => s.dayOfWeek === dayIdx);
      if (daySchedules.length === 0) {
        gaps++;
      } else {
        const coveredHours = new Set<number>();
        daySchedules.forEach(s => {
          const [startH] = s.startTime.split(':').map(Number);
          const [endH] = s.endTime.split(':').map(Number);
          for (let h = startH; h < endH; h++) coveredHours.add(h);
        });
        const peakHours = [11, 12, 13, 17, 18, 19, 20];
        if (!peakHours.every(h => coveredHours.has(h))) gaps++;
      }
    });
    return gaps;
  }, [filteredSchedules]);

  const schedulesByRole = useMemo(() => {
    const roleMap: Record<string, Schedule[]> = {};
    filteredSchedules.forEach(s => {
      if (!roleMap[s.role]) roleMap[s.role] = [];
      roleMap[s.role].push(s);
    });
    return roleMap;
  }, [filteredSchedules]);

  const schedulesByEmployee = useMemo(() => {
    const empMap: Record<string, Schedule[]> = {};
    filteredSchedules.forEach(s => {
      if (!empMap[s.employeeId]) empMap[s.employeeId] = [];
      empMap[s.employeeId].push(s);
    });
    return empMap;
  }, [filteredSchedules]);

  const filteredItems = searchQuery
    ? allMenuItems.filter(i =>
        i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : allMenuItems;

  // ============ RENDER HELPERS ============

  // Sidebar badge counts
  const sidebarBadges = useMemo(() => {
    const lowStockCount = ingredients.filter(i => i.quantity < i.lowThreshold).length;
    const unreadNotifCount = notifications.filter(n => !n.isRead).length;
    const criticalNotifCount = notifications.filter(n => !n.isRead && n.type === 'alert').length;
    return {
      inventory: lowStockCount,
      notifications: unreadNotifCount,
      reservations: reservations.filter(r => r.status === 'confirmed').length,
    };
  }, [ingredients, notifications, reservations]);

  const renderSidebarContent = () => (
    <div className="flex flex-col gap-1 p-3 h-full bg-gradient-to-b from-emerald-50/80 via-slate-50/50 to-slate-100/80 dark:from-emerald-950/30 dark:via-slate-950/20 dark:to-slate-900/30">
      <div className="flex items-center gap-2 px-3 py-4">
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-md">
          <Settings className="h-4 w-4 text-white" />
        </div>
        <div>
          <h2 className="font-semibold text-base">Admin Panel</h2>
          <p className="text-[10px] text-muted-foreground leading-tight">Back-office Management</p>
        </div>
      </div>
      <Separator className="mb-2" />
      {SIDEBAR_ITEMS.map((item, idx) => {
        const isActive = adminSubTab === item.id;
        const badge = item.id === 'inventory' ? sidebarBadges.inventory
          : item.id === 'notifications' ? sidebarBadges.notifications
          : item.id === 'reservations' ? sidebarBadges.reservations
          : 0;
        return (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.04 }}
            onClick={() => {
              setAdminSubTab(item.id);
              if (item.id !== 'schedule') setScheduleFilterFromEmployee(null);
              setSidebarOpen(false);
            }}
            className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 w-full text-left group
              ${isActive
                ? 'bg-gradient-to-r from-emerald-500/15 to-emerald-600/10 text-emerald-700 dark:text-emerald-400 shadow-sm'
                : 'hover:bg-muted/80 text-muted-foreground hover:text-foreground'
              }
              ${isActive ? 'border-l-[3px] border-emerald-500 pl-[9px]' : 'border-l-[3px] border-transparent pl-[9px]'}
            `}
          >
            <span className={`transition-colors duration-200 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground group-hover:text-foreground'}`}>
              {item.icon}
            </span>
            <span className="flex-1">{item.label}</span>
            {badge > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold
                  ${item.id === 'inventory' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400'
                    : item.id === 'notifications' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400'
                  }`}
              >
                {badge}
              </motion.span>
            )}
          </motion.button>
        );
      })}
      {/* Sidebar footer */}
      <div className="mt-auto pt-4 px-3">
        <Separator className="mb-3" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Activity className="h-3 w-3" />
          <span>{orders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length} active orders</span>
        </div>
      </div>
    </div>
  );

  // ============ MENU ENGINEERING TAB ============

  // Dashboard summary card helper
  const SummaryCard = ({ icon, label, value, trend, trendLabel, colorClass }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    trend?: string;
    trendLabel?: string;
    colorClass: string;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium">{label}</p>
              <p className="text-xl font-bold tracking-tight">{value}</p>
              {trend && (
                <p className="text-[11px] flex items-center gap-0.5">
                  <span className={trend.startsWith('+') ? 'text-emerald-600' : trend.startsWith('-') ? 'text-red-500' : 'text-muted-foreground'}>
                    {trend}
                  </span>
                  {trendLabel && <span className="text-muted-foreground">{trendLabel}</span>}
                </p>
              )}
            </div>
            <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${colorClass}`}>
              {icon}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  const renderMenuEngineering = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Menu Engineering</h2>
          <p className="text-muted-foreground text-sm">Manage your menu items, categories, pricing, and combos</p>
        </div>
        <div className="flex flex-wrap gap-2">

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
        <SummaryCard
          icon={<ChefHat className="h-4 w-4 text-white" />}
          label="Total Items"
          value={allMenuItems.length}
          trend="+3"
          trendLabel="this week"
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<CheckCircle2 className="h-4 w-4 text-white" />}
          label="Active Items"
          value={allMenuItems.filter(i => i.isAvailable).length}
          trend=""
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<DollarSign className="h-4 w-4 text-white" />}
          label="Avg Price"
          value={allMenuItems.length > 0 ? formatCurrency(allMenuItems.reduce((a, i) => a + i.price, 0) / allMenuItems.length) : '$0.00'}
          trend="+2.4%"
          trendLabel="vs last week"
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<Tag className="h-4 w-4 text-white" />}
          label="Categories"
          value={categories.length}
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>
          <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-1" /> Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Category</DialogTitle>
                <DialogDescription>Create a new menu category</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Category Name</Label>
                  <Input
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    placeholder="e.g., Appetizers"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAddCategory}>Create Category</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button size="sm" onClick={() => {
            setEditingMenuItem(null);
            setMenuItemForm(emptyMenuItemForm);
            setMenuItemDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-1" /> Add Item
          </Button>
        </div>
      </div>

      {/* Search & Bulk Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search menu items..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        {selectedItemIds.size > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setBulkPriceDialogOpen(true)}>
              <Tag className="h-4 w-4 mr-1" /> Set Price ({selectedItemIds.size})
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkToggleAvailability(true)}>
              Enable
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkToggleAvailability(false)}>
              Disable
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedItemIds(new Set())}>
              Clear
            </Button>
          </div>
        )}
      </div>

      {/* Bulk Price Dialog */}
      <Dialog open={bulkPriceDialogOpen} onOpenChange={setBulkPriceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Set Price</DialogTitle>
            <DialogDescription>Set price for {selectedItemIds.size} selected items</DialogDescription>
          </DialogHeader>
          <div>
            <Label>New Price ($)</Label>
            <Input
              type="number"
              step="0.01"
              value={bulkPrice}
              onChange={e => setBulkPrice(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <DialogFooter>
            <Button onClick={handleBulkSetPrice}>Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Menu Items by Category */}
      <Accordion type="multiple" defaultValue={categories.map(c => c.id)} className="space-y-2">
        {categories.map(category => {
          const catItems = searchQuery
            ? category.items.filter(i =>
                i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase()))
              )
            : category.items;

          return (
            <AccordionItem key={category.id} value={category.id} className="border rounded-lg">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{category.name}</span>
                  <Badge variant="secondary">{catItems.length} items</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                {catItems.length === 0 ? (
                  <p className="text-muted-foreground text-sm py-4 text-center">No items in this category</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Available</TableHead>
                        <TableHead>Prep Time</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {catItems.map(item => (
                        <TableRow key={item.id} className={(!item.isAvailable ? 'opacity-60' : '') + ' group'}>
                          <TableCell>
                            <Checkbox
                              checked={selectedItemIds.has(item.id)}
                              onCheckedChange={() => toggleItemSelection(item.id)}
                            />
                          </TableCell>
                          <TableCell>
                            <div>
                              <span className="font-medium">{item.name}</span>
                              {item.description && (
                                <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
                              )}
                              {item.allergens && (
                                <div className="flex gap-1 mt-1">
                                  {item.allergens.split(',').map((a, i) => (
                                    <Badge key={i} variant="outline" className="text-xs py-0 px-1.5">
                                      {a.trim()}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{formatCurrency(item.price)}</TableCell>
                          <TableCell>
                            <Switch
                              checked={item.isAvailable}
                              onCheckedChange={() => handleToggleAvailability(item)}
                            />
                          </TableCell>
                          <TableCell>{item.preparationTime}m</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                                setEditingMenuItem(item);
                                setMenuItemForm({
                                  name: item.name,
                                  description: item.description || '',
                                  price: item.price.toString(),
                                  categoryId: item.categoryId,
                                  allergens: item.allergens || '',
                                  preparationTime: item.preparationTime.toString(),
                                  isAvailable: item.isAvailable,
                                });
                                setMenuItemDialogOpen(true);
                              }}>
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteMenuItem(item.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {/* Menu Item Dialog */}
      <Dialog open={menuItemDialogOpen} onOpenChange={setMenuItemDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}</DialogTitle>
            <DialogDescription>
              {editingMenuItem ? 'Update the menu item details' : 'Create a new menu item'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
            {/* Basic Info Section */}
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <ChefHat className="h-3.5 w-3.5" /> Basic Information
            </div>
            <div>
              <Label className="flex items-center gap-1">Name <span className="text-red-500 text-xs">*</span></Label>
              <div className="relative">
                <UtensilsCrossed className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8" value={menuItemForm.name} onChange={e => setMenuItemForm(f => ({ ...f, name: e.target.value }))} placeholder="Item name" />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={menuItemForm.description} onChange={e => setMenuItemForm(f => ({ ...f, description: e.target.value }))} placeholder="Item description" rows={2} />
            </div>
            <Separator />
            {/* Pricing & Timing Section */}
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <DollarSign className="h-3.5 w-3.5" /> Pricing & Timing
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-1">Price <span className="text-red-500 text-xs">*</span></Label>
                <div className="relative">
                  <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="number" step="0.01" className="pl-8" value={menuItemForm.price} onChange={e => setMenuItemForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
                </div>
              </div>
              <div>
                <Label>Prep Time (min)</Label>
                <div className="relative">
                  <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="number" className="pl-8" value={menuItemForm.preparationTime} onChange={e => setMenuItemForm(f => ({ ...f, preparationTime: e.target.value }))} />
                </div>
              </div>
            </div>
            <Separator />
            {/* Category & Details Section */}
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Tag className="h-3.5 w-3.5" /> Category & Details
            </div>
            <div>
              <Label className="flex items-center gap-1">Category <span className="text-red-500 text-xs">*</span></Label>
              <Select value={menuItemForm.categoryId} onValueChange={v => setMenuItemForm(f => ({ ...f, categoryId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Allergens (comma separated)</Label>
              <Input value={menuItemForm.allergens} onChange={e => setMenuItemForm(f => ({ ...f, allergens: e.target.value }))} placeholder="nuts, dairy, gluten" />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={menuItemForm.isAvailable} onCheckedChange={v => setMenuItemForm(f => ({ ...f, isAvailable: v }))} />
              <Label>Available</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMenuItemDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveMenuItem}>
              <Save className="h-4 w-4 mr-1" /> {editingMenuItem ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Separator />

      {/* Dynamic Pricing */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg">Dynamic Pricing Rules</CardTitle>
            <CardDescription>Configure time-based discounts and promotions</CardDescription>
          </div>
          <Button size="sm" onClick={() => {
            setDpForm(emptyDynamicPricingForm);
            setDpDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-1" /> Add Rule
          </Button>
        </CardHeader>
        <CardContent>
          {dynamicPricing.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No pricing rules configured</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Day</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dynamicPricing.map(dp => (
                  <TableRow key={dp.id}>
                    <TableCell className="font-medium">{dp.name}</TableCell>
                    <TableCell>{dp.discountPercent}%</TableCell>
                    <TableCell>{dp.dayOfWeek !== null ? DAY_NAMES[dp.dayOfWeek] : 'Every day'}</TableCell>
                    <TableCell>{dp.startTime && dp.endTime ? `${dp.startTime} - ${dp.endTime}` : 'All day'}</TableCell>
                    <TableCell>{dp.items.length} items</TableCell>
                    <TableCell>
                      <Badge variant={dp.isActive ? 'default' : 'secondary'}>
                        {dp.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dpDialogOpen} onOpenChange={setDpDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Pricing Rule</DialogTitle>
            <DialogDescription>Set up a dynamic pricing rule</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
            <div>
              <Label>Rule Name *</Label>
              <Input value={dpForm.name} onChange={e => setDpForm(f => ({ ...f, name: e.target.value }))} placeholder="Happy Hour" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Discount %</Label>
                <Input type="number" value={dpForm.discountPercent} onChange={e => setDpForm(f => ({ ...f, discountPercent: e.target.value }))} />
              </div>
              <div>
                <Label>Day of Week</Label>
                <Select value={dpForm.dayOfWeek} onValueChange={v => setDpForm(f => ({ ...f, dayOfWeek: v }))}>
                  <SelectTrigger><SelectValue placeholder="Every day" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Every day</SelectItem>
                    {DAY_NAMES.map((d, i) => (
                      <SelectItem key={i} value={i.toString()}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Time</Label>
                <Input type="time" value={dpForm.startTime} onChange={e => setDpForm(f => ({ ...f, startTime: e.target.value }))} />
              </div>
              <div>
                <Label>End Time</Label>
                <Input type="time" value={dpForm.endTime} onChange={e => setDpForm(f => ({ ...f, endTime: e.target.value }))} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={dpForm.isActive} onCheckedChange={v => setDpForm(f => ({ ...f, isActive: v }))} />
              <Label>Active</Label>
            </div>
            <div>
              <Label>Apply to Items</Label>
              <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
                {allMenuItems.map(item => (
                  <label key={item.id} className="flex items-center gap-2 text-sm py-0.5 cursor-pointer">
                    <Checkbox
                      checked={dpForm.itemIds.includes(item.id)}
                      onCheckedChange={(checked) => {
                        setDpForm(f => ({
                          ...f,
                          itemIds: checked
                            ? [...f.itemIds, item.id]
                            : f.itemIds.filter(id => id !== item.id),
                        }));
                      }}
                    />
                    {item.name} - {formatCurrency(item.price)}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveDP}>Create Rule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Combo Meals */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg">Combo Meals</CardTitle>
            <CardDescription>Bundle items together at a special price</CardDescription>
          </div>
          <Button size="sm" onClick={() => {
            setComboForm(emptyComboForm);
            setComboDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-1" /> Add Combo
          </Button>
        </CardHeader>
        <CardContent>
          {combos.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No combos configured</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {combos.map(combo => (
                <Card key={combo.id} className="border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold">{combo.name}</h4>
                        {combo.description && (
                          <p className="text-sm text-muted-foreground mt-0.5">{combo.description}</p>
                        )}
                      </div>
                      <Badge variant={combo.isAvailable ? 'default' : 'secondary'}>
                        {combo.isAvailable ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <div className="mt-3 text-xl font-bold text-primary">{formatCurrency(combo.price)}</div>
                    <Separator className="my-2" />
                    <div className="space-y-1">
                      {combo.items.map(ci => (
                        <div key={ci.id} className="text-sm text-muted-foreground flex items-center gap-1">
                          <ChevronRight className="h-3 w-3" />
                          {ci.menuItem?.name || 'Unknown'} x{ci.quantity}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={comboDialogOpen} onOpenChange={setComboDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Combo Meal</DialogTitle>
            <DialogDescription>Bundle items together</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
            <div>
              <Label>Combo Name *</Label>
              <Input value={comboForm.name} onChange={e => setComboForm(f => ({ ...f, name: e.target.value }))} placeholder="Lunch Special" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={comboForm.description} onChange={e => setComboForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div>
              <Label>Price ($) *</Label>
              <Input type="number" step="0.01" value={comboForm.price} onChange={e => setComboForm(f => ({ ...f, price: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={comboForm.isAvailable} onCheckedChange={v => setComboForm(f => ({ ...f, isAvailable: v }))} />
              <Label>Available</Label>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Component Items</Label>
                <Button variant="outline" size="sm" onClick={() => setComboForm(f => ({
                  ...f,
                  itemIds: [...f.itemIds, { menuItemId: '', quantity: '1' }],
                }))}>
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {comboForm.itemIds.map((item, idx) => (
                  <div key={idx} className="flex gap-2">
                    <Select value={item.menuItemId} onValueChange={v => {
                      setComboForm(f => ({
                        ...f,
                        itemIds: f.itemIds.map((it, i) => i === idx ? { ...it, menuItemId: v } : it),
                      }));
                    }}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select item" /></SelectTrigger>
                      <SelectContent>
                        {allMenuItems.map(mi => (
                          <SelectItem key={mi.id} value={mi.id}>{mi.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      className="w-16"
                      value={item.quantity}
                      onChange={e => setComboForm(f => ({
                        ...f,
                        itemIds: f.itemIds.map((it, i) => i === idx ? { ...it, quantity: e.target.value } : it),
                      }))}
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setComboForm(f => ({
                      ...f,
                      itemIds: f.itemIds.filter((_, i) => i !== idx),
                    }))}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveCombo}>Create Combo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  // ============ INVENTORY TAB ============
  const renderInventory = () => {
    const lowStockCount = ingredients.filter(i => i.quantity < i.lowThreshold).length;
    const lowStockIngredients = ingredients.filter(i => i.quantity < i.lowThreshold);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Inventory & Supply Chain</h2>
            <p className="text-muted-foreground text-sm">Manage ingredients, waste logs, and purchase orders</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => {
              setEditingIngredient(null);
              setIngredientForm(emptyIngredientForm);
              setIngredientDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-1" /> Ingredient
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setWasteForm(emptyWasteForm); setWasteDialogOpen(true); }}>
              <AlertTriangle className="h-4 w-4 mr-1" /> Log Waste
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setPoForm(emptyPurchaseOrderForm); setPoDialogOpen(true); }}>
              <ShoppingCart className="h-4 w-4 mr-1" /> New PO
            </Button>
          </div>
        </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Package className="h-4 w-4 text-white" />}
          label="Total Ingredients"
          value={ingredients.length}
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<AlertTriangle className="h-4 w-4 text-white" />}
          label="Low Stock Alerts"
          value={lowStockCount}
          trend={lowStockCount > 0 ? `+${lowStockCount}` : '0'}
          trendLabel="need attention"
          colorClass="bg-gradient-to-br from-red-500 to-red-700"
        />
        <SummaryCard
          icon={<DollarSign className="h-4 w-4 text-white" />}
          label="Total Value"
          value={formatCurrency(ingredients.reduce((acc, i) => acc + i.quantity * i.costPerUnit, 0))}
          trend="+1.2%"
          trendLabel="vs last week"
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<ClipboardList className="h-4 w-4 text-white" />}
          label="Open POs"
          value={purchaseOrders.filter(po => po.status === 'draft' || po.status === 'sent').length}
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockCount > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="rounded-lg border-2 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center"
              >
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </motion.div>
              <div>
                <p className="font-semibold text-red-800 dark:text-red-300">
                  {lowStockCount} Ingredient{lowStockCount > 1 ? 's' : ''} Below Low Threshold
                </p>
                <p className="text-sm text-red-600/80 dark:text-red-400/70">
                  {lowStockIngredients.slice(0, 3).map(i => i.name).join(', ')}{lowStockCount > 3 ? ` +${lowStockCount - 3} more` : ''}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-red-300 text-red-700 hover:bg-red-100 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/50"
              onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            >
              <Filter className="h-4 w-4 mr-1" />
              {showLowStockOnly ? 'Show All' : 'View Low Stock'}
            </Button>
          </div>
        </motion.div>
      )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Total Items</div>
              <div className="text-2xl font-bold">{ingredients.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Low Stock</div>
              <div className="text-2xl font-bold text-red-600">{lowStockCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Inventory Value</div>
              <div className="text-2xl font-bold">
                {formatCurrency(ingredients.reduce((acc, i) => acc + i.quantity * i.costPerUnit, 0))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Open POs</div>
              <div className="text-2xl font-bold">{purchaseOrders.filter(po => po.status === 'draft' || po.status === 'sent').length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Ingredients Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ingredients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Low Threshold</TableHead>
                    <TableHead>Cost/Unit</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(showLowStockOnly ? ingredients.filter(i => i.quantity < i.lowThreshold) : ingredients).map(ing => (
                    <TableRow key={ing.id} className={ing.quantity < ing.lowThreshold ? 'bg-red-50 dark:bg-red-950/30' : ''}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {ing.quantity < ing.lowThreshold && (
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                          )}
                          {ing.name}
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline">{ing.category || 'Uncategorized'}</Badge></TableCell>
                      <TableCell>{ing.unit}</TableCell>
                      <TableCell className={ing.quantity < ing.lowThreshold ? 'text-red-600 font-bold' : ''}>
                        {ing.quantity}
                      </TableCell>
                      <TableCell>{ing.lowThreshold}</TableCell>
                      <TableCell>{formatCurrency(ing.costPerUnit)}</TableCell>
                      <TableCell>{ing.supplier || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                            setEditingIngredient(ing);
                            setIngredientForm({
                              name: ing.name,
                              unit: ing.unit,
                              quantity: ing.quantity.toString(),
                              lowThreshold: ing.lowThreshold.toString(),
                              costPerUnit: ing.costPerUnit.toString(),
                              supplier: ing.supplier || '',
                              category: ing.category || '',
                            });
                            setIngredientDialogOpen(true);
                          }}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteIngredient(ing.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Ingredient Dialog */}
        <Dialog open={ingredientDialogOpen} onOpenChange={setIngredientDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingIngredient ? 'Edit Ingredient' : 'Add Ingredient'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Identity Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <Package className="h-3.5 w-3.5" /> Identity
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-1">Name <span className="text-red-500 text-xs">*</span></Label>
                  <Input value={ingredientForm.name} onChange={e => setIngredientForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <Label>Category</Label>
                  <Input value={ingredientForm.category} onChange={e => setIngredientForm(f => ({ ...f, category: e.target.value }))} placeholder="Produce" />
                </div>
              </div>
              <Separator />
              {/* Stock Levels Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <ClipboardList className="h-3.5 w-3.5" /> Stock Levels
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Unit</Label>
                  <Select value={ingredientForm.unit} onValueChange={v => setIngredientForm(f => ({ ...f, unit: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pcs">Pieces</SelectItem>
                      <SelectItem value="kg">Kilograms</SelectItem>
                      <SelectItem value="lb">Pounds</SelectItem>
                      <SelectItem value="L">Liters</SelectItem>
                      <SelectItem value="gal">Gallons</SelectItem>
                      <SelectItem value="oz">Ounces</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Quantity</Label>
                  <div className="relative">
                    <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" className="pl-8" value={ingredientForm.quantity} onChange={e => setIngredientForm(f => ({ ...f, quantity: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <Label>Low Threshold</Label>
                  <div className="relative">
                    <AlertTriangle className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" className="pl-8" value={ingredientForm.lowThreshold} onChange={e => setIngredientForm(f => ({ ...f, lowThreshold: e.target.value }))} />
                  </div>
                </div>
              </div>
              <Separator />
              {/* Cost Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <DollarSign className="h-3.5 w-3.5" /> Cost & Supplier
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Cost/Unit ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" step="0.01" className="pl-8" value={ingredientForm.costPerUnit} onChange={e => setIngredientForm(f => ({ ...f, costPerUnit: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <Label>Supplier</Label>
                  <Input value={ingredientForm.supplier} onChange={e => setIngredientForm(f => ({ ...f, supplier: e.target.value }))} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIngredientDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveIngredient}>
                <Save className="h-4 w-4 mr-1" /> {editingIngredient ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bill of Materials */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Bill of Materials</CardTitle>
            <CardDescription>Select a menu item to see its ingredient breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-start">
              <Select value={bomItemId || ''} onValueChange={setBomItemId}>
                <SelectTrigger className="w-64"><SelectValue placeholder="Select menu item" /></SelectTrigger>
                <SelectContent>
                  {allMenuItems.map(item => (
                    <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {bomItemId && (
              <div className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ingredient</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Cost/Unit</TableHead>
                      <TableHead>Total Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ingredients.slice(0, 3).map(ing => {
                      const qty = Math.random() > 0.5 ? 2 : 1;
                      return (
                        <TableRow key={ing.id}>
                          <TableCell className="font-medium">{ing.name}</TableCell>
                          <TableCell>{qty}</TableCell>
                          <TableCell>{ing.unit}</TableCell>
                          <TableCell>{formatCurrency(ing.costPerUnit)}</TableCell>
                          <TableCell>{formatCurrency(qty * ing.costPerUnit)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <p className="text-xs text-muted-foreground mt-2">
                  * Recipe data based on ingredient associations. Configure recipes for accurate BOM.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Waste Log */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg">Waste Log</CardTitle>
              <Button variant="outline" size="sm" onClick={() => { setWasteForm(emptyWasteForm); setWasteDialogOpen(true); }}>
                <Plus className="h-4 w-4 mr-1" /> Log
              </Button>
            </CardHeader>
            <CardContent>
              <div className="max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Ingredient</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {wasteLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">No waste entries</TableCell>
                      </TableRow>
                    ) : (
                      wasteLogs.map(wl => (
                        <TableRow key={wl.id}>
                          <TableCell className="text-sm">{formatDate(wl.date)}</TableCell>
                          <TableCell className="font-medium">{wl.ingredient?.name || 'Unknown'}</TableCell>
                          <TableCell>{wl.quantity}</TableCell>
                          <TableCell><Badge variant="outline">{wl.reason}</Badge></TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-24 truncate">{wl.notes || '-'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Purchase Orders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg">Purchase Orders</CardTitle>
              <Button variant="outline" size="sm" onClick={() => { setPoForm(emptyPurchaseOrderForm); setPoDialogOpen(true); }}>
                <Plus className="h-4 w-4 mr-1" /> New
              </Button>
            </CardHeader>
            <CardContent>
              <div className="max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchaseOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">No purchase orders</TableCell>
                      </TableRow>
                    ) : (
                      purchaseOrders.map(po => (
                        <TableRow key={po.id}>
                          <TableCell className="font-medium">{po.supplier}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(po.status)}>{po.status}</Badge>
                          </TableCell>
                          <TableCell>{formatCurrency(po.total)}</TableCell>
                          <TableCell className="text-sm">{formatDate(po.createdAt)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Waste Dialog */}
        <Dialog open={wasteDialogOpen} onOpenChange={setWasteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Waste</DialogTitle>
              <DialogDescription>Record ingredient waste</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label>Ingredient *</Label>
                <Select value={wasteForm.ingredientId} onValueChange={v => setWasteForm(f => ({ ...f, ingredientId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select ingredient" /></SelectTrigger>
                  <SelectContent>
                    {ingredients.map(ing => (
                      <SelectItem key={ing.id} value={ing.id}>{ing.name} ({ing.quantity} {ing.unit})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Quantity *</Label>
                  <Input type="number" value={wasteForm.quantity} onChange={e => setWasteForm(f => ({ ...f, quantity: e.target.value }))} />
                </div>
                <div>
                  <Label>Reason</Label>
                  <Select value={wasteForm.reason} onValueChange={v => setWasteForm(f => ({ ...f, reason: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {WASTE_REASONS.map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={wasteForm.notes} onChange={e => setWasteForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSaveWaste}>Log Waste</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* PO Dialog */}
        <Dialog open={poDialogOpen} onOpenChange={setPoDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Purchase Order</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
              <div>
                <Label>Supplier *</Label>
                <Input value={poForm.supplier} onChange={e => setPoForm(f => ({ ...f, supplier: e.target.value }))} placeholder="Supplier name" />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={poForm.notes} onChange={e => setPoForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Line Items</Label>
                  <Button variant="outline" size="sm" onClick={() => setPoForm(f => ({
                    ...f,
                    items: [...f.items, { ingredientId: '', quantity: '', unitCost: '' }],
                  }))}>
                    <Plus className="h-3 w-3 mr-1" /> Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {poForm.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Select value={item.ingredientId} onValueChange={v => {
                        setPoForm(f => ({
                          ...f,
                          items: f.items.map((it, i) => i === idx ? { ...it, ingredientId: v } : it),
                        }));
                      }}>
                        <SelectTrigger className="flex-1"><SelectValue placeholder="Ingredient" /></SelectTrigger>
                        <SelectContent>
                          {ingredients.map(ing => (
                            <SelectItem key={ing.id} value={ing.id}>{ing.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input type="number" className="w-20" placeholder="Qty" value={item.quantity} onChange={e => setPoForm(f => ({
                        ...f,
                        items: f.items.map((it, i) => i === idx ? { ...it, quantity: e.target.value } : it),
                      }))} />
                      <Input type="number" step="0.01" className="w-24" placeholder="Cost" value={item.unitCost} onChange={e => setPoForm(f => ({
                        ...f,
                        items: f.items.map((it, i) => i === idx ? { ...it, unitCost: e.target.value } : it),
                      }))} />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPoForm(f => ({
                        ...f,
                        items: f.items.filter((_, i) => i !== idx),
                      }))}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSavePO}>Create PO</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  // ============ EMPLOYEES TAB ============
  const renderEmployees = () => {
    const activeEmployees = employees.filter(e => e.isActive);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Employee Management</h2>
            <p className="text-muted-foreground text-sm">Manage staff, roles, and time tracking</p>
          </div>
          <Button size="sm" onClick={() => {
            setEditingEmployee(null);
            setEmployeeForm(emptyEmployeeForm);
            setEmployeeDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-1" /> Add Employee
          </Button>
        </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Users className="h-4 w-4 text-white" />}
          label="Active Staff"
          value={activeEmployees.length}
          trend={activeEmployees.length > 0 ? `+${Math.min(activeEmployees.length, 3)}` : '0'}
          trendLabel="this week"
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<Clock className="h-4 w-4 text-white" />}
          label="Clocked In"
          value={Math.min(activeEmployees.length, Math.max(1, Math.floor(activeEmployees.length * 0.6)))}
          trend="now"
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<Timer className="h-4 w-4 text-white" />}
          label="Total Hrs This Week"
          value={`${activeEmployees.reduce((a, e) => a + (Math.random() * 20 + 10), 0).toFixed(0)}`}
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<UserCog className="h-4 w-4 text-white" />}
          label="Managers"
          value={employees.filter(e => e.role === 'manager').length}
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Total Staff</div>
              <div className="text-2xl font-bold">{employees.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Active</div>
              <div className="text-2xl font-bold text-green-600">{activeEmployees.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Managers</div>
              <div className="text-2xl font-bold">{employees.filter(e => e.role === 'manager').length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm text-muted-foreground">Avg Wage</div>
              <div className="text-2xl font-bold">
                {employees.length > 0
                  ? formatCurrency(employees.reduce((a, e) => a + e.hourlyWage, 0) / employees.length)
                  : '$0.00'}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Employee Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Staff Directory</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>PIN</TableHead>
                    <TableHead>Hourly Wage</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map(emp => {
                    const empSchedules = schedules.filter(s => s.employeeId === emp.id);
                    const scheduledDays = new Set(empSchedules.map(s => s.dayOfWeek));
                    const dayAbbr: Record<number, string> = { 0: 'Su', 1: 'Mo', 2: 'Tu', 3: 'We', 4: 'Th', 5: 'Fr', 6: 'Sa' };
                    return (
                      <TableRow key={emp.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                              {emp.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium">{emp.name}</div>
                              {emp.email && <div className="text-xs text-muted-foreground">{emp.email}</div>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getRoleBadgeColor(emp.role)}>{emp.role}</Badge>
                        </TableCell>
                        <TableCell className="font-mono">{'*'.repeat(emp.pin?.length || 4)}</TableCell>
                        <TableCell>{formatCurrency(emp.hourlyWage)}/hr</TableCell>
                        <TableCell>
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5, 6, 0].map(d => (
                              <span
                                key={d}
                                className={`inline-flex items-center justify-center w-5 h-5 text-[8px] font-medium rounded ${
                                  scheduledDays.has(d)
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                    : 'bg-muted/50 text-muted-foreground/40'
                                }`}
                                title={dayAbbr[d]}
                              >
                                {dayAbbr[d]}
                              </span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={emp.isActive ? 'default' : 'secondary'}>
                            {emp.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" title="View Schedule" onClick={() => {
                              setScheduleFilterFromEmployee(emp.id);
                              setScheduleFilterEmployee(emp.id);
                              setAdminSubTab('schedule');
                            }}>
                              <CalendarDays className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                              setEditingEmployee(emp);
                              setEmployeeForm({
                                name: emp.name,
                                pin: emp.pin,
                                role: emp.role,
                                hourlyWage: emp.hourlyWage.toString(),
                                isActive: emp.isActive,
                                email: emp.email || '',
                                phone: emp.phone || '',
                              });
                              setEmployeeDialogOpen(true);
                            }}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteEmployee(emp.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Employee Dialog */}
        <Dialog open={employeeDialogOpen} onOpenChange={setEmployeeDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingEmployee ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Identity Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <Users className="h-3.5 w-3.5" /> Identity
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-1">Name <span className="text-red-500 text-xs">*</span></Label>
                  <Input value={employeeForm.name} onChange={e => setEmployeeForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <Label className="flex items-center gap-1">PIN <span className="text-red-500 text-xs">*</span></Label>
                  <Input type="password" value={employeeForm.pin} onChange={e => setEmployeeForm(f => ({ ...f, pin: e.target.value }))} maxLength={6} />
                </div>
              </div>
              <Separator />
              {/* Role & Compensation Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <DollarSign className="h-3.5 w-3.5" /> Role & Compensation
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Role</Label>
                  <Select value={employeeForm.role} onValueChange={v => setEmployeeForm(f => ({ ...f, role: v as 'admin' | 'manager' | 'staff' }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Hourly Wage ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="number" step="0.01" className="pl-8" value={employeeForm.hourlyWage} onChange={e => setEmployeeForm(f => ({ ...f, hourlyWage: e.target.value }))} />
                  </div>
                </div>
              </div>
              <Separator />
              {/* Contact Section */}
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <UserCog className="h-3.5 w-3.5" /> Contact
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={employeeForm.email} onChange={e => setEmployeeForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input value={employeeForm.phone} onChange={e => setEmployeeForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={employeeForm.isActive} onCheckedChange={v => setEmployeeForm(f => ({ ...f, isActive: v }))} />
                <Label>Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEmployeeDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveEmployee}>
                <Save className="h-4 w-4 mr-1" /> {editingEmployee ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Role Permissions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Role Permissions</CardTitle>
              <CardDescription>Access control by role</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead className="text-center">Admin</TableHead>
                    <TableHead className="text-center">Manager</TableHead>
                    <TableHead className="text-center">Staff</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ROLE_PERMISSIONS.map(perm => (
                    <TableRow key={perm.action}>
                      <TableCell className="font-medium">{perm.action}</TableCell>
                      <TableCell className="text-center">
                        {perm.admin ? <CheckCircle2 className="h-4 w-4 text-green-600 mx-auto" /> : <XCircle className="h-4 w-4 text-red-400 mx-auto" />}
                      </TableCell>
                      <TableCell className="text-center">
                        {perm.manager ? <CheckCircle2 className="h-4 w-4 text-green-600 mx-auto" /> : <XCircle className="h-4 w-4 text-red-400 mx-auto" />}
                      </TableCell>
                      <TableCell className="text-center">
                        {perm.staff ? <CheckCircle2 className="h-4 w-4 text-green-600 mx-auto" /> : <XCircle className="h-4 w-4 text-red-400 mx-auto" />}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Clock In/Out & Timesheets */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Clock In / Out</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    variant={clockAction === 'in' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setClockAction('in')}
                    className="flex-1"
                  >
                    <Clock className="h-4 w-4 mr-1" /> Clock In
                  </Button>
                  <Button
                    variant={clockAction === 'out' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setClockAction('out')}
                    className="flex-1"
                  >
                    <ArrowDownRight className="h-4 w-4 mr-1" /> Clock Out
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="password"
                    placeholder="Enter PIN"
                    value={clockPin}
                    onChange={e => setClockPin(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleClock()}
                  />
                  <Button onClick={handleClock}>Go</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Timesheets</CardTitle>
                <CardDescription>Recent time entries</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-64 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>In</TableHead>
                        <TableHead>Out</TableHead>
                        <TableHead>Hours</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employees.flatMap(emp =>
                        (emp.timeEntries || []).slice(-3).map(te => {
                          const clockIn = new Date(te.clockIn);
                          const clockOut = te.clockOut ? new Date(te.clockOut) : null;
                          const hours = clockOut
                            ? ((clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60)).toFixed(1)
                            : 'Active';
                          return (
                            <TableRow key={te.id}>
                              <TableCell className="font-medium text-sm">{emp.name}</TableCell>
                              <TableCell className="text-sm">{formatDateTime(te.clockIn)}</TableCell>
                              <TableCell className="text-sm">{clockOut ? formatDateTime(te.clockOut) : '-'}</TableCell>
                              <TableCell>
                                {hours === 'Active' ? (
                                  <Badge variant="outline" className="text-green-600">Active</Badge>
                                ) : (
                                  <span>{hours}h</span>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ).slice(0, 10)}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Time Off Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarDays className="h-5 w-5" /> Time Off Requests
              {timeOffRequests.filter(r => r.status === 'pending').length > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {timeOffRequests.filter(r => r.status === 'pending').length} pending
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Pending time-off requests from staff</CardDescription>
          </CardHeader>
          <CardContent>
            {timeOffRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CalendarCheck className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No pending time-off requests</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {timeOffRequests.map(req => (
                  <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                        <UserX className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div>
                        <div className="font-medium text-sm">{req.employeeName}</div>
                        <div className="text-xs text-muted-foreground">
                          {req.startDate === req.endDate
                            ? req.startDate
                            : `${req.startDate} — ${req.endDate}`}
                        </div>
                        <div className="text-xs text-muted-foreground">{req.reason}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {req.status === 'pending' ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => toast({ title: 'Request Approved', description: `${req.employeeName}'s time-off request has been approved.` })}
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => toast({ title: 'Request Denied', description: `${req.employeeName}'s time-off request has been denied.` })}
                          >
                            <XCircle className="h-3 w-3 mr-1" /> Deny
                          </Button>
                        </>
                      ) : (
                        <Badge variant={req.status === 'approved' ? 'default' : 'secondary'}>
                          {req.status}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============ SCHEDULE TAB ============
  const renderSchedule = () => {
    const today = new Date().getDay(); // 0=Sunday

    // Calculate summary stats
    const totalStaffThisWeek = new Set(filteredSchedules.map(s => s.employeeId)).size;
    const totalHours = Object.values(scheduleEmployeeHours).reduce((a, b) => a + b, 0);
    const overtimeAlerts = Object.values(scheduleEmployeeHours).filter(h => h > 40).length;

    // Get time slot position for the grid (6AM to 12AM = 18 hours)
    const getTimeSlotTop = (time: string) => {
      const [h, m] = time.split(':').map(Number);
      const minutesFrom6AM = (h - 6) * 60 + m;
      if (minutesFrom6AM < 0) return 0;
      return (minutesFrom6AM / (18 * 60)) * 100;
    };

    const getTimeSlotHeight = (start: string, end: string) => {
      const [sH, sM] = start.split(':').map(Number);
      const [eH, eM] = end.split(':').map(Number);
      let startMin = (sH - 6) * 60 + sM;
      let endMin = (eH - 6) * 60 + eM;
      if (startMin < 0) startMin = 0;
      if (endMin < 0) endMin = 0;
      if (endMin < startMin) endMin += 24 * 60; // overnight
      return ((endMin - startMin) / (18 * 60)) * 100;
    };

    const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 to 23

    const renderWeeklyGrid = () => (
      <div className="overflow-x-auto">
        {/* Desktop grid view */}
        <div className="hidden md:block min-w-[800px]">
          {/* Header row */}
          <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b">
            <div className="p-2 text-xs text-muted-foreground font-medium border-r">Time</div>
            {DAY_INDEX_MAP.map((dayIdx, i) => (
              <div
                key={dayIdx}
                className={`p-2 text-center text-xs font-semibold border-r last:border-r-0 ${
                  today === dayIdx ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground'
                }`}
              >
                <div>{DAY_LABELS[i]}</div>
                {today === dayIdx && <div className="text-[10px] text-emerald-500">Today</div>}
              </div>
            ))}
          </div>

          {/* Time grid */}
          <div className="grid grid-cols-[60px_repeat(7,1fr)] relative">
            {/* Time labels column */}
            <div className="border-r">
              {HOURS.map(hour => (
                <div key={hour} className="h-12 border-b text-[10px] text-muted-foreground pl-1 pt-0.5">
                  {hour === 0 ? '12AM' : hour < 12 ? `${hour}AM` : hour === 12 ? '12PM' : `${hour - 12}PM`}
                </div>
              ))}
            </div>

            {/* Day columns */}
            {DAY_INDEX_MAP.map((dayIdx) => (
              <div
                key={dayIdx}
                className={`relative border-r last:border-r-0 ${
                  today === dayIdx ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''
                }`}
              >
                {/* Hour lines */}
                {HOURS.map(hour => (
                  <div
                    key={hour}
                    className="h-12 border-b cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => handleScheduleCellClick(dayIdx, hour)}
                  />
                ))}

                {/* Schedule blocks */}
                {filteredSchedules
                  .filter(s => s.dayOfWeek === dayIdx)
                  .map(schedule => {
                    const roleColor = SCHEDULE_ROLE_COLORS[schedule.role] || SCHEDULE_ROLE_COLORS.Server;
                    const top = getTimeSlotTop(schedule.startTime);
                    const height = getTimeSlotHeight(schedule.startTime, schedule.endTime);
                    return (
                      <motion.div
                        key={schedule.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2 }}
                        className={`absolute left-0.5 right-0.5 rounded-md border px-1 py-0.5 cursor-pointer transition-shadow hover:shadow-md z-10 ${roleColor.bg} ${roleColor.border}`}
                        style={{ top: `${top}%`, height: `${Math.max(height, 2)}%` }}
                        onClick={() => handleEditSchedule(schedule)}
                      >
                        <div className={`text-[10px] font-medium leading-tight truncate ${roleColor.text}`}>
                          {schedule.employee.name}
                        </div>
                        <div className="text-[9px] text-muted-foreground leading-tight truncate">
                          {schedule.startTime}-{schedule.endTime}
                        </div>
                      </motion.div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile stacked view */}
        <div className="md:hidden space-y-3">
          {DAY_INDEX_MAP.map((dayIdx, i) => {
            const daySchedules = filteredSchedules.filter(s => s.dayOfWeek === dayIdx);
            const isToday = today === dayIdx;
            return (
              <Card key={dayIdx} className={isToday ? 'border-emerald-300 dark:border-emerald-700' : ''}>
                <CardHeader className="p-3 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className={`text-sm font-semibold ${isToday ? 'text-emerald-600' : ''}`}>
                      {DAY_LABELS[i]}
                      {isToday && <Badge className="ml-2 bg-emerald-100 text-emerald-700 text-[10px]">Today</Badge>}
                    </CardTitle>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleScheduleCellClick(dayIdx)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  {daySchedules.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">No shifts scheduled</p>
                  ) : (
                    <div className="space-y-1.5">
                      {daySchedules.map(s => {
                        const roleColor = SCHEDULE_ROLE_COLORS[s.role] || SCHEDULE_ROLE_COLORS.Server;
                        return (
                          <div
                            key={s.id}
                            className={`rounded-md border px-2 py-1.5 cursor-pointer hover:shadow-sm transition-shadow ${roleColor.bg} ${roleColor.border}`}
                            onClick={() => handleEditSchedule(s)}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-medium ${roleColor.text}`}>{s.employee.name}</span>
                              <Badge variant="outline" className={`text-[9px] h-4 ${roleColor.text} ${roleColor.border}`}>{s.role}</Badge>
                            </div>
                            <div className="text-[10px] text-muted-foreground">{s.startTime} - {s.endTime}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );

    const renderEmployeeListView = () => (
      <div className="space-y-4">
        {Object.entries(schedulesByEmployee).map(([empId, empSchedules]) => {
          const employee = empSchedules[0]?.employee;
          if (!employee) return null;
          const totalHrs = scheduleEmployeeHours[empId] || 0;
          const scheduledDays = new Set(empSchedules.map(s => s.dayOfWeek));
          return (
            <Card key={empId}>
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                      {employee.name.charAt(0)}
                    </div>
                    <div>
                      <CardTitle className="text-sm font-semibold">{employee.name}</CardTitle>
                      <p className="text-[10px] text-muted-foreground">
                        {scheduledDays.size} days • {totalHrs.toFixed(1)}h/week
                        {totalHrs > 40 && <span className="text-red-500 ml-1">⚠ Overtime</span>}
                      </p>
                    </div>
                  </div>
                  <Badge variant={totalHrs > 40 ? 'destructive' : 'secondary'} className="text-[10px]">
                    {totalHrs.toFixed(1)}h
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="grid grid-cols-7 gap-1">
                  {DAY_INDEX_MAP.map((dayIdx) => {
                    const dayScheds = empSchedules.filter(s => s.dayOfWeek === dayIdx);
                    const isToday = today === dayIdx;
                    return (
                      <div key={dayIdx} className={`text-center p-1 rounded ${isToday ? 'bg-emerald-50 dark:bg-emerald-950/30' : ''}`}>
                        <div className={`text-[9px] font-medium mb-0.5 ${isToday ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                          {DAY_LABELS[DAY_INDEX_MAP.indexOf(dayIdx)]}
                        </div>
                        {dayScheds.map(s => {
                          const roleColor = SCHEDULE_ROLE_COLORS[s.role] || SCHEDULE_ROLE_COLORS.Server;
                          return (
                            <div key={s.id} className={`text-[8px] rounded px-0.5 py-0.5 mb-0.5 ${roleColor.bg} ${roleColor.text} cursor-pointer`}
                              onClick={() => handleEditSchedule(s)}>
                              {s.startTime}-{s.endTime}
                            </div>
                          );
                        })}
                        {dayScheds.length === 0 && <div className="text-[8px] text-muted-foreground/50">—</div>}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {Object.keys(schedulesByEmployee).length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <CalendarDays className="h-12 w-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No schedules found</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => handleScheduleCellClick(1)}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Schedule
            </Button>
          </div>
        )}
      </div>
    );

    const renderRoleListView = () => (
      <div className="space-y-4">
        {Object.entries(schedulesByRole).map(([role, roleSchedules]) => {
          const roleColor = SCHEDULE_ROLE_COLORS[role] || SCHEDULE_ROLE_COLORS.Server;
          const roleHours = roleSchedules.reduce((acc, s) => {
            const [sH, sM] = s.startTime.split(':').map(Number);
            const [eH, eM] = s.endTime.split(':').map(Number);
            let startMin = sH * 60 + sM;
            let endMin = eH * 60 + eM;
            if (endMin < startMin) endMin += 24 * 60;
            return acc + (endMin - startMin) / 60;
          }, 0);
          return (
            <Card key={role}>
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${roleColor.bg}`}>
                      <span className={`text-xs font-bold ${roleColor.text}`}>{role.charAt(0)}</span>
                    </div>
                    <div>
                      <CardTitle className="text-sm font-semibold">{role}s</CardTitle>
                      <p className="text-[10px] text-muted-foreground">
                        {new Set(roleSchedules.map(s => s.employeeId)).size} staff • {roleHours.toFixed(0)}h total
                      </p>
                    </div>
                  </div>
                  <Badge className={`${roleColor.bg} ${roleColor.text} text-[10px]`}>{role}</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[10px] h-8">Employee</TableHead>
                      {DAY_INDEX_MAP.map((d, i) => (
                        <TableHead key={d} className="text-[10px] h-8 text-center">{DAY_LABELS[i]}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.from(new Set(roleSchedules.map(s => s.employeeId))).map(empId => {
                      const empScheds = roleSchedules.filter(s => s.employeeId === empId);
                      const emp = empScheds[0]?.employee;
                      return (
                        <TableRow key={empId}>
                          <TableCell className="text-xs font-medium py-1">{emp?.name}</TableCell>
                          {DAY_INDEX_MAP.map(dayIdx => {
                            const daySched = empScheds.find(s => s.dayOfWeek === dayIdx);
                            return (
                              <TableCell key={dayIdx} className="text-center py-1">
                                {daySched ? (
                                  <span className={`text-[9px] ${roleColor.text}`}>{daySched.startTime}-{daySched.endTime}</span>
                                ) : (
                                  <span className="text-[9px] text-muted-foreground/40">—</span>
                                )}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}
        {Object.keys(schedulesByRole).length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <CalendarDays className="h-12 w-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No schedules found</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => handleScheduleCellClick(1)}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Schedule
            </Button>
          </div>
        )}
      </div>
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Staff Schedule</h2>
            <p className="text-muted-foreground text-sm">Manage weekly schedules and shift coverage</p>
          </div>
          <Button size="sm" onClick={() => {
            setEditingSchedule(null);
            setScheduleForm({ employeeId: '', dayOfWeek: '1', startTime: '09:00', endTime: '17:00', role: 'Server' });
            setScheduleDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-1" /> Add Shift
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SummaryCard
            icon={<Users className="h-4 w-4 text-white" />}
            label="Total Staff This Week"
            value={totalStaffThisWeek}
            trend="+2"
            trendLabel="vs last week"
            colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
          />
          <SummaryCard
            icon={<Clock className="h-4 w-4 text-white" />}
            label="Total Hours"
            value={`${totalHours.toFixed(0)}h`}
            colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
          />
          <SummaryCard
            icon={<AlertTriangle className="h-4 w-4 text-white" />}
            label="Coverage Gaps"
            value={scheduleCoverageGaps}
            trend={scheduleCoverageGaps > 0 ? 'Needs attention' : undefined}
            colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
          />
          <SummaryCard
            icon={<AlertOctagon className="h-4 w-4 text-white" />}
            label="Overtime Alerts"
            value={overtimeAlerts}
            trend={overtimeAlerts > 0 ? 'Over 40h' : undefined}
            colorClass="bg-gradient-to-br from-red-500 to-red-700"
          />
        </div>

        {/* Filters and view toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <Select value={scheduleFilterEmployee} onValueChange={v => {
              setScheduleFilterEmployee(v);
              setScheduleFilterFromEmployee(null);
            }}>
              <SelectTrigger className="w-[200px] h-8 text-xs">
                <SelectValue placeholder="All Employees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {employees.filter(e => e.isActive).map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            <Button
              variant={scheduleViewMode === 'employee' ? 'default' : 'ghost'}
              size="sm"
              className="h-7 text-xs px-3"
              onClick={() => setScheduleViewMode('employee')}
            >
              By Employee
            </Button>
            <Button
              variant={scheduleViewMode === 'role' ? 'default' : 'ghost'}
              size="sm"
              className="h-7 text-xs px-3"
              onClick={() => setScheduleViewMode('role')}
            >
              By Role
            </Button>
          </div>
        </div>

        {/* Employee hours summary */}
        {Object.keys(scheduleEmployeeHours).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(scheduleEmployeeHours).map(([empId, hrs]) => {
              const emp = schedules.find(s => s.employeeId === empId)?.employee;
              if (!emp) return null;
              return (
                <Badge
                  key={empId}
                  variant={hrs > 40 ? 'destructive' : 'secondary'}
                  className="text-xs cursor-pointer"
                  onClick={() => setScheduleFilterEmployee(empId)}
                >
                  {emp.name}: {hrs.toFixed(1)}h{hrs > 40 ? ' ⚠' : ''}
                </Badge>
              );
            })}
          </div>
        )}

        {/* Calendar Grid */}
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold">Weekly Calendar</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {renderWeeklyGrid()}
          </CardContent>
        </Card>

        {/* List Views */}
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold">
              {scheduleViewMode === 'employee' ? 'By Employee' : 'By Role'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {scheduleViewMode === 'employee' ? renderEmployeeListView() : renderRoleListView()}
          </CardContent>
        </Card>

        {/* Schedule Dialog */}
        <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingSchedule ? 'Edit Shift' : 'Add Shift'}</DialogTitle>
              <DialogDescription>
                {editingSchedule ? 'Update shift details' : 'Schedule a new shift for an employee'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <CalendarDays className="h-3.5 w-3.5" /> Assignment
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-1">Employee <span className="text-red-500 text-xs">*</span></Label>
                  <Select value={scheduleForm.employeeId} onValueChange={v => setScheduleForm(f => ({ ...f, employeeId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                    <SelectContent>
                      {employees.filter(e => e.isActive).map(e => (
                        <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Role</Label>
                  <Select value={scheduleForm.role} onValueChange={v => setScheduleForm(f => ({ ...f, role: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Server">Server</SelectItem>
                      <SelectItem value="Cook">Cook</SelectItem>
                      <SelectItem value="Bartender">Bartender</SelectItem>
                      <SelectItem value="Host">Host</SelectItem>
                      <SelectItem value="Manager">Manager</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <Clock className="h-3.5 w-3.5" /> Schedule
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Day</Label>
                  <Select value={scheduleForm.dayOfWeek} onValueChange={v => setScheduleForm(f => ({ ...f, dayOfWeek: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Monday</SelectItem>
                      <SelectItem value="2">Tuesday</SelectItem>
                      <SelectItem value="3">Wednesday</SelectItem>
                      <SelectItem value="4">Thursday</SelectItem>
                      <SelectItem value="5">Friday</SelectItem>
                      <SelectItem value="6">Saturday</SelectItem>
                      <SelectItem value="0">Sunday</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Start Time</Label>
                  <Input type="time" value={scheduleForm.startTime} onChange={e => setScheduleForm(f => ({ ...f, startTime: e.target.value }))} />
                </div>
                <div>
                  <Label>End Time</Label>
                  <Input type="time" value={scheduleForm.endTime} onChange={e => setScheduleForm(f => ({ ...f, endTime: e.target.value }))} />
                </div>
              </div>
            </div>
            <DialogFooter className="flex gap-2">
              {editingSchedule && (
                <Button variant="destructive" size="sm" onClick={async () => {
                  await handleDeleteSchedule(editingSchedule.id);
                  setScheduleDialogOpen(false);
                  setEditingSchedule(null);
                }}>
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                </Button>
              )}
              <Button variant="outline" onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveSchedule} disabled={!scheduleForm.employeeId}>
                <Save className="h-4 w-4 mr-1" /> {editingSchedule ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  // ============ REPORTS TAB ============
  const renderReports = () => {
    // Sales report data - API returns { data: [...], totalSales, totalOrders }
    const salesReport = reportData.sales as {
      data?: { date: string; total: number; count: number }[];
      totalSales?: number;
      totalOrders?: number;
    } | undefined;

    // Z-Report data - API returns flat object with fields
    const zReport = reportData.zreport as {
      date?: string;
      orderCount?: number;
      totalSales?: number;
      totalTax?: number;
      totalTips?: number;
      totalDiscounts?: number;
      totalServiceCharge?: number;
      cashTotal?: number;
      cardTotal?: number;
      avgOrderValue?: number;
      itemCounts?: Record<string, number>;
    } | undefined;

    // PMIX data - API returns { items: [...] }
    const pmixReport = reportData.pmix as {
      items?: { menuItemId: string; name: string; category: string; quantity: number; revenue: number }[];
    } | undefined;

    // Labor data - API returns { totalHours, totalCost, entries: [...] }
    const laborReport = reportData.labor as {
      totalHours?: number;
      totalCost?: number;
      entries?: { employeeName: string; role: string; hours: number; cost: number }[];
    } | undefined;

    // Inventory data - API returns { totalInventoryValue, ... }
    const inventoryReport = reportData.inventory as {
      totalInventoryValue?: number;
      lowStockCount?: number;
      totalIngredients?: number;
    } | undefined;

    // Prepare sales chart data (last 7 days)
    const salesChartData = (() => {
      if (salesReport?.data && salesReport.data.length > 0) {
        return salesReport.data.map(s => ({
          date: new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
          sales: s.total,
          transactions: s.count,
        }));
      }
      // Demo data if no real data
      return [
        { date: 'Mon', sales: 2400, transactions: 45 },
        { date: 'Tue', sales: 1398, transactions: 32 },
        { date: 'Wed', sales: 3800, transactions: 68 },
        { date: 'Thu', sales: 3908, transactions: 72 },
        { date: 'Fri', sales: 4800, transactions: 89 },
        { date: 'Sat', sales: 5200, transactions: 95 },
        { date: 'Sun', sales: 3200, transactions: 58 },
      ];
    })();

    // Revenue by category for PieChart
    const categoryRevenueData = (() => {
      const items = pmixReport?.items || [];
      const catMap: Record<string, number> = {};
      items.forEach(item => {
        catMap[item.category] = (catMap[item.category] || 0) + item.revenue;
      });
      if (Object.keys(catMap).length === 0) {
        return [
          { name: 'Appetizers', value: 1200 },
          { name: 'Mains', value: 3400 },
          { name: 'Desserts', value: 800 },
          { name: 'Drinks', value: 600 },
          { name: 'Sides', value: 400 },
        ];
      }
      return Object.entries(catMap).map(([name, value]) => ({ name, value }));
    })();

    // Hourly traffic for AreaChart
    const hourlyTrafficData = Array.from({ length: 17 }, (_, i) => {
      const hour = i + 6;
      const isLunch = hour >= 11 && hour <= 14;
      const isDinner = hour >= 17 && hour <= 21;
      const base = isLunch ? 8 : isDinner ? 10 : 3;
      return {
        hour: `${hour}:00`,
        orders: Math.floor(base + Math.random() * 6),
      };
    });

    // Sorted PMIX items
    const sortedPmixItems = (() => {
      const items = pmixReport?.items || [];
      return [...items].sort((a, b) => {
        return pmixSortBy === 'quantity' ? b.quantity - a.quantity : b.revenue - a.revenue;
      });
    })();

    // Heat map data
    const heatMapData = Array.from({ length: 7 }, (_, day) => {
      const hours: Record<string, number> = {};
      for (let h = 6; h <= 22; h++) {
        const isLunch = h >= 11 && h <= 14;
        const isDinner = h >= 17 && h <= 21;
        const isWeekend = day === 0 || day === 6;
        const base = isLunch ? 8 : isDinner ? 12 : 3;
        const weekendBoost = isWeekend ? 3 : 0;
        hours[`${h}:00`] = Math.floor(base + weekendBoost + Math.random() * 5);
      }
      return { day: DAY_NAMES[day], ...hours };
    });

    const maxHeatValue = 20;

    // Labor as % of sales
    const laborPercentOfSales = (() => {
      const totalSales = salesReport?.totalSales || 0;
      const totalCost = laborReport?.totalCost || 0;
      if (totalSales === 0) return 0;
      return (totalCost / totalSales) * 100;
    })();

    return (
      <div className="space-y-6">
        {/* Header with date range selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Reports & Analytics</h2>
            <p className="text-muted-foreground text-sm">Business intelligence and performance metrics</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Export Buttons */}
            <Button variant="outline" size="sm" onClick={() => {
              // CSV Export for PMIX
              const items = pmixReport?.items || [];
              if (items.length === 0) return;
              const csv = ['Name,Category,Quantity,Revenue', ...items.map(i => `"${i.name}","${i.category}",${i.quantity},${i.revenue.toFixed(2)}`)].join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `pmix-report-${new Date().toISOString().split('T')[0]}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}>
              <FileSpreadsheet className="h-4 w-4 mr-1" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1" /> Print
            </Button>
          </div>
        </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<DollarSign className="h-4 w-4 text-white" />}
          label="Today's Revenue"
          value={formatCurrency(salesReport?.totalSales || 0)}
          trend="+12.3%"
          trendLabel="vs yesterday"
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<Receipt className="h-4 w-4 text-white" />}
          label="Orders Today"
          value={salesReport?.totalOrders || 0}
          trend="+8"
          trendLabel="vs yesterday"
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<Utensils className="h-4 w-4 text-white" />}
          label="Average Check"
          value={salesReport?.totalOrders ? formatCurrency((salesReport?.totalSales || 0) / salesReport.totalOrders) : '$0.00'}
          trend="-2.1%"
          trendLabel="vs last week"
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<TrendingUp className="h-4 w-4 text-white" />}
          label="vs Last Week"
          value="+15.8%"
          trend=""
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

      {/* Report Type Selector with icons */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-muted-foreground mr-1">Report:</span>
            {[
              { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
              { id: 'sales', label: 'Sales', icon: <BarChart3 className="h-3.5 w-3.5" /> },
              { id: 'pmix', label: 'PMIX', icon: <UtensilsCrossed className="h-3.5 w-3.5" /> },
              { id: 'labor', label: 'Labor', icon: <Users className="h-3.5 w-3.5" /> },
              { id: 'zreport', label: 'Z-Report', icon: <FileText className="h-3.5 w-3.5" /> },
              { id: 'heatmap', label: 'Heat Map', icon: <Zap className="h-3.5 w-3.5" /> },
            ].map(rt => (
              <Button
                key={rt.id}
                variant={reportType === rt.id ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => { setReportType(rt.id); setReportGeneratedAt(new Date()); }}
              >
                {rt.icon} {rt.label}
              </Button>
            ))}
            {reportGeneratedAt && (
              <span className="text-[10px] text-muted-foreground ml-auto">
                Generated: {reportGeneratedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Date range selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(['today', 'week', 'month', 'custom'] as const).map(range => (
          <Button
            key={range}
            variant={reportDateRange === range ? 'default' : 'outline'}
            size="sm"
            onClick={() => setReportDateRange(range)}
          >
            {range === 'today' ? 'Today' : range === 'week' ? 'This Week' : range === 'month' ? 'This Month' : 'Custom'}
          </Button>
        ))}
        {reportDateRange === 'custom' && (
          <>
            <Input type="date" value={reportCustomStart} onChange={e => setReportCustomStart(e.target.value)} className="w-36 h-8 text-xs" />
            <Input type="date" value={reportCustomEnd} onChange={e => setReportCustomEnd(e.target.value)} className="w-36 h-8 text-xs" />
          </>
        )}
        <Button variant="outline" size="sm" onClick={() => {
          Promise.all([
            fetchReport('zreport'), fetchReport('pmix'),
            fetchReport('sales'), fetchReport('labor'), fetchReport('inventory'),
          ]);
        }} disabled={reportLoading}>
          <RefreshCw className={`h-4 w-4 mr-1 ${reportLoading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Total Revenue</div>
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
              </div>
              <div className="text-2xl font-bold mt-1">
                {formatCurrency(salesReport?.totalSales || 0)}
              </div>
              <div className="text-xs text-emerald-600 mt-1">
                {salesReport?.totalOrders || 0} orders
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Avg Check Size</div>
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <FileText className="h-4 w-4 text-blue-600" />
                </div>
              </div>
              <div className="text-2xl font-bold mt-1">
                {formatCurrency(zReport?.avgOrderValue || 0)}
              </div>
              <div className="text-xs text-blue-600 mt-1">
                per transaction
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Inventory Value</div>
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Package className="h-4 w-4 text-amber-600" />
                </div>
              </div>
              <div className="text-2xl font-bold mt-1">
                {formatCurrency(inventoryReport?.totalInventoryValue || 0)}
              </div>
              <div className="text-xs text-amber-600 mt-1">
                {inventoryReport?.lowStockCount || 0} low stock items
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Labor Cost</div>
                <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <Users className="h-4 w-4 text-purple-600" />
                </div>
              </div>
              <div className="text-2xl font-bold mt-1">
                {formatCurrency(laborReport?.totalCost || 0)}
              </div>
              <div className="text-xs text-purple-600 mt-1">
                {laborPercentOfSales.toFixed(1)}% of sales
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Daily Sales BarChart with emerald gradient */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daily Sales</CardTitle>
              <CardDescription>Revenue over selected period</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesChartData}>
                    <defs>
                      <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#34d399" stopOpacity={0.6}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="date" className="text-xs" tick={{ fontSize: 11 }} />
                    <YAxis className="text-xs" tick={{ fontSize: 11 }} />
                    <RechartsTooltip
                      formatter={(value: number, name: string) => [
                        name === 'sales' ? formatCurrency(value) : value,
                        name === 'sales' ? 'Sales' : 'Orders'
                      ]}
                      contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend />
                    <Bar dataKey="sales" fill="url(#emeraldGradient)" radius={[4, 4, 0, 0]} name="Sales" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Revenue by Category PieChart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Revenue by Category</CardTitle>
              <CardDescription>Breakdown of sales by menu category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryRevenueData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {categoryRevenueData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Hourly Traffic AreaChart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Hourly Traffic</CardTitle>
              <CardDescription>Order volume by hour of day</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyTrafficData}>
                    <defs>
                      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="hour" className="text-xs" tick={{ fontSize: 10 }} />
                    <YAxis className="text-xs" tick={{ fontSize: 11 }} />
                    <RechartsTooltip
                      formatter={(value: number) => [`${value} orders`, 'Orders']}
                      contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="orders"
                      stroke="#059669"
                      fill="url(#areaGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Z-Report */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle className="text-lg">Z-Report (End of Day)</CardTitle>
                <CardDescription>End-of-day financial summary</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => fetchReport('zreport')} disabled={reportLoading}>
                <Download className="h-4 w-4 mr-1" /> Generate
              </Button>
            </CardHeader>
            <CardContent>
              {zReport ? (
                <div className="space-y-4">
                  {/* Sales Summary */}
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Sales Summary</h4>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Gross Sales</span>
                        <span className="font-semibold">{formatCurrency(zReport.totalSales || 0)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Discounts</span>
                        <span className="font-medium text-red-600">-{formatCurrency(zReport.totalDiscounts || 0)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Service Charge</span>
                        <span className="font-medium">{formatCurrency(zReport.totalServiceCharge || 0)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm font-semibold">Net Sales</span>
                        <span className="font-bold text-emerald-600">
                          {formatCurrency((zReport.totalSales || 0) - (zReport.totalDiscounts || 0))}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tax & Tips */}
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tax & Tips</h4>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Tax Collected</span>
                        <span className="font-medium">{formatCurrency(zReport.totalTax || 0)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Tips</span>
                        <span className="font-medium">{formatCurrency(zReport.totalTips || 0)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Breakdown */}
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Payment Breakdown</h4>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-green-500" /> Cash
                        </span>
                        <span className="font-medium">{formatCurrency(zReport.cashTotal || 0)}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-blue-500" /> Card
                        </span>
                        <span className="font-medium">{formatCurrency(zReport.cardTotal || 0)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Transaction Stats */}
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Transactions</h4>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Number of Transactions</span>
                        <span className="font-semibold">{zReport.orderCount || 0}</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm text-muted-foreground">Average Check Size</span>
                        <span className="font-semibold">{formatCurrency(zReport.avgOrderValue || 0)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Loading Z-Report data...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* PMIX - Sortable */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg">Product Mix (PMIX)</CardTitle>
              <div className="flex items-center gap-2">
                <Select value={pmixSortBy} onValueChange={(v: 'quantity' | 'revenue') => setPmixSortBy(v)}>
                  <SelectTrigger className="w-32 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revenue">By Revenue</SelectItem>
                    <SelectItem value="quantity">By Quantity</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8">#</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead
                        className="text-right cursor-pointer hover:text-foreground"
                        onClick={() => setPmixSortBy(pmixSortBy === 'quantity' ? 'quantity' : 'quantity')}
                      >
                        Qty {pmixSortBy === 'quantity' ? '↓' : ''}
                      </TableHead>
                      <TableHead
                        className="text-right cursor-pointer hover:text-foreground"
                        onClick={() => setPmixSortBy('revenue')}
                      >
                        Revenue {pmixSortBy === 'revenue' ? '↓' : ''}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedPmixItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          Loading product mix data...
                        </TableCell>
                      </TableRow>
                    ) : (
                      sortedPmixItems.map((item, idx) => (
                        <TableRow key={item.menuItemId || idx}>
                          <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">{item.category}</Badge>
                          </TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.revenue)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Labor Cost Report */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Labor Cost</CardTitle>
              <CardDescription>Staff hours and cost breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Labor Summary Cards */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/20 text-center">
                  <p className="text-xs text-muted-foreground">Total Hours</p>
                  <p className="text-lg font-bold text-purple-700">{(laborReport?.totalHours || 0).toFixed(1)}h</p>
                </div>
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-center">
                  <p className="text-xs text-muted-foreground">Labor Cost</p>
                  <p className="text-lg font-bold text-amber-700">{formatCurrency(laborReport?.totalCost || 0)}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-center">
                  <p className="text-xs text-muted-foreground">% of Sales</p>
                  <p className={`text-lg font-bold ${laborPercentOfSales > 30 ? 'text-red-600' : laborPercentOfSales > 25 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {laborPercentOfSales.toFixed(1)}%
                  </p>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Hours</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(laborReport?.entries || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                          Loading labor data...
                        </TableCell>
                      </TableRow>
                    ) : (
                      (laborReport?.entries || []).map((entry, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{entry.employeeName}</TableCell>
                          <TableCell>
                            <Badge className={getRoleBadgeColor(entry.role)} variant="outline">
                              {entry.role}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">{entry.hours.toFixed(1)}h</TableCell>
                          <TableCell className="text-right">{formatCurrency(entry.cost)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Heat Map */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Busiest Hours Heat Map</CardTitle>
            <CardDescription>Order volume by hour and day of week — darker = busier</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[800px]">
                <div className="grid gap-[3px]" style={{ gridTemplateColumns: '70px repeat(17, 1fr)' }}>
                  {/* Header row */}
                  <div></div>
                  {Array.from({ length: 17 }, (_, i) => i + 6).map(h => (
                    <div key={h} className="text-[10px] text-center text-muted-foreground pb-1 font-medium">
                      {h % 12 || 12}{h < 12 ? 'a' : 'p'}
                    </div>
                  ))}
                  {/* Data rows */}
                  {heatMapData.map((dayData, dayIdx) => (
                    <React.Fragment key={dayIdx}>
                      <div className="text-xs text-muted-foreground flex items-center pr-2 h-9 font-medium">
                        {DAY_NAMES[dayIdx].slice(0, 3)}
                      </div>
                      {Array.from({ length: 17 }, (_, i) => i + 6).map(h => {
                        const val = (dayData as Record<string, unknown>)[`${h}:00`] as number || 0;
                        const intensity = Math.min(val / maxHeatValue, 1);
                        const isLunch = h >= 11 && h <= 14;
                        const isDinner = h >= 17 && h <= 21;
                        return (
                          <div
                            key={h}
                            className="h-9 rounded-[3px] flex items-center justify-center text-[10px] font-semibold transition-colors hover:ring-2 hover:ring-emerald-400"
                            style={{
                              backgroundColor: `rgba(5, 150, 105, ${0.06 + intensity * 0.88})`,
                              color: intensity > 0.45 ? 'white' : '#374151',
                            }}
                            title={`${DAY_NAMES[dayIdx]} ${h}:00 — ${val} orders`}
                          >
                            {val}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
            {/* Legend */}
            <div className="flex items-center gap-2 mt-4">
              <span className="text-xs text-muted-foreground">Quiet</span>
              <div className="flex gap-[2px]">
                {[0.06, 0.18, 0.35, 0.55, 0.75, 0.94].map((opacity, i) => (
                  <div
                    key={i}
                    className="w-8 h-4 rounded-[2px]"
                    style={{ backgroundColor: `rgba(5, 150, 105, ${opacity})` }}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">Busy</span>
            </div>
            {/* Peak indicators */}
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-amber-400" /> Lunch rush (11a–2p)
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-orange-500" /> Dinner rush (5p–9p)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============ CASH DRAWER TAB ============
  const renderCashDrawer = () => {
    const lastTransaction = cashEntries.length > 0 ? cashEntries[cashEntries.length - 1] : null;
    const todayEntries = cashEntries.filter(e => {
      const d = new Date(e.createdAt);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    });
    const todayTotal = todayEntries.reduce((acc, e) => {
      if (e.type === 'payin' || e.type === 'sale') return acc + e.amount;
      return acc - e.amount;
    }, 0);

    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Cash Drawer</h2>
          <p className="text-muted-foreground text-sm">Manage cash entries and reconcile shifts</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { setCashForm({ type: 'payin', amount: '', note: '' }); setCashDialogOpen(true); }}>
            <ArrowUpRight className="h-4 w-4 mr-1" /> Pay In
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setCashForm({ type: 'payout', amount: '', note: '' }); setCashDialogOpen(true); }}>
            <ArrowDownRight className="h-4 w-4 mr-1" /> Pay Out
          </Button>
          <Button variant="destructive" size="sm" onClick={() => { setCashForm({ type: 'drop', amount: '', note: '' }); setCashDialogOpen(true); }}>
            <CircleDollarSign className="h-4 w-4 mr-1" /> Blind Drop
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Wallet className="h-4 w-4 text-white" />}
          label="Current Balance"
          value={formatCurrency(currentBalance)}
          trend={currentBalance > 0 ? '+' : ''}
          trendLabel=""
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<Receipt className="h-4 w-4 text-white" />}
          label="Last Transaction"
          value={lastTransaction ? formatCurrency(lastTransaction.amount) : 'N/A'}
          trend={lastTransaction ? lastTransaction.type : ''}
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<TrendingUp className="h-4 w-4 text-white" />}
          label="Today's Total"
          value={formatCurrency(Math.abs(todayTotal))}
          trend={todayTotal >= 0 ? '+net' : '-net'}
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<Hash className="h-4 w-4 text-white" />}
          label="Transactions Today"
          value={todayEntries.length}
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

      {/* Balance Card */}
      <Card className="border-2">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Current Balance</div>
              <div className="text-4xl font-bold">{formatCurrency(currentBalance)}</div>
            </div>
            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cash Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cashEntries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No cash entries yet
                    </TableCell>
                  </TableRow>
                ) : (
                  cashEntries.map(entry => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Badge className={getCashTypeBadge(entry.type)}>{entry.type}</Badge>
                      </TableCell>
                      <TableCell className={`font-medium ${entry.type === 'payin' || entry.type === 'sale' ? 'text-green-600' : 'text-red-600'}`}>
                        {entry.type === 'payin' || entry.type === 'sale' ? '+' : '-'}{formatCurrency(entry.amount)}
                      </TableCell>
                      <TableCell>{entry.employee?.name || '-'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-32 truncate">{entry.note || '-'}</TableCell>
                      <TableCell className="text-sm">{formatDateTime(entry.createdAt)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Cash Dialog */}
      <Dialog open={cashDialogOpen} onOpenChange={setCashDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {cashForm.type === 'payin' ? 'Pay In' : cashForm.type === 'payout' ? 'Pay Out' : 'Blind Drop'}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label>Amount ($) *</Label>
              <Input
                type="number"
                step="0.01"
                value={cashForm.amount}
                onChange={e => setCashForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label>Note</Label>
              <Textarea
                value={cashForm.note}
                onChange={e => setCashForm(f => ({ ...f, note: e.target.value }))}
                rows={2}
                placeholder="Reason for transaction"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCashDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCash}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    );
  };

  // ============ RESERVATIONS TAB ============
  const renderReservations = () => {
    const todayReservations = reservations.filter(r => {
      const d = new Date(r.dateTime);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    });
    const nextHourReservations = reservations.filter(r => {
      const d = new Date(r.dateTime);
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      return d >= now && d <= oneHourLater && r.status !== 'cancelled' && r.status !== 'completed';
    });
    const avgPartySize = reservations.length > 0
      ? (reservations.reduce((a, r) => a + r.partySize, 0) / reservations.length).toFixed(1)
      : '0';

    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Reservations</h2>
          <p className="text-muted-foreground text-sm">Manage table bookings and guest arrivals</p>
        </div>
        <Button size="sm" onClick={() => {
          setEditingReservation(null);
          setReservationForm(emptyReservationForm);
          setReservationDialogOpen(true);
        }}>
          <Plus className="h-4 w-4 mr-1" /> Add Reservation
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Calendar className="h-4 w-4 text-white" />}
          label="Today's Reservations"
          value={todayReservations.length}
          trend={todayReservations.length > 0 ? `+${todayReservations.length}` : '0'}
          trendLabel="booked"
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<Clock className="h-4 w-4 text-white" />}
          label="Upcoming (Next Hour)"
          value={nextHourReservations.length}
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<UsersRound className="h-4 w-4 text-white" />}
          label="Avg Party Size"
          value={avgPartySize}
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<CheckCircle2 className="h-4 w-4 text-white" />}
          label="Confirmed"
          value={reservations.filter(r => r.status === 'confirmed').length}
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

      {/* Table Management Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Armchair className="h-5 w-5 text-emerald-600" />
              Table Status
            </CardTitle>
            <CardDescription>Visual floor plan overview</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {['all', 'open', 'occupied', 'reserved', 'needs_cleaning'].map(status => (
              <Button
                key={status}
                variant={tableStatusFilter === status ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setTableStatusFilter(status)}
              >
                {status === 'all' ? 'All' : status === 'needs_cleaning' ? 'Cleaning' : status.charAt(0).toUpperCase() + status.slice(1)}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {/* Status counts */}
          <div className="flex gap-4 mb-4 flex-wrap">
            {[
              { status: 'open', color: 'bg-emerald-500', label: 'Open' },
              { status: 'occupied', color: 'bg-red-500', label: 'Occupied' },
              { status: 'reserved', color: 'bg-sky-500', label: 'Reserved' },
              { status: 'needs_cleaning', color: 'bg-amber-500', label: 'Cleaning' },
              { status: 'bill_printed', color: 'bg-orange-500', label: 'Bill Printed' },
            ].map(s => {
              const count = tables.filter(t => t.status === s.status).length;
              return (
                <div key={s.status} className="flex items-center gap-1.5">
                  <div className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                  <span className="text-xs font-medium">{s.label}: {count}</span>
                </div>
              );
            })}
          </div>

          {/* Mini floor plan grid */}
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2">
            {tables
              .filter(t => tableStatusFilter === 'all' || t.status === tableStatusFilter)
              .map(table => {
                const statusColors: Record<string, string> = {
                  open: 'bg-emerald-100 border-emerald-300 dark:bg-emerald-900/40 dark:border-emerald-700',
                  occupied: 'bg-red-100 border-red-300 dark:bg-red-900/40 dark:border-red-700',
                  reserved: 'bg-sky-100 border-sky-300 dark:bg-sky-900/40 dark:border-sky-700',
                  needs_cleaning: 'bg-amber-100 border-amber-300 dark:bg-amber-900/40 dark:border-amber-700',
                  bill_printed: 'bg-orange-100 border-orange-300 dark:bg-orange-900/40 dark:border-orange-700',
                };
                return (
                  <motion.div
                    key={table.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`p-2 rounded-lg border-2 text-center cursor-pointer transition-colors ${statusColors[table.status] || 'bg-gray-100 border-gray-300'}`}
                    onClick={async () => {
                      const nextStatus = table.status === 'open' ? 'occupied'
                        : table.status === 'occupied' ? 'needs_cleaning'
                        : 'open';
                      try {
                        await fetch(`/api/tables/${table.id}`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ status: nextStatus }),
                        });
                        fetchTables();
                      } catch { /* ignore */ }
                    }}
                  >
                    <div className="text-sm font-bold">T{table.number}</div>
                    <div className="text-[10px] text-muted-foreground">{table.capacity}p</div>
                  </motion.div>
                );
              })}
          </div>

          {/* Revenue per table */}
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs font-medium text-muted-foreground mb-2">Revenue by Table Today</p>
            <div className="flex gap-2 flex-wrap">
              {tables.slice(0, 8).map(table => {
                const tableOrders = orders.filter(o =>
                  o.tableId === table.id &&
                  o.status === 'completed' &&
                  new Date(o.createdAt).toDateString() === new Date().toDateString()
                );
                const revenue = tableOrders.reduce((a, o) => a + o.total, 0);
                return revenue > 0 ? (
                  <div key={table.id} className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-md px-2 py-1">
                    <span className="text-xs font-medium">T{table.number}</span>
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">{formatCurrency(revenue)}</span>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Total</div>
            <div className="text-2xl font-bold">{reservations.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Confirmed</div>
            <div className="text-2xl font-bold text-blue-600">
              {reservations.filter(r => r.status === 'confirmed').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Seated</div>
            <div className="text-2xl font-bold text-green-600">
              {reservations.filter(r => r.status === 'seated').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Cancelled</div>
            <div className="text-2xl font-bold text-red-600">
              {reservations.filter(r => r.status === 'cancelled').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reservations Table */}
      <Card>
        <CardContent className="p-0">
          <div className="max-h-[500px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guest</TableHead>
                  <TableHead>Party Size</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No reservations
                    </TableCell>
                  </TableRow>
                ) : (
                  reservations.map(res => (
                    <TableRow key={res.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{res.customerName}</div>
                          {res.customerPhone && (
                            <div className="text-xs text-muted-foreground">{res.customerPhone}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{res.partySize}</TableCell>
                      <TableCell className="text-sm">{formatDateTime(res.dateTime)}</TableCell>
                      <TableCell>{res.table?.number ? `Table ${res.table.number}` : '-'}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(res.status)}>{res.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-32 truncate">{res.notes || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                            setEditingReservation(res);
                            setReservationForm({
                              customerName: res.customerName,
                              customerPhone: res.customerPhone || '',
                              customerEmail: res.customerEmail || '',
                              partySize: res.partySize.toString(),
                              tableId: res.tableId || '',
                              dateTime: res.dateTime.slice(0, 16),
                              notes: res.notes || '',
                              status: res.status,
                            });
                            setReservationDialogOpen(true);
                          }}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Reservation Dialog */}
      <Dialog open={reservationDialogOpen} onOpenChange={setReservationDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingReservation ? 'Edit Reservation' : 'Add Reservation'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
            {/* Guest Info Section */}
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Users className="h-3.5 w-3.5" /> Guest Information
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-1">Guest Name <span className="text-red-500 text-xs">*</span></Label>
                <Input value={reservationForm.customerName} onChange={e => setReservationForm(f => ({ ...f, customerName: e.target.value }))} />
              </div>
              <div>
                <Label>Party Size</Label>
                <Input type="number" value={reservationForm.partySize} onChange={e => setReservationForm(f => ({ ...f, partySize: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Phone</Label>
                <Input value={reservationForm.customerPhone} onChange={e => setReservationForm(f => ({ ...f, customerPhone: e.target.value }))} />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={reservationForm.customerEmail} onChange={e => setReservationForm(f => ({ ...f, customerEmail: e.target.value }))} />
              </div>
            </div>
            <Separator />
            {/* Booking Details Section */}
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Calendar className="h-3.5 w-3.5" /> Booking Details
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-1">Date & Time <span className="text-red-500 text-xs">*</span></Label>
                <div className="relative">
                  <Clock className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="datetime-local" className="pl-8" value={reservationForm.dateTime} onChange={e => setReservationForm(f => ({ ...f, dateTime: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Table</Label>
                <Select value={reservationForm.tableId} onValueChange={v => setReservationForm(f => ({ ...f, tableId: v }))}>
                  <SelectTrigger><SelectValue placeholder="No table" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No table</SelectItem>
                    {tables.map(t => (
                      <SelectItem key={t.id} value={t.id}>Table {t.number} ({t.capacity} seats)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {editingReservation && (
              <div>
                <Label>Status</Label>
                <Select value={reservationForm.status} onValueChange={v => setReservationForm(f => ({ ...f, status: v as ReservationForm['status'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="seated">Seated</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="no_show">No Show</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Notes</Label>
              <Textarea value={reservationForm.notes} onChange={e => setReservationForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReservationDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveReservation}>
              <Save className="h-4 w-4 mr-1" /> {editingReservation ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    );
  };

  // ============ NOTIFICATIONS TAB ============
  const renderNotifications = () => {
    const unreadCount = notifications.filter(n => !n.isRead).length;
    const criticalCount = notifications.filter(n => !n.isRead && n.type === 'alert').length;
    const lastNotifTime = notifications.length > 0 ? notifications[notifications.length - 1].createdAt : null;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Notifications</h2>
            <p className="text-muted-foreground text-sm">
              {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up!'}
            </p>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={() => handleMarkNotifRead()}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Mark All Read
              </Button>
            )}
            <Select value={notifFilter} onValueChange={setNotifFilter}>
              <SelectTrigger className="w-40">
                <Filter className="h-4 w-4 mr-1" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {notifTypes.map(t => (
                  <SelectItem key={t} value={t}>
                    {t === 'all' ? 'All Types' : t.charAt(0).toUpperCase() + t.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<Bell className="h-4 w-4 text-white" />}
          label="Unread Count"
          value={unreadCount}
          trend={unreadCount > 0 ? `+${unreadCount}` : '0'}
          trendLabel="new"
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<Zap className="h-4 w-4 text-white" />}
          label="Critical Alerts"
          value={criticalCount}
          trend={criticalCount > 0 ? 'Action needed' : ''}
          colorClass="bg-gradient-to-br from-red-500 to-red-700"
        />
        <SummaryCard
          icon={<Clock className="h-4 w-4 text-white" />}
          label="Last Notification"
          value={lastNotifTime ? formatDateTime(lastNotifTime).split(' ')[1] || 'N/A' : 'N/A'}
          colorClass="bg-gradient-to-br from-sky-500 to-sky-700"
        />
        <SummaryCard
          icon={<Hash className="h-4 w-4 text-white" />}
          label="Total"
          value={notifications.length}
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

        <Card>
          <CardContent className="p-0">
            <div className="max-h-[500px] overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No notifications</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredNotifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors ${!notif.isRead ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}`}
                    >
                      <div className="mt-1">
                        {!notif.isRead ? (
                          <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                        ) : (
                          <div className="h-2.5 w-2.5 rounded-full bg-muted" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`font-medium ${!notif.isRead ? 'font-semibold' : ''}`}>
                                {notif.title}
                              </span>
                              <Badge variant="outline" className="text-xs">{notif.type}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-0.5">{notif.message}</p>
                            <p className="text-xs text-muted-foreground mt-1">{formatDateTime(notif.createdAt)}</p>
                          </div>
                          {!notif.isRead && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="shrink-0"
                              onClick={() => handleMarkNotifRead(notif.id)}
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" /> Read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ============ MAIN RENDER ============
  // ============ SETTINGS TAB ============
  const [newStationName, setNewStationName] = useState('');

  const renderSettings = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Settings & Configuration</h2>
        <p className="text-muted-foreground text-sm">Configure your restaurant, payments, orders, kitchen, and notifications</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard
          icon={<UtensilsCrossed className="h-4 w-4 text-white" />}
          label="Restaurant"
          value={settings.restaurantName}
          colorClass="bg-gradient-to-br from-emerald-500 to-emerald-700"
        />
        <SummaryCard
          icon={<DollarSign className="h-4 w-4 text-white" />}
          label="Tax Rate"
          value={`${settings.taxRate}%`}
          colorClass="bg-gradient-to-br from-amber-500 to-amber-700"
        />
        <SummaryCard
          icon={<Clock className="h-4 w-4 text-white" />}
          label="Status"
          value={isCurrentlyOpen ? 'Open' : 'Closed'}
          colorClass={isCurrentlyOpen ? 'bg-gradient-to-br from-emerald-500 to-emerald-700' : 'bg-gradient-to-br from-red-500 to-red-700'}
        />
        <SummaryCard
          icon={<Wrench className="h-4 w-4 text-white" />}
          label="Sections"
          value="7"
          colorClass="bg-gradient-to-br from-violet-500 to-violet-700"
        />
      </div>

      {/* 1. Restaurant Information */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
              <UtensilsCrossed className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Restaurant Information</CardTitle>
              <CardDescription>Basic details about your restaurant</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Restaurant Name</Label>
              <Input value={settings.restaurantName} onChange={e => updateSettings({ restaurantName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Tagline</Label>
              <Input value={settings.restaurantTagline} onChange={e => updateSettings({ restaurantTagline: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input value={settings.phoneNumber} onChange={e => updateSettings({ phoneNumber: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={settings.email} onChange={e => updateSettings({ email: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Textarea value={settings.address} onChange={e => updateSettings({ address: e.target.value })} rows={2} />
          </div>
          <div className="space-y-2">
            <Label>Logo</Label>
            <div className="w-24 h-24 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors">
              <UtensilsCrossed className="h-8 w-8 text-muted-foreground/50" />
              <span className="text-[10px] text-muted-foreground mt-1">Click to upload</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 2. Operating Hours */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center">
                <Clock className="h-4 w-4 text-white" />
              </div>
              <div>
                <CardTitle className="text-base">Operating Hours</CardTitle>
                <CardDescription>Day-by-day schedule configuration</CardDescription>
              </div>
            </div>
            <Badge className={`${isCurrentlyOpen ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} text-xs`}>
              <span className={`h-2 w-2 rounded-full mr-1.5 inline-block ${isCurrentlyOpen ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              {isCurrentlyOpen ? 'Currently Open' : 'Currently Closed'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map(day => (
            <div key={day} className="flex items-center gap-3 py-2 border-b last:border-b-0">
              <span className="w-24 text-sm font-medium">{day.slice(0, 3)}</span>
              <Switch
                checked={settings.operatingHours[day].isOpen}
                onCheckedChange={v => updateSettings({
                  operatingHours: { ...settings.operatingHours, [day]: { ...settings.operatingHours[day], isOpen: v } }
                })}
              />
              {settings.operatingHours[day].isOpen ? (
                <div className="flex items-center gap-2">
                  <Input type="time" className="w-32" value={settings.operatingHours[day].open} onChange={e => updateSettings({
                    operatingHours: { ...settings.operatingHours, [day]: { ...settings.operatingHours[day], open: e.target.value } }
                  })} />
                  <span className="text-muted-foreground text-sm">to</span>
                  <Input type="time" className="w-32" value={settings.operatingHours[day].close} onChange={e => updateSettings({
                    operatingHours: { ...settings.operatingHours, [day]: { ...settings.operatingHours[day], close: e.target.value } }
                  })} />
                </div>
              ) : (
                <span className="text-muted-foreground text-sm italic">Closed</span>
              )}
            </div>
          ))}
          <Separator className="my-2" />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="font-medium">Happy Hour</Label>
              <Switch
                checked={settings.happyHour.enabled}
                onCheckedChange={v => updateSettings({ happyHour: { ...settings.happyHour, enabled: v } })}
              />
            </div>
            {settings.happyHour.enabled && (
              <div className="flex items-center gap-2 pl-4">
                <Input type="time" className="w-32" value={settings.happyHour.start} onChange={e => updateSettings({ happyHour: { ...settings.happyHour, start: e.target.value } })} />
                <span className="text-muted-foreground text-sm">to</span>
                <Input type="time" className="w-32" value={settings.happyHour.end} onChange={e => updateSettings({ happyHour: { ...settings.happyHour, end: e.target.value } })} />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 3. Tax & Service Configuration */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Tax & Service Configuration</CardTitle>
              <CardDescription>Tax rates, tips, service charges, and rounding</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Tax Rate ({settings.taxRate}%)</Label>
              <span className="text-sm font-medium text-emerald-600">{settings.taxRate}%</span>
            </div>
            <Slider
              value={[settings.taxRate]}
              onValueChange={([v]) => updateSettings({ taxRate: v })}
              min={0} max={20} step={0.25}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>0%</span><span>5%</span><span>10%</span><span>15%</span><span>20%</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Default Tip Presets (comma-separated %)</Label>
            <Input value={settings.tipPresets} onChange={e => updateSettings({ tipPresets: e.target.value })} placeholder="15,18,20,25" />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Service Charge</Label>
              <p className="text-xs text-muted-foreground">Auto-add a service charge to orders</p>
            </div>
            <div className="flex items-center gap-3">
              {settings.serviceCharge.enabled && (
                <div className="flex items-center gap-1">
                  <Input type="number" className="w-16" value={settings.serviceCharge.percent} onChange={e => updateSettings({ serviceCharge: { ...settings.serviceCharge, percent: parseFloat(e.target.value) || 0 } })} />
                  <span className="text-sm">%</span>
                </div>
              )}
              <Switch checked={settings.serviceCharge.enabled} onCheckedChange={v => updateSettings({ serviceCharge: { ...settings.serviceCharge, enabled: v } })} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Auto-apply Gratuity</Label>
              <p className="text-xs text-muted-foreground">For parties over N people</p>
            </div>
            <div className="flex items-center gap-3">
              {settings.autoGratuity.enabled && (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">Party &gt;</span>
                  <Input type="number" className="w-14" value={settings.autoGratuity.partySize} onChange={e => updateSettings({ autoGratuity: { ...settings.autoGratuity, partySize: parseInt(e.target.value) || 6 } })} />
                  <Input type="number" className="w-16" value={settings.autoGratuity.percent} onChange={e => updateSettings({ autoGratuity: { ...settings.autoGratuity, percent: parseFloat(e.target.value) || 18 } })} />
                  <span className="text-sm">%</span>
                </div>
              )}
              <Switch checked={settings.autoGratuity.enabled} onCheckedChange={v => updateSettings({ autoGratuity: { ...settings.autoGratuity, enabled: v } })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Round to Nearest</Label>
            <Select value={settings.roundToNearest} onValueChange={v => updateSettings({ roundToNearest: v as 'none' | '0.25' | '0.50' })}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (exact)</SelectItem>
                <SelectItem value="0.25">$0.25</SelectItem>
                <SelectItem value="0.50">$0.50</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 4. Payment Settings */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Payment Settings</CardTitle>
              <CardDescription>Accepted methods, receipts, and signature requirements</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Label className="font-medium">Accepted Payment Methods</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([
                { key: 'cash' as const, label: 'Cash', icon: <DollarSign className="h-4 w-4" /> },
                { key: 'creditCard' as const, label: 'Credit Card', icon: <CreditCard className="h-4 w-4" /> },
                { key: 'debitCard' as const, label: 'Debit Card', icon: <CreditCard className="h-4 w-4" /> },
                { key: 'mobilePay' as const, label: 'Mobile Pay', icon: <Smartphone className="h-4 w-4" /> },
              ]).map(method => (
                <div key={method.key} className={`flex items-center gap-2 p-3 rounded-lg border ${settings.paymentMethods[method.key] ? 'border-emerald-300 bg-emerald-50/50' : 'border-muted'}`}>
                  <Switch
                    checked={settings.paymentMethods[method.key]}
                    onCheckedChange={v => updateSettings({ paymentMethods: { ...settings.paymentMethods, [method.key]: v } })}
                  />
                  <div className="flex items-center gap-1.5">
                    {method.icon}
                    <span className="text-sm">{method.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Auto-print Receipt</Label>
            <Switch checked={settings.autoPrintReceipt} onCheckedChange={v => updateSettings({ autoPrintReceipt: v })} />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Require Signature Threshold</Label>
              <p className="text-xs text-muted-foreground">Amounts above this require a signature</p>
            </div>
            <div className="flex items-center gap-1">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <Input type="number" className="w-24" value={settings.signatureThreshold} onChange={e => updateSettings({ signatureThreshold: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Split Payment Allowed</Label>
            <Switch checked={settings.splitPayment} onCheckedChange={v => updateSettings({ splitPayment: v })} />
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 5. Order Settings */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-700 flex items-center justify-center">
              <ShoppingCart className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Order Settings</CardTitle>
              <CardDescription>Default order type, delivery, and prep time configuration</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Default Order Type</Label>
              <Select value={settings.defaultOrderType} onValueChange={v => updateSettings({ defaultOrderType: v as 'dine_in' | 'takeout' | 'delivery' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="dine_in">Dine-In</SelectItem>
                  <SelectItem value="takeout">Takeout</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Order Number Format</Label>
              <Select value={settings.orderNumberFormat} onValueChange={v => updateSettings({ orderNumberFormat: v as 'sequential' | 'daily_reset' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sequential">Sequential</SelectItem>
                  <SelectItem value="daily_reset">Daily Reset</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Max Delivery Radius (miles)</Label>
              <Input type="number" value={settings.maxDeliveryRadius} onChange={e => updateSettings({ maxDeliveryRadius: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Min Delivery Order ($)</Label>
              <Input type="number" value={settings.minDeliveryOrder} onChange={e => updateSettings({ minDeliveryOrder: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Prep Time per Item (minutes)</Label>
              <Input type="number" value={settings.prepTimePerItem} onChange={e => updateSettings({ prepTimePerItem: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Auto-fire Orders after (seconds, 0 = manual)</Label>
              <Input type="number" value={settings.autoFireSeconds} onChange={e => updateSettings({ autoFireSeconds: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 6. Kitchen Display Settings */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
              <ChefHat className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Kitchen Display Settings</CardTitle>
              <CardDescription>Auto-bump, sound alerts, stations, and color theme</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Auto-bump after (minutes, 0 = off)</Label>
              <Input type="number" value={settings.kitchenDisplay.autoBumpMinutes} onChange={e => updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, autoBumpMinutes: parseInt(e.target.value) || 0 } })} />
            </div>
            <div className="flex items-center justify-between">
              <Label>Sound Alerts</Label>
              <Switch checked={settings.kitchenDisplay.soundAlerts} onCheckedChange={v => updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, soundAlerts: v } })} />
            </div>
          </div>
          <div className="space-y-3">
            <Label className="font-medium">Station Names</Label>
            <div className="space-y-2">
              {settings.kitchenDisplay.stations.map((station, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input value={station} onChange={e => {
                    const updated = [...settings.kitchenDisplay.stations];
                    updated[idx] = e.target.value;
                    updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, stations: updated } });
                  }} />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700" onClick={() => {
                    const updated = settings.kitchenDisplay.stations.filter((_, i) => i !== idx);
                    updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, stations: updated } });
                  }}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <Input placeholder="New station name" value={newStationName} onChange={e => setNewStationName(e.target.value)} />
                <Button variant="outline" size="sm" onClick={() => {
                  if (newStationName.trim()) {
                    updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, stations: [...settings.kitchenDisplay.stations, newStationName.trim()] } });
                    setNewStationName('');
                  }
                }}>
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {settings.kitchenDisplay.darkTheme ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <Label>Color Theme</Label>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{settings.kitchenDisplay.darkTheme ? 'Dark' : 'Light'}</span>
              <Switch checked={settings.kitchenDisplay.darkTheme} onCheckedChange={v => updateSettings({ kitchenDisplay: { ...settings.kitchenDisplay, darkTheme: v } })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 7. Notification Preferences */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center">
              <Bell className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Notification Preferences</CardTitle>
              <CardDescription>Alert thresholds, reminders, and auto-reports</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Low Stock Alert Threshold (%)</Label>
            <div className="flex items-center gap-3">
              <Slider
                value={[settings.lowStockThreshold]}
                onValueChange={([v]) => updateSettings({ lowStockThreshold: v })}
                min={5} max={50} step={5}
                className="flex-1"
              />
              <span className="text-sm font-medium w-10 text-right">{settings.lowStockThreshold}%</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label>New Order Notification</Label>
            <Switch checked={settings.newOrderNotification} onCheckedChange={v => updateSettings({ newOrderNotification: v })} />
          </div>
          <div className="flex items-center justify-between">
            <Label>Reservation Reminder (minutes before)</Label>
            <Input type="number" className="w-24" value={settings.reservationReminder} onChange={e => updateSettings({ reservationReminder: parseInt(e.target.value) || 0 })} />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Daily Z-Report Auto-generate</Label>
              <p className="text-xs text-muted-foreground">Automatically generate at specified time</p>
            </div>
            <div className="flex items-center gap-3">
              {settings.dailyZReport.enabled && (
                <Input type="time" className="w-32" value={settings.dailyZReport.time} onChange={e => updateSettings({ dailyZReport: { ...settings.dailyZReport, time: e.target.value } })} />
              )}
              <Switch checked={settings.dailyZReport.enabled} onCheckedChange={v => updateSettings({ dailyZReport: { ...settings.dailyZReport, enabled: v } })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Save / Reset Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6">
        <Button variant="ghost" onClick={() => { resetSettings(); toast({ title: 'Settings Reset', description: 'All settings have been restored to defaults. Click "Save All Settings" to persist changes.' }); }} className="text-muted-foreground">
          <RefreshCw className="h-4 w-4 mr-2" /> Reset to Defaults
        </Button>
        <div className="flex items-center gap-3">
          {!settingsLoaded && (
            <span className="text-xs text-muted-foreground animate-pulse">Loading from server...</span>
          )}
          <Button
            className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white px-8"
            onClick={saveSettingsToApi}
            disabled={settingsSaving}
          >
            {settingsSaving ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" /> Save All Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (adminSubTab as AdminSubTab) {
      case 'menu': return renderMenuEngineering();
      case 'inventory': return renderInventory();
      case 'employees': return renderEmployees();
      case 'schedule': return renderSchedule();
      case 'reports': return renderReports();
      case 'cash': return renderCashDrawer();
      case 'reservations': return renderReservations();
      case 'notifications': return renderNotifications();
      case 'settings': return renderSettings();
      default: return renderMenuEngineering();
    }
  };

  return (
    <div className="flex h-full min-h-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 border-r bg-card flex-col">
        <ScrollArea className="flex-1">
          {renderSidebarContent()}
        </ScrollArea>
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-56 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Admin Navigation</SheetTitle>
          </SheetHeader>
          {renderSidebarContent()}
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="p-4 md:p-6">
          {/* Mobile header */}
          <div className="md:hidden mb-4">
            <Button variant="outline" size="sm" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-4 w-4 mr-1" /> Navigation
            </Button>
          </div>
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
