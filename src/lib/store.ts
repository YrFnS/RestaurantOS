import { create } from 'zustand';

// ============ TYPES ============
export interface MenuCategory {
  id: string;
  name: string;
  icon: string | null;
  sortOrder: number;
  isAvailable: boolean;
  items: MenuItem[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  isAvailable: boolean;
  preparationTime: number;
  allergens: string | null;
  sortOrder: number;
  categoryId: string;
  modifiers: Modifier[];
}

export interface Modifier {
  id: string;
  name: string;
  type: 'addon' | 'variant';
  price: number;
  menuItemId: string;
}

export interface RestaurantTable {
  id: string;
  number: number;
  capacity: number;
  shape: string;
  x: number;
  y: number;
  width: number;
  height: number;
  status: 'open' | 'occupied' | 'bill_printed' | 'needs_cleaning' | 'reserved';
  section: string | null;
  mergedWith: string | null;
}

export interface Order {
  id: string;
  orderNumber: number;
  type: 'dine_in' | 'takeout' | 'delivery' | 'drive_thru';
  status: 'pending' | 'fired' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  tableId: string | null;
  table: RestaurantTable | null;
  customerId: string | null;
  customer: Customer | null;
  employeeId: string | null;
  employee: Employee | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountType: string | null;
  discountValue: number;
  discountLabel: string | null;
  tipAmount: number;
  serviceCharge: number;
  total: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  paymentMethod: string | null;
  notes: string | null;
  firedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  items: OrderItem[];
  payments: Payment[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  menuItem: MenuItem;
  quantity: number;
  unitPrice: number;
  modifiers: string | null;
  notes: string | null;
  seatNumber: number | null;
  status: 'pending' | 'fired' | 'preparing' | 'ready' | 'served' | 'cancelled';
  hold: boolean;
  station: string | null;
  firedAt: string | null;
  readyAt: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: string;
  tipAmount: number;
  lastFour: string | null;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  pin: string;
  role: 'owner' | 'admin' | 'manager' | 'cashier' | 'server' | 'chef' | 'bartender' | 'host' | 'expeditor';
  hourlyWage: number;
  isActive: boolean;
  email: string | null;
  phone: string | null;
  avatar: string | null;
  kdsStation: string | null;
  timeEntries: TimeEntry[];
}

export interface TimeEntry {
  id: string;
  employeeId: string;
  clockIn: string;
  clockOut: string | null;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  loyaltyPoints: number;
  totalSpent: number;
  visits: number;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  lowThreshold: number;
  costPerUnit: number;
  supplier: string | null;
  category: string | null;
}

export interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  partySize: number;
  tableId: string | null;
  table: RestaurantTable | null;
  customerId: string | null;
  dateTime: string;
  status: 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
  notes: string | null;
}

export interface CashDrawerEntry {
  id: string;
  employeeId: string;
  employee: Employee | null;
  type: 'payin' | 'payout' | 'drop' | 'sale' | 'refund';
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DynamicPricing {
  id: string;
  name: string;
  discountPercent: number;
  dayOfWeek: number | null;
  startTime: string | null;
  endTime: string | null;
  isActive: boolean;
  items: { id: string; menuItemId: string }[];
}

export interface ComboMeal {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  isAvailable: boolean;
  items: { id: string; menuItemId: string; menuItem: MenuItem; quantity: number }[];
}

export interface WasteLog {
  id: string;
  ingredientId: string;
  ingredient: Ingredient;
  quantity: number;
  reason: string;
  notes: string | null;
  date: string;
  employeeId: string | null;
}

export interface PurchaseOrder {
  id: string;
  supplier: string;
  status: 'draft' | 'sent' | 'received' | 'cancelled';
  total: number;
  notes: string | null;
  createdAt: string;
  items: { id: string; ingredientId: string; ingredient: Ingredient; quantity: number; unitCost: number }[];
}

export interface Schedule {
  id: string;
  employeeId: string;
  employee: { id: string; name: string; role: string; isActive: boolean };
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

// ============ AUTH STATE ============
export interface AuthUser {
  id: string;
  name: string;
  pin: string;
  role: Employee['role'];
  hourlyWage: number;
  isActive: boolean;
  email: string | null;
  phone: string | null;
  avatar: string | null;
  kdsStation: string | null;
  isClockedIn: boolean;
}

// ============ CART ITEM (for POS) ============
export interface CartItem {
  menuItemId: string;
  menuItem: MenuItem;
  quantity: number;
  selectedModifiers: Modifier[];
  notes: string;
  seatNumber: number | null;
  hold: boolean;
}

// ============ STORE ============
interface RestaurantState {
  // Auth state
  currentUser: AuthUser | null;
  setCurrentUser: (user: AuthUser | null) => void;
  isAuthenticated: boolean;
  login: (pin: string) => Promise<AuthUser | null>;
  logout: () => void;
  kdsStationOverride: string | null; // For URL param ?station=grill
  setKdsStationOverride: (station: string | null) => void;

