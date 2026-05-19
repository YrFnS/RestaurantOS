'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  useRestaurantStore,
  CartItem,
  MenuItem,
  Modifier,
  MenuCategory,
  RestaurantTable,
} from '@/lib/store';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  UtensilsCrossed,
  Coffee,
  ShoppingBag,
  Truck,
  Car,
  Clock,
  DollarSign,
  CreditCard,
  Banknote,
  Percent,
  Search,
  Flame,
  Pause,
  X,
  Check,
  Receipt,
  Users,
  CircleDot,
  ChefHat,
  List,
  Map,
  RotateCcw,
  Ban,
  Tag,
  StickyNote,
  ArrowRightLeft,
  PartyPopper,
  ChevronDown,
  LogIn,
  LogOut,
  User,
  AlertTriangle,
  Pencil,
  MoveRight,
  Timer,
  Hash,
  Split,
  UserPlus,
  HandCoins,
  CheckCircle2,
  Printer,
  Mail,
  XCircle,
} from 'lucide-react';

import { motion, AnimatePresence } from 'framer-motion';
import TableFloorPlan from './TableFloorPlan';

// ============ HELPERS ============
const TAX_RATE = 0.1;

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function getStationForCategory(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes('beverage') || lower.includes('coffee') || lower.includes('tea')) {
    return 'bar';
  }
  if (lower.includes('main course') || lower.includes('burger') || lower.includes('sandwich')) {
    return 'grill';
  }
  return 'prep';
}

function getCategoryIcon(icon: string | null): string {
  return icon || '🍽️';
}

// ============ ORDER TYPE CONFIG ============
const ORDER_TYPES = [
  { value: 'dine_in' as const, label: 'Dine-In', emoji: '🍽️', icon: UtensilsCrossed, color: 'text-emerald-600', bgActive: 'bg-gradient-to-r from-emerald-100 to-emerald-50 text-emerald-700 border-emerald-300', bgInactive: 'text-emerald-600' },
  { value: 'takeout' as const, label: 'Takeout', emoji: '🛍️', icon: ShoppingBag, color: 'text-amber-600', bgActive: 'bg-gradient-to-r from-amber-100 to-amber-50 text-amber-700 border-amber-300', bgInactive: 'text-amber-600' },
  { value: 'delivery' as const, label: 'Delivery', emoji: '🚗', icon: Truck, color: 'text-sky-600', bgActive: 'bg-gradient-to-r from-sky-100 to-sky-50 text-sky-700 border-sky-300', bgInactive: 'text-sky-600' },
  { value: 'drive_thru' as const, label: 'Drive-Thru', emoji: '🏎️', icon: Car, color: 'text-purple-600', bgActive: 'bg-gradient-to-r from-purple-100 to-purple-50 text-purple-700 border-purple-300', bgInactive: 'text-purple-600' },
];

// Category emoji map for cart item thumbnails
const CATEGORY_EMOJI_MAP: Record<string, string> = {
  appetizer: '🥗', main: '🥩', 'main course': '🥩', burger: '🍔', sandwich: '🥪',
  beverage: '🥤', coffee: '☕', tea: '🍵', dessert: '🍰', salad: '🥗',
  pasta: '🍝', pizza: '🍕', seafood: '🦐', soup: '🍲', breakfast: '🥞',
  sides: '🍟', kids: '🧒', bar: '🍸', cocktail: '🍸', wine: '🍷',
};

// Station color map for cart item borders
const STATION_BORDER_COLORS: Record<string, string> = {
  grill: 'border-l-red-500',
  prep: 'border-l-emerald-500',
  bar: 'border-l-amber-500',
};

const STATION_BG_COLORS: Record<string, string> = {
  grill: 'bg-red-50',
  prep: 'bg-emerald-50',
  bar: 'bg-amber-50',
};

// ============ ALLERGEN DOT COLORS ============
const ALLERGEN_COLORS: Record<string, { bg: string; label: string }> = {
  dairy: { bg: 'bg-sky-400', label: 'D' },
  nuts: { bg: 'bg-amber-500', label: 'N' },
  gluten: { bg: 'bg-orange-400', label: 'G' },
  shellfish: { bg: 'bg-rose-400', label: 'S' },
  eggs: { bg: 'bg-yellow-400', label: 'E' },
  soy: { bg: 'bg-emerald-400', label: 'So' },
  fish: { bg: 'bg-blue-400', label: 'F' },
};

function getAllergenDots(allergens: string | null): { key: string; color: string; label: string }[] {
  if (!allergens) return [];
  try {
    const parsed = JSON.parse(allergens);
    const list: string[] = Array.isArray(parsed) ? parsed : typeof parsed === 'string' ? parsed.split(',').map((s: string) => s.trim()) : [];
    return list
      .map((a) => {
        const lower = a.toLowerCase().trim();
        const match = Object.entries(ALLERGEN_COLORS).find(([key]) => lower.includes(key));
        return match ? { key: match[0], color: match[1].bg, label: match[1].label } : { key: a, color: 'bg-gray-400', label: a.charAt(0).toUpperCase() };
      })
      .slice(0, 4);
  } catch {
    return allergens.split(',').slice(0, 4).map((a) => ({
      key: a.trim(),
      color: 'bg-gray-400',
      label: a.trim().charAt(0).toUpperCase(),
    }));
  }
}

// Price range gradient helper
function getPriceGradient(price: number, maxPrice: number): string {
  const ratio = maxPrice > 0 ? price / maxPrice : 0;
  if (ratio > 0.7) return 'from-emerald-100 to-emerald-200/60';
  if (ratio > 0.4) return 'from-emerald-50 to-emerald-100/40';
  return 'from-white to-emerald-50/30';
}

// ============ MODIFIER DIALOG ============
interface ModifierDialogProps {
  item: MenuItem | null;
  categoryName: string;
  open: boolean;
  onClose: () => void;
  onAdd: (cartItem: CartItem) => void;
  editIndex?: number | null;
  existingItem?: CartItem | null;
}

