'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ShoppingCart,
  QrCode,
  Truck,
  MapPin,
  Calendar,
  Star,
  Gift,
  Clock,
  UtensilsCrossed,
  ChevronRight,
  ChevronLeft,
  Plus,
  Minus,
  Phone,
  Mail,
  User,
  X,
  Filter,
  Check,
  CreditCard,
  PartyPopper,
  Timer,
  Utensils,
  Bike,
  Store,
  ArrowRight,
  ArrowUp,
  Sparkles,
  Heart,
  Info,
  Flame,
  Trash2,
  MessageSquare,
  Armchair,
  Eye,
  RotateCcw,
  ChevronDown,
  Award,
  Tag,
  ThumbsUp,
  AlertTriangle,
  Zap,
  Copy,
  Send,
} from 'lucide-react';
import { useRestaurantStore, MenuItem, Customer } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetDescription } from '@/components/ui/sheet';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

// ============ HELPERS ============
const TAX_RATE = 0.085;
const DELIVERY_FEE = 4.99;
const PICKUP_EST_MIN = 20;
const DELIVERY_EST_MIN = 40;
const TIP_OPTIONS = [0, 3, 5, 8, 10, 15];

const CATEGORY_EMOJIS: Record<string, string> = {
  appetizers: '🥗',
  starters: '🥗',
  salads: '🥗',
  soups: '🍲',
  mains: '🥩',
  entrees: '🥩',
  pasta: '🍝',
  pizza: '🍕',
  burgers: '🍔',
  sandwiches: '🥪',
  seafood: '🦐',
  sushi: '🍣',
  desserts: '🍰',
  drinks: '🍹',
  beverages: '🍹',
  coffee: '☕',
  breakfast: '🥞',
  brunch: '🥞',
  sides: '🍟',
  default: '🍽️',
};

const ALLERGEN_COLORS: Record<string, string> = {
  nuts: 'bg-amber-100 text-amber-800',
  dairy: 'bg-blue-100 text-blue-800',
  gluten: 'bg-orange-100 text-orange-800',
  soy: 'bg-green-100 text-green-800',
  eggs: 'bg-yellow-100 text-yellow-800',
  fish: 'bg-cyan-100 text-cyan-800',
  shellfish: 'bg-rose-100 text-rose-800',
  sesame: 'bg-purple-100 text-purple-800',
};

function getCategoryEmoji(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, emoji] of Object.entries(CATEGORY_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return CATEGORY_EMOJIS.default;
}

function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

function parseAllergens(allergens: string | null): string[] {
  if (!allergens) return [];
  return allergens.split(',').map(a => a.trim().toLowerCase()).filter(Boolean);
}

const DIETARY_KEYWORDS: Record<string, string[]> = {
  Vegetarian: ['vegetarian', 'veggie', 'plant-based', 'meatless', 'meat-free', 'garden'],
  Vegan: ['vegan', 'plant-based', 'dairy-free', 'no animal'],
  'Gluten-Free': ['gluten-free', 'gluten free', 'gf', 'celiac', 'no gluten'],
  Spicy: ['spicy', 'hot', 'fiery', 'chili', 'chilli', 'sriracha', 'jalapeño', 'habanero', 'cayenne', 'ghost pepper'],
};

function detectDietary(description: string | null): string[] {
  if (!description) return [];
  const lower = description.toLowerCase();
  return Object.entries(DIETARY_KEYWORDS)
    .filter(([, keywords]) => keywords.some(kw => lower.includes(kw)))
    .map(([label]) => label);
}

const DIETARY_BADGE_STYLES: Record<string, string> = {
  Vegetarian: 'bg-green-100 text-green-700',
  Vegan: 'bg-emerald-100 text-emerald-700',
  'Gluten-Free': 'bg-amber-100 text-amber-700',
  Spicy: 'bg-red-100 text-red-700',
};

function getDailySpecials(items: (MenuItem & { categoryName: string })[], count: number): (MenuItem & { categoryName: string; badge: string })[] {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const badges = ["Chef's Pick", 'Popular', 'New', 'Seasonal'];
  const shuffled = [...items].sort((a, b) => {
    const hashA = (dayOfYear * 31 + a.name.charCodeAt(0)) % 100;
    const hashB = (dayOfYear * 31 + b.name.charCodeAt(0)) % 100;
    return hashA - hashB;
  });
  return shuffled.slice(0, count).map((item, i) => ({ ...item, badge: badges[i % badges.length] }));
}

// ============ FEEDBACK TYPES ============
interface OrderFeedback {
  orderId: string;
  rating: number;
  tags: string[];
  comment: string;
  timestamp: number;
}

// ============ GIFT CARD TYPES ============
interface GiftCardData {
  id: string;
  template: 'birthday' | 'thankyou' | 'holiday';
  amount: number;
  recipientName: string;
  message: string;
  purchaserName: string;
  balance: number;
  code: string;
  purchasedAt: number;
}

// ============ NUTRITIONAL INFO (mock) ============
const MOCK_NUTRITION: Record<string, { calories: number; protein: number; carbs: number; fat: number }> = {
  default: { calories: 450, protein: 25, carbs: 35, fat: 18 },
  salad: { calories: 220, protein: 12, carbs: 15, fat: 8 },
  soup: { calories: 280, protein: 15, carbs: 22, fat: 10 },
  steak: { calories: 680, protein: 48, carbs: 12, fat: 35 },
  pasta: { calories: 520, protein: 18, carbs: 65, fat: 15 },
  dessert: { calories: 380, protein: 6, carbs: 52, fat: 16 },
  drink: { calories: 150, protein: 2, carbs: 30, fat: 1 },
};

function getMockNutrition(itemName: string) {
  const lower = itemName.toLowerCase();
  if (lower.includes('salad') || lower.includes('garden')) return MOCK_NUTRITION.salad;
  if (lower.includes('soup') || lower.includes('bisque')) return MOCK_NUTRITION.soup;
  if (lower.includes('steak') || lower.includes('filet') || lower.includes('ribeye') || lower.includes('meat')) return MOCK_NUTRITION.steak;
  if (lower.includes('pasta') || lower.includes('spaghetti') || lower.includes('linguine') || lower.includes('ravioli')) return MOCK_NUTRITION.pasta;
  if (lower.includes('cake') || lower.includes('dessert') || lower.includes('tiramisu') || lower.includes('crème') || lower.includes('cheesecake')) return MOCK_NUTRITION.dessert;
  if (lower.includes('cocktail') || lower.includes('wine') || lower.includes('coffee') || lower.includes('juice') || lower.includes('drink') || lower.includes('lemonade')) return MOCK_NUTRITION.drink;
  return MOCK_NUTRITION.default;
}

const FEEDBACK_TAGS = ['Great Food', 'Fast Service', 'Friendly Staff', 'Clean', 'Great Ambiance'];

const GIFT_CARD_TEMPLATES = [
  { id: 'birthday' as const, name: 'Birthday', emoji: '🎂', gradient: 'from-pink-500 via-rose-400 to-red-400', secondaryGrad: 'from-yellow-300 to-amber-400' },
  { id: 'thankyou' as const, name: 'Thank You', emoji: '🙏', gradient: 'from-emerald-500 via-teal-400 to-cyan-400', secondaryGrad: 'from-amber-300 to-yellow-400' },
  { id: 'holiday' as const, name: 'Holiday', emoji: '🎄', gradient: 'from-red-600 via-green-500 to-red-500', secondaryGrad: 'from-yellow-300 to-amber-500' },
];

const GIFT_CARD_AMOUNTS = [25, 50, 75, 100];

const FOOD_EMOJIS = ['🍕', '🍔', '🍣', '🍰', '🍷', '🥗', '🍲', '🥩', '🍹', '🍝', '🥞', '🦐'];

// ============ LOCAL CART STORE ============
interface LocalCartItem {
  menuItem: MenuItem;
  quantity: number;
  notes: string;
}