  // Active section
  activeSection: 'dashboard' | 'pos' | 'kitchen' | 'admin' | 'customer';
  setActiveSection: (section: 'dashboard' | 'pos' | 'kitchen' | 'admin' | 'customer') => void;

  // Menu data
  categories: MenuCategory[];
  setCategories: (categories: MenuCategory[]) => void;
  fetchMenu: () => Promise<void>;

  // Tables
  tables: RestaurantTable[];
  setTables: (tables: RestaurantTable[]) => void;
  fetchTables: () => Promise<void>;

  // Orders
  orders: Order[];
  setOrders: (orders: Order[]) => void;
  fetchOrders: () => Promise<void>;

  // Active order (for POS)
  activeOrderId: string | null;
  setActiveOrderId: (id: string | null) => void;

  // Cart (for POS)
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (index: number) => void;
  updateCartItem: (index: number, updates: Partial<CartItem>) => void;
  clearCart: () => void;

  // Order type for POS
  orderType: 'dine_in' | 'takeout' | 'delivery' | 'drive_thru';
  setOrderType: (type: 'dine_in' | 'takeout' | 'delivery' | 'drive_thru') => void;

  // Selected table for POS
  selectedTableId: string | null;
  setSelectedTableId: (id: string | null) => void;

  // Employees
  employees: Employee[];
  setEmployees: (employees: Employee[]) => void;
  fetchEmployees: () => Promise<void>;

  // Current employee (logged in)
  currentEmployeeId: string | null;
  setCurrentEmployeeId: (id: string | null) => void;

  // Customers
  customers: Customer[];
  setCustomers: (customers: Customer[]) => void;
  fetchCustomers: () => Promise<void>;

  // Ingredients
  ingredients: Ingredient[];
  setIngredients: (ingredients: Ingredient[]) => void;
  fetchIngredients: () => Promise<void>;

  // Reservations
  reservations: Reservation[];
  setReservations: (reservations: Reservation[]) => void;
  fetchReservations: () => Promise<void>;

  // Notifications
  notifications: Notification[];
  setNotifications: (notifications: Notification[]) => void;
  fetchNotifications: () => Promise<void>;

  // Cash entries
  cashEntries: CashDrawerEntry[];
  setCashEntries: (entries: CashDrawerEntry[]) => void;
  fetchCashEntries: () => Promise<void>;

  // Dynamic pricing
  dynamicPricing: DynamicPricing[];
  setDynamicPricing: (pricing: DynamicPricing[]) => void;
  fetchDynamicPricing: () => Promise<void>;

  // Combos
  combos: ComboMeal[];
  setCombos: (combos: ComboMeal[]) => void;
  fetchCombos: () => Promise<void>;

  // Waste logs
  wasteLogs: WasteLog[];
  setWasteLogs: (logs: WasteLog[]) => void;
  fetchWasteLogs: () => Promise<void>;

  // Purchase orders
  purchaseOrders: PurchaseOrder[];
  setPurchaseOrders: (orders: PurchaseOrder[]) => void;
  fetchPurchaseOrders: () => Promise<void>;