function ModifierDialogInner({
  item,
  categoryName,
  open,
  onClose,
  onAdd,
  editIndex,
  existingItem,
}: ModifierDialogProps) {
  const variants = item?.modifiers.filter((m) => m.type === 'variant') ?? [];
  const addons = item?.modifiers.filter((m) => m.type === 'addon') ?? [];

  // Initialize state from existingItem or defaults
  const getInitialVariant = () => {
    if (existingItem) {
      const exVar = existingItem.selectedModifiers.find((m) => m.type === 'variant');
      if (exVar) return exVar.id;
    }
    return variants.length > 0 ? variants[0].id : '';
  };

  const getInitialAddons = () => {
    if (existingItem) {
      return existingItem.selectedModifiers.filter((m) => m.type === 'addon').map((m) => m.id);
    }
    return [];
  };

  const [selectedVariant, setSelectedVariant] = useState<string>(getInitialVariant);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(getInitialAddons);
  const [notes, setNotes] = useState(existingItem?.notes ?? '');
  const [seatNumber, setSeatNumber] = useState<number | null>(existingItem?.seatNumber ?? null);
  const [hold, setHold] = useState(existingItem?.hold ?? false);

  if (!item) return null;

  const selectedModifiers: Modifier[] = [];
  if (selectedVariant) {
    const v = variants.find((m) => m.id === selectedVariant);
    if (v) selectedModifiers.push(v);
  }
  for (const addonId of selectedAddons) {
    const a = addons.find((m) => m.id === addonId);
    if (a) selectedModifiers.push(a);
  }

  const modifierTotal = selectedModifiers.reduce((sum, m) => sum + m.price, 0);
  const unitPrice = item.price + modifierTotal;

  const handleAdd = () => {
    const cartItem: CartItem = {
      menuItemId: item.id,
      menuItem: item,
      quantity: existingItem?.quantity ?? 1,
      selectedModifiers,
      notes,
      seatNumber,
      hold,
    };
    onAdd(cartItem);
    onClose();
  };

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="sm:max-w-lg w-full sm:w-[480px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {item!.name}
            <Badge variant="outline" className="font-normal">
              {formatCurrency(item!.price)}
            </Badge>
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            {item!.description}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 py-2">
          {/* Variants */}
          {variants.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Choose Option</Label>
              <RadioGroup value={selectedVariant} onValueChange={setSelectedVariant}>
                {variants.map((v) => (
                  <div key={v.id} className="flex items-center space-x-2 rounded-md border p-3 hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value={v.id} id={`v-${v.id}`} />
                    <Label htmlFor={`v-${v.id}`} className="flex-1 cursor-pointer text-sm">
                      {v.name}
                    </Label>
                    {v.price > 0 && (
                      <span className="text-sm text-muted-foreground">+{formatCurrency(v.price)}</span>
                    )}
                  </div>
                ))}
              </RadioGroup>
            </div>
          )}

          {/* Addons */}
          {addons.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Add-ons</Label>
              <div className="space-y-1">
                {addons.map((a) => (
                  <div key={a.id} className="flex items-center space-x-2 rounded-md border p-3 hover:bg-accent/50 transition-colors">
                    <Checkbox
                      id={`a-${a.id}`}
                      checked={selectedAddons.includes(a.id)}
                      onCheckedChange={() => toggleAddon(a.id)}
                    />
                    <Label htmlFor={`a-${a.id}`} className="flex-1 cursor-pointer text-sm">
                      {a.name}
                    </Label>
                    {a.price > 0 && (
                      <span className="text-sm text-muted-foreground">+{formatCurrency(a.price)}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Special Notes</Label>
            <Input
              placeholder="e.g., No onions, extra sauce..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Seat Number */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Seat Number</Label>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((seat) => (
                <Button
                  key={seat}
                  variant={seatNumber === seat ? 'default' : 'outline'}
                  size="sm"
                  className="min-w-[40px] h-10"
                  onClick={() => setSeatNumber(seatNumber === seat ? null : seat)}
                >
                  {seat}
                </Button>
              ))}
            </div>
          </div>

          {/* Hold Toggle */}
          <div className="flex items-center justify-between rounded-md border p-3">
            <div className="flex items-center gap-2">
              <Pause className="h-4 w-4 text-amber-500" />
              <Label className="text-sm font-semibold cursor-pointer">Hold Item</Label>
            </div>
            <Switch checked={hold} onCheckedChange={setHold} />
          </div>
        </div>

        <div className="flex gap-2 mt-4 pt-4 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleAdd} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
            {editIndex != null ? 'Update Item' : `Add to Cart — ${formatCurrency(unitPrice)}`}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ModifierDialog(props: ModifierDialogProps) {
  // Use key to force remount when item changes, ensuring fresh state
  const key = props.open ? `modifier-${props.item?.id}-${props.editIndex ?? 'new'}` : 'closed';
  if (!props.open) return null;
  return <ModifierDialogInner key={key} {...props} />;
}

// ============ RECEIPT GENERATOR ============
function generateReceiptHTML({
  cart,
  subtotal,
  taxAmount,
  discountValue,
  tipAmount,
  total,
  paymentMethod,
  receiptNumber,
  serviceChargeAmount,
}: {
  cart: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountValue: number;
  tipAmount: number;
  total: number;
  paymentMethod: string;
  receiptNumber: string;
  serviceChargeAmount?: number;
}): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const itemRows = cart.map((ci) => {
    const mods = ci.selectedModifiers.length > 0
      ? `<div style="margin-left:16px;font-size:11px;color:#666;">${ci.selectedModifiers.map((m) => m.name).join(', ')}</div>`
      : '';
    const lineTotal = (ci.menuItem.price + ci.selectedModifiers.reduce((s, m) => s + m.price, 0)) * ci.quantity;
    return `<div style="display:flex;justify-content:space-between;"><span>${ci.quantity}x ${ci.menuItem.name}</span><span>$${lineTotal.toFixed(2)}</span></div>${mods}`;
  }).join('');

  const discountRow = discountValue > 0
    ? `<div style="display:flex;justify-content:space-between;color:#16a34a;"><span>Discount</span><span>-$${discountValue.toFixed(2)}</span></div>`
    : '';

  const serviceChargeRow = serviceChargeAmount && serviceChargeAmount > 0
    ? `<div style="display:flex;justify-content:space-between;"><span>Service Charge</span><span>$${serviceChargeAmount.toFixed(2)}</span></div>`
    : '';

  const tipRow = tipAmount > 0
    ? `<div style="display:flex;justify-content:space-between;"><span>Tip</span><span>$${tipAmount.toFixed(2)}</span></div>`
    : '';

  const methodLabel = paymentMethod === 'cash' ? 'CASH' : paymentMethod === 'card' ? 'CREDIT/DEBIT CARD' : 'SPLIT PAYMENT';

  return `<!DOCTYPE html>
<html>
<head>
  <title>Receipt #${receiptNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 12px;
      line-height: 1.5;
      color: #000;
      max-width: 300px;
      margin: 0 auto;
      padding: 10px;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .dashed { border-top: 1px dashed #999; margin: 6px 0; }
    .double-line { border-top: 2px solid #000; margin: 6px 0; }
    .zigzag {
      height: 10px;
      background: linear-gradient(135deg, #fff 33.33%, transparent 33.33%) 0 0,
                  linear-gradient(225deg, #fff 33.33%, transparent 33.33%) 0 0;
      background-size: 10px 10px;
      margin-bottom: 4px;
    }
    @media print {
      body { margin: 0; padding: 5px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="zigzag"></div>
  <div class="center bold" style="font-size:16px;">La Maison</div>
  <div class="center" style="font-size:10px;color:#666;">Fine Dining Experience</div>
  <div class="center" style="font-size:10px;color:#666;">123 Gourmet Avenue, Food City, FC 10001</div>
  <div class="center" style="font-size:10px;color:#666;">(555) 123-4567</div>
  <div class="dashed"></div>
  <div class="center" style="font-size:10px;">Receipt #${receiptNumber}</div>
  <div class="center" style="font-size:10px;">${dateStr} ${timeStr}</div>
  <div class="dashed"></div>
  ${itemRows}
  <div class="dashed"></div>
  <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
  <div style="display:flex;justify-content:space-between;"><span>Tax</span><span>$${taxAmount.toFixed(2)}</span></div>
  ${discountRow}
  ${serviceChargeRow}
  ${tipRow}
  <div class="double-line"></div>
  <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:bold;"><span>TOTAL</span><span>$${total.toFixed(2)}</span></div>
  <div class="dashed"></div>
  <div style="display:flex;justify-content:space-between;"><span>Payment</span><span>${methodLabel}</span></div>
  <div style="display:flex;justify-content:space-between;"><span>Amount Paid</span><span>$${total.toFixed(2)}</span></div>
  <div class="dashed"></div>
  <div class="center" style="margin-top:10px;font-size:11px;">Thank you for dining with us!</div>
  <div class="center" style="font-size:9px;color:#999;margin-top:4px;">Visit us again at www.lamaison.com</div>
  <div class="zigzag" style="margin-top:8px;"></div>
  <div class="no-print center" style="margin-top:20px;">
    <button onclick="window.print()" style="padding:8px 24px;font-size:14px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f9f9f9;">🖨️ Print Receipt</button>
    <button onclick="window.close()" style="padding:8px 24px;font-size:14px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f9f9f9;margin-left:8px;">✕ Close</button>
  </div>
  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`;
}

// ============ PAYMENT DIALOG ============
interface PaymentDialogProps {
  open: boolean;
  onClose: () => void;
  total: number;
  subtotal: number;
  taxAmount: number;
  discountValue: number;
  tipAmount: number;
  cart: CartItem[];
  serviceChargeAmount?: number;
  onPaymentComplete: (method: string, amount: number, tip: number) => void;
}

function PaymentDialog({
  open,
  onClose,
  total,
  subtotal,
  taxAmount,
  discountValue,
  tipAmount,
  cart,
  serviceChargeAmount,
  onPaymentComplete,
}: PaymentDialogProps) {
  const [paymentTab, setPaymentTab] = useState('cash');
  const [cashTendered, setCashTendered] = useState('');
  const [cardTip, setCardTip] = useState('');
  const [splitType, setSplitType] = useState('even');
  const [splitWays, setSplitWays] = useState('2');
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [lastPaymentMethod, setLastPaymentMethod] = useState('');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');

  const receiptNumber = useMemo(() => `RCP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`, [paymentComplete]);

  const cashAmount = parseFloat(cashTendered) || 0;
  const change = cashAmount - total;
  const cardTipAmount = parseFloat(cardTip) || 0;
  const splitNum = parseInt(splitWays) || 2;
  const splitPerPerson = total / splitNum;

  const handlePayment = () => {
    const method = paymentTab === 'cash' ? 'cash' : paymentTab === 'card' ? 'card' : 'split';
    const paidAmount = paymentTab === 'cash' ? total : paymentTab === 'card' ? total + cardTipAmount : total;
    const tip = paymentTab === 'card' ? cardTipAmount : tipAmount;
    setLastPaymentMethod(method);
    onPaymentComplete(method, paidAmount, tip);
    setPaymentComplete(true);
  };

  const handlePrintReceipt = () => {
    const html = generateReceiptHTML({
      cart,
      subtotal,
      taxAmount,
      discountValue,
      tipAmount,
      total,
      paymentMethod: lastPaymentMethod,
      receiptNumber,
      serviceChargeAmount,
    });
    const printWindow = window.open('', '_blank', 'width=400,height=700');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
    } else {
      toast.error('Please allow popups to print receipt');
    }
  };

  const handleEmailReceipt = () => {
    if (!emailAddress.trim()) {
      toast.error('Please enter an email address');
      return;
    }
    toast.success(`Receipt sent to ${emailAddress}`);
    setEmailDialogOpen(false);
    setEmailAddress('');
  };

  const handleClose = () => {
    setPaymentComplete(false);
    setCashTendered('');
    setCardTip('');
    setSplitWays('2');
    setLastPaymentMethod('');
    setEmailDialogOpen(false);
    setEmailAddress('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            {paymentComplete ? 'Payment Complete' : 'Process Payment'}
          </DialogTitle>
          {!paymentComplete && (
            <DialogDescription>
              Total due: <span className="font-bold text-foreground">{formatCurrency(total)}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        {paymentComplete ? (
          <div className="space-y-4 py-4">
            {/* Animated Success Checkmark */}
            <div className="text-center space-y-2">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="mx-auto w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center relative"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
                >
                  <Check className="h-10 w-10 text-emerald-600" />
                </motion.div>
                {/* Confetti dots */}
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, x: 0, y: 0 }}
                    animate={{ scale: [0, 1, 0], x: Math.cos((i * Math.PI) / 4) * 40, y: Math.sin((i * Math.PI) / 4) * 40 }}
                    transition={{ delay: 0.3 + i * 0.05, duration: 0.6 }}
                    className={`absolute w-2 h-2 rounded-full ${['bg-emerald-400', 'bg-amber-400', 'bg-sky-400', 'bg-rose-400', 'bg-purple-400', 'bg-teal-400', 'bg-orange-400', 'bg-pink-400'][i]}`}
                  />
                ))}
              </motion.div>
              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-lg font-semibold"
              >
                Payment Successful
              </motion.h3>
            </div>

            {/* Styled Receipt Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="relative"
            >
              <div className="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-4 font-mono text-xs relative overflow-hidden">
                {/* Receipt top zigzag */}
                <div className="absolute top-0 left-0 right-0 h-3 flex">
                  {[...Array(20)].map((_, i) => (
                    <div key={i} className="flex-1 bg-gray-50" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
                  ))}
                </div>
                <div className="text-center pt-2 pb-3 border-b border-dashed border-gray-300 mb-3">
                  <div className="font-bold text-sm">🍽️ RestaurantOS</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">Receipt #{Math.floor(Math.random() * 9000 + 1000)}</div>
                  <div className="text-[10px] text-gray-400">{new Date().toLocaleString()}</div>
                </div>
                {/* Cart items */}
                <div className="space-y-1 mb-3">
                  {cart.map((ci, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="truncate flex-1">{ci.quantity}x {ci.menuItem.name}</span>
                      <span className="ml-2 shrink-0">{formatCurrency((ci.menuItem.price + ci.selectedModifiers.reduce((s, m) => s + m.price, 0)) * ci.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-gray-300 pt-2 space-y-0.5">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                  <div className="flex justify-between"><span>Tax</span><span>{formatCurrency(taxAmount)}</span></div>
                  {discountValue > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatCurrency(discountValue)}</span></div>}
                  {tipAmount > 0 && <div className="flex justify-between"><span>Tip</span><span>{formatCurrency(tipAmount)}</span></div>}
                  <div className="flex justify-between font-bold text-sm pt-1 border-t border-dashed border-gray-300 mt-1"><span>TOTAL</span><span>{formatCurrency(total)}</span></div>
                </div>
                <div className="text-center mt-3 text-[10px] text-gray-400 border-t border-dashed border-gray-300 pt-2">
                  Thank you for dining with us!
                </div>
              </div>
            </motion.div>
          </div>
        ) : (
          <Tabs value={paymentTab} onValueChange={setPaymentTab}>
            <TabsList className="grid w-full grid-cols-3 h-auto py-2">
              <TabsTrigger value="cash" className="gap-2 flex-col py-2 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                <Banknote className="h-6 w-6" />
                <span className="text-xs font-medium">Cash</span>
              </TabsTrigger>
              <TabsTrigger value="card" className="gap-2 flex-col py-2 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                <CreditCard className="h-6 w-6" />
                <span className="text-xs font-medium">Card</span>
              </TabsTrigger>
              <TabsTrigger value="split" className="gap-2 flex-col py-2 data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                <Users className="h-6 w-6" />
                <span className="text-xs font-medium">Split</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="cash" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Amount Due</Label>
                <div className="text-2xl font-bold">{formatCurrency(total)}</div>
              </div>
              <div className="space-y-2">
                <Label>Amount Tendered</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  className="text-xl h-14"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[total, Math.ceil(total), Math.ceil(total / 5) * 5, Math.ceil(total / 10) * 10, Math.ceil(total / 20) * 20].filter((v, i, a) => a.indexOf(v) === i && v >= total).slice(0, 4).map((amt) => (
                  <Button key={amt} variant="outline" size="sm" onClick={() => setCashTendered(amt.toFixed(2))}>
                    {formatCurrency(amt)}
                  </Button>
                ))}
                <Button variant="outline" size="sm" onClick={() => setCashTendered('50.00')}>
                  $50.00
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCashTendered('100.00')}>
                  $100.00
                </Button>
              </div>
              {cashAmount > 0 && (
                <div className={`text-lg font-semibold ${change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  Change: {formatCurrency(Math.max(0, change))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="card" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Amount Due</Label>
                <div className="text-2xl font-bold">{formatCurrency(total)}</div>
              </div>
              <div className="space-y-2">
                <Label>Add Tip</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={cardTip}
                  onChange={(e) => setCardTip(e.target.value)}
                  className="h-12"
                />
                <div className="flex gap-2">
                  {[15, 18, 20, 25].map((pct) => (
                    <Button
                      key={pct}
                      variant="outline"
                      size="sm"
                      onClick={() => setCardTip(((subtotal + taxAmount) * pct / 100).toFixed(2))}
                    >
                      {pct}%
                    </Button>
                  ))}
                </div>
              </div>
              {cardTipAmount > 0 && (
                <div className="text-lg font-semibold">
                  Total with tip: {formatCurrency(total + cardTipAmount)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="split" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Split Method</Label>
                <RadioGroup value={splitType} onValueChange={setSplitType}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="even" id="split-even" />
                    <Label htmlFor="split-even">Split Evenly</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="seat" id="split-seat" />
                    <Label htmlFor="split-seat">Split by Seat</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="items" id="split-items" />
                    <Label htmlFor="split-items">Split by Items</Label>
                  </div>
                </RadioGroup>
              </div>
              {splitType === 'even' && (
                <div className="space-y-2">
                  <Label>Number of Ways</Label>
                  <div className="flex items-center gap-3">
                    <Select value={splitWays} onValueChange={setSplitWays}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground">people</span>
                  </div>
                  <div className="text-lg font-semibold">
                    Each: {formatCurrency(splitPerPerson)}
                  </div>
                </div>
              )}
              {splitType === 'seat' && (
                <div className="text-sm text-muted-foreground">
                  Payment will be split by seat numbers assigned to items
                </div>
              )}
              {splitType === 'items' && (
                <div className="text-sm text-muted-foreground">
                  Each person pays for their own items
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}

        <DialogFooter>
          {paymentComplete ? (
            <div className="flex flex-col gap-2 w-full">
              <div className="flex gap-2 w-full">
                <Button variant="outline" className="flex-1 gap-1" onClick={handlePrintReceipt}>
                  <Printer className="h-4 w-4" />
                  Print Receipt
                </Button>
                <Button variant="outline" className="flex-1 gap-1" onClick={() => setEmailDialogOpen(true)}>
                  <Mail className="h-4 w-4" />
                  Email Receipt
                </Button>
              </div>
              <Button variant="ghost" className="w-full gap-1 text-muted-foreground" onClick={handleClose}>
                <XCircle className="h-4 w-4" />
                No Receipt
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 w-full">
              <Button variant="outline" className="flex-1" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                onClick={handlePayment}
                disabled={paymentTab === 'cash' && cashAmount < total}
              >
                Complete Payment
              </Button>
            </div>
          )}
        </DialogFooter>

        {/* Email Receipt Dialog */}
        <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Receipt
              </DialogTitle>
              <DialogDescription>
                Enter the email address to send the receipt to
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                type="email"
                placeholder="customer@example.com"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEmailReceipt()}
                className="h-12"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>Cancel</Button>
              <Button className="bg-emerald-600 hover:bg-emerald-700 gap-1" onClick={handleEmailReceipt}>
                <Mail className="h-4 w-4" />
                Send Receipt
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}

// ============ ACTIVE ORDERS PANEL ============
interface ActiveOrdersPanelProps {
  open: boolean;
  onClose: () => void;
}

function ActiveOrdersPanel({ open, onClose }: ActiveOrdersPanelProps) {
  const { orders, fetchOrders, setActiveOrderId, clearCart, addToCart, setOrderType, setSelectedTableId } = useRestaurantStore();
  const [orderTab, setOrderTab] = useState<'active' | 'completed'>('active');

  const handleOpenChange = useCallback((isOpen: boolean) => {
    if (isOpen) {
      fetchOrders();
    }
  }, [fetchOrders]);

  const activeOrders = orders.filter(
    (o) => !['completed', 'cancelled'].includes(o.status)
  );

  const completedOrders = orders.filter(
    (o) => o.status === 'completed'
  );

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    fired: 'bg-orange-100 text-orange-700',
    preparing: 'bg-blue-100 text-blue-700',
    ready: 'bg-emerald-100 text-emerald-700',
    completed: 'bg-gray-100 text-gray-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  const loadOrder = (order: typeof orders[0]) => {
    clearCart();
    setOrderType(order.type);
    setSelectedTableId(order.tableId);
    for (const item of order.items) {
      const modifiers: Modifier[] = item.modifiers
        ? (() => {
            try {
              const parsed = JSON.parse(item.modifiers);
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          })()
        : [];
      addToCart({
        menuItemId: item.menuItemId,
        menuItem: item.menuItem,
        quantity: item.quantity,
        selectedModifiers: modifiers,
        notes: item.notes || '',
        seatNumber: item.seatNumber,
        hold: item.hold,
      });
    }
    setActiveOrderId(order.id);
    onClose();
    toast.success(`Order #${order.orderNumber} loaded`);
  };

  const handleReprintReceipt = (order: typeof orders[0], e: React.MouseEvent) => {
    e.stopPropagation();
    const receiptNumber = `RCP-${order.orderNumber}`;
    const itemRows = order.items.map((item) => {
      let modHtml = '';
      if (item.modifiers) {
        try {
          const parsed = JSON.parse(item.modifiers);
          if (Array.isArray(parsed) && parsed.length > 0) {
            modHtml = `<div style="margin-left:16px;font-size:11px;color:#666;">${parsed.map((m: { name: string }) => m.name).join(', ')}</div>`;
          }
        } catch { /* ignore */ }
      }
      const lineTotal = item.unitPrice * item.quantity;
      return `<div style="display:flex;justify-content:space-between;"><span>${item.quantity}x ${item.menuItem.name}</span><span>$${lineTotal.toFixed(2)}</span></div>${modHtml}`;
    }).join('');

    const discountRow = order.discountValue > 0
      ? `<div style="display:flex;justify-content:space-between;color:#16a34a;"><span>Discount${order.discountLabel ? ` (${order.discountLabel})` : ''}</span><span>-$${order.discountValue.toFixed(2)}</span></div>`
      : '';

    const serviceChargeRow = order.serviceCharge > 0
      ? `<div style="display:flex;justify-content:space-between;"><span>Service Charge</span><span>$${order.serviceCharge.toFixed(2)}</span></div>`
      : '';

    const tipRow = order.tipAmount > 0
      ? `<div style="display:flex;justify-content:space-between;"><span>Tip</span><span>$${order.tipAmount.toFixed(2)}</span></div>`
      : '';

    const methodLabel = order.paymentMethod === 'cash' ? 'CASH' : order.paymentMethod === 'card' ? 'CREDIT/DEBIT CARD' : order.paymentMethod === 'split' ? 'SPLIT PAYMENT' : (order.paymentMethod || 'N/A').toUpperCase();

    const completedDate = order.completedAt ? new Date(order.completedAt) : new Date(order.createdAt);
    const dateStr = completedDate.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const timeStr = completedDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const html = `<!DOCTYPE html>
<html>
<head>
  <title>Receipt #${receiptNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Courier New', Courier, monospace; font-size: 12px; line-height: 1.5; color: #000; max-width: 300px; margin: 0 auto; padding: 10px; }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .dashed { border-top: 1px dashed #999; margin: 6px 0; }
    .double-line { border-top: 2px solid #000; margin: 6px 0; }
    .zigzag { height: 10px; background: linear-gradient(135deg, #fff 33.33%, transparent 33.33%) 0 0, linear-gradient(225deg, #fff 33.33%, transparent 33.33%) 0 0; background-size: 10px 10px; margin-bottom: 4px; }
    @media print { body { margin: 0; padding: 5px; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="zigzag"></div>
  <div class="center bold" style="font-size:16px;">La Maison</div>
  <div class="center" style="font-size:10px;color:#666;">Fine Dining Experience</div>
  <div class="center" style="font-size:10px;color:#666;">123 Gourmet Avenue, Food City, FC 10001</div>
  <div class="center" style="font-size:10px;color:#666;">(555) 123-4567</div>
  <div class="dashed"></div>
  <div class="center" style="font-size:10px;">Receipt #${receiptNumber} (REPRINT)</div>
  <div class="center" style="font-size:10px;">${dateStr} ${timeStr}</div>
  <div class="dashed"></div>
  ${itemRows}
  <div class="dashed"></div>
  <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>$${order.subtotal.toFixed(2)}</span></div>
  <div style="display:flex;justify-content:space-between;"><span>Tax</span><span>$${order.taxAmount.toFixed(2)}</span></div>
  ${discountRow}
  ${serviceChargeRow}
  ${tipRow}
  <div class="double-line"></div>
  <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:bold;"><span>TOTAL</span><span>$${order.total.toFixed(2)}</span></div>
  <div class="dashed"></div>
  <div style="display:flex;justify-content:space-between;"><span>Payment</span><span>${methodLabel}</span></div>
  <div style="display:flex;justify-content:space-between;"><span>Amount Paid</span><span>$${order.total.toFixed(2)}</span></div>
  <div class="dashed"></div>
  <div class="center" style="margin-top:10px;font-size:11px;">Thank you for dining with us!</div>
  <div class="center" style="font-size:9px;color:#999;margin-top:4px;">Visit us again at www.lamaison.com</div>
  <div class="zigzag" style="margin-top:8px;"></div>
  <div class="no-print center" style="margin-top:20px;">
    <button onclick="window.print()" style="padding:8px 24px;font-size:14px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f9f9f9;">🖨️ Print Receipt</button>
    <button onclick="window.close()" style="padding:8px 24px;font-size:14px;cursor:pointer;border:1px solid #ccc;border-radius:4px;background:#f9f9f9;margin-left:8px;">✕ Close</button>
  </div>
  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`;

    const printWindow = window.open('', '_blank', 'width=400,height=700');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
    } else {
      toast.error('Please allow popups to print receipt');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { handleOpenChange(v); if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <List className="h-5 w-5" />
            Orders
          </DialogTitle>
          <DialogDescription>
            {orderTab === 'active'
              ? `${activeOrders.length} active order${activeOrders.length !== 1 ? 's' : ''}`
              : `${completedOrders.length} completed order${completedOrders.length !== 1 ? 's' : ''}`
            }
          </DialogDescription>
        </DialogHeader>

        {/* Tab Toggle */}
        <div className="flex gap-2">
          <Button
            variant={orderTab === 'active' ? 'default' : 'outline'}
            size="sm"
            className={orderTab === 'active' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
            onClick={() => setOrderTab('active')}
          >
            Active ({activeOrders.length})
          </Button>
          <Button
            variant={orderTab === 'completed' ? 'default' : 'outline'}
            size="sm"
            className={orderTab === 'completed' ? 'bg-gray-600 hover:bg-gray-700' : ''}
            onClick={() => setOrderTab('completed')}
          >
            Completed ({completedOrders.length})
          </Button>
        </div>

        <ScrollArea className="max-h-[55vh]">
          {orderTab === 'active' ? (
            activeOrders.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No active orders</div>
            ) : (
              <div className="space-y-2">
                {activeOrders.map((order) => (
                  <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => loadOrder(order)}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">#{order.orderNumber}</span>
                            <Badge className={statusColors[order.status] || ''} variant="secondary">
                              {order.status}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {order.type.replace('_', '-')}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {order.table ? `Table ${order.table.number}` : 'No table'} · {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                            {order.employee ? ` · ${order.employee.name}` : ''}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">{formatCurrency(order.total)}</div>
                          <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'secondary'} className="text-xs">
                            {order.paymentStatus}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )
          ) : (
            completedOrders.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No completed orders</div>
            ) : (
              <div className="space-y-2">
                {completedOrders.map((order) => (
                  <Card key={order.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">#{order.orderNumber}</span>
                            <Badge className={statusColors[order.status] || ''} variant="secondary">
                              {order.status}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {order.type.replace('_', '-')}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {order.table ? `Table ${order.table.number}` : 'No table'} · {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                            {order.employee ? ` · ${order.employee.name}` : ''}
                            {order.completedAt && ` · ${new Date(order.completedAt).toLocaleTimeString()}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <div className="font-semibold">{formatCurrency(order.total)}</div>
                            <Badge variant="outline" className="text-xs">
                              {order.paymentMethod || 'N/A'}
                            </Badge>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 shrink-0"
                            onClick={(e) => handleReprintReceipt(order, e)}
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Receipt
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// ============ SPLIT CHECK DIALOG ============
interface SplitCheckDialogProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountValue: number;
  tipValue: number;
  serviceChargeAmount: number;
  total: number;
  guestCount: number;
  categories: MenuCategory[];
  onPaymentComplete: (method: string, amount: number, tip: number) => void;
}

interface SplitPortion {
  id: number;
  label: string;
  subtotal: number;
  taxShare: number;
  tip: number;
  total: number;
  isPaid: boolean;
  itemIndices: number[];
}

function SplitCheckDialog({
  open,
  onClose,
  cart,
  subtotal,
  taxAmount,
  discountValue,
  tipValue,
  serviceChargeAmount,
  total,
  guestCount,
  categories,
  onPaymentComplete,
}: SplitCheckDialogProps) {
  const [splitMode, setSplitMode] = useState<'equal' | 'byItem' | 'custom'>('equal');
  const [numSplits, setNumSplits] = useState(Math.max(2, guestCount));
  const [itemAssignments, setItemAssignments] = useState<Record<number, number>>({});
  const [customAmounts, setCustomAmounts] = useState<Record<number, string>>({});
  const [paidSplits, setPaidSplits] = useState<Set<number>>(new Set());

  const getItemTotal = (item: CartItem) => {
    return (item.menuItem.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0)) * item.quantity;
  };

  // Compute split portions based on mode
  const splitPortions: SplitPortion[] = useMemo(() => {
    const afterDiscount = subtotal - discountValue;
    const effectiveTotal = afterDiscount + taxAmount + serviceChargeAmount + tipValue;

    if (splitMode === 'equal') {
      const perPerson = effectiveTotal / numSplits;
      const perPersonSubtotal = afterDiscount / numSplits;
      const perPersonTax = taxAmount / numSplits;
      const perPersonTip = tipValue / numSplits;
      const perPersonSC = serviceChargeAmount / numSplits;
      return Array.from({ length: numSplits }, (_, i) => ({
        id: i + 1,
        label: `Guest ${i + 1}`,
        subtotal: perPersonSubtotal,
        taxShare: perPersonTax + perPersonSC,
        tip: perPersonTip,
        total: perPerson,
        isPaid: paidSplits.has(i + 1),
        itemIndices: [],
      }));
    }

    if (splitMode === 'byItem') {
      const splits: SplitPortion[] = Array.from({ length: numSplits }, (_, i) => ({
        id: i + 1,
        label: `Guest ${i + 1}`,
        subtotal: 0,
        taxShare: 0,
        tip: 0,
        total: 0,
        isPaid: paidSplits.has(i + 1),
        itemIndices: [] as number[],
      }));

      cart.forEach((item, idx) => {
        const guestNum = itemAssignments[idx] ?? 0;
        const itemTotal = getItemTotal(item);
        if (guestNum > 0 && guestNum <= numSplits) {
          splits[guestNum - 1].itemIndices.push(idx);
          splits[guestNum - 1].subtotal += itemTotal;
        }
      });

      // Distribute tax and tip proportionally
      const totalAssigned = splits.reduce((s, sp) => s + sp.subtotal, 0);
      splits.forEach((sp) => {
        const ratio = totalAssigned > 0 ? sp.subtotal / totalAssigned : 0;
        sp.taxShare = (taxAmount + serviceChargeAmount) * ratio;
        sp.tip = tipValue * ratio;
        sp.total = sp.subtotal + sp.taxShare + sp.tip;
      });

      return splits;
    }

    // Custom mode
    const customTotals: Record<number, number> = {};
    for (let i = 1; i <= numSplits; i++) {
      const amt = parseFloat(customAmounts[i] || '0');
      customTotals[i] = amt;
    }

    return Array.from({ length: numSplits }, (_, i) => {
      const customAmt = customTotals[i + 1] || 0;
      const ratio = effectiveTotal > 0 ? customAmt / effectiveTotal : 0;
      return {
        id: i + 1,
        label: `Guest ${i + 1}`,
        subtotal: customAmt / (1 + (taxAmount + serviceChargeAmount) / (afterDiscount || 1)),
        taxShare: customAmt * ((taxAmount + serviceChargeAmount) / (effectiveTotal || 1)),
        tip: customAmt * (tipValue / (effectiveTotal || 1)),
        total: customAmt,
        isPaid: paidSplits.has(i + 1),
        itemIndices: [],
      };
    });
  }, [splitMode, numSplits, cart, itemAssignments, customAmounts, paidSplits, subtotal, discountValue, taxAmount, serviceChargeAmount, tipValue, total]);

  const totalPaid = splitPortions.filter((s) => s.isPaid).reduce((s, sp) => s + sp.total, 0);
  const remainingAmount = total - totalPaid;
  const unassignedItemCount = splitMode === 'byItem' ? cart.filter((_, idx) => !itemAssignments[idx]).length : 0;

  const handlePaySplit = (splitId: number) => {
    setPaidSplits((prev) => new Set([...prev, splitId]));
    toast.success(`Guest ${splitId} payment recorded`);
  };

  const handleCompleteAll = () => {
    onPaymentComplete('split', total, tipValue);
    onClose();
  };

  const handleAssignAllRemaining = () => {
    const newAssignments = { ...itemAssignments };
    let currentGuest = 1;
    cart.forEach((_, idx) => {
      if (!newAssignments[idx]) {
        newAssignments[idx] = currentGuest;
        currentGuest = currentGuest % numSplits + 1;
      }
    });
    setItemAssignments(newAssignments);
    toast.success('All items assigned');
  };

  const getCategoryEmoji = (menuItemId: string): string => {
    for (const cat of categories) {
      if (cat.items.some((i) => i.id === menuItemId)) {
        const lower = cat.name.toLowerCase();
        for (const [key, emoji] of Object.entries(CATEGORY_EMOJI_MAP)) {
          if (lower.includes(key)) return emoji;
        }
        return cat.icon || '🍽️';
      }
    }
    return '🍽️';
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Split className="h-5 w-5 text-emerald-600" />
            Split Check
          </DialogTitle>
          <DialogDescription>
            Total: <span className="font-bold text-foreground">{formatCurrency(total)}</span>
            {remainingAmount < total && (
              <span className="ml-2 text-emerald-600">· {formatCurrency(remainingAmount)} remaining</span>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Split Mode Tabs */}
        <div className="flex gap-2">
          {[
            { mode: 'equal' as const, label: 'Split Equally', icon: Users, activeClass: 'bg-emerald-600 hover:bg-emerald-700' },
            { mode: 'byItem' as const, label: 'Split by Item', icon: ShoppingBag, activeClass: 'bg-amber-600 hover:bg-amber-700' },
            { mode: 'custom' as const, label: 'Custom Amount', icon: HandCoins, activeClass: 'bg-sky-600 hover:bg-sky-700' },
          ].map(({ mode, label, icon: Icon, activeClass }) => (
            <Button
              key={mode}
              variant={splitMode === mode ? 'default' : 'outline'}
              size="sm"
              className={`gap-1.5 flex-1 ${splitMode === mode ? activeClass : ''}`}
              onClick={() => setSplitMode(mode)}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </Button>
          ))}
        </div>

        {/* Number of Splits Selector */}
        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
          <Label className="text-sm font-semibold shrink-0">Number of Guests:</Label>
          <div className="flex gap-1.5">
            {[2, 3, 4, 5, 6].map((n) => (
              <Button
                key={n}
                variant={numSplits === n ? 'default' : 'outline'}
                size="sm"
                className={`w-9 h-9 p-0 ${numSplits === n ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                onClick={() => setNumSplits(n)}
              >
                {n}
              </Button>
            ))}
            <Select value={String(numSplits)} onValueChange={(v) => setNumSplits(Number(v))}>
              <SelectTrigger className="w-16 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 19 }, (_, i) => i + 2).map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <ScrollArea className="max-h-[50vh]">
          {/* Split Equally - Visual Grid */}
          {splitMode === 'equal' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-1">
              {splitPortions.map((sp) => (
                <motion.div
                  key={sp.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: sp.id * 0.05 }}
                  className={`relative rounded-xl border-2 p-4 transition-all ${
                    sp.isPaid
                      ? 'border-emerald-300 bg-emerald-50'
                      : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-md'
                  }`}
                >
                  {sp.isPaid && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    </div>
                  )}
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <UserPlus className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm">Guest {sp.id}</span>
                    </div>
                    <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                      {formatCurrency(sp.total)}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 space-y-0.5">
                      <div>Sub: {formatCurrency(sp.subtotal)}</div>
                      <div>Tax: {formatCurrency(sp.taxShare)}</div>
                      {sp.tip > 0 && <div>Tip: {formatCurrency(sp.tip)}</div>}
                    </div>
                    {!sp.isPaid && (
                      <Button
                        size="sm"
                        className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 text-xs"
                        onClick={() => handlePaySplit(sp.id)}
                      >
                        Pay Split
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Split by Item */}
          {splitMode === 'byItem' && (
            <div className="space-y-3 p-1">
              {/* Guest Tabs Summary */}
              <div className="flex gap-1.5 overflow-x-auto pb-2">
                {splitPortions.map((sp) => (
                  <div
                    key={sp.id}
                    className={`shrink-0 rounded-lg border px-3 py-2 text-center min-w-[90px] transition-colors ${
                      sp.isPaid ? 'border-emerald-300 bg-emerald-50' :
                      sp.itemIndices.length > 0 ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">Guest {sp.id}</div>
                    <div className="text-sm font-bold tabular-nums">{formatCurrency(sp.total)}</div>
                    <div className="text-[10px] text-muted-foreground">{sp.itemIndices.length} item{sp.itemIndices.length !== 1 ? 's' : ''}</div>
                  </div>
                ))}
              </div>

              {unassignedItemCount > 0 && (
                <div className="flex items-center justify-between p-2 bg-amber-50 border border-amber-200 rounded-lg">
                  <span className="text-xs text-amber-700 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {unassignedItemCount} unassigned item{unassignedItemCount !== 1 ? 's' : ''}
                  </span>
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleAssignAllRemaining}>
                    Assign All Remaining
                  </Button>
                </div>
              )}

              {/* Item Assignment List */}
              <div className="space-y-1.5">
                {cart.map((item, idx) => {
                  const assignedGuest = itemAssignments[idx];
                  const emoji = getCategoryEmoji(item.menuItemId);
                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${
                        assignedGuest ? 'bg-white border-gray-200' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm shrink-0">
                        {emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{item.menuItem.name}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(getItemTotal(item))}</div>
                      </div>
                      <Select
                        value={assignedGuest ? String(assignedGuest) : ''}
                        onValueChange={(v) => setItemAssignments((prev) => ({ ...prev, [idx]: Number(v) }))}
                      >
                        <SelectTrigger className="w-28 h-8 text-xs">
                          <SelectValue placeholder="Assign..." />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: numSplits }, (_, i) => i + 1).map((n) => (
                            <SelectItem key={n} value={String(n)}>Guest {n}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Amount */}
          {splitMode === 'custom' && (
            <div className="space-y-3 p-1">
              <div className="text-xs text-muted-foreground mb-2">
                Enter custom amounts for each guest. Remaining amount will be adjusted on the last guest.
              </div>
              {Array.from({ length: numSplits }, (_, i) => i + 1).map((guestNum) => {
                const isPaid = paidSplits.has(guestNum);
                const enteredTotal = Array.from({ length: numSplits }, (_, j) => j + 1)
                  .filter((n) => n !== numSplits)
                  .reduce((s, n) => s + (parseFloat(customAmounts[n] || '0')), 0);

                return (
                  <div
                    key={guestNum}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      isPaid ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <UserPlus className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm w-16">Guest {guestNum}</span>
                    </div>
                    {guestNum === numSplits ? (
                      <div className="flex-1 text-right">
                        <span className="text-sm text-muted-foreground">Remaining: </span>
                        <span className="font-bold text-emerald-700 tabular-nums">
                          {formatCurrency(Math.max(0, total - enteredTotal))}
                        </span>
                      </div>
                    ) : (
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={customAmounts[guestNum] || ''}
                        onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [guestNum]: e.target.value }))}
                        className="flex-1 h-9"
                      />
                    )}
                    {!isPaid && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0 text-xs"
                        onClick={() => handlePaySplit(guestNum)}
                      >
                        Pay
                      </Button>
                    )}
                    {isPaid && <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Split Summary Footer */}
        <div className="border-t pt-3 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-bold">{formatCurrency(total)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Paid</span>
            <span className="font-semibold text-emerald-600">{formatCurrency(totalPaid)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Remaining</span>
            <span className={`font-semibold ${remainingAmount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {formatCurrency(remainingAmount)}
            </span>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              onClick={handleCompleteAll}
              disabled={remainingAmount > 0 && paidSplits.size < splitPortions.length}
            >
              Complete All Payments
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============ CART ITEM ROW ============
interface CartItemRowProps {
  item: CartItem;
  index: number;
  station: string;
  categoryEmoji: string;
  isDineIn: boolean;
  guestCount: number;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  onUpdateQuantity: (index: number, qty: number) => void;
  onMoveToSeat: (index: number, seat: number) => void;
}

function CartItemRow({ item, index, station, categoryEmoji, isDineIn, guestCount, onEdit, onRemove, onUpdateQuantity, onMoveToSeat }: CartItemRowProps) {
  const modifierNames = item.selectedModifiers.map((m) => m.name).join(', ');
  const itemTotal = (item.menuItem.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0)) * item.quantity;
  const borderColor = STATION_BORDER_COLORS[station] || 'border-l-muted-foreground';
  const bgColor = STATION_BG_COLORS[station] || '';

  // Seat number badge colors
  const seatColors = [
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-amber-100 text-amber-700',
    'bg-purple-100 text-purple-700',
    'bg-rose-100 text-rose-700',
    'bg-teal-100 text-teal-700',
  ];
  const seatColor = item.seatNumber ? seatColors[(item.seatNumber - 1) % seatColors.length] : '';

  const [showSeatPicker, setShowSeatPicker] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.15 }}
      className={`group relative flex items-start gap-2 p-3 rounded-lg cursor-pointer border-l-[3px] ${borderColor} ${bgColor} hover:shadow-sm transition-all`}
    >
      {/* Item number badge */}
      <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
        <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 bg-slate-100 text-slate-500 font-mono">
          {index + 1}
        </Badge>
        {/* Category emoji thumbnail */}
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center text-xs shadow-sm">
          {categoryEmoji}
        </div>
      </div>

      <div className="flex-1 min-w-0" onClick={() => onEdit(index)}>
        <div className="flex items-center gap-1.5">
          {item.seatNumber && (
            <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${seatColor}`}>
              S{item.seatNumber}
            </Badge>
          )}
          <span className="font-medium text-sm truncate">{item.menuItem.name}</span>
          {item.hold && (
            <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs shrink-0">
              <Pause className="h-3 w-3 mr-1" />
              HOLD
            </Badge>
          )}
        </div>
        {modifierNames && (
          <div className="text-[11px] text-muted-foreground/70 mt-0.5 truncate">{modifierNames}</div>
        )}
        {item.notes && (
          <div className="text-[11px] text-amber-600 mt-0.5 truncate">📝 {item.notes}</div>
        )}
      </div>

      {/* Action buttons column */}
      <div className="flex flex-col items-end gap-1 shrink-0">
        {/* Edit modifiers + Move to seat row */}
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50"
            onClick={(e) => { e.stopPropagation(); onEdit(index); }}
            title="Edit modifiers"
          >
            <Pencil className="h-3 w-3" />
          </Button>
          {isDineIn && guestCount > 1 && (
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-sky-600 hover:bg-sky-50"
                onClick={(e) => { e.stopPropagation(); setShowSeatPicker(!showSeatPicker); }}
                title="Move to seat"
              >
                <MoveRight className="h-3 w-3" />
              </Button>
              {showSeatPicker && (
                <div className="absolute right-0 top-full mt-1 bg-white border rounded-lg shadow-lg p-2 z-20 min-w-[120px]">
                  <div className="text-[10px] font-semibold text-muted-foreground mb-1">Move to Seat</div>
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: Math.min(guestCount, 12) }, (_, i) => i + 1).map((seat) => (
                      <Button
                        key={seat}
                        variant={item.seatNumber === seat ? 'default' : 'outline'}
                        size="sm"
                        className={`h-7 w-7 p-0 text-xs ${item.seatNumber === seat ? 'bg-emerald-600' : ''}`}
                        onClick={(e) => { e.stopPropagation(); onMoveToSeat(index, seat); setShowSeatPicker(false); }}
                      >
                        {seat}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-[10px]"
                      onClick={(e) => { e.stopPropagation(); onMoveToSeat(index, 0 as unknown as number); setShowSeatPicker(false); }}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quantity controls + price + delete */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => { e.stopPropagation(); onUpdateQuantity(index, item.quantity - 1); }}
            disabled={item.quantity <= 1}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <span className="w-5 text-center text-xs font-medium">{item.quantity}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => { e.stopPropagation(); onUpdateQuantity(index, item.quantity + 1); }}
          >
            <Plus className="h-3 w-3" />
          </Button>
          <span className="text-xs font-medium w-14 text-right">{formatCurrency(itemTotal)}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={(e) => { e.stopPropagation(); onRemove(index); }}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ============ MAIN POS TERMINAL ============
export default function POSTerminal() {
  const {
    categories,
    tables,
    orders,
    cart,
    orderType,
    selectedTableId,
    activeOrderId,
    currentEmployeeId,
    employees,
    addToCart,
    removeFromCart,
    updateCartItem,
    clearCart,
    setOrderType,
    setSelectedTableId,
    setActiveOrderId,
    setCurrentEmployeeId,
    fetchOrders,
    fetchTables,
    fetchMenu,
    fetchEmployees,
  } = useRestaurantStore();

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [modifierItem, setModifierItem] = useState<{ item: MenuItem; categoryName: string } | null>(null);
  const [modifierOpen, setModifierOpen] = useState(false);
  const [editCartIndex, setEditCartIndex] = useState<number | null>(null);
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [discountValue, setDiscountValue] = useState(0);
  const [customDiscount, setCustomDiscount] = useState('');
  const [tipValue, setTipValue] = useState(0);
  const [customTip, setCustomTip] = useState('');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [activeOrdersOpen, setActiveOrdersOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [floorPlanOpen, setFloorPlanOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [discountDialogType, setDiscountDialogType] = useState<'percent' | 'amount'>('percent');
  const [discountDialogValue, setDiscountDialogValue] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [orderNoteDialogOpen, setOrderNoteDialogOpen] = useState(false);
  const [serviceChargeEnabled, setServiceChargeEnabled] = useState(false);
  const [serviceChargePercent, setServiceChargePercent] = useState(18);
  const [guestCount, setGuestCount] = useState(1);
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [splitCheckOpen, setSplitCheckOpen] = useState(false);
  const [searchCategoryFilter, setSearchCategoryFilter] = useState<string | null>(null);

  // Clock tick for staff bar
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch data on mount
  useEffect(() => {
    fetchMenu();
    fetchTables();
    fetchOrders();
    fetchEmployees();
  }, [fetchMenu, fetchTables, fetchOrders, fetchEmployees]);

  // Set first category as default
  useEffect(() => {
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // Computed values
  const subtotal = cart.reduce((sum, item) => {
    const modPrice = item.selectedModifiers.reduce((s, m) => s + m.price, 0);
    return sum + (item.menuItem.price + modPrice) * item.quantity;
  }, 0);

  const discountAmount = discountType === 'percent'
    ? subtotal * (discountValue / 100)
    : discountValue;

  const afterDiscount = subtotal - discountAmount;
  const taxAmount = afterDiscount * TAX_RATE;
  const serviceChargeAmount = serviceChargeEnabled ? subtotal * (serviceChargePercent / 100) : 0;
  const total = afterDiscount + taxAmount + tipValue + serviceChargeAmount;

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Filter menu items
  const filteredItems = useMemo(() => {
    let items: MenuItem[] = [];
    if (searchQuery.trim()) {
      // When searching, search across ALL categories
      const q = searchQuery.toLowerCase();
      items = categories.flatMap((c) =>
        c.items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            (item.description && item.description.toLowerCase().includes(q))
        )
      );
    } else {
      const category = categories.find((c) => c.id === (searchCategoryFilter || selectedCategoryId));
      if (category) items = category.items;
    }
    return items;
  }, [categories, selectedCategoryId, searchQuery, searchCategoryFilter]);

  // Search result categories for filter chips
  const searchResultCategories = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const catIds = new Set<string>();
    categories.forEach((c) => {
      if (c.items.some((item) => item.name.toLowerCase().includes(q) || (item.description && item.description.toLowerCase().includes(q)))) {
        catIds.add(c.id);
      }
    });
    return categories.filter((c) => catIds.has(c.id));
  }, [categories, searchQuery]);

  // Handle adding item to cart
  const handleItemClick = useCallback((item: MenuItem, categoryName: string) => {
    if (!item.isAvailable) {
      toast.error(`${item.name} is currently unavailable`);
      return;
    }
    if (item.modifiers.length > 0) {
      setModifierItem({ item, categoryName });
      setEditCartIndex(null);
      setModifierOpen(true);
    } else {
      addToCart({
        menuItemId: item.id,
        menuItem: item,
        quantity: 1,
        selectedModifiers: [],
        notes: '',
        seatNumber: null,
        hold: false,
      });
      toast.success(`${item.name} added to cart`);
    }
  }, [addToCart]);

  // Handle modifier dialog add
  const handleModifierAdd = useCallback((cartItem: CartItem) => {
    if (editCartIndex !== null) {
      updateCartItem(editCartIndex, cartItem);
      toast.success('Item updated');
    } else {
      addToCart(cartItem);
      toast.success(`${cartItem.menuItem.name} added to cart`);
    }
    setEditCartIndex(null);
  }, [editCartIndex, addToCart, updateCartItem]);

  // Handle cart item edit
  const handleEditCartItem = useCallback((index: number) => {
    const item = cart[index];
    const cat = categories.find((c) => c.id === item.menuItem.categoryId);
    setModifierItem({ item: item.menuItem, categoryName: cat?.name || '' });
    setEditCartIndex(index);
    setModifierOpen(true);
  }, [cart, categories]);

  // Handle quantity update
  const handleUpdateQuantity = useCallback((index: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(index);
    } else {
      updateCartItem(index, { quantity: qty });
    }
  }, [removeFromCart, updateCartItem]);

  // Handle move to seat
  const handleMoveToSeat = useCallback((index: number, seat: number) => {
    if (seat === 0) {
      updateCartItem(index, { seatNumber: null });
    } else {
      updateCartItem(index, { seatNumber: seat });
    }
    toast.success(seat === 0 ? 'Seat cleared' : `Moved to seat ${seat}`);
  }, [updateCartItem]);

  // Station routing
  const getStation = useCallback((menuItemId: string): string => {
    for (const cat of categories) {
      if (cat.items.some((i) => i.id === menuItemId)) {
        return getStationForCategory(cat.name);
      }
    }
    return 'prep';
  }, [categories]);

  // Create / update order
  const createOrder = useCallback(async (fireStatus: 'pending' | 'fired') => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    if (orderType === 'dine_in' && !selectedTableId) {
      toast.error('Please select a table for dine-in orders');
      return;
    }

    setIsSubmitting(true);
    try {
      const orderItems = cart.map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice: item.menuItem.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0),
        modifiers: JSON.stringify(item.selectedModifiers.map((m) => ({ name: m.name, type: m.type, price: m.price }))),
        notes: item.notes || null,
        seatNumber: item.seatNumber || null,
        hold: item.hold,
        station: getStation(item.menuItemId),
        status: item.hold ? 'pending' : fireStatus,
      }));

      if (activeOrderId) {
        // Update existing order
        const res = await fetch(`/api/orders/${activeOrderId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: fireStatus,
            subtotal,
            taxAmount,
            discountValue: discountAmount,
            tipAmount: tipValue,
            total,
            paymentStatus: 'unpaid',
          }),
        });
        if (!res.ok) throw new Error('Failed to update order');
        toast.success(fireStatus === 'fired' ? 'Order fired to kitchen!' : 'Order updated');
      } else {
        // Create new order
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: orderType,
            tableId: orderType === 'dine_in' ? selectedTableId : null,
            employeeId: currentEmployeeId,
            items: orderItems,
            status: fireStatus,
            discountType: discountType === 'percent' ? 'percent' : 'fixed',
            discountValue: discountAmount,
            discountLabel: discountValue > 0 ? `${discountType === 'percent' ? discountValue + '%' : formatCurrency(discountValue)} off` : null,
            tipAmount: tipValue,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error('Failed to create order');
        setActiveOrderId(data.id);
        toast.success(fireStatus === 'fired' ? 'Order fired to kitchen!' : 'Order created');
      }

      fetchOrders();
      fetchTables();
    } catch (err) {
      console.error(err);
      toast.error('Failed to process order');
    } finally {
      setIsSubmitting(false);
    }
  }, [cart, orderType, selectedTableId, currentEmployeeId, activeOrderId, subtotal, taxAmount, discountAmount, discountValue, discountType, tipValue, total, getStation, setActiveOrderId, fetchOrders, fetchTables]);

  // Handle payment complete
  const handlePaymentComplete = useCallback(async (method: string, amount: number, tip: number) => {
    try {
      // First ensure order exists
      if (!activeOrderId && cart.length > 0) {
        await createOrder('fired');
      }

      const orderId = useRestaurantStore.getState().activeOrderId;
      if (orderId) {
        // Update order payment status
        await fetch(`/api/orders/${orderId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentStatus: 'paid',
            paymentMethod: method,
            tipAmount: tip,
            status: 'completed',
            total: amount,
          }),
        });
      }

      // Record cash entry
      if (currentEmployeeId) {
        await fetch('/api/cash', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeId: currentEmployeeId,
            type: 'sale',
            amount: amount,
            note: `Order payment - ${method}`,
          }),
        });
      }

      toast.success('Payment processed successfully');
      clearCart();
      setActiveOrderId(null);
      setDiscountValue(0);
      setTipValue(0);
      fetchOrders();
      fetchTables();
    } catch (err) {
      console.error(err);
      toast.error('Payment processing failed');
    }
  }, [activeOrderId, cart, createOrder, currentEmployeeId, clearCart, setActiveOrderId, fetchOrders, fetchTables]);

  // Clear order
  const handleClearOrder = useCallback(() => {
    clearCart();
    setActiveOrderId(null);
    setSelectedTableId(null);
    setDiscountValue(0);
    setTipValue(0);
    setCustomDiscount('');
    setCustomTip('');
    setOrderNote('');
    setServiceChargeEnabled(false);
    setGuestCount(1);
    toast.success('Order cleared');
  }, [clearCart, setActiveOrderId, setSelectedTableId]);

  // Discount helpers
  const applyDiscountPreset = (val: number) => {
    setDiscountType('percent');
    setDiscountValue(val);
    setCustomDiscount('');
  };

  const applyCustomDiscount = () => {
    const val = parseFloat(customDiscount) || 0;
    if (val > 0) {
      setDiscountType('amount');
      setDiscountValue(val);
    }
  };

  // Tip helpers
  const applyTipPreset = (pct: number) => {
    setTipValue(subtotal * (pct / 100));
    setCustomTip('');
  };

  const applyCustomTip = () => {
    const val = parseFloat(customTip) || 0;
    if (val >= 0) {
      setTipValue(val);
    }
  };

  // Available tables for dine-in
  const availableTables = tables.filter(
    (t) => t.status === 'open' || t.status === 'needs_cleaning' || t.id === selectedTableId
  );

  // Current employee
  const currentEmployee = employees.find((e) => e.id === currentEmployeeId);

  // Suggested items for "frequently ordered together" (3 random items from other categories)
  const suggestedItems = useMemo(() => {
    const currentCat = categories.find((c) => c.id === selectedCategoryId);
    const otherCategories = categories.filter((c) => c.id !== selectedCategoryId);
    const allOtherItems = otherCategories.flatMap((c) => c.items.filter((i) => i.isAvailable));
    const shuffled = [...allOtherItems].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 3);
  }, [categories, selectedCategoryId]);

  // Max price in current category for gradient calculation
  const maxPriceInCategory = useMemo(() => {
    const category = categories.find((c) => c.id === selectedCategoryId);
    if (!category || category.items.length === 0) return 30;
    return Math.max(...category.items.map((i) => i.price));
  }, [categories, selectedCategoryId]);

  // Reorder Last - loads items from the last completed order
  const handleReorderLast = useCallback(async () => {
    const completedOrders = orders
      .filter((o) => o.status === 'completed')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (completedOrders.length === 0) {
      toast.info('No previous orders found');
      return;
    }
    const lastOrder = completedOrders[0];
    clearCart();
    for (const item of lastOrder.items) {
      const modifiers: Modifier[] = item.modifiers
        ? (() => {
            try {
              const parsed = JSON.parse(item.modifiers);
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          })()
        : [];
      addToCart({
        menuItemId: item.menuItemId,
        menuItem: item.menuItem,
        quantity: item.quantity,
        selectedModifiers: modifiers,
        notes: item.notes || '',
        seatNumber: item.seatNumber,
        hold: false,
      });
    }
    toast.success(`Loaded order #${lastOrder.orderNumber} items`);
  }, [orders, clearCart, addToCart]);

  // ============ RENDER ============
  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      {/* Staff Operations Bar */}
      <div className="bg-slate-800 text-white px-4 py-1.5 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-emerald-400" />
            {currentEmployee ? (
              <div className="relative">
                <button
                  className="flex items-center gap-1 hover:text-emerald-300 transition-colors"
                  onClick={() => setStaffDropdownOpen(!staffDropdownOpen)}
                >
                  <span className="font-medium">{currentEmployee.name}</span>
                  <ChevronDown className={`h-3 w-3 transition-transform ${staffDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {staffDropdownOpen && (
                  <div className="absolute top-full left-0 mt-1 bg-slate-700 rounded-md shadow-lg z-50 min-w-[160px] py-1 border border-slate-600">
                    {employees.filter((e) => e.isActive && e.id !== currentEmployeeId).map((emp) => (
                      <button
                        key={emp.id}
                        className="w-full text-left px-3 py-1.5 hover:bg-slate-600 transition-colors text-xs"
                        onClick={() => { setCurrentEmployeeId(emp.id); setStaffDropdownOpen(false); toast.success(`Switched to ${emp.name}`); }}
                      >
                        {emp.name} <span className="text-slate-400">({emp.role})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-slate-400">Not logged in</span>
            )}
          </div>
          {currentEmployee && (
            <Badge variant="secondary" className="text-[10px] h-4 bg-slate-700 text-slate-300 hover:bg-slate-600">
              {currentEmployee.role}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            className="flex items-center gap-1 text-slate-400 hover:text-emerald-400 transition-colors"
            onClick={() => toast.success(currentEmployee ? 'Clocked in' : 'Please log in first')}
          >
            <LogIn className="h-3 w-3" />
            <span className="hidden sm:inline">Clock In</span>
          </button>
          <button
            className="flex items-center gap-1 text-slate-400 hover:text-rose-400 transition-colors"
            onClick={() => toast.success('Clocked out')}
          >
            <LogOut className="h-3 w-3" />
            <span className="hidden sm:inline">Clock Out</span>
          </button>
          <div className="text-slate-300 font-mono tabular-nums">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>
      </div>
      {/* Top Bar */}
      <div className="border-b bg-card px-4 py-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <ChefHat className="h-6 w-6 text-emerald-600" />
          <h1 className="text-lg font-bold">POS Terminal</h1>
          {activeOrderId && (
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
              Order Active
            </Badge>
          )}
          {/* Active Orders Indicator */}
          {(() => {
            const activeCount = orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length;
            if (activeCount === 0) return null;
            return (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="relative">
                  <Clock className="h-4 w-4" />
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500" />
                  </span>
                </div>
                <span className="hidden sm:inline font-medium">{activeCount} active</span>
              </div>
            );
          })()}
        </div>
        <div className="flex items-center gap-2">
          {orderType === 'dine_in' && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={() => setFloorPlanOpen(true)}
            >
              <Map className="h-4 w-4" />
              <span className="hidden sm:inline">Floor Plan</span>
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-1" onClick={() => setActiveOrdersOpen(true)}>
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Orders</span>
            {orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length > 0 && (
              <Badge variant="destructive" className="h-5 w-5 p-0 text-xs flex items-center justify-center">
                {orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).length}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT PANEL - Menu Browser */}
        <div className="flex-1 flex flex-col min-w-0 lg:w-[60%]">
          {/* Order Type Tabs - with tinted gradient backgrounds and emoji prefixes */}
          <div className="border-b bg-card px-3 py-2 shrink-0">
            <div className="flex gap-1">
              {ORDER_TYPES.map((ot) => {
                const isActive = orderType === ot.value;
                return (
                  <Button
                    key={ot.value}
                    variant="outline"
                    size="sm"
                    className={`gap-1.5 flex-1 transition-all ${
                      isActive
                        ? ot.bgActive + ' border font-semibold shadow-sm'
                        : 'border-transparent hover:bg-accent/50 ' + ot.bgInactive
                    }`}
                    onClick={() => setOrderType(ot.value)}
                  >
                    <span className="text-sm">{ot.emoji}</span>
                    <span className="hidden sm:inline">{ot.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeOrderType"
                        className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-current opacity-40"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-3 py-2 border-b shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10"
              />
              {searchQuery && (
                <div className="absolute right-10 top-1/2 -translate-y-1/2">
                  <Badge variant="secondary" className="text-[10px] h-5">
                    {filteredItems.length} result{filteredItems.length !== 1 ? 's' : ''}
                  </Badge>
                </div>
              )}
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                  onClick={() => { setSearchQuery(''); setSearchCategoryFilter(null); }}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
            {/* Category filter chips when searching */}
            {searchQuery.trim() && searchResultCategories.length > 1 && (
              <div className="flex gap-1 mt-1.5 overflow-x-auto">
                <Button
                  variant={!searchCategoryFilter ? 'default' : 'outline'}
                  size="sm"
                  className={`h-6 text-[10px] px-2 shrink-0 ${!searchCategoryFilter ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                  onClick={() => setSearchCategoryFilter(null)}
                >
                  All
                </Button>
                {searchResultCategories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant={searchCategoryFilter === cat.id ? 'default' : 'outline'}
                    size="sm"
                    className={`h-6 text-[10px] px-2 gap-1 shrink-0 ${searchCategoryFilter === cat.id ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                    onClick={() => setSearchCategoryFilter(cat.id)}
                  >
                    <span>{getCategoryIcon(cat.icon)}</span>
                    {cat.name}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Category Buttons */}
          <div className="border-b px-3 py-2 shrink-0">
            <ScrollArea className="w-full">
              <div className="flex gap-2 pb-1">
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant={selectedCategoryId === cat.id ? 'default' : 'outline'}
                    size="sm"
                    className={`shrink-0 gap-1.5 whitespace-nowrap ${selectedCategoryId === cat.id ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                    onClick={() => setSelectedCategoryId(cat.id)}
                  >
                    <span>{getCategoryIcon(cat.icon)}</span>
                    {cat.name}
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Menu Items Grid - Enhanced cards with category emoji, prep time, gradient, allergen dots, 86'd overlay */}
          <ScrollArea className="flex-1">
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredItems.map((item) => {
                const cat = categories.find((c) => c.id === item.categoryId);
                const allergenDots = getAllergenDots(item.allergens);
                const priceGradient = getPriceGradient(item.price, maxPriceInCategory);
                // Highlight matching text in item name
                const itemName = searchQuery.trim() ? (() => {
                  const q = searchQuery.toLowerCase();
                  const idx = item.name.toLowerCase().indexOf(q);
                  if (idx === -1) return item.name;
                  return (
                    <>
                      {item.name.substring(0, idx)}
                      <mark className="bg-amber-200 text-foreground rounded-sm px-0.5">{item.name.substring(idx, idx + searchQuery.length)}</mark>
                      {item.name.substring(idx + searchQuery.length)}
                    </>
                  );
                })() : item.name;
                return (
                  <motion.button
                    key={item.id}
                    whileHover={item.isAvailable ? { scale: 1.02, y: -2 } : {}}
                    whileTap={item.isAvailable ? { scale: 0.97 } : {}}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    onClick={() => {
                      const c = categories.find((cc) => cc.id === item.categoryId);
                      handleItemClick(item, c?.name || '');
                    }}
                    disabled={!item.isAvailable}
                    className={`relative flex flex-col items-start p-5 rounded-xl border-2 text-left transition-all min-h-[130px] overflow-hidden bg-gradient-to-br ${priceGradient}
                      ${item.isAvailable
                        ? 'border-emerald-200 hover:border-emerald-400 hover:shadow-lg'
                        : 'border-red-200 bg-red-50/50 opacity-70 cursor-not-allowed'
                      }`}
                  >
                    {/* Category emoji - prominent */}
                    <div className="absolute top-2 right-2 text-2xl opacity-50 pointer-events-none">
                      {getCategoryIcon(cat?.icon ?? null)}
                    </div>

                    {/* 86'd overlay for unavailable items */}
                    {!item.isAvailable && (
                      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                        <div className="relative">
                          <span className="text-red-500 font-black text-lg tracking-wider rotate-[-15deg] inline-block">86&apos;D</span>
                          <div className="absolute top-1/2 left-0 right-0 h-[3px] bg-red-500 -rotate-45 origin-center" />
                        </div>
                      </div>
                    )}

                    {/* Availability indicator */}
                    <div className={`absolute top-2.5 left-2.5 w-2.5 h-2.5 rounded-full ${item.isAvailable ? 'bg-emerald-500' : 'bg-red-500'}`} />

                    <span className="font-semibold text-sm leading-tight pr-8">{itemName}</span>
                    {item.description && (
                      <span className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-snug">{item.description}</span>
                    )}

                    {/* Allergen warning dots */}
                    {allergenDots.length > 0 && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />
                        {allergenDots.map((dot) => (
                          <div
                            key={dot.key}
                            className={`w-4 h-4 rounded-full ${dot.color} flex items-center justify-center text-[8px] text-white font-bold shrink-0`}
                            title={dot.key}
                          >
                            {dot.label}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Price + prep time row */}
                    <div className="mt-auto pt-3 flex items-center justify-between w-full">
                      <span className="font-bold text-emerald-700 text-[15px]">{formatCurrency(item.price)}</span>
                      {item.preparationTime > 0 && (
                        <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {item.preparationTime}m
                        </span>
                      )}
                    </div>
                    {item.modifiers.length > 0 && (
                      <Badge variant="secondary" className="mt-1 text-[10px]">Customizable</Badge>
                    )}
                  </motion.button>
                );
              })}
              {filteredItems.length === 0 && (
                <div className="col-span-full text-center py-8">
                  {searchQuery.trim() ? (
                    <div className="space-y-2">
                      <Search className="h-10 w-10 mx-auto text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        No results found for &ldquo;{searchQuery}&rdquo;
                      </p>
                      <div className="flex flex-wrap gap-1 justify-center mt-2">
                        {categories.slice(0, 5).map((cat) => (
                          <Button
                            key={cat.id}
                            variant="outline"
                            size="sm"
                            className="h-7 text-[10px] gap-1"
                            onClick={() => { setSearchQuery(''); setSelectedCategoryId(cat.id); setSearchCategoryFilter(null); }}
                          >
                            <span>{getCategoryIcon(cat.icon)}</span>
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No items found</p>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* RIGHT PANEL - Order Cart (Desktop) */}
        <div className="hidden lg:flex w-[40%] flex-col border-l bg-card">
          <OrderCartPanel
            cart={cart}
            subtotal={subtotal}
            taxAmount={taxAmount}
            discountAmount={discountAmount}
            discountValue={discountValue}
            discountType={discountType}
            tipValue={tipValue}
            total={total}
            orderType={orderType}
            selectedTableId={selectedTableId}
            availableTables={availableTables}
            tables={tables}
            customDiscount={customDiscount}
            customTip={customTip}
            isSubmitting={isSubmitting}
            categories={categories}
            orderNote={orderNote}
            serviceChargeEnabled={serviceChargeEnabled}
            serviceChargePercent={serviceChargePercent}
            serviceChargeAmount={serviceChargeAmount}
            guestCount={guestCount}
            suggestedItems={suggestedItems}
            onViewFloorPlan={() => setFloorPlanOpen(true)}
            onEditItem={handleEditCartItem}
            onRemoveItem={removeFromCart}
            onUpdateQuantity={handleUpdateQuantity}
            onSetSelectedTableId={setSelectedTableId}
            onSetOrderType={setOrderType}
            onApplyDiscountPreset={applyDiscountPreset}
            onApplyCustomDiscount={applyCustomDiscount}
            onSetCustomDiscount={setCustomDiscount}
            onApplyTipPreset={applyTipPreset}
            onApplyCustomTip={applyCustomTip}
            onSetCustomTip={setCustomTip}
            onClearDiscount={() => { setDiscountValue(0); setCustomDiscount(''); }}
            onClearTip={() => { setTipValue(0); setCustomTip(''); }}
            onFireAll={() => createOrder('fired')}
            onHoldAndFire={() => createOrder('fired')}
            onPay={() => setPaymentOpen(true)}
            onClearOrder={handleClearOrder}
            onReorderLast={handleReorderLast}
            onDiscount={() => setDiscountDialogOpen(true)}
            onVoid={() => toast.error('Requires manager PIN')}
            onOrderNote={() => setOrderNoteDialogOpen(true)}
            onToggleServiceCharge={() => setServiceChargeEnabled(!serviceChargeEnabled)}
            onSetServiceChargePercent={setServiceChargePercent}
            onSetGuestCount={setGuestCount}
            onAddSuggestedItem={(item) => {
              const cat = categories.find((c) => c.id === item.categoryId);
              handleItemClick(item, cat?.name || '');
            }}
            onSplitCheck={() => setSplitCheckOpen(true)}
            onMoveToSeat={handleMoveToSeat}
            onTransferOrder={() => toast('Feature coming soon', { icon: '🚧' })}
          />
        </div>
      </div>

      {/* Mobile Floating Cart Button */}
      <div className="lg:hidden fixed bottom-4 right-4 z-50">
        <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
          <SheetTrigger asChild>
            <Button
              size="lg"
              className="h-14 w-14 rounded-full shadow-lg bg-emerald-600 hover:bg-emerald-700 relative"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartItemCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {cartItemCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
            <SheetHeader className="px-4 pt-4 pb-2">
              <SheetTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Order Cart
              </SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-hidden">
              <OrderCartPanel
                cart={cart}
                subtotal={subtotal}
                taxAmount={taxAmount}
                discountAmount={discountAmount}
                discountValue={discountValue}
                discountType={discountType}
                tipValue={tipValue}
                total={total}
                orderType={orderType}
                selectedTableId={selectedTableId}
                availableTables={availableTables}
                tables={tables}
                customDiscount={customDiscount}
                customTip={customTip}
                isSubmitting={isSubmitting}
                categories={categories}
                orderNote={orderNote}
                serviceChargeEnabled={serviceChargeEnabled}
                serviceChargePercent={serviceChargePercent}
                serviceChargeAmount={serviceChargeAmount}
                guestCount={guestCount}
                suggestedItems={suggestedItems}
                onViewFloorPlan={() => { setFloorPlanOpen(true); setMobileCartOpen(false); }}
                onEditItem={handleEditCartItem}
                onRemoveItem={removeFromCart}
                onUpdateQuantity={handleUpdateQuantity}
                onSetSelectedTableId={setSelectedTableId}
                onSetOrderType={setOrderType}
                onApplyDiscountPreset={applyDiscountPreset}
                onApplyCustomDiscount={applyCustomDiscount}
                onSetCustomDiscount={setCustomDiscount}
                onApplyTipPreset={applyTipPreset}
                onApplyCustomTip={applyCustomTip}
                onSetCustomTip={setCustomTip}
                onClearDiscount={() => { setDiscountValue(0); setCustomDiscount(''); }}
                onClearTip={() => { setTipValue(0); setCustomTip(''); }}
                onFireAll={() => { createOrder('fired'); setMobileCartOpen(false); }}
                onHoldAndFire={() => { createOrder('fired'); setMobileCartOpen(false); }}
                onPay={() => { setPaymentOpen(true); setMobileCartOpen(false); }}
                onClearOrder={() => { handleClearOrder(); setMobileCartOpen(false); }}
                onReorderLast={handleReorderLast}
                onDiscount={() => setDiscountDialogOpen(true)}
                onVoid={() => toast.error('Requires manager PIN')}
                onOrderNote={() => setOrderNoteDialogOpen(true)}
                onToggleServiceCharge={() => setServiceChargeEnabled(!serviceChargeEnabled)}
                onSetServiceChargePercent={setServiceChargePercent}
                onSetGuestCount={setGuestCount}
                onAddSuggestedItem={(item) => {
                  const cat = categories.find((c) => c.id === item.categoryId);
                  handleItemClick(item, cat?.name || '');
                }}
                onSplitCheck={() => { setSplitCheckOpen(true); setMobileCartOpen(false); }}
                onMoveToSeat={handleMoveToSeat}
                onTransferOrder={() => toast('Feature coming soon', { icon: '🚧' })}
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Modifier Dialog */}
      <ModifierDialog
        item={modifierItem?.item ?? null}
        categoryName={modifierItem?.categoryName ?? ''}
        open={modifierOpen}
        onClose={() => {
          setModifierOpen(false);
          setModifierItem(null);
          setEditCartIndex(null);
        }}
        onAdd={handleModifierAdd}
        editIndex={editCartIndex}
        existingItem={editCartIndex !== null ? cart[editCartIndex] ?? null : null}
      />

      {/* Payment Dialog */}
      <PaymentDialog
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        total={total}
        subtotal={subtotal}
        taxAmount={taxAmount}
        discountValue={discountAmount}
        tipAmount={tipValue}
        cart={cart}
        serviceChargeAmount={serviceChargeAmount}
        onPaymentComplete={handlePaymentComplete}
      />

      {/* Active Orders Panel */}
      <ActiveOrdersPanel
        open={activeOrdersOpen}
        onClose={() => setActiveOrdersOpen(false)}
      />

      {/* Floor Plan Sheet */}
      <Sheet open={floorPlanOpen} onOpenChange={setFloorPlanOpen}>
        <SheetContent className="sm:max-w-2xl w-full sm:w-[640px] p-4 overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <Map className="h-5 w-5 text-emerald-600" />
              Table Floor Plan
            </SheetTitle>
          </SheetHeader>
          <TableFloorPlan />
        </SheetContent>
      </Sheet>

      {/* Quick Discount Dialog */}
      <Dialog open={discountDialogOpen} onOpenChange={setDiscountDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Apply Discount
            </DialogTitle>
            <DialogDescription>
              Choose a discount type and value
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex gap-2">
              <Button
                variant={discountDialogType === 'percent' ? 'default' : 'outline'}
                size="sm"
                className={discountDialogType === 'percent' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                onClick={() => setDiscountDialogType('percent')}
              >
                Percentage
              </Button>
              <Button
                variant={discountDialogType === 'amount' ? 'default' : 'outline'}
                size="sm"
                className={discountDialogType === 'amount' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                onClick={() => setDiscountDialogType('amount')}
              >
                Fixed Amount
              </Button>
            </div>
            {discountDialogType === 'percent' ? (
              <div className="flex gap-2">
                {[5, 10, 15, 20, 25, 50].map((pct) => (
                  <Button
                    key={pct}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      applyDiscountPreset(pct);
                      setDiscountDialogOpen(false);
                    }}
                  >
                    {pct}%
                  </Button>
                ))}
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter amount"
                  value={discountDialogValue}
                  onChange={(e) => setDiscountDialogValue(e.target.value)}
                />
                <Button
                  onClick={() => {
                    const val = parseFloat(discountDialogValue) || 0;
                    if (val > 0) {
                      setDiscountType('amount');
                      setDiscountValue(val);
                      setDiscountDialogOpen(false);
                      setDiscountDialogValue('');
                    }
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Apply
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Order Note Dialog */}
      <Dialog open={orderNoteDialogOpen} onOpenChange={setOrderNoteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StickyNote className="h-5 w-5" />
              Order Note
            </DialogTitle>
            <DialogDescription>
              Add a note for the entire order (e.g., birthday, allergy alert, special instructions)
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              placeholder="Enter order note..."
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              className="h-12"
            />
            {orderNote && (
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                  📝 {orderNote}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-red-500"
                  onClick={() => setOrderNote('')}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderNoteDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { setOrderNoteDialogOpen(false); toast.success('Order note saved'); }}>
              Save Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Split Check Dialog */}
      {splitCheckOpen && (
        <SplitCheckDialog
          key="split-check-active"
          open={splitCheckOpen}
          onClose={() => setSplitCheckOpen(false)}
          cart={cart}
          subtotal={subtotal}
          taxAmount={taxAmount}
          discountValue={discountAmount}
          tipValue={tipValue}
          serviceChargeAmount={serviceChargeAmount}
          total={total}
          guestCount={guestCount}
          categories={categories}
          onPaymentComplete={handlePaymentComplete}
        />
      )}
    </div>
  );
}

// ============ ORDER CART PANEL (extracted for reuse) ============
interface OrderCartPanelProps {
  cart: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  discountValue: number;
  discountType: 'percent' | 'amount';
  tipValue: number;
  total: number;
  orderType: string;
  selectedTableId: string | null;
  availableTables: RestaurantTable[];
  tables: RestaurantTable[];
  customDiscount: string;
  customTip: string;
  isSubmitting: boolean;
  categories: MenuCategory[];
  orderNote: string;
  serviceChargeEnabled: boolean;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  guestCount: number;
  suggestedItems: MenuItem[];
  onViewFloorPlan: () => void;
  onEditItem: (index: number) => void;
  onRemoveItem: (index: number) => void;
  onUpdateQuantity: (index: number, qty: number) => void;
  onSetSelectedTableId: (id: string | null) => void;
  onSetOrderType: (type: 'dine_in' | 'takeout' | 'delivery' | 'drive_thru') => void;
  onApplyDiscountPreset: (val: number) => void;
  onApplyCustomDiscount: () => void;
  onSetCustomDiscount: (val: string) => void;
  onApplyTipPreset: (pct: number) => void;
  onApplyCustomTip: () => void;
  onSetCustomTip: (val: string) => void;
  onClearDiscount: () => void;
  onClearTip: () => void;
  onFireAll: () => void;
  onHoldAndFire: () => void;
  onPay: () => void;
  onClearOrder: () => void;
  onReorderLast: () => void;
  onDiscount: () => void;
  onVoid: () => void;
  onOrderNote: () => void;
  onToggleServiceCharge: () => void;
  onSetServiceChargePercent: (pct: number) => void;
  onSetGuestCount: (count: number) => void;
  onAddSuggestedItem: (item: MenuItem) => void;
  onTransferOrder: () => void;
  onSplitCheck: () => void;
  onMoveToSeat: (index: number, seat: number) => void;
}

function OrderCartPanel({
  cart,
  subtotal,
  taxAmount,
  discountAmount,
  discountValue,
  discountType,
  tipValue,
  total,
  orderType,
  selectedTableId,
  availableTables,
  tables,
  customDiscount,
  customTip,
  isSubmitting,
  categories,
  orderNote,
  serviceChargeEnabled,
  serviceChargePercent,
  serviceChargeAmount,
  guestCount,
  suggestedItems,
  onViewFloorPlan,
  onEditItem,
  onRemoveItem,
  onUpdateQuantity,
  onSetSelectedTableId,
  onApplyDiscountPreset,
  onApplyCustomDiscount,
  onSetCustomDiscount,
  onApplyTipPreset,
  onApplyCustomTip,
  onSetCustomTip,
  onClearDiscount,
  onClearTip,
  onFireAll,
  onHoldAndFire,
  onPay,
  onClearOrder,
  onReorderLast,
  onDiscount,
  onVoid,
  onOrderNote,
  onToggleServiceCharge,
  onSetServiceChargePercent,
  onSetGuestCount,
  onAddSuggestedItem,
  onTransferOrder,
  onSplitCheck,
  onMoveToSeat,
}: OrderCartPanelProps) {
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Get station for a cart item
  const getStationForItem = (menuItemId: string): string => {
    for (const cat of categories) {
      if (cat.items.some((i) => i.id === menuItemId)) {
        return getStationForCategory(cat.name);
      }
    }
    return 'prep';
  };

  // Get category emoji for a cart item
  const getCategoryEmojiForItem = (menuItemId: string): string => {
    for (const cat of categories) {
      if (cat.items.some((i) => i.id === menuItemId)) {
        const lower = cat.name.toLowerCase();
        for (const [key, emoji] of Object.entries(CATEGORY_EMOJI_MAP)) {
          if (lower.includes(key)) return emoji;
        }
        return cat.icon || '🍽️';
      }
    }
    return '🍽️';
  };

  return (
    <div className="flex flex-col h-full">
      {/* Cart Summary Header */}
      <div className="border-b px-4 py-3 shrink-0 bg-gradient-to-r from-emerald-50 to-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
            <span className="font-semibold text-sm">Cart</span>
            <motion.div
              key={cartItemCount}
              initial={{ scale: 1.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <Badge className="bg-emerald-600 text-white text-[10px] h-5 min-w-[20px] flex items-center justify-center">
                {cartItemCount}
              </Badge>
            </motion.div>
          </div>
          <motion.div
            key={total.toFixed(2)}
            initial={{ y: -5, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="font-bold text-emerald-700 text-lg tabular-nums"
          >
            {formatCurrency(total)}
          </motion.div>
        </div>
        {/* Order note indicator */}
        {orderNote && (
          <div className="mt-1.5 flex items-center gap-1">
            <StickyNote className="h-3 w-3 text-amber-500" />
            <span className="text-[10px] text-amber-600 truncate max-w-[180px]">{orderNote}</span>
          </div>
        )}
      </div>

      {/* Table Selector + Guest Count + Table Status Indicator (dine-in only) */}
      {orderType === 'dine_in' && (
        <div className="border-b px-4 py-3 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs font-semibold text-muted-foreground">TABLE</Label>
            <Button
              variant="outline"
              size="sm"
              className="h-6 text-[10px] gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={onViewFloorPlan}
            >
              <Map className="h-3 w-3" />
              Floor Plan
            </Button>
          </div>
          <Select value={selectedTableId ?? ''} onValueChange={onSetSelectedTableId}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="Select table..." />
            </SelectTrigger>
            <SelectContent>
              {tables.map((t) => (
                <SelectItem key={t.id} value={t.id} disabled={t.status === 'occupied' && t.id !== selectedTableId}>
                  Table {t.number} ({t.capacity} seats) — {t.status === 'occupied' && t.id !== selectedTableId ? 'Occupied' : t.section || t.status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Table Status Indicator */}
          {selectedTableId && (() => {
            const table = tables.find((t) => t.id === selectedTableId);
            if (!table) return null;
            const statusColor = table.status === 'open' ? 'bg-emerald-500' :
              table.status === 'occupied' ? 'bg-red-500' :
              table.status === 'reserved' ? 'bg-sky-500' :
              table.status === 'needs_cleaning' ? 'bg-amber-500' : 'bg-gray-500';
            const statusLabel = table.status === 'open' ? 'Open' :
              table.status === 'occupied' ? 'Occupied' :
              table.status === 'reserved' ? 'Reserved' :
              table.status === 'needs_cleaning' ? 'Needs Cleaning' : table.status;
            return (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-2 p-2 bg-muted/50 rounded-lg"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Badge className={`text-[10px] h-5 ${statusColor} text-white`}>
                      T{table.number}
                    </Badge>
                    <span className="flex items-center gap-1">
                      <div className={`w-2 h-2 rounded-full ${statusColor}`} />
                      {statusLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {guestCount} guest{guestCount !== 1 ? 's' : ''}
                    </span>
                    {table.section && (
                      <span className="flex items-center gap-1">
                        <Map className="h-3 w-3" />
                        {table.section}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })()}
          {/* Guest / Party Count */}
          <div className="flex items-center justify-between mt-2">
            <Label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" />
              GUESTS
            </Label>
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onSetGuestCount(Math.max(1, guestCount - 1))} disabled={guestCount <= 1}>
                <Minus className="h-3 w-3" />
              </Button>
              <motion.span
                key={guestCount}
                initial={{ scale: 1.3 }}
                animate={{ scale: 1 }}
                className="w-8 text-center font-semibold text-sm"
              >
                {guestCount}
              </motion.span>
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => onSetGuestCount(Math.min(20, guestCount + 1))}>
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6">
            <ShoppingCart className="h-12 w-12 mb-3 opacity-30" />
            <p className="text-sm">Cart is empty</p>
            <p className="text-xs mt-1">Tap menu items to add</p>
          </div>
        ) : (
          <AnimatePresence>
            <div className="divide-y">
              {cart.map((item, index) => (
                <div key={`${item.menuItemId}-${index}`} className={index % 2 === 1 ? 'bg-muted/30' : ''}>
                  <CartItemRow
                    item={item}
                    index={index}
                    station={getStationForItem(item.menuItemId)}
                    categoryEmoji={getCategoryEmojiForItem(item.menuItemId)}
                    isDineIn={orderType === 'dine_in'}
                    guestCount={guestCount}
                    onEdit={onEditItem}
                    onRemove={onRemoveItem}
                    onUpdateQuantity={onUpdateQuantity}
                    onMoveToSeat={onMoveToSeat}
                  />
                </div>
              ))}
            </div>
          </AnimatePresence>
        )}

        {/* Suggested Items Section */}
        {cart.length > 0 && suggestedItems.length > 0 && (
          <div className="border-t mt-1 px-3 py-2">
            <div className="flex items-center gap-1 mb-1.5">
              <PartyPopper className="h-3 w-3 text-amber-500" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Suggested</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {suggestedItems.map((item) => {
                const cat = categories.find((c) => c.id === item.categoryId);
                return (
                  <motion.button
                    key={item.id}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100/60 transition-colors shrink-0 text-left"
                    onClick={() => onAddSuggestedItem(item)}
                  >
                    <span className="text-sm">{getCategoryIcon(cat?.icon ?? null)}</span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium truncate max-w-[80px]">{item.name}</div>
                      <div className="text-[9px] text-emerald-600 font-semibold">{formatCurrency(item.price)}</div>
                    </div>
                    <Plus className="h-3 w-3 text-emerald-500 shrink-0" />
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Totals & Actions */}
      <div className="border-t shrink-0 bg-card">
        {/* Service Charge Toggle */}
        <div className="px-4 pt-3 pb-1">
          <div className="flex items-center justify-between rounded-md border border-dashed border-amber-300 bg-amber-50/50 p-2">
            <div className="flex items-center gap-2">
              <Percent className="h-3.5 w-3.5 text-amber-600" />
              <span className="text-xs font-medium text-amber-700">Service Charge ({serviceChargePercent}%)</span>
            </div>
            <div className="flex items-center gap-2">
              {serviceChargeEnabled && (
                <Select value={String(serviceChargePercent)} onValueChange={(v) => onSetServiceChargePercent(Number(v))}>
                  <SelectTrigger className="h-6 w-16 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[15, 18, 20, 22, 25].map((p) => (
                      <SelectItem key={p} value={String(p)}>{p}%</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Switch checked={serviceChargeEnabled} onCheckedChange={onToggleServiceCharge} className="scale-75" />
            </div>
          </div>
        </div>

        {/* Totals */}
        <div className="px-4 py-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <motion.span key={subtotal.toFixed(2)} initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} className="tabular-nums">
              {formatCurrency(subtotal)}
            </motion.span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (10%)</span>
            <span>{formatCurrency(taxAmount)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span className="flex items-center gap-1">
                Discount
                <Button variant="ghost" size="icon" className="h-4 w-4 p-0" onClick={onClearDiscount}>
                  <X className="h-3 w-3" />
                </Button>
              </span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}
          {serviceChargeEnabled && serviceChargeAmount > 0 && (
            <div className="flex justify-between text-amber-600">
              <span>Service Charge ({serviceChargePercent}%)</span>
              <span>{formatCurrency(serviceChargeAmount)}</span>
            </div>
          )}
          {tipValue > 0 && (
            <div className="flex justify-between">
              <span className="flex items-center gap-1">
                Tip
                <Button variant="ghost" size="icon" className="h-4 w-4 p-0" onClick={onClearTip}>
                  <X className="h-3 w-3" />
                </Button>
              </span>
              <span>{formatCurrency(tipValue)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <motion.span
              key={total.toFixed(2)}
              initial={{ scale: 1.05 }}
              animate={{ scale: 1 }}
              className="tabular-nums"
            >
              {formatCurrency(total)}
            </motion.span>
          </div>
        </div>

        {/* Discount & Tip (collapsible) */}
        <DetailsAccordion
          discountValue={discountValue}
          discountType={discountType}
          customDiscount={customDiscount}
          tipValue={tipValue}
          customTip={customTip}
          subtotal={subtotal}
          onApplyDiscountPreset={onApplyDiscountPreset}
          onSetCustomDiscount={onSetCustomDiscount}
          onApplyCustomDiscount={onApplyCustomDiscount}
          onApplyTipPreset={onApplyTipPreset}
          onSetCustomTip={onSetCustomTip}
          onApplyCustomTip={onApplyCustomTip}
        />

        {/* Action Buttons */}
        <div className="px-4 pb-4 pt-2 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="gap-1 h-11"
              onClick={onHoldAndFire}
              disabled={cart.length === 0 || isSubmitting}
            >
              <Pause className="h-4 w-4" />
              Hold & Fire
            </Button>
            <Button
              className="gap-1 h-11 bg-orange-600 hover:bg-orange-700 text-white"
              onClick={onFireAll}
              disabled={cart.length === 0 || isSubmitting}
            >
              <Flame className="h-4 w-4" />
              Fire All
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              className="gap-1 h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={onPay}
              disabled={cart.length === 0 || isSubmitting}
            >
              <DollarSign className="h-4 w-4" />
              Pay
            </Button>
            <Button
              variant="outline"
              className="gap-1 h-11 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={onSplitCheck}
              disabled={cart.length === 0 || isSubmitting}
            >
              <Split className="h-4 w-4" />
              Split Check
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="destructive"
              className="gap-1 h-11"
              onClick={onClearOrder}
              disabled={cart.length === 0 || isSubmitting}
            >
              <Trash2 className="h-4 w-4" />
              Clear Order
            </Button>
            <Button
              variant="outline"
              className="gap-1 h-11 border-purple-200 text-purple-700 hover:bg-purple-50"
              onClick={onTransferOrder}
            >
              <ArrowRightLeft className="h-4 w-4" />
              Transfer
            </Button>
          </div>

          {/* Quick Actions */}
          <Separator className="my-1" />
          <div>
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Quick Actions</Label>
            <div className="grid grid-cols-4 gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="gap-1 h-9 text-[11px] border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
                onClick={onReorderLast}
              >
                <RotateCcw className="h-3 w-3" />
                Reorder
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 h-9 text-[11px] border-amber-200 text-amber-700 hover:bg-amber-50 hover:border-amber-300"
                onClick={onDiscount}
              >
                <Tag className="h-3 w-3" />
                Discount
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 h-9 text-[11px] border-sky-200 text-sky-700 hover:bg-sky-50 hover:border-sky-300"
                onClick={onOrderNote}
              >
                <StickyNote className="h-3 w-3" />
                Note
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 h-9 text-[11px] border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                onClick={onVoid}
              >
                <Ban className="h-3 w-3" />
                Void
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ DETAILS ACCORDION (Discount & Tip) ============
interface DetailsAccordionProps {
  discountValue: number;
  discountType: 'percent' | 'amount';
  customDiscount: string;
  tipValue: number;
  customTip: string;
  subtotal: number;
  onApplyDiscountPreset: (val: number) => void;
  onSetCustomDiscount: (val: string) => void;
  onApplyCustomDiscount: () => void;
  onApplyTipPreset: (pct: number) => void;
  onSetCustomTip: (val: string) => void;
  onApplyCustomTip: () => void;
}

function DetailsAccordion({
  discountValue,
  discountType,
  customDiscount,
  tipValue,
  customTip,
  subtotal,
  onApplyDiscountPreset,
  onSetCustomDiscount,
  onApplyCustomDiscount,
  onApplyTipPreset,
  onSetCustomTip,
  onApplyCustomTip,
}: DetailsAccordionProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-t">
      <button
        className="w-full px-4 py-2 flex items-center justify-between text-sm font-medium hover:bg-accent/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <span>Discount & Tip</span>
        <ChevronIcon expanded={expanded} />
      </button>
      {expanded && (
        <div className="px-4 pb-3 space-y-3">
          {/* Discount */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">DISCOUNT</Label>
            <div className="flex gap-1">
              {[10, 15, 20].map((pct) => (
                <Button
                  key={pct}
                  variant={discountType === 'percent' && discountValue === pct ? 'default' : 'outline'}
                  size="sm"
                  className={`flex-1 text-xs ${discountType === 'percent' && discountValue === pct ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                  onClick={() => onApplyDiscountPreset(pct)}
                >
                  {pct}%
                </Button>
              ))}
            </div>
            <div className="flex gap-1">
              <Input
                type="number"
                step="0.01"
                placeholder="Custom $"
                value={customDiscount}
                onChange={(e) => onSetCustomDiscount(e.target.value)}
                className="h-8 text-sm"
              />
              <Button variant="outline" size="sm" className="h-8" onClick={onApplyCustomDiscount}>
                Apply
              </Button>
            </div>
          </div>

          {/* Tip */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">TIP</Label>
            <div className="flex gap-1">
              {[15, 18, 20, 25].map((pct) => (
                <Button
                  key={pct}
                  variant={tipValue === subtotal * (pct / 100) ? 'default' : 'outline'}
                  size="sm"
                  className={`flex-1 text-xs ${tipValue === subtotal * (pct / 100) ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                  onClick={() => onApplyTipPreset(pct)}
                >
                  {pct}%
                </Button>
              ))}
            </div>
            <div className="flex gap-1">
              <Input
                type="number"
                step="0.01"
                placeholder="Custom $"
                value={customTip}
                onChange={(e) => onSetCustomTip(e.target.value)}
                className="h-8 text-sm"
              />
              <Button variant="outline" size="sm" className="h-8" onClick={onApplyCustomTip}>
                Apply
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}