// ============ MAIN COMPONENT ============
export default function CustomerFacing() {
  const {
    categories,
    combos,
    customers,
    reservations,
    customerSubTab,
    setCustomerSubTab,
    fetchMenu,
    fetchCustomers,
    fetchReservations,
    fetchCombos,
  } = useRestaurantStore();

  // Local state
  const [localCart, setLocalCart] = useState<LocalCartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [allergenFilter, setAllergenFilter] = useState<string[]>([]);
  const [showAllergenFilter, setShowAllergenFilter] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Checkout flow
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'details' | 'confirm'>('cart');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeout' | 'delivery'>('dine_in');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedTableId, setSelectedTableId] = useState('');
  const [tipPercent, setTipPercent] = useState(0);
  const [customTip, setCustomTip] = useState('');

  // QR Ordering
  const [qrTableNumber, setQrTableNumber] = useState('');
  const [qrOrderStatus, setQrOrderStatus] = useState<string | null>(null);

  // Online ordering
  const [orderMode, setOrderMode] = useState<'pickup' | 'delivery'>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');

  // Reservations
  const [resDate, setResDate] = useState<Date | undefined>(undefined);
  const [resTime, setResTime] = useState('');
  const [resName, setResName] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resPartySize, setResPartySize] = useState('2');
  const [resNotes, setResNotes] = useState('');
  const [resPreference, setResPreference] = useState('indoor');
  const [resLookupPhone, setResLookupPhone] = useState('');
  const [resLookupResults, setResLookupResults] = useState<any[]>([]);
  const [resConfirmation, setResConfirmation] = useState<any | null>(null);

  // Loyalty
  const [loyaltyPhone, setLoyaltyPhone] = useState('');
  const [loyaltyCustomer, setLoyaltyCustomer] = useState<Customer | null>(null);
  const [loyaltyJoined, setLoyaltyJoined] = useState(false);

  // Order tracking
  const [trackOrderNumber, setTrackOrderNumber] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any | null>(null);

  // Order placed dialog
  const [orderPlacedDialog, setOrderPlacedDialog] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState(0);

  // New enhancement state
  const specialsScrollRef = useRef<HTMLDivElement>(null);
  const [showClearCartConfirm, setShowClearCartConfirm] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [resOccasion, setResOccasion] = useState('none');
  const [loyaltySignUpName, setLoyaltySignUpName] = useState('');
  const [loyaltySignUpEmail, setLoyaltySignUpEmail] = useState('');

  // Feedback state
  const [feedbacks, setFeedbacks] = useState<OrderFeedback[]>([]);
  const [feedbackOrderId, setFeedbackOrderId] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackTags, setFeedbackTags] = useState<string[]>([]);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Gift card state
  const [giftCardTemplate, setGiftCardTemplate] = useState<'birthday' | 'thankyou' | 'holiday'>('birthday');
  const [giftCardAmount, setGiftCardAmount] = useState(50);
  const [giftCardCustomAmount, setGiftCardCustomAmount] = useState('');
  const [giftCardRecipient, setGiftCardRecipient] = useState('');
  const [giftCardMessage, setGiftCardMessage] = useState('');
  const [giftCardPurchaser, setGiftCardPurchaser] = useState('');
  const [purchasedGiftCards, setPurchasedGiftCards] = useState<GiftCardData[]>([]);
  const [giftCardPurchaseConfirm, setGiftCardPurchaseConfirm] = useState(false);
  const [showMyGiftCards, setShowMyGiftCards] = useState(false);

  // Quick view state
  const [quickViewItem, setQuickViewItem] = useState<(MenuItem & { categoryName: string }) | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // Order history state
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [orderHistoryFilter, setOrderHistoryFilter] = useState<'all' | 'completed' | 'cancelled'>('all');

  // Floating food particles for hero
  const [foodParticles] = useState(() =>
    Array.from({ length: 8 }).map((_, i) => ({
      emoji: FOOD_EMOJIS[i % FOOD_EMOJIS.length],
      left: `${(i * 13 + 5) % 100}%`,
      delay: i * 0.8,
      duration: 8 + (i % 3) * 2,
      size: 16 + (i % 3) * 4,
    }))
  );

  // Fetch data
  useEffect(() => {
    fetchMenu();
    fetchCustomers();
    fetchReservations();
    fetchCombos();
  }, [fetchMenu, fetchCustomers, fetchReservations, fetchCombos]);

  // ============ CART LOGIC ============
  const addToLocalCart = useCallback((item: MenuItem) => {
    setLocalCart(prev => {
      const existing = prev.find(c => c.menuItem.id === item.id);
      if (existing) {
        return prev.map(c =>
          c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItem: item, quantity: 1, notes: '' }];
    });
  }, []);

  const updateLocalCartQty = useCallback((itemId: string, delta: number) => {
    setLocalCart(prev =>
      prev
        .map(c => c.menuItem.id === itemId ? { ...c, quantity: c.quantity + delta } : c)
        .filter(c => c.quantity > 0)
    );
  }, []);

  const removeFromLocalCart = useCallback((itemId: string) => {
    setLocalCart(prev => prev.filter(c => c.menuItem.id !== itemId));
  }, []);

  const updateLocalCartNotes = useCallback((itemId: string, notes: string) => {
    setLocalCart(prev =>
      prev.map(c => c.menuItem.id === itemId ? { ...c, notes } : c)
    );
  }, []);

  const cartTotal = useMemo(() => {
    const subtotal = localCart.reduce((sum, c) => sum + c.menuItem.price * c.quantity, 0);
    const tax = subtotal * TAX_RATE;
    const deliveryFee = orderMode === 'delivery' && customerSubTab === 'online' ? DELIVERY_FEE : 0;
    const tipAmount = tipPercent > 0 ? subtotal * (tipPercent / 100) : parseFloat(customTip) || 0;
    return { subtotal, tax, deliveryFee, tipAmount, total: subtotal + tax + deliveryFee + tipAmount };
  }, [localCart, orderMode, customerSubTab, tipPercent, customTip]);

  const cartItemCount = useMemo(() => localCart.reduce((sum, c) => sum + c.quantity, 0), [localCart]);

  // ============ MENU FILTERING ============
  const allMenuItems = useMemo(() => {
    const items: (MenuItem & { categoryName: string; isCombo?: boolean })[] = [];
    categories.forEach(cat => {
      cat.items.forEach(item => {
        items.push({ ...item, categoryName: cat.name });
      });
    });
    return items;
  }, [categories]);

  const filteredItems = useMemo(() => {
    let items = allMenuItems;

    if (selectedCategory !== 'all') {
      items = items.filter(i => i.categoryId === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        i =>
          i.name.toLowerCase().includes(q) ||
          (i.description && i.description.toLowerCase().includes(q))
      );
    }

    if (allergenFilter.length > 0) {
      items = items.filter(i => {
        const itemAllergens = parseAllergens(i.allergens);
        return !allergenFilter.some(af => itemAllergens.includes(af.toLowerCase()));
      });
    }

    return items.filter(i => i.isAvailable);
  }, [allMenuItems, selectedCategory, searchQuery, allergenFilter]);

  const allAllergens = useMemo(() => {
    const set = new Set<string>();
    allMenuItems.forEach(i => parseAllergens(i.allergens).forEach(a => set.add(a)));
    return Array.from(set);
  }, [allMenuItems]);

  const dailySpecials = useMemo(() => getDailySpecials(allMenuItems, 4), [allMenuItems]);

  // Back to top scroll detection
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 500);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Animated add to cart handler
  const handleAddToCart = useCallback((item: MenuItem) => {
    addToLocalCart(item);
    setAddingToCartId(item.id);
    setTimeout(() => setAddingToCartId(null), 600);
  }, [addToLocalCart]);

  // Estimated prep time for entire cart
  const estimatedPrepTime = useMemo(() => {
    if (localCart.length === 0) return 0;
    const maxTime = Math.max(...localCart.map(c => c.menuItem.preparationTime || 10));
    const itemCount = localCart.reduce((sum, c) => sum + c.quantity, 0);
    return Math.ceil(maxTime + (itemCount - 1) * 2);
  }, [localCart]);

  // ============ ORDER PLACEMENT ============
  const placeOrder = useCallback(async () => {
    if (localCart.length === 0) return;
    try {
      const oType = customerSubTab === 'online'
        ? (orderMode === 'delivery' ? 'delivery' : 'takeout')
        : customerSubTab === 'qr'
        ? 'dine_in'
        : orderType;

      const tipAmount = tipPercent > 0 ? cartTotal.subtotal * (tipPercent / 100) : parseFloat(customTip) || 0;
      const subtotal = cartTotal.subtotal;
      const taxAmount = cartTotal.tax;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: oType,
          items: localCart.map(c => ({
            menuItemId: c.menuItem.id,
            quantity: c.quantity,
            notes: c.notes || null,
            unitPrice: c.menuItem.price,
          })),
          employeeId: null,
          tableId: selectedTableId || (qrTableNumber ? qrTableNumber : null),
          customerId: null,
          subtotal,
          taxRate: TAX_RATE,
          taxAmount,
          tipAmount,
          total: cartTotal.total,
          notes: [
            orderMode === 'delivery' ? `Deliver to: ${deliveryAddress}` : customerName ? `Customer: ${customerName}, Phone: ${customerPhone}` : '',
            specialInstructions ? `Kitchen: ${specialInstructions}` : '',
          ].filter(Boolean).join(' | ') || null,
        }),
      });
      const data = await res.json();
      if (data.order) {
        setPlacedOrderNumber(data.order.orderNumber);
        setOrderPlacedDialog(true);
        setLocalCart([]);
        setCartOpen(false);
        setCheckoutStep('cart');
        setSpecialInstructions('');
        setCustomerName('');
        setCustomerPhone('');
        setSelectedTableId('');
        setTipPercent(0);
        setCustomTip('');
      }
    } catch (e) {
      console.error('Failed to place order:', e);
    }
  }, [localCart, customerSubTab, orderMode, deliveryAddress, orderType, cartTotal, selectedTableId, qrTableNumber, customerName, customerPhone, tipPercent, customTip, specialInstructions]);

  // ============ RESERVATION ============
  const submitReservation = useCallback(async () => {
    if (!resName || !resPhone || !resDate || !resTime) return;
    try {
      const dateTime = new Date(resDate);
      const [hours, minutes] = resTime.split(':');
      dateTime.setHours(parseInt(hours), parseInt(minutes));

      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: resName,
          customerPhone: resPhone,
          customerEmail: resEmail || null,
          partySize: parseInt(resPartySize),
          dateTime: dateTime.toISOString(),
          notes: `Preference: ${resPreference}. Occasion: ${resOccasion}. ${resNotes}`,
        }),
      });
      const data = await res.json();
      if (data.reservation) {
        setResConfirmation(data.reservation);
        setResName('');
        setResPhone('');
        setResEmail('');
        setResNotes('');
        setResDate(undefined);
        setResTime('');
      }
    } catch (e) {
      console.error('Failed to create reservation:', e);
    }
  }, [resName, resPhone, resEmail, resDate, resTime, resPartySize, resPreference, resOccasion, resNotes]);

  const lookupReservations = useCallback(async () => {
    if (!resLookupPhone.trim()) return;
    try {
      const res = await fetch(`/api/reservations?search=${encodeURIComponent(resLookupPhone)}`);
      const data = await res.json();
      setResLookupResults(data.reservations || []);
    } catch (e) {
      console.error('Failed to lookup reservations:', e);
    }
  }, [resLookupPhone]);

  // ============ LOYALTY ============
  const lookupLoyalty = useCallback(async () => {
    if (!loyaltyPhone.trim()) return;
    try {
      const res = await fetch(`/api/customers?search=${encodeURIComponent(loyaltyPhone)}`);
      const data = await res.json();
      if (data.customers && data.customers.length > 0) {
        setLoyaltyCustomer(data.customers[0]);
      } else {
        setLoyaltyCustomer(null);
      }
    } catch (e) {
      console.error('Failed to lookup customer:', e);
    }
  }, [loyaltyPhone]);

  // ============ ORDER TRACKING ============
  const trackOrder = useCallback(async () => {
    if (!trackOrderNumber.trim()) return;
    try {
      const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(trackOrderNumber)}`);
      const data = await res.json();
      if (data.orders && data.orders.length > 0) {
        setTrackedOrder(data.orders[0]);
      } else {
        setTrackedOrder(null);
      }
    } catch (e) {
      console.error('Failed to track order:', e);
    }
  }, [trackOrderNumber]);

  // ============ FEEDBACK ============
  const submitFeedback = useCallback(() => {
    if (!feedbackOrderId || feedbackRating === 0) return;
    const newFeedback: OrderFeedback = {
      orderId: feedbackOrderId,
      rating: feedbackRating,
      tags: [...feedbackTags],
      comment: feedbackComment,
      timestamp: Date.now(),
    };
    setFeedbacks(prev => [...prev, newFeedback]);
    setFeedbackSubmitted(true);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  }, [feedbackOrderId, feedbackRating, feedbackTags, feedbackComment]);

  const openFeedback = useCallback((orderId: string) => {
    setFeedbackOrderId(orderId);
    setFeedbackRating(0);
    setFeedbackTags([]);
    setFeedbackComment('');
    setFeedbackSubmitted(false);
  }, []);

  // ============ GIFT CARDS ============
  const purchaseGiftCard = useCallback(() => {
    const amount = giftCardCustomAmount ? parseInt(giftCardCustomAmount) : giftCardAmount;
    if (!giftCardRecipient || amount <= 0) return;
    const newCard: GiftCardData = {
      id: `gc-${Date.now()}`,
      template: giftCardTemplate,
      amount,
      recipientName: giftCardRecipient,
      message: giftCardMessage,
      purchaserName: giftCardPurchaser,
      balance: amount,
      code: `LM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      purchasedAt: Date.now(),
    };
    setPurchasedGiftCards(prev => [newCard, ...prev]);
    setGiftCardPurchaseConfirm(true);
    setGiftCardRecipient('');
    setGiftCardMessage('');
    setGiftCardPurchaser('');
    setGiftCardCustomAmount('');
  }, [giftCardTemplate, giftCardAmount, giftCardCustomAmount, giftCardRecipient, giftCardMessage, giftCardPurchaser]);

  // ============ QUICK VIEW ============
  const openQuickView = useCallback((item: MenuItem & { categoryName: string }) => {
    setQuickViewItem(item);
    setQuickViewOpen(true);
  }, []);

  // ============ ORDER HISTORY ============
  const fetchOrderHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      const completed = (data.orders || []).filter(
        (o: any) => o.status === 'completed' || o.status === 'cancelled'
      );
      setOrderHistory(completed);
    } catch (e) {
      console.error('Failed to fetch order history:', e);
    }
  }, []);

  const reorderItems = useCallback((order: any) => {
    if (!order.items) return;
    order.items.forEach((item: any) => {
      if (item.menuItem) {
        for (let i = 0; i < item.quantity; i++) {
          addToLocalCart(item.menuItem);
        }
      }
    });
  }, [addToLocalCart]);

  // ============ SUB-TABS ============
  const subTabs = [
    { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { id: 'qr', label: 'QR Order', icon: QrCode },
    { id: 'online', label: 'Order Online', icon: Truck },
    { id: 'reservations', label: 'Reserve', icon: Calendar },
    { id: 'loyalty', label: 'Rewards', icon: Gift },
    { id: 'tracking', label: 'Track Order', icon: Clock },
    { id: 'giftcards', label: 'Gift Cards', icon: CreditCard },
  ];

  return (
    <div className="h-full bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 overflow-auto">
      {/* ============ HEADER ============ */}
      <header className="sticky top-0 z-40 border-b border-amber-200/50 shadow-sm relative overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-100 via-orange-50 to-rose-100 animate-gradient-x" style={{ backgroundSize: '200% 100%' }} />
        {/* Floating food emoji particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {foodParticles.map((p, i) => (
            <motion.div
              key={i}
              className="absolute opacity-10"
              style={{ left: p.left, fontSize: p.size }}
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '-20%', opacity: [0, 0.15, 0.15, 0] }}
              transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
            >
              {p.emoji}
            </motion.div>
          ))}
        </div>
        <div className="relative max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-200">
              <UtensilsCrossed className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-amber-700 to-orange-600 bg-clip-text text-transparent">
                La Maison
              </h1>
              <p className="text-[10px] text-amber-600/70 font-medium tracking-wider uppercase">
                Fine Dining
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Average rating display */}
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-sm border border-amber-200/50">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span className="text-xs font-bold text-amber-800">4.8</span>
              <span className="text-[9px] text-amber-500">(2.4k)</span>
            </div>
            {/* Now Open pulsing indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 backdrop-blur-sm border border-amber-200/50">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-semibold text-green-700">Open</span>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="relative border-amber-200 hover:bg-amber-50 transition-all hover:scale-105 hover:shadow-md"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart className="w-4 h-4 text-amber-700" />
              {cartItemCount > 0 && (
                <motion.span
                  key={cartItemCount}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1"
                >
                  {cartItemCount}
                </motion.span>
              )}
            </Button>
          </div>
        </div>

        {/* Scroll down indicator */}
        <motion.div
          className="absolute bottom-1 left-1/2 -translate-x-1/2 hidden md:flex items-center gap-1 text-amber-400"
          animate={{ y: [0, 4, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <ChevronDown className="w-3 h-3" />
        </motion.div>

        {/* Sub-tab navigation */}
        <div className="max-w-7xl mx-auto px-4 pb-2">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-1 pb-1">
              {subTabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setCustomerSubTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                    customerSubTab === tab.id
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-200'
                      : 'bg-white/60 text-amber-700 hover:bg-amber-100 hover:shadow-sm hover:scale-105 border border-amber-200/50'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {tab.id === 'giftcards' && purchasedGiftCards.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-orange-500 text-white text-[8px] flex items-center justify-center ml-0.5">{purchasedGiftCards.length}</span>
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      </header>

      {/* ============ MAIN CONTENT ============ */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {customerSubTab === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <DigitalMenu
                categories={categories}
                combos={combos}
                filteredItems={filteredItems}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                allergenFilter={allergenFilter}
                setAllergenFilter={setAllergenFilter}
                allAllergens={allAllergens}
                showAllergenFilter={showAllergenFilter}
                setShowAllergenFilter={setShowAllergenFilter}
                addToCart={handleAddToCart}
                cartItems={localCart}
                dailySpecials={dailySpecials}
                addingToCartId={addingToCartId}
                specialsScrollRef={specialsScrollRef}
                onQuickView={openQuickView}
              />
            </motion.div>
          )}

          {customerSubTab === 'qr' && (
            <motion.div
              key="qr"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <QROrdering
                tableNumber={qrTableNumber}
                setTableNumber={setQrTableNumber}
                orderStatus={qrOrderStatus}
                setOrderStatus={setQrOrderStatus}
                categories={categories}
                combos={combos}
                filteredItems={filteredItems}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                addToCart={addToLocalCart}
                cartItems={localCart}
                cartTotal={cartTotal}
                placeOrder={placeOrder}
                updateCartQty={updateLocalCartQty}
                removeFromCart={removeFromLocalCart}
              />
            </motion.div>
          )}

          {customerSubTab === 'online' && (
            <motion.div
              key="online"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <OnlineOrdering
                orderMode={orderMode}
                setOrderMode={setOrderMode}
                deliveryAddress={deliveryAddress}
                setDeliveryAddress={setDeliveryAddress}
                categories={categories}
                combos={combos}
                filteredItems={filteredItems}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                addToCart={addToLocalCart}
                cartItems={localCart}
                cartTotal={cartTotal}
                placeOrder={placeOrder}
                updateCartQty={updateLocalCartQty}
                removeFromCart={removeFromLocalCart}
              />
            </motion.div>
          )}

          {customerSubTab === 'reservations' && (
            <motion.div
              key="reservations"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <TableReservations
                resDate={resDate}
                setResDate={setResDate}
                resTime={resTime}
                setResTime={setResTime}
                resName={resName}
                setResName={setResName}
                resPhone={resPhone}
                setResPhone={setResPhone}
                resEmail={resEmail}
                setResEmail={setResEmail}
                resPartySize={resPartySize}
                setResPartySize={setResPartySize}
                resNotes={resNotes}
                setResNotes={setResNotes}
                resPreference={resPreference}
                setResPreference={setResPreference}
                resOccasion={resOccasion}
                setResOccasion={setResOccasion}
                submitReservation={submitReservation}
                resConfirmation={resConfirmation}
                setResConfirmation={setResConfirmation}
                resLookupPhone={resLookupPhone}
                setResLookupPhone={setResLookupPhone}
                resLookupResults={resLookupResults}
                lookupReservations={lookupReservations}
              />
            </motion.div>
          )}

          {customerSubTab === 'loyalty' && (
            <motion.div
              key="loyalty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <LoyaltyRewards
                loyaltyPhone={loyaltyPhone}
                setLoyaltyPhone={setLoyaltyPhone}
                loyaltyCustomer={loyaltyCustomer}
                setLoyaltyCustomer={setLoyaltyCustomer}
                lookupLoyalty={lookupLoyalty}
                loyaltyJoined={loyaltyJoined}
                setLoyaltyJoined={setLoyaltyJoined}
                loyaltySignUpName={loyaltySignUpName}
                setLoyaltySignUpName={setLoyaltySignUpName}
                loyaltySignUpEmail={loyaltySignUpEmail}
                setLoyaltySignUpEmail={setLoyaltySignUpEmail}
              />
            </motion.div>
          )}

          {customerSubTab === 'tracking' && (
            <motion.div
              key="tracking"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <OrderTracking
                trackOrderNumber={trackOrderNumber}
                setTrackOrderNumber={setTrackOrderNumber}
                trackedOrder={trackedOrder}
                setTrackedOrder={setTrackedOrder}
                trackOrder={trackOrder}
                feedbacks={feedbacks}
                onOpenFeedback={openFeedback}
                orderHistory={orderHistory}
                orderHistoryFilter={orderHistoryFilter}
                setOrderHistoryFilter={setOrderHistoryFilter}
                fetchOrderHistory={fetchOrderHistory}
                reorderItems={reorderItems}
                addToCart={handleAddToCart}
              />
            </motion.div>
          )}

          {customerSubTab === 'giftcards' && (
            <motion.div
              key="giftcards"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <GiftCardsSection
                giftCardTemplate={giftCardTemplate}
                setGiftCardTemplate={setGiftCardTemplate}
                giftCardAmount={giftCardAmount}
                setGiftCardAmount={setGiftCardAmount}
                giftCardCustomAmount={giftCardCustomAmount}
                setGiftCardCustomAmount={setGiftCardCustomAmount}
                giftCardRecipient={giftCardRecipient}
                setGiftCardRecipient={setGiftCardRecipient}
                giftCardMessage={giftCardMessage}
                setGiftCardMessage={setGiftCardMessage}
                giftCardPurchaser={giftCardPurchaser}
                setGiftCardPurchaser={setGiftCardPurchaser}
                purchaseGiftCard={purchaseGiftCard}
                purchasedGiftCards={purchasedGiftCards}
                giftCardPurchaseConfirm={giftCardPurchaseConfirm}
                setGiftCardPurchaseConfirm={setGiftCardPurchaseConfirm}
                showMyGiftCards={showMyGiftCards}
                setShowMyGiftCards={setShowMyGiftCards}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ============ BACK TO TOP BUTTON ============ */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-20 right-4 z-40 w-11 h-11 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xl shadow-amber-200 flex items-center justify-center hover:from-amber-600 hover:to-orange-600 transition-all"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* ============ FLOATING CART BUTTON ============ */}
      <AnimatePresence>
        {cartItemCount > 0 && !cartOpen && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed bottom-4 left-4 right-4 z-50 flex justify-center"
          >
            <Button
              onClick={() => { setCartOpen(true); setCheckoutStep('cart'); }}
              className="w-full max-w-lg h-14 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-2xl shadow-amber-300/50 rounded-2xl text-base font-semibold"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              View Cart ({cartItemCount} {cartItemCount === 1 ? 'item' : 'items'}) — {formatPrice(cartTotal.total)}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ CART SHEET (Bottom) ============ */}
      <Sheet open={cartOpen} onOpenChange={(open) => { setCartOpen(open); if (!open) setCheckoutStep('cart'); }}>
        <SheetContent side="bottom" className="h-[90vh] sm:max-h-[85vh] bg-white flex flex-col rounded-t-2xl">
          <SheetHeader className="pb-2 border-b">
            <div className="flex items-center justify-between w-full">
              <SheetTitle className="flex items-center gap-2 text-amber-800">
                <ShoppingCart className="w-5 h-5" />
                {checkoutStep === 'cart' ? 'Your Order' : checkoutStep === 'details' ? 'Order Details' : 'Confirm Order'}
              </SheetTitle>
              <div className="flex items-center gap-2">
                {checkoutStep !== 'cart' && (
                  <Button variant="ghost" size="sm" onClick={() => setCheckoutStep(checkoutStep === 'confirm' ? 'details' : 'cart')}>
                    Back
                  </Button>
                )}
                {cartItemCount > 0 && (
                  <Badge className="bg-orange-500 text-white">{cartItemCount}</Badge>
                )}
              </div>
            </div>
          </SheetHeader>

          {checkoutStep === 'cart' && (
            <>
              {localCart.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-amber-400 gap-3 py-8">
                  <div className="w-24 h-24 rounded-full bg-amber-50 flex items-center justify-center">
                    <ShoppingCart className="w-12 h-12 opacity-30" />
                  </div>
                  <p className="text-lg font-semibold text-amber-600/50">Your cart is empty</p>
                  <p className="text-xs text-amber-400">Add items from the menu to get started</p>
                  <Button variant="outline" className="border-amber-200 text-amber-700 hover:bg-amber-50 mt-2" onClick={() => setCartOpen(false)}>
                    Browse Menu
                  </Button>
                </div>
              ) : (
                <>
                  <ScrollArea className="flex-1 -mx-6 px-6">
                    <div className="space-y-3 py-3">
                      {/* Estimated prep time banner */}
                      {estimatedPrepTime > 0 && (
                        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                            <Timer className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-amber-800">Estimated Prep Time</p>
                            <p className="text-[10px] text-amber-600">~{estimatedPrepTime} minutes</p>
                          </div>
                        </div>
                      )}

                      {localCart.map(item => (
                        <motion.div
                          key={item.menuItem.id}
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/50 border border-amber-100"
                        >
                          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-2xl flex-shrink-0 shadow-sm">
                            {getCategoryEmoji(item.menuItem.name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-amber-900 truncate">
                              {item.menuItem.name}
                            </p>
                            <p className="text-xs text-amber-600">
                              {formatPrice(item.menuItem.price)} each
                            </p>
                            {/* Inline notes editing */}
                            <div className="mt-1.5 flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-amber-400 flex-shrink-0" />
                              <Input
                                placeholder="Add notes..."
                                value={item.notes}
                                onChange={e => updateLocalCartNotes(item.menuItem.id, e.target.value)}
                                className="h-6 text-[10px] border-amber-200 bg-white/50 px-2 py-0"
                              />
                            </div>
                            <div className="flex items-center gap-2 mt-1.5">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 border-amber-200 min-w-[28px]"
                                onClick={() => updateLocalCartQty(item.menuItem.id, -1)}
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="text-sm font-semibold text-amber-800 w-5 text-center">
                                {item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 border-amber-200 min-w-[28px]"
                                onClick={() => updateLocalCartQty(item.menuItem.id, 1)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-rose-400 hover:text-rose-600 ml-auto min-w-[28px]"
                                onClick={() => removeFromLocalCart(item.menuItem.id)}
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                          <p className="font-bold text-sm text-amber-800 whitespace-nowrap">
                            {formatPrice(item.menuItem.price * item.quantity)}
                          </p>
                        </motion.div>
                      ))}

                      {/* Special Instructions for Kitchen */}
                      <div className="p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/30">
                        <Label className="text-xs font-semibold text-amber-800 mb-1.5 block">
                          <MessageSquare className="w-3 h-3 inline mr-1" />
                          Special Instructions for Kitchen
                        </Label>
                        <Textarea
                          placeholder="Any allergies, preferences, or special requests for the kitchen..."
                          value={specialInstructions}
                          onChange={e => setSpecialInstructions(e.target.value)}
                          className="border-amber-200 bg-white/50 resize-none text-xs min-h-[60px]"
                          rows={2}
                        />
                      </div>
                    </div>
                  </ScrollArea>

                  <div className="border-t border-amber-100 pt-3 space-y-1.5">
                    <div className="flex justify-between text-sm text-amber-700">
                      <span>Subtotal</span>
                      <span>{formatPrice(cartTotal.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-amber-700">
                      <span>Tax (8.5%)</span>
                      <span>{formatPrice(cartTotal.tax)}</span>
                    </div>
                    {cartTotal.deliveryFee > 0 && (
                      <div className="flex justify-between text-sm text-amber-700">
                        <span>Delivery Fee</span>
                        <span>{formatPrice(cartTotal.deliveryFee)}</span>
                      </div>
                    )}
                    <Separator className="bg-amber-200" />
                    <div className="flex justify-between font-bold text-amber-900">
                      <span>Total</span>
                      <span>{formatPrice(cartTotal.total)}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <Button
                      variant="outline"
                      className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => setShowClearCartConfirm(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Clear
                    </Button>
                    <Button
                      onClick={() => setCheckoutStep('details')}
                      className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg shadow-amber-200 h-12 text-base"
                    >
                      Proceed to Checkout
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>

                  {/* Clear cart confirmation */}
                  <Dialog open={showClearCartConfirm} onOpenChange={setShowClearCartConfirm}>
                    <DialogContent className="bg-white sm:max-w-sm">
                      <DialogHeader>
                        <div className="mx-auto w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mb-2">
                          <Trash2 className="w-6 h-6 text-rose-500" />
                        </div>
                        <DialogTitle className="text-center text-amber-900">Clear Cart?</DialogTitle>
                        <DialogDescription className="text-center">
                          This will remove all {cartItemCount} items from your cart. This action cannot be undone.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter className="flex-col gap-2 sm:flex-col">
                        <Button
                          onClick={() => {
                            setLocalCart([]);
                            setShowClearCartConfirm(false);
                          }}
                          className="w-full bg-rose-500 hover:bg-rose-600 text-white"
                        >
                          Yes, Clear Cart
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowClearCartConfirm(false)}
                          className="w-full border-amber-200"
                        >
                          Keep Items
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </>
          )}

          {checkoutStep === 'details' && (
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-5 py-3">
                {/* Order type selection */}
                <div>
                  <Label className="text-amber-800 font-semibold mb-2 block text-sm">Order Type</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { type: 'dine_in' as const, icon: UtensilsCrossed, label: 'Dine In', emoji: '🍽️' },
                      { type: 'takeout' as const, icon: Store, label: 'Takeout', emoji: '🥡' },
                      { type: 'delivery' as const, icon: Bike, label: 'Delivery', emoji: '🛵' },
                    ]).map(opt => (
                      <button
                        key={opt.type}
                        onClick={() => setOrderType(opt.type)}
                        className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all min-h-[72px] ${
                          orderType === opt.type
                            ? 'border-amber-500 bg-amber-50 shadow-md'
                            : 'border-amber-100 bg-white hover:border-amber-200'
                        }`}
                      >
                        <span className="text-xl">{opt.emoji}</span>
                        <span className={`text-xs font-semibold ${orderType === opt.type ? 'text-amber-700' : 'text-amber-600'}`}>
                          {opt.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Table selection for dine-in */}
                {orderType === 'dine_in' && (
                  <div>
                    <Label className="text-amber-800 font-semibold mb-2 block text-sm">
                      <UtensilsCrossed className="w-3.5 h-3.5 inline mr-1" />
                      Table Number
                    </Label>
                    <Input
                      placeholder="Enter your table number"
                      value={selectedTableId}
                      onChange={e => setSelectedTableId(e.target.value)}
                      className="border-amber-200"
                    />
                  </div>
                )}

                {/* Delivery address */}
                {orderType === 'delivery' && (
                  <div>
                    <Label className="text-amber-800 font-semibold mb-2 block text-sm">
                      <MapPin className="w-3.5 h-3.5 inline mr-1" />
                      Delivery Address
                    </Label>
                    <Input
                      placeholder="123 Main St, City, State"
                      value={deliveryAddress}
                      onChange={e => setDeliveryAddress(e.target.value)}
                      className="border-amber-200"
                    />
                    {/* Map placeholder */}
                    <div className="mt-2 h-32 rounded-xl bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 border border-green-200 flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 opacity-20">
                        <div className="grid grid-cols-8 grid-rows-4 h-full w-full gap-0.5 p-1">
                          {Array.from({ length: 32 }).map((_, i) => (
                            <div key={i} className="rounded-sm bg-green-300" />
                          ))}
                        </div>
                      </div>
                      <div className="relative z-10 text-center">
                        <MapPin className="w-6 h-6 text-red-500 mx-auto mb-1" />
                        <p className="text-xs text-green-700 font-medium">
                          {deliveryAddress || 'Enter address above'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2 text-xs text-amber-600">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Est. ~{DELIVERY_EST_MIN} min
                      </span>
                      <span className="font-semibold">Delivery: {formatPrice(DELIVERY_FEE)}</span>
                    </div>
                  </div>
                )}

                {/* Customer info */}
                <div>
                  <Label className="text-amber-800 font-semibold mb-2 block text-sm">
                    <User className="w-3.5 h-3.5 inline mr-1" />
                    Your Information
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-amber-600 mb-1 block">Name *</Label>
                      <Input
                        placeholder="Your name"
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        className="border-amber-200 h-10"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-amber-600 mb-1 block">Phone *</Label>
                      <Input
                        placeholder="(555) 123-4567"
                        value={customerPhone}
                        onChange={e => setCustomerPhone(e.target.value)}
                        className="border-amber-200 h-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Tip selection */}
                <div>
                  <Label className="text-amber-800 font-semibold mb-2 block text-sm">
                    <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                    Add a Tip
                  </Label>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TIP_OPTIONS.map(pct => (
                      <button
                        key={pct}
                        onClick={() => { setTipPercent(pct); setCustomTip(''); }}
                        className={`py-2.5 rounded-lg text-xs font-semibold transition-all min-h-[44px] ${
                          tipPercent === pct && !customTip
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {pct === 0 ? 'None' : `${pct}%`}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2">
                    <Label className="text-xs text-amber-600 mb-1 block">Custom amount</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 text-sm">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={customTip}
                        onChange={e => { setCustomTip(e.target.value); setTipPercent(0); }}
                        className="border-amber-200 pl-7 h-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Order summary */}
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <h4 className="font-semibold text-amber-900 text-sm mb-2">Order Summary</h4>
                  {localCart.map(c => (
                    <div key={c.menuItem.id} className="flex justify-between text-xs text-amber-700">
                      <span>{c.quantity}× {c.menuItem.name}</span>
                      <span>{formatPrice(c.menuItem.price * c.quantity)}</span>
                    </div>
                  ))}
                  <Separator className="bg-amber-200 my-1.5" />
                  <div className="flex justify-between text-xs text-amber-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(cartTotal.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-amber-600">
                    <span>Tax</span>
                    <span>{formatPrice(cartTotal.tax)}</span>
                  </div>
                  {cartTotal.deliveryFee > 0 && (
                    <div className="flex justify-between text-xs text-amber-600">
                      <span>Delivery Fee</span>
                      <span>{formatPrice(cartTotal.deliveryFee)}</span>
                    </div>
                  )}
                  {(tipPercent > 0 || parseFloat(customTip) > 0) && (
                    <div className="flex justify-between text-xs text-amber-600">
                      <span>Tip {tipPercent > 0 ? `(${tipPercent}%)` : ''}</span>
                      <span>{formatPrice(cartTotal.tipAmount)}</span>
                    </div>
                  )}
                  <Separator className="bg-amber-200 my-1.5" />
                  <div className="flex justify-between font-bold text-amber-900">
                    <span>Total</span>
                    <span>{formatPrice(cartTotal.total)}</span>
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}

          {checkoutStep === 'details' && (
            <div className="pt-2 border-t">
              <Button
                onClick={() => setCheckoutStep('confirm')}
                disabled={!customerName || !customerPhone || (orderType === 'delivery' && !deliveryAddress)}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg shadow-amber-200 h-12 text-base disabled:opacity-50"
              >
                Review Order
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}

          {checkoutStep === 'confirm' && (
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="py-4 space-y-4">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mx-auto mb-3">
                    <CreditCard className="w-8 h-8 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-bold text-amber-900">Confirm Your Order</h3>
                  <p className="text-sm text-amber-600">Please review before placing</p>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-amber-600">Order Type</span>
                    <span className="font-medium text-amber-900 capitalize">{orderType.replace('_', ' ')}</span>
                  </div>
                  {orderType === 'dine_in' && selectedTableId && (
                    <div className="flex justify-between text-sm">
                      <span className="text-amber-600">Table</span>
                      <span className="font-medium text-amber-900">#{selectedTableId}</span>
                    </div>
                  )}
                  {orderType === 'delivery' && deliveryAddress && (
                    <div className="flex justify-between text-sm">
                      <span className="text-amber-600">Delivery to</span>
                      <span className="font-medium text-amber-900 text-right max-w-[200px] truncate">{deliveryAddress}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-amber-600">Name</span>
                    <span className="font-medium text-amber-900">{customerName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-amber-600">Phone</span>
                    <span className="font-medium text-amber-900">{customerPhone}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-amber-900">Items</h4>
                  {localCart.map(c => (
                    <div key={c.menuItem.id} className="flex justify-between text-sm text-amber-700 p-2 bg-white rounded-lg border border-amber-100">
                      <span>{c.quantity}× {c.menuItem.name}</span>
                      <span className="font-semibold">{formatPrice(c.menuItem.price * c.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 border border-amber-200">
                  <div className="flex justify-between font-bold text-amber-900 text-lg">
                    <span>Total</span>
                    <span>{formatPrice(cartTotal.total)}</span>
                  </div>
                  {(tipPercent > 0 || parseFloat(customTip) > 0) && (
                    <p className="text-xs text-amber-600 mt-1">
                      Including {formatPrice(cartTotal.tipAmount)} tip
                    </p>
                  )}
                </div>
              </div>
            </ScrollArea>
          )}

          {checkoutStep === 'confirm' && (
            <div className="pt-2 border-t">
              <Button
                onClick={placeOrder}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg shadow-green-200 h-12 text-base font-semibold"
              >
                <Check className="w-5 h-5 mr-2" />
                Place Order — {formatPrice(cartTotal.total)}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ============ ORDER PLACED DIALOG ============ */}
      <Dialog open={orderPlacedDialog} onOpenChange={setOrderPlacedDialog}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            {/* Animated checkmark */}
            <div className="mx-auto relative">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-xl shadow-green-200"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: 'spring', stiffness: 300 }}
                >
                  <Check className="w-10 h-10 text-white" strokeWidth={3} />
                </motion.div>
              </motion.div>
              {/* Celebration particles */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
                <motion.div
                  key={angle}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: Math.cos((angle * Math.PI) / 180) * 60,
                    y: Math.sin((angle * Math.PI) / 180) * 60,
                    opacity: 0,
                    scale: 0,
                  }}
                  transition={{ duration: 0.8, delay: 0.3 + i * 0.05 }}
                  className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: ['#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6'][i],
                  }}
                />
              ))}
            </div>
            <DialogTitle className="text-center text-amber-900 text-2xl font-bold mt-4">
              Order Confirmed!
            </DialogTitle>
            <DialogDescription className="text-center">
              Your order has been received and is being prepared.
            </DialogDescription>
          </DialogHeader>

          {/* Order number in large text */}
          <div className="text-center my-4">
            <p className="text-xs text-amber-500 uppercase tracking-wider font-semibold">Order Number</p>
            <motion.p
              className="text-5xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, delay: 0.4 }}
            >
              #{placedOrderNumber}
            </motion.p>
          </div>

          {/* Estimated time */}
          <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
              <Timer className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800">
                Estimated {orderType === 'delivery' ? 'Delivery' : 'Preparation'} Time
              </p>
              <p className="text-xs text-amber-600">
                ~{orderType === 'delivery' ? DELIVERY_EST_MIN : estimatedPrepTime || PICKUP_EST_MIN} minutes
              </p>
            </div>
          </div>

          {/* QR Code for tracking */}
          <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white border border-amber-100">
            <div className="p-2 bg-white rounded-lg border border-amber-200">
              <svg viewBox="0 0 100 100" width="80" height="80">
                {/* QR code pattern - simplified SVG */}
                <rect x="0" y="0" width="100" height="100" fill="white" />
                {/* Position detection patterns */}
                <rect x="5" y="5" width="25" height="25" fill="none" stroke="#333" strokeWidth="3" />
                <rect x="10" y="10" width="15" height="15" fill="#333" />
                <rect x="70" y="5" width="25" height="25" fill="none" stroke="#333" strokeWidth="3" />
                <rect x="75" y="10" width="15" height="15" fill="#333" />
                <rect x="5" y="70" width="25" height="25" fill="none" stroke="#333" strokeWidth="3" />
                <rect x="10" y="75" width="15" height="15" fill="#333" />
                {/* Data modules - deterministic pattern based on order number */}
                {Array.from({ length: 8 }).map((_, row) =>
                  Array.from({ length: 8 }).map((_, col) => {
                    const show = ((placedOrderNumber + row * 3 + col * 7) % 3) !== 0;
                    return show ? (
                      <rect
                        key={`${row}-${col}`}
                        x={38 + col * 7}
                        y={38 + row * 7}
                        width="5"
                        height="5"
                        fill="#333"
                      />
                    ) : null;
                  })
                )}
                {/* Additional data modules */}
                {Array.from({ length: 5 }).map((_, i) => (
                  <rect
                    key={`extra-${i}`}
                    x={38 + ((placedOrderNumber + i * 13) % 5) * 7}
                    y={8 + i * 12}
                    width="5"
                    height="5"
                    fill="#333"
                  />
                ))}
                {Array.from({ length: 5 }).map((_, i) => (
                  <rect
                    key={`extra2-${i}`}
                    x={8 + i * 12}
                    y={38 + ((placedOrderNumber + i * 11) % 5) * 7}
                    width="5"
                    height="5"
                    fill="#333"
                  />
                ))}
              </svg>
            </div>
            <p className="text-[10px] text-amber-500 text-center">Scan to track your order</p>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              onClick={() => {
                setOrderPlacedDialog(false);
                setCustomerSubTab('tracking');
                setTrackOrderNumber(String(placedOrderNumber));
                trackOrder();
              }}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Track Your Order
            </Button>
            <Button
              variant="outline"
              onClick={() => setOrderPlacedDialog(false)}
              className="w-full border-amber-200"
            >
              Continue Browsing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ FEEDBACK DIALOG ============ */}
      <Dialog open={feedbackOrderId !== null && !feedbackSubmitted} onOpenChange={(open) => { if (!open) setFeedbackOrderId(null); }}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mb-2">
              <Star className="w-7 h-7 text-amber-500" />
            </div>
            <DialogTitle className="text-center text-amber-900">Rate Your Order</DialogTitle>
            <DialogDescription className="text-center">How was your experience? Your feedback helps us improve!</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Star rating */}
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map(star => (
                <motion.button
                  key={star}
                  whileHover={{ scale: 1.3 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setFeedbackRating(star)}
                  className="focus:outline-none"
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      star <= feedbackRating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-200'
                    }`}
                  />
                </motion.button>
              ))}
            </div>
            {feedbackRating > 0 && (
              <p className="text-center text-sm text-amber-600 font-medium">
                {feedbackRating === 1 ? 'Poor' : feedbackRating === 2 ? 'Fair' : feedbackRating === 3 ? 'Good' : feedbackRating === 4 ? 'Very Good' : 'Excellent!'}
              </p>
            )}

            {/* Feedback tags */}
            <div className="flex flex-wrap gap-2 justify-center">
              {FEEDBACK_TAGS.map(tag => (
                <button
                  key={tag}
                  onClick={() => setFeedbackTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all min-h-[36px] ${
                    feedbackTags.includes(tag)
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                      : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Comment textarea */}
            <Textarea
              placeholder="Share more about your experience (optional)..."
              value={feedbackComment}
              onChange={e => setFeedbackComment(e.target.value)}
              className="border-amber-200 resize-none text-sm"
              rows={3}
            />

            <Button
              onClick={submitFeedback}
              disabled={feedbackRating === 0}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg disabled:opacity-50 h-12"
            >
              <Send className="w-4 h-4 mr-2" />
              Submit Feedback
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ============ FEEDBACK CONFIRMATION WITH CONFETTI ============ */}
      <Dialog open={feedbackSubmitted} onOpenChange={(open) => { if (!open) { setFeedbackSubmitted(false); setFeedbackOrderId(null); } }}>
        <DialogContent className="bg-white sm:max-w-sm">
          <div className="relative">
            {/* Confetti animation */}
            {showConfetti && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {Array.from({ length: 20 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2 h-2 rounded-full"
                    style={{
                      left: `${Math.random() * 100}%`,
                      backgroundColor: ['#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6'][i % 8],
                    }}
                    initial={{ y: -20, opacity: 1, scale: 1 }}
                    animate={{
                      y: 300,
                      opacity: 0,
                      scale: 0.5,
                      x: (Math.random() - 0.5) * 200,
                      rotate: Math.random() * 360,
                    }}
                    transition={{ duration: 1.5 + Math.random(), delay: Math.random() * 0.5 }}
                  />
                ))}
              </div>
            )}
            <div className="text-center py-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-xl shadow-green-200"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: 'spring', stiffness: 400 }}
                >
                  <Check className="w-10 h-10 text-white" strokeWidth={3} />
                </motion.div>
              </motion.div>
              <h3 className="text-xl font-bold text-amber-900">Thank you for your feedback!</h3>
              <p className="text-sm text-amber-600 mt-2">Your input helps us serve you better.</p>
              <Button
                onClick={() => { setFeedbackSubmitted(false); setFeedbackOrderId(null); }}
                className="mt-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white"
              >
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ============ QUICK VIEW DIALOG ============ */}
      <Dialog open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <DialogContent className="bg-white sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {quickViewItem && (
            <>
              {/* Full item image placeholder */}
              <div className="relative h-48 -mx-6 -mt-6 bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 flex items-center justify-center rounded-t-lg overflow-hidden">
                <span className="text-7xl">{getCategoryEmoji(quickViewItem.name + ' ' + quickViewItem.categoryName)}</span>
                <div className="absolute top-3 right-3">
                  <Badge className="bg-white/90 text-amber-700 text-xs shadow-md">
                    {quickViewItem.categoryName}
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-amber-900">{quickViewItem.name}</h3>
                  <p className="text-sm text-amber-600 mt-1">{quickViewItem.description || 'Delicious house special'}</p>
                </div>

                {/* Allergen details */}
                {parseAllergens(quickViewItem.allergens).length > 0 && (
                  <div>
                    <Label className="text-amber-800 text-xs font-semibold flex items-center gap-1 mb-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Allergen Information
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      {parseAllergens(quickViewItem.allergens).map(a => (
                        <span
                          key={a}
                          className={`px-2 py-1 rounded-lg text-xs font-medium ${ALLERGEN_COLORS[a] || 'bg-gray-100 text-gray-700'}`}
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dietary badges */}
                {detectDietary(quickViewItem.description).length > 0 && (
                  <div>
                    <Label className="text-amber-800 text-xs font-semibold mb-2 block">Dietary</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {detectDietary(quickViewItem.description).map(d => (
                        <span key={d} className={`px-2 py-1 rounded-full text-xs font-semibold ${DIETARY_BADGE_STYLES[d] || 'bg-gray-100 text-gray-700'}`}>
                          {d === 'Vegetarian' && '🌿 '}
                          {d === 'Vegan' && '🌱 '}
                          {d === 'Gluten-Free' && '🌾 '}
                          {d === 'Spicy' && '🌶️ '}
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nutritional info */}
                <div>
                  <Label className="text-amber-800 text-xs font-semibold mb-2 block">Nutritional Info (approx.)</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {(() => {
                      const n = getMockNutrition(quickViewItem.name);
                      return [
                        { label: 'Calories', value: n.calories, unit: 'cal', color: 'text-orange-600' },
                        { label: 'Protein', value: n.protein, unit: 'g', color: 'text-green-600' },
                        { label: 'Carbs', value: n.carbs, unit: 'g', color: 'text-amber-600' },
                        { label: 'Fat', value: n.fat, unit: 'g', color: 'text-rose-600' },
                      ].map(item => (
                        <div key={item.label} className="text-center p-2 rounded-lg bg-amber-50 border border-amber-100">
                          <p className={`text-lg font-bold ${item.color}`}>{item.value}</p>
                          <p className="text-[9px] text-amber-500">{item.unit}</p>
                          <p className="text-[9px] text-amber-600 font-medium">{item.label}</p>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                {/* Modifier selection */}
                {quickViewItem.modifiers && quickViewItem.modifiers.length > 0 && (
                  <div>
                    <Label className="text-amber-800 text-xs font-semibold mb-2 block">Add-ons & Modifiers</Label>
                    <div className="space-y-2">
                      {quickViewItem.modifiers.map(mod => (
                        <div key={mod.id} className="flex items-center justify-between p-2 rounded-lg bg-amber-50/50 border border-amber-100">
                          <div className="flex items-center gap-2">
                            <Tag className="w-3.5 h-3.5 text-amber-400" />
                            <span className="text-sm text-amber-800">{mod.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-orange-600">+{formatPrice(mod.price)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Similar items suggestions */}
                <div>
                  <Label className="text-amber-800 text-xs font-semibold mb-2 block">You Might Also Like</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {allMenuItems
                      .filter(i => i.categoryId === quickViewItem.categoryId && i.id !== quickViewItem.id && i.isAvailable)
                      .slice(0, 3)
                      .map(item => (
                        <button
                          key={item.id}
                          onClick={() => openQuickView(item)}
                          className="text-center p-2 rounded-xl bg-amber-50/50 border border-amber-100 hover:bg-amber-100 transition-all hover:shadow-md"
                        >
                          <span className="text-2xl block mb-1">{getCategoryEmoji(item.name)}</span>
                          <p className="text-[10px] font-medium text-amber-800 line-clamp-1">{item.name}</p>
                          <p className="text-[10px] text-orange-600 font-bold">{formatPrice(item.price)}</p>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Add to cart */}
                <div className="flex items-center justify-between pt-2 border-t border-amber-100">
                  <span className="text-2xl font-bold text-orange-600">{formatPrice(quickViewItem.price)}</span>
                  <motion.div whileTap={{ scale: 0.95 }}>
                    <Button
                      onClick={() => { handleAddToCart(quickViewItem); setQuickViewOpen(false); }}
                      className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg hover:shadow-xl h-12 px-6"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add to Cart
                    </Button>
                  </motion.div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ DIGITAL MENU SUB-COMPONENT ============
function DigitalMenu({
  categories,
  combos,
  filteredItems,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  allergenFilter,
  setAllergenFilter,
  allAllergens,
  showAllergenFilter,
  setShowAllergenFilter,
  addToCart,
  cartItems,
  dailySpecials,
  addingToCartId,
  specialsScrollRef,
  onQuickView,
}: {
  categories: any[];
  combos: any[];
  filteredItems: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (id: string) => void;
  allergenFilter: string[];
  setAllergenFilter: (f: string[]) => void;
  allAllergens: string[];
  showAllergenFilter: boolean;
  setShowAllergenFilter: (s: boolean) => void;
  addToCart: (item: MenuItem) => void;
  cartItems: LocalCartItem[];
  dailySpecials: (MenuItem & { categoryName: string; badge: string })[];
  addingToCartId: string | null;
  specialsScrollRef: React.RefObject<HTMLDivElement | null>;
  onQuickView: (item: MenuItem & { categoryName: string }) => void;
}) {
  const scrollSpecials = (direction: 'left' | 'right') => {
    if (specialsScrollRef.current) {
      const scrollAmount = 320;
      specialsScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  // Skeleton loading when categories haven't loaded yet
  if (categories.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-2xl bg-gradient-to-r from-amber-200 via-orange-200 to-rose-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-amber-100 overflow-hidden">
              <div className="h-36 bg-amber-100 animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-amber-100 rounded animate-pulse w-3/4" />
                <div className="h-3 bg-amber-50 rounded animate-pulse w-full" />
                <div className="h-3 bg-amber-50 rounded animate-pulse w-1/2" />
                <div className="flex justify-between items-center pt-2">
                  <div className="h-5 bg-amber-100 rounded animate-pulse w-16" />
                  <div className="h-8 bg-amber-100 rounded animate-pulse w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero banner with parallax-like effect */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-2 left-10 text-6xl animate-bounce" style={{ animationDuration: '3s' }}>🍽️</div>
          <div className="absolute bottom-2 right-10 text-5xl animate-bounce" style={{ animationDuration: '4s' }}>🍷</div>
          <div className="absolute top-4 right-1/3 text-4xl animate-bounce" style={{ animationDuration: '5s' }}>🥂</div>
        </div>
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/5" />
        <div className="relative z-10">
          <motion.h2
            className="text-2xl md:text-3xl font-bold mb-1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            Our Menu
          </motion.h2>
          <motion.p
            className="text-amber-100 text-sm md:text-base max-w-md"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            Crafted with passion, served with love. Explore our carefully curated selection.
          </motion.p>
        </div>
      </div>

      {/* Today's Specials Carousel */}
      {dailySpecials.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-amber-900">Today&apos;s Specials</h3>
                <p className="text-[10px] text-amber-500">Handpicked by our chef just for today</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 border-amber-200 hover:bg-amber-50 rounded-full"
                onClick={() => scrollSpecials('left')}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 border-amber-200 hover:bg-amber-50 rounded-full"
                onClick={() => scrollSpecials('right')}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div
            ref={specialsScrollRef}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {dailySpecials.map((special, i) => {
              const gradients = [
                'from-amber-500 via-orange-400 to-rose-400',
                'from-emerald-500 via-teal-400 to-cyan-400',
                'from-violet-500 via-purple-400 to-fuchsia-400',
                'from-rose-500 via-pink-400 to-red-400',
              ];
              return (
                <motion.div
                  key={special.id}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  className="flex-shrink-0 w-[280px] snap-start"
                >
                  <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${gradients[i % gradients.length]} p-5 text-white shadow-xl h-[200px] flex flex-col justify-between`}>
                    <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-white/10 -translate-y-6 translate-x-6" />
                    <div className="absolute bottom-0 left-0 w-16 h-16 rounded-full bg-white/5 translate-y-4 -translate-x-4" />
                    <div className="flex items-start justify-between relative z-10">
                      <Badge className="bg-white/20 text-white border-white/30 text-[10px] backdrop-blur-sm">
                        {special.badge === "Chef's Pick" && '👨‍🍳 '}
                        {special.badge === 'Popular' && '🔥 '}
                        {special.badge === 'New' && '✨ '}
                        {special.badge === 'Seasonal' && '🍂 '}
                        {special.badge}
                      </Badge>
                      <span className="text-4xl">{getCategoryEmoji(special.name + ' ' + special.categoryName)}</span>
                    </div>
                    <div className="relative z-10">
                      <h4 className="font-bold text-lg leading-tight">{special.name}</h4>
                      {special.description && (
                        <p className="text-white/80 text-xs mt-1 line-clamp-1">{special.description}</p>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xl font-bold">{formatPrice(special.price)}</span>
                        <Button
                          size="sm"
                          className="bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm border border-white/30 h-8"
                          onClick={() => addToCart(special)}
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
          <Input
            placeholder="Search dishes..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 border-amber-200 focus:border-amber-400 bg-white/80"
          />
        </div>
        <Button
          variant="outline"
          className={`border-amber-200 ${showAllergenFilter ? 'bg-amber-50' : ''}`}
          onClick={() => setShowAllergenFilter(!showAllergenFilter)}
        >
          <Filter className="w-4 h-4 mr-1.5" />
          Allergens
          {allergenFilter.length > 0 && (
            <Badge className="ml-1.5 bg-orange-500 text-white h-5 w-5 p-0 flex items-center justify-center text-[10px]">
              {allergenFilter.length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Allergen filter panel */}
      <AnimatePresence>
        {showAllergenFilter && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-amber-200 bg-white/80">
              <CardContent className="p-4">
                <p className="text-xs text-amber-600 mb-2 font-medium">
                  Hide items containing:
                </p>
                <div className="flex flex-wrap gap-2">
                  {allAllergens.map(a => (
                    <button
                      key={a}
                      onClick={() =>
                        setAllergenFilter(
                          allergenFilter.includes(a)
                            ? allergenFilter.filter(f => f !== a)
                            : [...allergenFilter, a]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        allergenFilter.includes(a)
                          ? 'bg-rose-500 text-white shadow-md'
                          : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                  {allergenFilter.length > 0 && (
                    <button
                      onClick={() => setAllergenFilter([])}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category chips */}
      <ScrollArea className="w-full whitespace-nowrap -mx-4 px-4">
        <div className="flex gap-2 pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-200'
                : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
            }`}
          >
            🍽️ All
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-200'
                  : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
              }`}
            >
              {cat.icon || getCategoryEmoji(cat.name)} {cat.name}
              <span className="text-xs opacity-70">({cat.items?.length || 0})</span>
            </button>
          ))}
        </div>
      </ScrollArea>

      {/* Combo meals section */}
      {combos && combos.length > 0 && selectedCategory === 'all' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <PartyPopper className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-bold text-amber-900">Combo Deals</h3>
            <Badge className="bg-rose-100 text-rose-700 border-rose-200 text-[10px]">
              Save More
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {combos.filter(c => c.isAvailable).map(combo => (
              <Card
                key={combo.id}
                className="overflow-hidden border-amber-200 hover:shadow-lg hover:shadow-amber-100 transition-all group"
              >
                <div className="h-32 bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 flex items-center justify-center relative">
                  <span className="text-5xl group-hover:scale-110 transition-transform">🎉</span>
                  <div className="absolute top-2 right-2">
                    <Badge className="bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[10px] shadow-md">
                      COMBO
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h4 className="font-bold text-amber-900">{combo.name}</h4>
                  {combo.description && (
                    <p className="text-xs text-amber-600 mt-1 line-clamp-2">{combo.description}</p>
                  )}
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-lg font-bold text-orange-600">
                      {formatPrice(combo.price)}
                    </span>
                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:shadow-lg"
                      onClick={() => {
                        // Add combo as a virtual item to cart
                        addToCart({
                          id: `combo-${combo.id}`,
                          name: combo.name,
                          description: combo.description,
                          price: combo.price,
                          image: null,
                          isAvailable: true,
                          preparationTime: 15,
                          allergens: null,
                          sortOrder: 0,
                          categoryId: 'combo',
                          modifiers: [],
                        } as MenuItem);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Menu items grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-amber-900">
            {selectedCategory === 'all'
              ? 'All Dishes'
              : categories.find(c => c.id === selectedCategory)?.name || 'Dishes'}
          </h3>
          <span className="text-xs text-amber-500">{filteredItems.length} items</span>
        </div>

        {filteredItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="border-amber-200 bg-white/50">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-amber-300" />
                </div>
                <p className="text-amber-700 font-semibold text-lg">No items found</p>
                <p className="text-sm text-amber-500 mt-1">Try adjusting your search or filters</p>
                <Button
                  variant="outline"
                  className="mt-4 border-amber-200 text-amber-700 hover:bg-amber-50"
                  onClick={() => { setSearchQuery(''); setAllergenFilter([]); }}
                >
                  Clear Filters
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item, itemIndex) => {
              const allergens = parseAllergens(item.allergens);
              const inCart = cartItems.find(c => c.menuItem.id === item.id);
              const dietary = detectDietary(item.description);
              const isPopular = (item.name.charCodeAt(0) + item.name.length) % 3 === 0;
              const isAdding = addingToCartId === item.id;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: itemIndex * 0.03 }}
                >
                  <Card className={`overflow-hidden border-amber-200 hover:shadow-lg hover:shadow-amber-100 transition-all group h-full flex flex-col relative ${isAdding ? 'ring-2 ring-amber-400 ring-offset-2' : ''}`}>
                    {/* Image placeholder with colored emoji circle */}
                    <div className="h-36 bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 flex items-center justify-center relative">
                      <div className="w-16 h-16 rounded-full bg-white/80 shadow-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <span className="text-3xl">
                          {getCategoryEmoji(item.name + ' ' + item.categoryName)}
                        </span>
                      </div>
                      {item.preparationTime > 0 && (
                        <div className="absolute top-2 left-2">
                          <Badge className="bg-white/90 text-amber-700 text-[10px] shadow-sm">
                            <Timer className="w-3 h-3 mr-0.5" />
                            {item.preparationTime} min
                          </Badge>
                        </div>
                      )}
                      {isPopular && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white text-[10px] shadow-md">
                            <Flame className="w-3 h-3 mr-0.5" />
                            Popular
                          </Badge>
                        </div>
                      )}
                      {!isPopular && inCart && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-orange-500 text-white text-[10px] shadow-md">
                            {inCart.quantity} in cart
                          </Badge>
                        </div>
                      )}
                      {/* Add-to-cart pulse overlay */}
                      <AnimatePresence>
                        {isAdding && (
                          <motion.div
                            initial={{ scale: 0, opacity: 0.8 }}
                            animate={{ scale: 2, opacity: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.5 }}
                            className="absolute inset-0 bg-amber-400/30 rounded-none"
                          />
                        )}
                      </AnimatePresence>
                    </div>

                    <CardContent className="p-4 flex-1 flex flex-col">
                      <div className="flex-1">
                        <h4 className="font-bold text-amber-900 mb-1">{item.name}</h4>
                        {item.description && (
                          <p className="text-xs text-amber-600 line-clamp-2 mb-2">
                            {item.description}
                          </p>
                        )}
                        {/* Dietary badges */}
                        {dietary.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {dietary.map(d => (
                              <span
                                key={d}
                                className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${DIETARY_BADGE_STYLES[d] || 'bg-gray-100 text-gray-700'}`}
                              >
                                {d === 'Vegetarian' && '🌿 '}
                                {d === 'Vegan' && '🌱 '}
                                {d === 'Gluten-Free' && '🌾 '}
                                {d === 'Spicy' && '🌶️ '}
                                {d}
                              </span>
                            ))}
                          </div>
                        )}
                        {allergens.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {allergens.map(a => (
                              <span
                                key={a}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${
                                  ALLERGEN_COLORS[a] || 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-2">
                        <span className="text-lg font-bold text-orange-600">
                          {formatPrice(item.price)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-amber-200 text-amber-700 hover:bg-amber-50 min-w-[36px] min-h-[36px] p-0"
                              onClick={() => onQuickView(item)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </motion.div>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              size="sm"
                              className={`bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:shadow-lg transition-all min-h-[36px] ${isAdding ? 'scale-110' : ''}`}
                              onClick={() => addToCart(item)}
                            >
                              <Plus className="w-3.5 h-3.5 mr-1" />
                              {isAdding ? 'Added!' : 'Add'}
                            </Button>
                          </motion.div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ============ QR ORDERING SUB-COMPONENT ============
function QROrdering({
  tableNumber,
  setTableNumber,
  orderStatus,
  setOrderStatus,
  categories,
  combos,
  filteredItems,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  addToCart,
  cartItems,
  cartTotal,
  placeOrder,
  updateCartQty,
  removeFromCart,
}: {
  tableNumber: string;
  setTableNumber: (v: string) => void;
  orderStatus: string | null;
  setOrderStatus: (s: string | null) => void;
  categories: any[];
  combos: any[];
  filteredItems: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (id: string) => void;
  addToCart: (item: MenuItem) => void;
  cartItems: LocalCartItem[];
  cartTotal: { subtotal: number; tax: number; deliveryFee: number; total: number };
  placeOrder: () => void;
  updateCartQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
}) {
  const qrSteps = [
    { key: 'received', label: 'Received', icon: Check, emoji: '📥' },
    { key: 'preparing', label: 'Preparing', icon: Utensils, emoji: '👨‍🍳' },
    { key: 'ready', label: 'Ready', icon: Bell, emoji: '🔔' },
    { key: 'served', label: 'Served', icon: PartyPopper, emoji: '🎉' },
  ];

  // A simple Bell icon component since we need it for QR steps
  function Bell(props: any) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={props.size || 24}
        height={props.size || 24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={props.className}
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    );
  }

  const currentStepIndex = orderStatus
    ? qrSteps.findIndex(s => s.key === orderStatus)
    : -1;

  return (
    <div className="space-y-6">
      {/* QR Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 left-8 text-6xl">📱</div>
          <div className="absolute bottom-2 right-12 text-5xl">🍲</div>
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
          <div className="flex-1">
            <h2 className="text-2xl md:text-3xl font-bold mb-1">Scan & Order</h2>
            <p className="text-purple-100 text-sm md:text-base">
              No need to flag down a server. Scan the QR code at your table, browse the menu, and order right from your phone.
            </p>
          </div>
          {/* Realistic QR Code SVG pattern */}
          <div className="w-36 h-36 bg-white rounded-2xl flex flex-col items-center justify-center p-2 shadow-2xl relative">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Position detection patterns (corners) */}
              <rect x="2" y="2" width="22" height="22" fill="#581c87" rx="2"/>
              <rect x="5" y="5" width="16" height="16" fill="white" rx="1"/>
              <rect x="8" y="8" width="10" height="10" fill="#581c87" rx="1"/>
              
              <rect x="76" y="2" width="22" height="22" fill="#581c87" rx="2"/>
              <rect x="79" y="5" width="16" height="16" fill="white" rx="1"/>
              <rect x="82" y="8" width="10" height="10" fill="#581c87" rx="1"/>
              
              <rect x="2" y="76" width="22" height="22" fill="#581c87" rx="2"/>
              <rect x="5" y="79" width="16" height="16" fill="white" rx="1"/>
              <rect x="8" y="82" width="10" height="10" fill="#581c87" rx="1"/>
              
              {/* Data modules - row by row */}
              {[
                [28,2,4,4],[34,2,4,4],[40,2,4,4],[46,2,4,4],[52,2,4,4],[58,2,4,4],[64,2,4,4],[70,2,4,4],
                [28,8,4,4],[40,8,4,4],[52,8,4,4],[64,8,4,4],
                [28,14,4,4],[34,14,4,4],[46,14,4,4],[52,14,4,4],[58,14,4,4],[70,14,4,4],
                [28,20,4,4],[40,20,4,4],[46,20,4,4],[58,20,4,4],[64,20,4,4],[70,20,4,4],
                [2,28,4,4],[8,28,4,4],[14,28,4,4],[28,28,4,4],[34,28,4,4],[46,28,4,4],[52,28,4,4],[64,28,4,4],[76,28,4,4],[88,28,4,4],
                [2,34,4,4],[14,34,4,4],[28,34,4,4],[40,34,4,4],[52,34,4,4],[58,34,4,4],[70,34,4,4],[82,34,4,4],[88,34,4,4],
                [2,40,4,4],[8,40,4,4],[14,40,4,4],[28,40,4,4],[34,40,4,4],[46,40,4,4],[58,40,4,4],[64,40,4,4],[76,40,4,4],[82,40,4,4],[94,40,4,4],
                [2,46,4,4],[8,46,4,4],[28,46,4,4],[40,46,4,4],[52,46,4,4],[64,46,4,4],[76,46,4,4],[88,46,4,4],
                [2,52,4,4],[14,52,4,4],[34,52,4,4],[46,52,4,4],[58,52,4,4],[70,52,4,4],[82,52,4,4],[94,52,4,4],
                [2,58,4,4],[8,58,4,4],[14,58,4,4],[28,58,4,4],[40,58,4,4],[52,58,4,4],[64,58,4,4],[76,58,4,4],[88,58,4,4],
                [2,64,4,4],[14,64,4,4],[28,64,4,4],[34,64,4,4],[46,64,4,4],[58,64,4,4],[70,64,4,4],[82,64,4,4],[94,64,4,4],
                [28,70,4,4],[40,70,4,4],[52,70,4,4],[64,70,4,4],[76,70,4,4],[88,70,4,4],
                [28,76,4,4],[34,76,4,4],[46,76,4,4],[58,76,4,4],[70,76,4,4],[82,76,4,4],[94,76,4,4],
                [28,82,4,4],[40,82,4,4],[52,82,4,4],[64,82,4,4],[76,82,4,4],[88,82,4,4],
                [28,88,4,4],[34,88,4,4],[46,88,4,4],[58,88,4,4],[70,88,4,4],[82,88,4,4],[94,88,4,4],
                [28,94,4,4],[40,94,4,4],[52,94,4,4],[64,94,4,4],[76,94,4,4],[88,94,4,4],
              ].map((rect, i) => (
                <rect key={i} x={rect[0]} y={rect[1]} width={rect[2]} height={rect[3]} fill="#581c87" rx="0.5"/>
              ))}
            </svg>
            <p className="text-[7px] text-purple-900 font-bold mt-0.5">Scan QR at Table</p>
          </div>
        </div>
      </div>

      {/* How it works */}
      <Card className="border-amber-200 bg-white/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-amber-900 text-base">How It Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { step: 1, icon: QrCode, label: 'Scan QR', desc: 'At your table' },
              { step: 2, icon: UtensilsCrossed, label: 'Browse Menu', desc: 'Pick your favorites' },
              { step: 3, icon: CreditCard, label: 'Order & Pay', desc: 'Quick checkout' },
              { step: 4, icon: PartyPopper, label: 'Enjoy!', desc: 'Delivered to you' },
            ].map(s => (
              <div key={s.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mx-auto mb-2">
                  <s.icon className="w-5 h-5 text-amber-600" />
                </div>
                <p className="text-sm font-semibold text-amber-900">{s.label}</p>
                <p className="text-[10px] text-amber-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Table number selector */}
      <Card className="border-amber-200 bg-white/80">
        <CardContent className="p-4">
          <Label className="text-amber-800 font-medium mb-2 block">Your Table Number</Label>
          <div className="flex gap-2 items-center">
            <Input
              placeholder="Enter table # (e.g., 5)"
              value={tableNumber}
              onChange={e => setTableNumber(e.target.value)}
              className="border-amber-200 max-w-[200px] h-11"
            />
            {tableNumber && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-200"
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span className="font-bold">Table {tableNumber}</span>
              </motion.div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mini menu for ordering */}
      {tableNumber && (
        <Card className="border-amber-200 bg-white/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-amber-900 text-base flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4" />
              Order for Table {tableNumber}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Category chips */}
            <ScrollArea className="w-full whitespace-nowrap mb-4">
              <div className="flex gap-2 pb-1">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                    selectedCategory === 'all'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  All
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                      selectedCategory === cat.id
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {cat.icon || getCategoryEmoji(cat.name)} {cat.name}
                  </button>
                ))}
              </div>
            </ScrollArea>

            {/* Items list */}
            <ScrollArea className="max-h-64">
              <div className="space-y-2">
                {filteredItems.slice(0, 10).map(item => {
                  const inCart = cartItems.find(c => c.menuItem.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-amber-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="text-xl">{getCategoryEmoji(item.name)}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-amber-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-orange-600 font-semibold">
                            {formatPrice(item.price)}
                          </p>
                        </div>
                      </div>
                      {inCart ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 border-amber-200"
                            onClick={() => updateCartQty(item.id, -1)}
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="text-sm font-bold text-amber-800 w-5 text-center">
                            {inCart.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 border-amber-200"
                            onClick={() => updateCartQty(item.id, 1)}
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-amber-200 text-amber-700 hover:bg-amber-50 h-7"
                          onClick={() => addToCart(item)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            {/* Cart summary */}
            {cartItems.length > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-amber-800">
                    {cartItems.reduce((s, c) => s + c.quantity, 0)} items
                  </span>
                  <span className="text-sm font-bold text-orange-600">
                    {formatPrice(cartTotal.total)}
                  </span>
                </div>
                <Button
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md"
                  onClick={placeOrder}
                >
                  Place Order for Table {tableNumber}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Order tracking simulation */}
      <Card className="border-amber-200 bg-white/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-amber-900 text-base flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Order Status Tracker
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orderStatus ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                {qrSteps.map((step, i) => (
                  <div key={step.key} className="flex flex-col items-center flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
                        i <= currentStepIndex
                          ? 'bg-gradient-to-br from-green-400 to-emerald-500 shadow-lg shadow-green-200'
                          : 'bg-amber-100'
                      }`}
                    >
                      {i <= currentStepIndex ? (
                        <Check className="w-5 h-5 text-white" />
                      ) : (
                        <span className="text-sm">{step.emoji}</span>
                      )}
                    </div>
                    <p
                      className={`text-[10px] mt-1 font-medium ${
                        i <= currentStepIndex ? 'text-green-600' : 'text-amber-400'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                ))}
              </div>
              <Progress value={((currentStepIndex + 1) / qrSteps.length) * 100} className="h-2" />
              <Button
                variant="outline"
                className="w-full border-amber-200"
                onClick={() => {
                  const next = qrSteps[currentStepIndex + 1];
                  if (next) setOrderStatus(next.key);
                  else setOrderStatus(null);
                }}
              >
                {currentStepIndex < qrSteps.length - 1
                  ? 'Simulate Next Step →'
                  : 'Reset Simulation'}
              </Button>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-amber-500 mb-3">No active order to track</p>
              <Button
                variant="outline"
                className="border-amber-200 text-amber-700"
                onClick={() => setOrderStatus('received')}
              >
                Simulate Order Flow
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ ONLINE ORDERING SUB-COMPONENT ============
function OnlineOrdering({
  orderMode,
  setOrderMode,
  deliveryAddress,
  setDeliveryAddress,
  categories,
  combos,
  filteredItems,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  addToCart,
  cartItems,
  cartTotal,
  placeOrder,
  updateCartQty,
  removeFromCart,
}: {
  orderMode: 'pickup' | 'delivery';
  setOrderMode: (m: 'pickup' | 'delivery') => void;
  deliveryAddress: string;
  setDeliveryAddress: (a: string) => void;
  categories: any[];
  combos: any[];
  filteredItems: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (id: string) => void;
  addToCart: (item: MenuItem) => void;
  cartItems: LocalCartItem[];
  cartTotal: { subtotal: number; tax: number; deliveryFee: number; total: number };
  placeOrder: () => void;
  updateCartQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
}) {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 left-8 text-6xl">🛵</div>
          <div className="absolute bottom-2 right-12 text-5xl">📦</div>
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-1">Order Online</h2>
          <p className="text-emerald-100 text-sm md:text-base">
            Pickup or delivery — your favorite meals, wherever you are.
          </p>
        </div>
      </div>

      {/* Pickup / Delivery toggle */}
      <Card className="border-amber-200 bg-white/80">
        <CardContent className="p-4">
          <div className="flex gap-3">
            <button
              onClick={() => setOrderMode('pickup')}
              className={`flex-1 flex items-center gap-3 p-4 rounded-xl border-2 transition-all min-h-[72px] ${
                orderMode === 'pickup'
                  ? 'border-amber-500 bg-amber-50 shadow-md'
                  : 'border-amber-100 bg-white hover:border-amber-200'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  orderMode === 'pickup'
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500'
                    : 'bg-amber-100'
                }`}
              >
                <Store
                  className={`w-5 h-5 ${
                    orderMode === 'pickup' ? 'text-white' : 'text-amber-600'
                  }`}
                />
              </div>
              <div className="text-left">
                <p className="font-semibold text-amber-900 text-sm">Pickup</p>
                <p className="text-[10px] text-amber-500">
                  ~{PICKUP_EST_MIN} min • No fee
                </p>
              </div>
              {orderMode === 'pickup' && (
                <Check className="w-5 h-5 text-amber-500 ml-auto" />
              )}
            </button>
            <button
              onClick={() => setOrderMode('delivery')}
              className={`flex-1 flex items-center gap-3 p-4 rounded-xl border-2 transition-all min-h-[72px] ${
                orderMode === 'delivery'
                  ? 'border-amber-500 bg-amber-50 shadow-md'
                  : 'border-amber-100 bg-white hover:border-amber-200'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  orderMode === 'delivery'
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500'
                    : 'bg-amber-100'
                }`}
              >
                <Bike
                  className={`w-5 h-5 ${
                    orderMode === 'delivery' ? 'text-white' : 'text-amber-600'
                  }`}
                />
              </div>
              <div className="text-left">
                <p className="font-semibold text-amber-900 text-sm">Delivery</p>
                <p className="text-[10px] text-amber-500">
                  ~{DELIVERY_EST_MIN} min • {formatPrice(DELIVERY_FEE)} fee
                </p>
              </div>
              {orderMode === 'delivery' && (
                <Check className="w-5 h-5 text-amber-500 ml-auto" />
              )}
            </button>
          </div>

          {orderMode === 'delivery' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="overflow-hidden mt-4"
            >
              <Label className="text-amber-800 font-medium mb-1.5 block">
                <MapPin className="w-3.5 h-3.5 inline mr-1" />
                Delivery Address
              </Label>
              <Input
                placeholder="123 Main St, City, State"
                value={deliveryAddress}
                onChange={e => setDeliveryAddress(e.target.value)}
                className="border-amber-200"
              />
              {/* Map placeholder */}
              <div className="mt-2 h-28 rounded-xl bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 border border-green-200 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 opacity-15">
                  <div className="grid grid-cols-10 grid-rows-5 h-full w-full gap-0.5 p-1">
                    {Array.from({ length: 50 }).map((_, i) => (
                      <div key={i} className="rounded-sm bg-green-300" />
                    ))}
                  </div>
                </div>
                <div className="relative z-10 text-center">
                  <MapPin className="w-5 h-5 text-red-500 mx-auto mb-1" />
                  <p className="text-[10px] text-green-700 font-medium">
                    {deliveryAddress || 'Enter address to see delivery zone'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-2 text-xs text-amber-600">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Est. ~{DELIVERY_EST_MIN} min
                </span>
                <span className="font-semibold">Fee: {formatPrice(DELIVERY_FEE)}</span>
              </div>
            </motion.div>
          )}

          {orderMode === 'pickup' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="overflow-hidden mt-4"
            >
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3">
                <Store className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-sm font-medium text-amber-900">
                    Pickup at La Maison
                  </p>
                  <p className="text-xs text-amber-500">
                    456 Gourmet Ave • Estimated ~{PICKUP_EST_MIN} min
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Menu with compact layout */}
      <Card className="border-amber-200 bg-white/80">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <CardTitle className="text-amber-900 text-base flex-1">
              {orderMode === 'delivery' ? '🛵 Delivery Menu' : '🏪 Pickup Menu'}
            </CardTitle>
            <div className="relative w-48">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-amber-400" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 border-amber-200 h-8 text-xs"
              />
            </div>
          </div>
          {/* Category chips */}
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-1.5 pb-1">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {cat.icon || getCategoryEmoji(cat.name)} {cat.name}
                </button>
              ))}
            </div>
          </ScrollArea>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-96">
            <div className="space-y-2">
              {filteredItems.map(item => {
                const inCart = cartItems.find(c => c.menuItem.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-amber-50 transition-colors border border-transparent hover:border-amber-100"
                  >
                    <span className="text-2xl">{getCategoryEmoji(item.name)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-amber-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-amber-500 truncate">
                        {item.description || 'Delicious house special'}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-orange-600 whitespace-nowrap">
                      {formatPrice(item.price)}
                    </span>
                    {inCart ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 border-amber-200"
                          onClick={() => updateCartQty(item.id, -1)}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="text-sm font-bold text-amber-800 w-4 text-center">
                          {inCart.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 border-amber-200"
                          onClick={() => updateCartQty(item.id, 1)}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        className="bg-gradient-to-r from-amber-500 to-orange-500 text-white h-7"
                        onClick={() => addToCart(item)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          {/* Cart summary */}
          {cartItems.length > 0 && (
            <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
              <h4 className="font-semibold text-amber-900 text-sm mb-2 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4" />
                Your Order ({cartItems.reduce((s, c) => s + c.quantity, 0)})
              </h4>
              <div className="space-y-1 mb-3">
                {cartItems.map(c => (
                  <div key={c.menuItem.id} className="flex justify-between text-xs text-amber-700">
                    <span>
                      {c.quantity}x {c.menuItem.name}
                    </span>
                    <span>{formatPrice(c.menuItem.price * c.quantity)}</span>
                  </div>
                ))}
              </div>
              <Separator className="bg-amber-200 mb-2" />
              <div className="flex justify-between text-xs text-amber-600 mb-1">
                <span>Subtotal</span>
                <span>{formatPrice(cartTotal.subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-amber-600 mb-1">
                <span>Tax</span>
                <span>{formatPrice(cartTotal.tax)}</span>
              </div>
              {cartTotal.deliveryFee > 0 && (
                <div className="flex justify-between text-xs text-amber-600 mb-1">
                  <span>Delivery Fee</span>
                  <span>{formatPrice(cartTotal.deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-amber-900 mt-1">
                <span>Total</span>
                <span>{formatPrice(cartTotal.total)}</span>
              </div>
              <Button
                className="w-full mt-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg"
                onClick={placeOrder}
                disabled={orderMode === 'delivery' && !deliveryAddress.trim()}
              >
                {orderMode === 'delivery' ? '🛵 Place Delivery Order' : '🏪 Place Pickup Order'} —{' '}
                {formatPrice(cartTotal.total)}
              </Button>
              {orderMode === 'delivery' && !deliveryAddress.trim() && (
                <p className="text-[10px] text-rose-500 mt-1 text-center">
                  Please enter a delivery address
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ TABLE RESERVATIONS SUB-COMPONENT ============
function TableReservations({
  resDate,
  setResDate,
  resTime,
  setResTime,
  resName,
  setResName,
  resPhone,
  setResPhone,
  resEmail,
  setResEmail,
  resPartySize,
  setResPartySize,
  resNotes,
  setResNotes,
  resPreference,
  setResPreference,
  resOccasion,
  setResOccasion,
  submitReservation,
  resConfirmation,
  setResConfirmation,
  resLookupPhone,
  setResLookupPhone,
  resLookupResults,
  lookupReservations,
}: {
  resDate: Date | undefined;
  setResDate: (d: Date | undefined) => void;
  resTime: string;
  setResTime: (t: string) => void;
  resName: string;
  setResName: (n: string) => void;
  resPhone: string;
  setResPhone: (p: string) => void;
  resEmail: string;
  setResEmail: (e: string) => void;
  resPartySize: string;
  setResPartySize: (s: string) => void;
  resNotes: string;
  setResNotes: (n: string) => void;
  resPreference: string;
  setResPreference: (p: string) => void;
  resOccasion: string;
  setResOccasion: (o: string) => void;
  submitReservation: () => void;
  resConfirmation: any | null;
  setResConfirmation: (c: any | null) => void;
  resLookupPhone: string;
  setResLookupPhone: (p: string) => void;
  resLookupResults: any[];
  lookupReservations: () => void;
}) {
  const [resTab, setResTab] = useState<'book' | 'lookup'>('book');

  // Generate time slots
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let h = 11; h <= 21; h++) {
      for (let m = 0; m < 60; m += 30) {
        const hr = h > 12 ? h - 12 : h;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const timeStr = `${hr}:${m.toString().padStart(2, '0')} ${ampm}`;
        const value = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        slots.push({ label: timeStr, value });
      }
    }
    return slots;
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 via-pink-500 to-fuchsia-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-2 left-8 text-6xl">🪑</div>
          <div className="absolute bottom-2 right-8 text-5xl">🕯️</div>
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-1">Reserve a Table</h2>
          <p className="text-rose-100 text-sm md:text-base">
            Secure your perfect dining experience. Book ahead for special occasions or casual nights out.
          </p>
        </div>
      </div>

      {/* Confirmation dialog */}
      <Dialog open={!!resConfirmation} onOpenChange={() => setResConfirmation(null)}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto relative">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-xl shadow-green-200"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: 'spring', stiffness: 300 }}
                >
                  <Check className="w-10 h-10 text-white" strokeWidth={3} />
                </motion.div>
              </motion.div>
            </div>
            <DialogTitle className="text-center text-amber-900 text-xl font-bold mt-4">
              Reservation Confirmed!
            </DialogTitle>
            <DialogDescription className="text-center">
              Your table has been reserved. We look forward to seeing you!
            </DialogDescription>
          </DialogHeader>
          {resConfirmation && (
            <>
              {/* Booking Reference */}
              <div className="text-center py-3 px-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                <p className="text-[10px] text-amber-500 uppercase tracking-wider font-semibold">Booking Reference</p>
                <p className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent font-mono">
                  LM-{String(resConfirmation.id || '0000').slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(6, 'X')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Name</span>
                  <span className="font-medium text-amber-900">{resConfirmation.customerName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Party Size</span>
                  <span className="font-medium text-amber-900">{resConfirmation.partySize} guests</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Date & Time</span>
                  <span className="font-medium text-amber-900">
                    {new Date(resConfirmation.dateTime).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {resConfirmation.notes && (
                  <div className="flex justify-between text-sm">
                    <span className="text-amber-600">Notes</span>
                    <span className="font-medium text-amber-900 text-right max-w-[200px] truncate">{resConfirmation.notes}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Status</span>
                  <Badge className="bg-green-100 text-green-700">
                    {resConfirmation.status || 'Confirmed'}
                  </Badge>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Tab switcher */}
      <div className="flex gap-2">
        <Button
          variant={resTab === 'book' ? 'default' : 'outline'}
          className={`flex-1 ${resTab === 'book' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'border-amber-200 text-amber-700'}`}
          onClick={() => setResTab('book')}
        >
          <Calendar className="w-4 h-4 mr-1.5" />
          Book a Table
        </Button>
        <Button
          variant={resTab === 'lookup' ? 'default' : 'outline'}
          className={`flex-1 ${resTab === 'lookup' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'border-amber-200 text-amber-700'}`}
          onClick={() => setResTab('lookup')}
        >
          <Search className="w-4 h-4 mr-1.5" />
          Lookup Reservation
        </Button>
      </div>

      {resTab === 'book' ? (
        <Card className="border-amber-200 bg-white/80">
          <CardHeader>
            <CardTitle className="text-amber-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Booking Details
            </CardTitle>
            <CardDescription>Fill in your details to reserve a table</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Name & Phone row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <User className="w-3.5 h-3.5 inline mr-1" />
                  Full Name *
                </Label>
                <Input
                  placeholder="John Doe"
                  value={resName}
                  onChange={e => setResName(e.target.value)}
                  className="border-amber-200"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <Phone className="w-3.5 h-3.5 inline mr-1" />
                  Phone *
                </Label>
                <Input
                  placeholder="(555) 123-4567"
                  value={resPhone}
                  onChange={e => setResPhone(e.target.value)}
                  className="border-amber-200"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label className="text-amber-800 text-sm">
                <Mail className="w-3.5 h-3.5 inline mr-1" />
                Email (optional)
              </Label>
              <Input
                placeholder="john@example.com"
                type="email"
                value={resEmail}
                onChange={e => setResEmail(e.target.value)}
                className="border-amber-200"
              />
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <Calendar className="w-3.5 h-3.5 inline mr-1" />
                  Date *
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start border-amber-200 text-amber-700 h-9"
                    >
                      <Calendar className="w-3.5 h-3.5 mr-1.5" />
                      {resDate
                        ? resDate.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={resDate}
                      onSelect={setResDate}
                      disabled={[{ before: new Date() }]}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <Clock className="w-3.5 h-3.5 inline mr-1" />
                  Time *
                </Label>
                <Select value={resTime} onValueChange={setResTime}>
                  <SelectTrigger className="border-amber-200 h-9">
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {timeSlots.map(slot => (
                      <SelectItem key={slot.value} value={slot.value}>
                        {slot.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Party size & preference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <User className="w-3.5 h-3.5 inline mr-1" />
                  Party Size *
                </Label>
                <Select value={resPartySize} onValueChange={setResPartySize}>
                  <SelectTrigger className="border-amber-200 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {Array.from({ length: 20 }, (_, i) => i + 1).map(n => (
                      <SelectItem key={n} value={String(n)}>
                        {n} {n === 1 ? 'guest' : 'guests'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-amber-800 text-sm">
                  <Armchair className="w-3.5 h-3.5 inline mr-1" />
                  Seating Preference
                </Label>
                {/* Visual seating icons */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: 'indoor', emoji: '🏠', label: 'Indoor' },
                    { value: 'outdoor', emoji: '🌳', label: 'Patio' },
                    { value: 'bar', emoji: '🍸', label: 'Bar' },
                    { value: 'no_preference', emoji: '✨', label: 'Any' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setResPreference(opt.value)}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all min-h-[64px] ${
                        resPreference === opt.value
                          ? 'border-amber-500 bg-amber-50 shadow-md'
                          : 'border-amber-100 bg-white hover:border-amber-200'
                      }`}
                    >
                      <span className="text-lg">{opt.emoji}</span>
                      <span className={`text-[10px] font-semibold ${resPreference === opt.value ? 'text-amber-700' : 'text-amber-600'}`}>
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Special Occasion selector */}
            <div className="space-y-1.5">
              <Label className="text-amber-800 text-sm">
                <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                Special Occasion
              </Label>
              <div className="flex flex-wrap gap-2">
                {([
                  { value: 'none', emoji: '😊', label: 'None' },
                  { value: 'birthday', emoji: '🎂', label: 'Birthday' },
                  { value: 'anniversary', emoji: '💝', label: 'Anniversary' },
                  { value: 'date_night', emoji: '🌹', label: 'Date Night' },
                  { value: 'business', emoji: '💼', label: 'Business' },
                  { value: 'other', emoji: '🎉', label: 'Other' },
                ]).map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setResOccasion(opt.value)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                      resOccasion === opt.value
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                        : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
                    }`}
                  >
                    <span>{opt.emoji}</span>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Restaurant hours indicator */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-semibold text-amber-800">Restaurant Hours</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-amber-600">
                <div className="flex justify-between">
                  <span>Mon - Thu</span>
                  <span className="font-medium text-amber-800">11:00 AM - 10:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Fri - Sat</span>
                  <span className="font-medium text-amber-800">11:00 AM - 11:00 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Sunday</span>
                  <span className="font-medium text-amber-800">10:00 AM - 9:00 PM</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="font-medium text-green-700">Currently Open</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label className="text-amber-800 text-sm">
                <Info className="w-3.5 h-3.5 inline mr-1" />
                Special Requests
              </Label>
              <Textarea
                placeholder="Allergies, celebrations, high chair needed, etc."
                value={resNotes}
                onChange={e => setResNotes(e.target.value)}
                className="border-amber-200 resize-none"
                rows={3}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={submitReservation}
              disabled={!resName || !resPhone || !resDate || !resTime}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-200 disabled:opacity-50"
              size="lg"
            >
              Confirm Reservation
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Card className="border-amber-200 bg-white/80">
          <CardHeader>
            <CardTitle className="text-amber-900 flex items-center gap-2">
              <Search className="w-5 h-5" />
              Find Your Reservation
            </CardTitle>
            <CardDescription>Enter the phone number used for booking</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="(555) 123-4567"
                value={resLookupPhone}
                onChange={e => setResLookupPhone(e.target.value)}
                className="border-amber-200"
              />
              <Button
                onClick={lookupReservations}
                className="bg-gradient-to-r from-amber-500 to-orange-500 text-white"
              >
                Search
              </Button>
            </div>

            {resLookupResults.length > 0 && (
              <div className="space-y-3">
                {resLookupResults.map(res => (
                  <div
                    key={res.id}
                    className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-amber-900">
                        {res.customerName}
                      </h4>
                      <Badge
                        className={`${
                          res.status === 'confirmed'
                            ? 'bg-green-100 text-green-700'
                            : res.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {res.status}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-amber-600">
                      <div>
                        <Calendar className="w-3 h-3 inline mr-1" />
                        {new Date(res.dateTime).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                      <div>
                        <Clock className="w-3 h-3 inline mr-1" />
                        {new Date(res.dateTime).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </div>
                      <div>
                        <User className="w-3 h-3 inline mr-1" />
                        {res.partySize} guests
                      </div>
                      {res.notes && (
                        <div>
                          <Info className="w-3 h-3 inline mr-1" />
                          {res.notes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {resLookupResults.length === 0 && resLookupPhone.trim() && (
              <div className="text-center py-6">
                <div className="text-4xl mb-2">🔍</div>
                <p className="text-sm text-amber-500">No reservations found for this number</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============ LOYALTY & REWARDS SUB-COMPONENT ============
function LoyaltyRewards({
  loyaltyPhone,
  setLoyaltyPhone,
  loyaltyCustomer,
  setLoyaltyCustomer,
  lookupLoyalty,
  loyaltyJoined,
  setLoyaltyJoined,
  loyaltySignUpName,
  setLoyaltySignUpName,
  loyaltySignUpEmail,
  setLoyaltySignUpEmail,
}: {
  loyaltyPhone: string;
  setLoyaltyPhone: (p: string) => void;
  loyaltyCustomer: Customer | null;
  setLoyaltyCustomer: (c: Customer | null) => void;
  lookupLoyalty: () => void;
  loyaltyJoined: boolean;
  setLoyaltyJoined: (j: boolean) => void;
  loyaltySignUpName: string;
  setLoyaltySignUpName: (n: string) => void;
  loyaltySignUpEmail: string;
  setLoyaltySignUpEmail: (e: string) => void;
}) {
  const rewards = [
    { name: 'Free Coffee', points: 100, icon: '☕', desc: 'Any hot or iced coffee' },
    { name: 'Free Dessert', points: 200, icon: '🍰', desc: 'Any dessert from our menu' },
    { name: '$10 Off', points: 250, icon: '💰', desc: '$10 off your next order' },
    { name: 'Free Appetizer', points: 300, icon: '🥗', desc: 'Any appetizer of your choice' },
    { name: '$25 Off', points: 500, icon: '🎁', desc: '$25 off your next order' },
    { name: 'Free Entree', points: 750, icon: '🥩', desc: 'Any entree from our menu' },
  ];

  const [redeemDialogOpen, setRedeemDialogOpen] = useState(false);
  const [selectedReward, setSelectedReward] = useState<typeof rewards[0] | null>(null);

  const handleRedeemReward = useCallback(async () => {
    if (!selectedReward || !loyaltyCustomer) return;
    try {
      await fetch(`/api/customers/${loyaltyCustomer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loyaltyPoints: loyaltyCustomer.loyaltyPoints - selectedReward.points,
        }),
      });
      setLoyaltyCustomer({
        ...loyaltyCustomer,
        loyaltyPoints: loyaltyCustomer.loyaltyPoints - selectedReward.points,
      });
      setRedeemDialogOpen(false);
      setSelectedReward(null);
    } catch (e) {
      console.error('Failed to redeem reward:', e);
    }
  }, [selectedReward, loyaltyCustomer, setLoyaltyCustomer]);

  const pointsHistory = loyaltyCustomer
    ? [
        { date: 'Today', desc: 'Purchase earned', points: +25, type: 'earn' },
        { date: 'Yesterday', desc: 'Redeemed Free Coffee', points: -100, type: 'redeem' },
        { date: '3 days ago', desc: 'Purchase earned', points: +50, type: 'earn' },
        { date: '1 week ago', desc: 'Welcome bonus', points: +100, type: 'earn' },
        { date: '2 weeks ago', desc: 'Purchase earned', points: +30, type: 'earn' },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 left-8 text-6xl">⭐</div>
          <div className="absolute bottom-2 right-8 text-5xl">🏆</div>
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-1">Loyalty & Rewards</h2>
          <p className="text-amber-100 text-sm md:text-base">
            Earn points on every visit. Redeem them for delicious rewards!
          </p>
        </div>
      </div>

      {/* Customer lookup */}
      <Card className="border-amber-200 bg-white/80">
        <CardContent className="p-4 space-y-3">
          <Label className="text-amber-800 font-medium">
            <Phone className="w-3.5 h-3.5 inline mr-1" />
            Look Up Your Account
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="Enter your phone number"
              value={loyaltyPhone}
              onChange={e => setLoyaltyPhone(e.target.value)}
              className="border-amber-200"
              onKeyDown={e => e.key === 'Enter' && lookupLoyalty()}
            />
            <Button
              onClick={lookupLoyalty}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white"
            >
              Find
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Join section if not joined */}
      {!loyaltyCustomer && !loyaltyJoined && (
        <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 overflow-hidden">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-200">
              <Gift className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-lg font-bold text-amber-900 mb-1">Join Our Rewards Program</h3>
            <p className="text-sm text-amber-600 mb-4 max-w-sm mx-auto">
              Sign up today and earn 100 bonus points! Get rewards on every purchase.
            </p>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { icon: Star, label: 'Earn Points', desc: '1 point per $1' },
                { icon: Gift, label: 'Get Rewards', desc: 'Free items & discounts' },
                { icon: Heart, label: 'Exclusive', desc: 'Member-only deals' },
              ].map(benefit => (
                <div key={benefit.label} className="text-center">
                  <benefit.icon className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-amber-800">{benefit.label}</p>
                  <p className="text-[10px] text-amber-500">{benefit.desc}</p>
                </div>
              ))}
            </div>
            {/* Sign-up form */}
            <div className="max-w-xs mx-auto space-y-3 text-left">
              <div>
                <Label className="text-amber-800 text-xs mb-1 block">Full Name *</Label>
                <Input
                  placeholder="Your name"
                  value={loyaltySignUpName}
                  onChange={e => setLoyaltySignUpName(e.target.value)}
                  className="border-amber-200 h-9 text-sm"
                />
              </div>
              <div>
                <Label className="text-amber-800 text-xs mb-1 block">Email (optional)</Label>
                <Input
                  placeholder="your@email.com"
                  type="email"
                  value={loyaltySignUpEmail}
                  onChange={e => setLoyaltySignUpEmail(e.target.value)}
                  className="border-amber-200 h-9 text-sm"
                />
              </div>
              <Button
                onClick={() => setLoyaltyJoined(true)}
                disabled={!loyaltySignUpName.trim()}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                Join Now — It&apos;s Free!
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Show tier info when joined but not found */}
      {loyaltyJoined && !loyaltyCustomer && (
        <Card className="border-amber-200 bg-white/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-amber-900 text-base flex items-center gap-2">
              <Star className="w-4 h-4" />
              Reward Tiers
            </CardTitle>
            <CardDescription>Earn points to unlock higher tiers and better rewards</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { tier: 'Bronze', range: '0 – 249 pts', color: 'from-amber-700 to-amber-600', emoji: '🥉', current: true },
                { tier: 'Silver', range: '250 – 499 pts', color: 'from-gray-400 to-gray-300', emoji: '🥈', current: false },
                { tier: 'Gold', range: '500 – 999 pts', color: 'from-yellow-500 to-amber-400', emoji: '🥇', current: false },
                { tier: 'Platinum', range: '1000+ pts', color: 'from-violet-500 to-purple-400', emoji: '💎', current: false },
              ].map(t => (
                <div
                  key={t.tier}
                  className={`flex items-center gap-3 p-3 rounded-xl ${t.current ? 'bg-amber-50 border-2 border-amber-300' : 'bg-white border border-amber-100'}`}
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${t.color} flex items-center justify-center text-lg shadow-sm`}>
                    {t.emoji}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-amber-900">{t.tier}</p>
                      {t.current && (
                        <Badge className="bg-amber-500 text-white text-[9px]">Current</Badge>
                      )}
                    </div>
                    <p className="text-[10px] text-amber-500">{t.range}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Customer found - show points */}
      {loyaltyCustomer && (
        <>
          {/* Visual points card with progress bar */}
          <Card className="border-amber-200 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/5 translate-y-1/2 -translate-x-1/2" />
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-amber-100 text-xs font-medium">Welcome back,</p>
                  <h3 className="text-xl font-bold">{loyaltyCustomer.name}</h3>
                  {/* Tier indicator */}
                  {(() => {
                    const pts = loyaltyCustomer.loyaltyPoints;
                    const tier = pts >= 1000 ? { name: 'Platinum', emoji: '💎', color: 'bg-violet-400/30' } :
                                 pts >= 500 ? { name: 'Gold', emoji: '🥇', color: 'bg-yellow-400/30' } :
                                 pts >= 250 ? { name: 'Silver', emoji: '🥈', color: 'bg-gray-300/30' } :
                                 { name: 'Bronze', emoji: '🥉', color: 'bg-amber-700/30' };
                    return (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${tier.color} mt-1`}>
                        {tier.emoji} {tier.name} Member
                      </span>
                    );
                  })()}
                </div>
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                  <Star className="w-6 h-6 text-yellow-200" />
                </div>
              </div>
              {/* Points display */}
              <div className="bg-white/15 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-xs font-medium">Your Points</p>
                    <p className="text-4xl font-bold mt-0.5">{loyaltyCustomer.loyaltyPoints}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-amber-100">Next reward at</p>
                    <p className="text-lg font-bold text-yellow-200">250 pts</p>
                  </div>
                </div>
                {/* Next Reward progress bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-[10px] text-amber-100 mb-1">
                    <span>Progress to next reward</span>
                    <span>{loyaltyCustomer.loyaltyPoints % 250}/250</span>
                  </div>
                  <div className="h-3 rounded-full bg-white/20 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-yellow-300 to-amber-300 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${(loyaltyCustomer.loyaltyPoints % 250) * (100 / 250)}%` }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                    />
                  </div>
                </div>
                {/* Tier progress */}
                <div className="mt-3">
                  <div className="flex justify-between text-[10px] text-amber-100 mb-1">
                    <span>Tier progress</span>
                    <span>
                      {loyaltyCustomer.loyaltyPoints >= 1000 ? 'Platinum' :
                       loyaltyCustomer.loyaltyPoints >= 500 ? `${1000 - loyaltyCustomer.loyaltyPoints} to Platinum` :
                       loyaltyCustomer.loyaltyPoints >= 250 ? `${500 - loyaltyCustomer.loyaltyPoints} to Gold` :
                       `${250 - loyaltyCustomer.loyaltyPoints} to Silver`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-violet-400 to-purple-400 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (loyaltyCustomer.loyaltyPoints / 1000) * 100)}%` }}
                      transition={{ duration: 1.2, ease: 'easeOut' }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    {['🥉', '🥈', '🥇', '💎'].map((e, i) => (
                      <span key={i} className="text-[10px]">{e}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="text-center bg-white/10 rounded-lg py-2">
                  <p className="text-xl font-bold">{loyaltyCustomer.visits}</p>
                  <p className="text-[10px] text-amber-200">Visits</p>
                </div>
                <div className="text-center bg-white/10 rounded-lg py-2">
                  <p className="text-xl font-bold">{formatPrice(loyaltyCustomer.totalSpent)}</p>
                  <p className="text-[10px] text-amber-200">Total Spent</p>
                </div>
                <div className="text-center bg-white/10 rounded-lg py-2">
                  <p className="text-xl font-bold">{loyaltyCustomer.loyaltyPoints}</p>
                  <p className="text-[10px] text-amber-200">Points</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Points history */}
          <Card className="border-amber-200 bg-white/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-amber-900 text-base flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Points History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {pointsHistory.map((entry, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-amber-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-amber-900">{entry.desc}</p>
                      <p className="text-[10px] text-amber-500">{entry.date}</p>
                    </div>
                    <span
                      className={`text-sm font-bold ${
                        entry.type === 'earn' ? 'text-green-600' : 'text-rose-500'
                      }`}
                    >
                      {entry.type === 'earn' ? '+' : ''}
                      {entry.points} pts
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Available rewards as attractive cards */}
          <Card className="border-amber-200 bg-white/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-amber-900 text-base flex items-center gap-2">
                <Gift className="w-4 h-4" />
                Available Rewards
              </CardTitle>
              <CardDescription>Redeem your points for these tasty treats</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {rewards.map(reward => {
                  const canRedeem = loyaltyCustomer.loyaltyPoints >= reward.points;
                  return (
                    <motion.div
                      key={reward.name}
                      whileHover={canRedeem ? { scale: 1.02 } : {}}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        canRedeem
                          ? 'border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 hover:shadow-lg cursor-pointer'
                          : 'border-amber-100 bg-amber-50/20 opacity-60'
                      }`}
                      onClick={() => {
                        if (canRedeem) {
                          setSelectedReward(reward);
                          setRedeemDialogOpen(true);
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                          canRedeem ? 'bg-white shadow-md' : 'bg-amber-100'
                        }`}>
                          {reward.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-sm text-amber-900">{reward.name}</p>
                          <p className="text-[10px] text-amber-500">{reward.desc}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="w-3 h-3 text-amber-500" />
                            <span className="text-xs font-bold text-orange-600">
                              {reward.points} points
                            </span>
                          </div>
                        </div>
                        {canRedeem && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                            <ArrowRight className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Redeem confirmation dialog */}
          <Dialog open={redeemDialogOpen} onOpenChange={setRedeemDialogOpen}>
            <DialogContent className="bg-white sm:max-w-md">
              <DialogHeader>
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mb-2">
                  <span className="text-3xl">{selectedReward?.icon}</span>
                </div>
                <DialogTitle className="text-center text-amber-900">
                  Redeem {selectedReward?.name}?
                </DialogTitle>
                <DialogDescription className="text-center">
                  This will deduct {selectedReward?.points} points from your account. You currently have {loyaltyCustomer.loyaltyPoints} points.
                </DialogDescription>
              </DialogHeader>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Reward</span>
                  <span className="font-medium text-amber-900">{selectedReward?.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Points Cost</span>
                  <span className="font-medium text-amber-900">{selectedReward?.points} pts</span>
                </div>
                <Separator className="bg-amber-200" />
                <div className="flex justify-between text-sm">
                  <span className="text-amber-600">Remaining Balance</span>
                  <span className="font-bold text-amber-900">
                    {loyaltyCustomer.loyaltyPoints - (selectedReward?.points || 0)} pts
                  </span>
                </div>
              </div>
              <DialogFooter className="flex-col gap-2 sm:flex-col">
                <Button
                  onClick={handleRedeemReward}
                  className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white"
                >
                  <Gift className="w-4 h-4 mr-1.5" />
                  Confirm Redemption
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setRedeemDialogOpen(false)}
                  className="w-full border-amber-200"
                >
                  Cancel
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}

      {/* How points work */}
      <Card className="border-amber-200 bg-white/80">
        <CardHeader className="pb-3">
          <CardTitle className="text-amber-900 text-base flex items-center gap-2">
            <Info className="w-4 h-4" />
            How Points Work
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { step: '1', icon: CreditCard, title: 'Make a Purchase', desc: 'Dine in, pickup, or delivery' },
              { step: '2', icon: Star, title: 'Earn Points', desc: '1 point for every $1 spent' },
              { step: '3', icon: Gift, title: 'Redeem Rewards', desc: 'Use points for free items and discounts' },
              { step: '4', icon: PartyPopper, title: 'Enjoy!', desc: 'Bonus points on special events & birthdays' },
            ].map(s => (
              <div key={s.step} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold shadow-sm">
                  {s.step}
                </div>
                <div>
                  <p className="text-sm font-semibold text-amber-900">{s.title}</p>
                  <p className="text-xs text-amber-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ ORDER TRACKING SUB-COMPONENT ============
function OrderTracking({
  trackOrderNumber,
  setTrackOrderNumber,
  trackedOrder,
  setTrackedOrder,
  trackOrder,
  feedbacks,
  onOpenFeedback,
  orderHistory,
  orderHistoryFilter,
  setOrderHistoryFilter,
  fetchOrderHistory,
  reorderItems,
  addToCart,
}: {
  trackOrderNumber: string;
  setTrackOrderNumber: (n: string) => void;
  trackedOrder: any | null;
  setTrackedOrder: (o: any | null) => void;
  trackOrder: () => void;
  feedbacks: OrderFeedback[];
  onOpenFeedback: (orderId: string) => void;
  orderHistory: any[];
  orderHistoryFilter: 'all' | 'completed' | 'cancelled';
  setOrderHistoryFilter: (f: 'all' | 'completed' | 'cancelled') => void;
  fetchOrderHistory: () => void;
  reorderItems: (order: any) => void;
  addToCart: (item: MenuItem) => void;
}) {
  const statusSteps = [
    { key: 'pending', label: 'Order Placed', icon: Check, emoji: '📋' },
    { key: 'preparing', label: 'Kitchen Preparing', icon: Utensils, emoji: '👨‍🍳' },
    { key: 'ready', label: 'Ready', icon: Bell, emoji: '✅' },
    { key: 'completed', label: 'On the Way / Picked Up', icon: Truck, emoji: '🎉' },
  ];

  // Simple Bell component for order tracking
  function Bell(props: any) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={props.size || 24}
        height={props.size || 24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={props.className}
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    );
  }

  // Simple Utensils component
  function Utensils(props: any) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={props.size || 24}
        height={props.size || 24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={props.className}
      >
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
      </svg>
    );
  }

  const currentStepIndex = trackedOrder
    ? statusSteps.findIndex(s => s.key === trackedOrder.status)
    : -1;

  const estimatedTime = useMemo(() => {
    if (!trackedOrder) return null;
    const mins = ['pending', 'fired'].includes(trackedOrder.status)
      ? 30
      : trackedOrder.status === 'preparing'
      ? 15
      : trackedOrder.status === 'ready'
      ? 5
      : 0;
    return mins;
  }, [trackedOrder]);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-600 via-blue-500 to-indigo-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 left-8 text-6xl">📦</div>
          <div className="absolute bottom-2 right-8 text-5xl">🚀</div>
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-1">Track Your Order</h2>
          <p className="text-sky-100 text-sm md:text-base">
            Follow your order in real-time from kitchen to your table or doorstep.
          </p>
        </div>
      </div>

      {/* Order number input */}
      <Card className="border-amber-200 bg-white/80">
        <CardContent className="p-4 space-y-3">
          <Label className="text-amber-800 font-medium">
            <Search className="w-3.5 h-3.5 inline mr-1" />
            Enter Your Order Number
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="e.g., 1001"
              value={trackOrderNumber}
              onChange={e => setTrackOrderNumber(e.target.value)}
              className="border-amber-200"
              onKeyDown={e => e.key === 'Enter' && trackOrder()}
            />
            <Button
              onClick={trackOrder}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white"
            >
              Track
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tracking results */}
      {trackedOrder && (
        <>
          {/* Status progress */}
          <Card className="border-amber-200 bg-white/80">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-amber-900 text-base">
                  Order #{trackedOrder.orderNumber}
                </CardTitle>
                <Badge
                  className={`${
                    trackedOrder.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : trackedOrder.status === 'ready'
                      ? 'bg-blue-100 text-blue-700'
                      : trackedOrder.status === 'preparing'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {trackedOrder.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {/* Visual progress bar */}
              <div className="relative">
                <div className="flex items-center justify-between mb-8">
                  {statusSteps.map((step, i) => (
                    <div key={step.key} className="flex flex-col items-center flex-1 relative z-10">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all duration-500 ${
                          i <= currentStepIndex
                            ? 'bg-gradient-to-br from-green-400 to-emerald-500 shadow-lg shadow-green-200 scale-110'
                            : 'bg-amber-100'
                        }`}
                      >
                        {i <= currentStepIndex ? (
                          <Check className="w-6 h-6 text-white" />
                        ) : (
                          <span>{step.emoji}</span>
                        )}
                      </div>
                      <p
                        className={`text-[10px] mt-2 font-medium text-center ${
                          i <= currentStepIndex ? 'text-green-600' : 'text-amber-400'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  ))}
                </div>
                {/* Connecting line */}
                <div className="absolute top-6 left-[12%] right-[12%] h-1 bg-amber-100 rounded-full -z-0">
                  <motion.div
                    className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full"
                    initial={{ width: '0%' }}
                    animate={{
                      width: `${Math.max(0, (currentStepIndex / (statusSteps.length - 1)) * 100)}%`,
                    }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
              </div>

              {/* Estimated time */}
              {estimatedTime !== null && estimatedTime > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex items-center gap-3">
                  <Timer className="w-5 h-5 text-amber-500" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Estimated Time</p>
                    <p className="text-xs text-amber-600">~{estimatedTime} minutes remaining</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order details */}
          <Card className="border-amber-200 bg-white/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-amber-900 text-base flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4" />
                Order Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {trackedOrder.items && trackedOrder.items.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-amber-50/50"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {getCategoryEmoji(item.menuItem?.name || '')}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-amber-900">
                          {item.menuItem?.name || 'Item'}
                        </p>
                        <p className="text-[10px] text-amber-500">
                          Qty: {item.quantity} × {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-orange-600">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <Separator className="my-3 bg-amber-200" />
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm text-amber-700">
                  <span>Subtotal</span>
                  <span>{formatPrice(trackedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-amber-700">
                  <span>Tax</span>
                  <span>{formatPrice(trackedOrder.taxAmount)}</span>
                </div>
                <Separator className="bg-amber-200" />
                <div className="flex justify-between font-bold text-amber-900">
                  <span>Total</span>
                  <span>{formatPrice(trackedOrder.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* No order found */}
      {!trackedOrder && trackOrderNumber.trim() && (
        <Card className="border-amber-200 bg-white/50">
          <CardContent className="p-8 text-center">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-amber-700 font-medium">Order not found</p>
            <p className="text-xs text-amber-500 mt-1">
              Please check your order number and try again
            </p>
          </CardContent>
        </Card>
      )}

      {/* Placeholder when no search yet */}
      {!trackOrderNumber.trim() && (
        <Card className="border-amber-200 bg-white/50">
          <CardContent className="p-8 text-center">
            <div className="text-5xl mb-3">📋</div>
            <p className="text-amber-700 font-medium">Enter your order number to track</p>
            <p className="text-xs text-amber-500 mt-1">
              You can find it on your receipt or order confirmation
            </p>
          </CardContent>
        </Card>
      )}

      {/* Leave Feedback on tracked completed/ready orders */}
      {trackedOrder && (trackedOrder.status === 'completed' || trackedOrder.status === 'ready') && (
        <Card className="border-amber-200 bg-white/80">
          <CardContent className="p-4">
            {!feedbacks.find(f => f.orderId === trackedOrder.id) ? (
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mx-auto">
                  <ThumbsUp className="w-6 h-6 text-amber-500" />
                </div>
                <p className="text-sm font-semibold text-amber-900">How was your order?</p>
                <p className="text-xs text-amber-500">We&apos;d love to hear your feedback!</p>
                <Button
                  onClick={() => onOpenFeedback(trackedOrder.id)}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md"
                >
                  <Star className="w-4 h-4 mr-1.5" />
                  Leave Feedback
                </Button>
              </div>
            ) : (
              <div className="text-center space-y-2">
                <Check className="w-6 h-6 text-green-500 mx-auto" />
                <p className="text-sm font-semibold text-amber-900">Feedback submitted!</p>
                <div className="flex justify-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < (feedbacks.find(f => f.orderId === trackedOrder.id)?.rating || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ============ ORDER HISTORY ============ */}
      <Card className="border-amber-200 bg-white/80">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-amber-900 text-base flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Order History
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              className="border-amber-200 text-amber-700 hover:bg-amber-50"
              onClick={fetchOrderHistory}
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Refresh
            </Button>
          </div>
          {/* Filter buttons */}
          <div className="flex gap-1.5 mt-2">
            {(['all', 'completed', 'cancelled'] as const).map(f => (
              <button
                key={f}
                onClick={() => setOrderHistoryFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  orderHistoryFilter === f
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                    : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                {f === 'all' ? 'All' : f === 'completed' ? '✅ Completed' : '❌ Cancelled'}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {orderHistory.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3">
                <Clock className="w-8 h-8 text-amber-300" />
              </div>
              <p className="text-amber-700 font-semibold">No order history yet</p>
              <p className="text-xs text-amber-500 mt-1">Your past orders will appear here</p>
              <Button
                variant="outline"
                className="mt-3 border-amber-200 text-amber-700 hover:bg-amber-50"
                onClick={fetchOrderHistory}
              >
                Load History
              </Button>
            </div>
          ) : (
            <ScrollArea className="max-h-96">
              <div className="space-y-3">
                {orderHistory
                  .filter(o => orderHistoryFilter === 'all' || o.status === orderHistoryFilter)
                  .map(order => (
                    <div
                      key={order.id}
                      className="p-3 rounded-xl border border-amber-100 bg-amber-50/30 hover:bg-amber-50/60 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-amber-900">#{order.orderNumber}</span>
                          <Badge className={`${order.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'} text-[10px]`}>
                            {order.status}
                          </Badge>
                        </div>
                        <span className="text-xs text-amber-500">
                          {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                        </span>
                      </div>
                      {/* Items summary */}
                      <div className="space-y-1 mb-2">
                        {order.items && order.items.slice(0, 3).map((item: any) => (
                          <div key={item.id} className="flex justify-between text-xs text-amber-700">
                            <span>{item.quantity}× {item.menuItem?.name || 'Item'}</span>
                          </div>
                        ))}
                        {order.items && order.items.length > 3 && (
                          <p className="text-[10px] text-amber-400">+{order.items.length - 3} more items</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-emerald-600">{formatPrice(order.total)}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-amber-200 text-amber-700 hover:bg-amber-50 min-h-[36px]"
                          onClick={() => reorderItems(order)}
                        >
                          <RotateCcw className="w-3 h-3 mr-1" />
                          Reorder
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ GIFT CARDS SUB-COMPONENT ============
function GiftCardsSection({
  giftCardTemplate,
  setGiftCardTemplate,
  giftCardAmount,
  setGiftCardAmount,
  giftCardCustomAmount,
  setGiftCardCustomAmount,
  giftCardRecipient,
  setGiftCardRecipient,
  giftCardMessage,
  setGiftCardMessage,
  giftCardPurchaser,
  setGiftCardPurchaser,
  purchaseGiftCard,
  purchasedGiftCards,
  giftCardPurchaseConfirm,
  setGiftCardPurchaseConfirm,
  showMyGiftCards,
  setShowMyGiftCards,
}: {
  giftCardTemplate: 'birthday' | 'thankyou' | 'holiday';
  setGiftCardTemplate: (t: 'birthday' | 'thankyou' | 'holiday') => void;
  giftCardAmount: number;
  setGiftCardAmount: (a: number) => void;
  giftCardCustomAmount: string;
  setGiftCardCustomAmount: (a: string) => void;
  giftCardRecipient: string;
  setGiftCardRecipient: (n: string) => void;
  giftCardMessage: string;
  setGiftCardMessage: (m: string) => void;
  giftCardPurchaser: string;
  setGiftCardPurchaser: (n: string) => void;
  purchaseGiftCard: () => void;
  purchasedGiftCards: GiftCardData[];
  giftCardPurchaseConfirm: boolean;
  setGiftCardPurchaseConfirm: (c: boolean) => void;
  showMyGiftCards: boolean;
  setShowMyGiftCards: (s: boolean) => void;
}) {
  const selectedTemplate = GIFT_CARD_TEMPLATES.find(t => t.id === giftCardTemplate)!;
  const currentAmount = giftCardCustomAmount ? parseInt(giftCardCustomAmount) || 0 : giftCardAmount;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-2 left-8 text-6xl">🎁</div>
          <div className="absolute bottom-2 right-8 text-5xl">✨</div>
        </div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-1">Gift Cards</h2>
          <p className="text-purple-100 text-sm md:text-base">
            Give the gift of great food. Perfect for any occasion!
          </p>
        </div>
      </div>

      {/* Toggle between Buy / My Cards */}
      <div className="flex gap-2">
        <Button
          variant={!showMyGiftCards ? 'default' : 'outline'}
          className={`flex-1 ${!showMyGiftCards ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'border-amber-200 text-amber-700'}`}
          onClick={() => setShowMyGiftCards(false)}
        >
          <Gift className="w-4 h-4 mr-1.5" />
          Buy a Gift Card
        </Button>
        <Button
          variant={showMyGiftCards ? 'default' : 'outline'}
          className={`flex-1 ${showMyGiftCards ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'border-amber-200 text-amber-700'}`}
          onClick={() => setShowMyGiftCards(true)}
        >
          <CreditCard className="w-4 h-4 mr-1.5" />
          My Gift Cards
          {purchasedGiftCards.length > 0 && (
            <Badge className="ml-1.5 bg-orange-500 text-white h-5 min-w-[20px] flex items-center justify-center text-[10px] px-1">
              {purchasedGiftCards.length}
            </Badge>
          )}
        </Button>
      </div>

      {!showMyGiftCards ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gift Card Form */}
          <div className="space-y-5">
            {/* Template selection */}
            <Card className="border-amber-200 bg-white/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-amber-900 text-base">Choose a Design</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {GIFT_CARD_TEMPLATES.map(template => (
                    <button
                      key={template.id}
                      onClick={() => setGiftCardTemplate(template.id)}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all min-h-[80px] ${
                        giftCardTemplate === template.id
                          ? 'border-amber-500 bg-amber-50 shadow-md'
                          : 'border-amber-100 bg-white hover:border-amber-200'
                      }`}
                    >
                      <span className="text-2xl">{template.emoji}</span>
                      <span className={`text-xs font-semibold ${giftCardTemplate === template.id ? 'text-amber-700' : 'text-amber-600'}`}>
                        {template.name}
                      </span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Amount selection */}
            <Card className="border-amber-200 bg-white/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-amber-900 text-base">Select Amount</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {GIFT_CARD_AMOUNTS.map(amount => (
                    <button
                      key={amount}
                      onClick={() => { setGiftCardAmount(amount); setGiftCardCustomAmount(''); }}
                      className={`py-3 rounded-xl text-sm font-bold transition-all min-h-[48px] ${
                        giftCardAmount === amount && !giftCardCustomAmount
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg'
                          : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      ${amount}
                    </button>
                  ))}
                </div>
                <div>
                  <Label className="text-amber-800 text-xs mb-1.5 block">Custom Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 text-sm">$</span>
                    <Input
                      type="number"
                      min="10"
                      max="500"
                      placeholder="Enter amount"
                      value={giftCardCustomAmount}
                      onChange={e => setGiftCardCustomAmount(e.target.value)}
                      className="border-amber-200 pl-7 h-11"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recipient info */}
            <Card className="border-amber-200 bg-white/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-amber-900 text-base">Recipient Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-amber-800 text-xs mb-1.5 block">
                    <User className="w-3 h-3 inline mr-1" />
                    Recipient Name *
                  </Label>
                  <Input
                    placeholder="Who is this gift for?"
                    value={giftCardRecipient}
                    onChange={e => setGiftCardRecipient(e.target.value)}
                    className="border-amber-200 h-11"
                  />
                </div>
                <div>
                  <Label className="text-amber-800 text-xs mb-1.5 block">
                    <MessageSquare className="w-3 h-3 inline mr-1" />
                    Personal Message
                  </Label>
                  <Textarea
                    placeholder="Write a heartfelt message..."
                    value={giftCardMessage}
                    onChange={e => setGiftCardMessage(e.target.value)}
                    className="border-amber-200 resize-none"
                    rows={3}
                  />
                </div>
                <div>
                  <Label className="text-amber-800 text-xs mb-1.5 block">
                    <User className="w-3 h-3 inline mr-1" />
                    Your Name
                  </Label>
                  <Input
                    placeholder="From..."
                    value={giftCardPurchaser}
                    onChange={e => setGiftCardPurchaser(e.target.value)}
                    className="border-amber-200 h-11"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Purchase button */}
            <Button
              onClick={purchaseGiftCard}
              disabled={!giftCardRecipient || currentAmount <= 0}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-200 h-12 text-base font-semibold disabled:opacity-50"
            >
              <Gift className="w-5 h-5 mr-2" />
              Purchase Gift Card — ${currentAmount}
            </Button>
          </div>

          {/* Gift Card Preview */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-amber-900">Preview</h3>
            <div className="relative overflow-hidden rounded-2xl shadow-2xl aspect-[16/10]">
              {/* Card background gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${selectedTemplate.gradient}`} />
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/10 -translate-y-8 translate-x-8" />
              <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-white/5 translate-y-6 -translate-x-6" />
              <div className="absolute top-4 left-6 text-5xl opacity-20">{selectedTemplate.emoji}</div>
              {/* Card content */}
              <div className="relative z-10 flex flex-col justify-between h-full p-6 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-white/70 text-xs font-medium tracking-wider uppercase">La Maison</p>
                    <p className="text-white/50 text-[10px]">Fine Dining</p>
                  </div>
                  <div className={`w-12 h-8 rounded bg-gradient-to-r ${selectedTemplate.secondaryGrad} flex items-center justify-center`}>
                    <Gift className="w-4 h-4 text-white/80" />
                  </div>
                </div>
                <div>
                  <p className="text-5xl font-bold mb-2">${currentAmount}</p>
                  <p className="text-white/80 text-sm font-medium">
                    {giftCardRecipient || 'Recipient Name'}
                  </p>
                  {giftCardMessage && (
                    <p className="text-white/60 text-xs mt-1 line-clamp-2 italic">
                      &ldquo;{giftCardMessage}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    {giftCardPurchaser && (
                      <p className="text-white/50 text-[10px]">From: {giftCardPurchaser}</p>
                    )}
                  </div>
                  <p className="text-white/30 text-[9px] font-mono">LM-GC-XXXXXX</p>
                </div>
              </div>
            </div>

            {/* Card features */}
            <Card className="border-amber-200 bg-white/80">
              <CardContent className="p-4 space-y-3">
                {[
                  { icon: Zap, title: 'Instant Delivery', desc: 'Sent right to their inbox' },
                  { icon: Heart, title: 'No Expiration', desc: 'Use whenever they want' },
                  { icon: CreditCard, title: 'Dine-in & Takeout', desc: 'Valid for all order types' },
                ].map(feature => (
                  <div key={feature.title} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-amber-900">{feature.title}</p>
                      <p className="text-[10px] text-amber-500">{feature.desc}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* My Gift Cards */
        <div className="space-y-4">
          {purchasedGiftCards.length === 0 ? (
            <Card className="border-amber-200 bg-white/50">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                  <Gift className="w-10 h-10 text-amber-300" />
                </div>
                <p className="text-amber-700 font-semibold text-lg">No gift cards yet</p>
                <p className="text-sm text-amber-500 mt-1">Purchase your first gift card above!</p>
                <Button
                  variant="outline"
                  className="mt-4 border-amber-200 text-amber-700 hover:bg-amber-50"
                  onClick={() => setShowMyGiftCards(false)}
                >
                  Buy a Gift Card
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {purchasedGiftCards.map(card => {
                const template = GIFT_CARD_TEMPLATES.find(t => t.id === card.template)!;
                return (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="overflow-hidden border-amber-200 hover:shadow-lg transition-all">
                      {/* Mini gift card visual */}
                      <div className={`relative h-32 bg-gradient-to-br ${template.gradient} p-4 text-white`}>
                        <div className="absolute top-0 right-0 w-20 h-20 rounded-full bg-white/10 -translate-y-4 translate-x-4" />
                        <div className="relative z-10 flex flex-col justify-between h-full">
                          <div className="flex items-start justify-between">
                            <p className="text-white/70 text-[10px] tracking-wider uppercase">La Maison</p>
                            <span className="text-xl">{template.emoji}</span>
                          </div>
                          <div>
                            <p className="text-2xl font-bold">${card.amount}</p>
                            <p className="text-white/70 text-xs">{card.recipientName}</p>
                          </div>
                        </div>
                      </div>
                      <CardContent className="p-4 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-amber-600">Balance</span>
                          <span className="font-bold text-emerald-600">${card.balance}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-amber-600">Code</span>
                          <span className="font-mono font-bold text-amber-900">{card.code}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-amber-600">Purchased</span>
                          <span className="text-amber-800">{new Date(card.purchasedAt).toLocaleDateString()}</span>
                        </div>
                        {card.message && (
                          <p className="text-[10px] text-amber-500 italic line-clamp-1 mt-1">&ldquo;{card.message}&rdquo;</p>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Purchase confirmation dialog */}
      <Dialog open={giftCardPurchaseConfirm} onOpenChange={setGiftCardPurchaseConfirm}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto relative">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.2 }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-xl shadow-green-200"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: 'spring', stiffness: 300 }}
                >
                  <Check className="w-10 h-10 text-white" strokeWidth={3} />
                </motion.div>
              </motion.div>
              {/* Confetti particles */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
                <motion.div
                  key={angle}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: Math.cos((angle * Math.PI) / 180) * 60,
                    y: Math.sin((angle * Math.PI) / 180) * 60,
                    opacity: 0,
                    scale: 0,
                  }}
                  transition={{ duration: 0.8, delay: 0.3 + i * 0.05 }}
                  className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: ['#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6'][i],
                  }}
                />
              ))}
            </div>
            <DialogTitle className="text-center text-amber-900 text-xl font-bold mt-4">
              Gift Card Purchased!
            </DialogTitle>
            <DialogDescription className="text-center">
              Your gift card has been created and is ready to use.
            </DialogDescription>
          </DialogHeader>
          <div className="text-center">
            <Button
              onClick={() => setGiftCardPurchaseConfirm(false)}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg"
            >
              <Gift className="w-4 h-4 mr-2" />
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