  // Schedules
  schedules: Schedule[];
  setSchedules: (schedules: Schedule[]) => void;
  fetchSchedules: () => Promise<void>;

  // Admin sub-tab
  adminSubTab: string;
  setAdminSubTab: (tab: string) => void;

  // Customer sub-tab
  customerSubTab: string;
  setCustomerSubTab: (tab: string) => void;

  // Loading state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;

  // Seed database
  seedDatabase: () => Promise<void>;

  // Fetch all data
  fetchAllData: () => Promise<void>;
}

export const useRestaurantStore = create<RestaurantState>((set, get) => ({
  // Auth state
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user, isAuthenticated: !!user }),
  isAuthenticated: false,
  login: async (pin: string) => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const user = data.employee as AuthUser;
      set({ currentUser: user, isAuthenticated: true, currentEmployeeId: user.id });
      return user;
    } catch (e) {
      console.error('Login failed:', e);
      return null;
    }
  },
  logout: () => set({ currentUser: null, isAuthenticated: false, currentEmployeeId: null, activeSection: 'dashboard' }),
  kdsStationOverride: null,
  setKdsStationOverride: (station) => set({ kdsStationOverride: station }),

  activeSection: 'dashboard',
  setActiveSection: (section) => set({ activeSection: section }),

  categories: [],
  setCategories: (categories) => set({ categories }),
  fetchMenu: async () => {
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      set({ categories: Array.isArray(data) ? data : data.categories || [] });
    } catch (e) {
      console.error('Failed to fetch menu:', e);
    }
  },

  tables: [],
  setTables: (tables) => set({ tables }),
  fetchTables: async () => {
    try {
      const res = await fetch('/api/tables');
      const data = await res.json();
      set({ tables: Array.isArray(data) ? data : data.tables || [] });
    } catch (e) {
      console.error('Failed to fetch tables:', e);
    }
  },

  orders: [],
  setOrders: (orders) => set({ orders }),
  fetchOrders: async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      set({ orders: data.orders || [] });
    } catch (e) {
      console.error('Failed to fetch orders:', e);
    }
  },

  activeOrderId: null,
  setActiveOrderId: (id) => set({ activeOrderId: id }),

  cart: [],
  addToCart: (item) => set((state) => ({ cart: [...state.cart, item] })),
  removeFromCart: (index) => set((state) => ({ cart: state.cart.filter((_, i) => i !== index) })),
  updateCartItem: (index, updates) => set((state) => ({
    cart: state.cart.map((item, i) => i === index ? { ...item, ...updates } : item)
  })),
  clearCart: () => set({ cart: [] }),

  orderType: 'dine_in',
  setOrderType: (type) => set({ orderType: type }),

  selectedTableId: null,
  setSelectedTableId: (id) => set({ selectedTableId: id }),

  employees: [],
  setEmployees: (employees) => set({ employees }),
  fetchEmployees: async () => {
    try {
      const res = await fetch('/api/employees');
      const data = await res.json();
      set({ employees: Array.isArray(data) ? data : data.employees || [] });
    } catch (e) {
      console.error('Failed to fetch employees:', e);
    }
  },

  currentEmployeeId: null,
  setCurrentEmployeeId: (id) => set({ currentEmployeeId: id }),

  customers: [],
  setCustomers: (customers) => set({ customers }),
  fetchCustomers: async () => {
    try {
      const res = await fetch('/api/customers');
      const data = await res.json();
      set({ customers: Array.isArray(data) ? data : data.customers || [] });
    } catch (e) {
      console.error('Failed to fetch customers:', e);
    }
  },

  ingredients: [],
  setIngredients: (ingredients) => set({ ingredients }),
  fetchIngredients: async () => {
    try {
      const res = await fetch('/api/inventory');
      const data = await res.json();
      set({ ingredients: Array.isArray(data) ? data : data.ingredients || [] });
    } catch (e) {
      console.error('Failed to fetch ingredients:', e);
    }
  },

  reservations: [],
  setReservations: (reservations) => set({ reservations }),
  fetchReservations: async () => {
    try {
      const res = await fetch('/api/reservations');
      const data = await res.json();
      set({ reservations: Array.isArray(data) ? data : data.reservations || [] });
    } catch (e) {
      console.error('Failed to fetch reservations:', e);
    }
  },

  notifications: [],
  setNotifications: (notifications) => set({ notifications }),
  fetchNotifications: async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      set({ notifications: Array.isArray(data) ? data : data.notifications || [] });
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  },

  cashEntries: [],
  setCashEntries: (entries) => set({ cashEntries: entries }),
  fetchCashEntries: async () => {
    try {
      const res = await fetch('/api/cash');
      const data = await res.json();
      set({ cashEntries: Array.isArray(data) ? data : data.entries || [] });
    } catch (e) {
      console.error('Failed to fetch cash entries:', e);
    }
  },

  dynamicPricing: [],
  setDynamicPricing: (pricing) => set({ dynamicPricing: pricing }),
  fetchDynamicPricing: async () => {
    try {
      const res = await fetch('/api/settings/dynamic-pricing');
      const data = await res.json();
      set({ dynamicPricing: Array.isArray(data) ? data : data.pricing || [] });
    } catch (e) {
      console.error('Failed to fetch dynamic pricing:', e);
    }
  },

  combos: [],
  setCombos: (combos) => set({ combos }),
  fetchCombos: async () => {
    try {
      const res = await fetch('/api/settings/combos');
      const data = await res.json();
      set({ combos: Array.isArray(data) ? data : data.combos || [] });
    } catch (e) {
      console.error('Failed to fetch combos:', e);
    }
  },

  wasteLogs: [],
  setWasteLogs: (logs) => set({ wasteLogs: logs }),
  fetchWasteLogs: async () => {
    try {
      const res = await fetch('/api/inventory/waste');
      const data = await res.json();
      set({ wasteLogs: Array.isArray(data) ? data : data.wasteLogs || [] });
    } catch (e) {
      console.error('Failed to fetch waste logs:', e);
    }
  },

  purchaseOrders: [],
  setPurchaseOrders: (orders) => set({ purchaseOrders: orders }),
  fetchPurchaseOrders: async () => {
    try {
      const res = await fetch('/api/inventory/purchase-orders');
      const data = await res.json();
      set({ purchaseOrders: Array.isArray(data) ? data : data.purchaseOrders || [] });
    } catch (e) {
      console.error('Failed to fetch purchase orders:', e);
    }
  },

  schedules: [],
  setSchedules: (schedules) => set({ schedules }),
  fetchSchedules: async () => {
    try {
      const res = await fetch('/api/schedules');
      const data = await res.json();
      set({ schedules: Array.isArray(data) ? data : data.schedules || [] });
    } catch (e) {
      console.error('Failed to fetch schedules:', e);
    }
  },

  adminSubTab: 'menu',
  setAdminSubTab: (tab) => set({ adminSubTab: tab }),

  customerSubTab: 'menu',
  setCustomerSubTab: (tab) => set({ customerSubTab: tab }),

  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),

  seedDatabase: async () => {
    try {
      set({ isLoading: true });
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await get().fetchAllData();
      }
      set({ isLoading: false });
    } catch (e) {
      console.error('Seed failed:', e);
      set({ isLoading: false });
    }
  },

  fetchAllData: async () => {
    set({ isLoading: true });
    await Promise.all([
      get().fetchMenu(),
      get().fetchTables(),
      get().fetchOrders(),
      get().fetchEmployees(),
      get().fetchCustomers(),
      get().fetchIngredients(),
      get().fetchReservations(),
      get().fetchNotifications(),
      get().fetchCashEntries(),
      get().fetchDynamicPricing(),
      get().fetchCombos(),
      get().fetchWasteLogs(),
      get().fetchPurchaseOrders(),
      get().fetchSchedules(),
    ]);
    set({ isLoading: false });
  },
}));
