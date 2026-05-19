// ============ ROLE-BASED ACCESS CONTROL ============
// Based on real-world restaurant POS system permissions
// Reference: Toast, Square, Aloha, Lightspeed restaurant systems

export type UserRole = 'owner' | 'admin' | 'manager' | 'cashier' | 'server' | 'chef' | 'bartender' | 'host' | 'expeditor';

export type AppSection = 'dashboard' | 'pos' | 'kitchen' | 'admin' | 'customer';

export type POSAction =
  | 'take_orders'
  | 'process_payments'
  | 'apply_discounts'
  | 'void_items'
  | 'comp_items'
  | 'transfer_orders'
  | 'split_checks'
  | 'manage_tables'
  | 'clock_in_out'
  | 'reorder_last'
  | 'add_notes'
  | 'service_charge';

export type AdminAction =
  | 'manage_menu'
  | 'manage_inventory'
  | 'manage_employees'
  | 'view_reports'
  | 'manage_cash'
  | 'manage_reservations'
  | 'manage_settings'
  | 'export_data';

export type KDSAction =
  | 'bump_items'
  | 'fire_items'
  | 'hold_items'
  | 'recall_items'
  | 'view_recipes'
  | 'sort_orders';

interface RolePermissions {
  label: string;
  description: string;
  emoji: string;
  color: string;
  sections: AppSection[];
  kdsStations: string[]; // Which KDS stations this role can see
  posActions: POSAction[];
  adminActions: AdminAction[];
  kdsActions: KDSAction[];
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  owner: {
    label: 'Owner',
    description: 'Full access to everything',
    emoji: '👑',
    color: 'from-amber-500 to-amber-600',
    sections: ['dashboard', 'pos', 'kitchen', 'admin', 'customer'],
    kdsStations: ['all'],
    posActions: ['take_orders', 'process_payments', 'apply_discounts', 'void_items', 'comp_items', 'transfer_orders', 'split_checks', 'manage_tables', 'clock_in_out', 'reorder_last', 'add_notes', 'service_charge'],
    adminActions: ['manage_menu', 'manage_inventory', 'manage_employees', 'view_reports', 'manage_cash', 'manage_reservations', 'manage_settings', 'export_data'],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'view_recipes', 'sort_orders'],
  },
  admin: {
    label: 'Admin',
    description: 'Full system access',
    emoji: '🛡️',
    color: 'from-red-500 to-red-600',
    sections: ['dashboard', 'pos', 'kitchen', 'admin', 'customer'],
    kdsStations: ['all'],
    posActions: ['take_orders', 'process_payments', 'apply_discounts', 'void_items', 'comp_items', 'transfer_orders', 'split_checks', 'manage_tables', 'clock_in_out', 'reorder_last', 'add_notes', 'service_charge'],
    adminActions: ['manage_menu', 'manage_inventory', 'manage_employees', 'view_reports', 'manage_cash', 'manage_reservations', 'manage_settings', 'export_data'],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'view_recipes', 'sort_orders'],
  },
  manager: {
    label: 'Manager',
    description: 'Manage operations, staff & reports',
    emoji: '👔',
    color: 'from-violet-500 to-violet-600',
    sections: ['dashboard', 'pos', 'kitchen', 'admin', 'customer'],
    kdsStations: ['all'],
    posActions: ['take_orders', 'process_payments', 'apply_discounts', 'void_items', 'comp_items', 'transfer_orders', 'split_checks', 'manage_tables', 'clock_in_out', 'reorder_last', 'add_notes', 'service_charge'],
    adminActions: ['manage_menu', 'manage_inventory', 'manage_employees', 'view_reports', 'manage_cash', 'manage_reservations', 'export_data'],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'view_recipes', 'sort_orders'],
  },
  cashier: {
    label: 'Cashier',
    description: 'Take orders & process payments',
    emoji: '💰',
    color: 'from-emerald-500 to-emerald-600',
    sections: ['dashboard', 'pos'],
    kdsStations: [],
    posActions: ['take_orders', 'process_payments', 'apply_discounts', 'split_checks', 'clock_in_out', 'reorder_last', 'add_notes', 'service_charge'],
    adminActions: [],
    kdsActions: [],
  },
  server: {
    label: 'Server',
    description: 'Take orders & manage tables',
    emoji: '🍽️',
    color: 'from-sky-500 to-sky-600',
    sections: ['dashboard', 'pos', 'customer'],
    kdsStations: [],
    posActions: ['take_orders', 'process_payments', 'apply_discounts', 'split_checks', 'manage_tables', 'clock_in_out', 'reorder_last', 'add_notes'],
    adminActions: [],
    kdsActions: [],
  },
  chef: {
    label: 'Chef / Cook',
    description: 'View & manage kitchen orders',
    emoji: '👨‍🍳',
    color: 'from-orange-500 to-orange-600',
    sections: ['dashboard', 'kitchen'],
    kdsStations: [], // Determined by employee.kdsStation
    posActions: [],
    adminActions: [],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'view_recipes', 'sort_orders'],
  },
  bartender: {
    label: 'Bartender',
    description: 'Manage bar station orders',
    emoji: '🍸',
    color: 'from-pink-500 to-pink-600',
    sections: ['dashboard', 'kitchen'],
    kdsStations: ['bar'], // Bartenders always see bar station
    posActions: [],
    adminActions: [],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'sort_orders'],
  },
  host: {
    label: 'Host / Hostess',
    description: 'Manage reservations & seating',
    emoji: '🤵',
    color: 'from-teal-500 to-teal-600',
    sections: ['dashboard', 'customer'],
    kdsStations: [],
    posActions: ['manage_tables', 'clock_in_out'],
    adminActions: [],
    kdsActions: [],
  },
  expeditor: {
    label: 'Expeditor',
    description: 'Coordinate kitchen & serve orders',
    emoji: '📋',
    color: 'from-indigo-500 to-indigo-600',
    sections: ['dashboard', 'kitchen'],
    kdsStations: ['all'], // Expeditors see all stations
    posActions: [],
    adminActions: [],
    kdsActions: ['bump_items', 'fire_items', 'hold_items', 'recall_items', 'view_recipes', 'sort_orders'],
  },
};

// Helper functions
export function canAccessSection(role: UserRole, section: AppSection): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.sections.includes(section);
}

export function canPerformPOSAction(role: UserRole, action: POSAction): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.posActions.includes(action);
}

export function canPerformAdminAction(role: UserRole, action: AdminAction): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.adminActions.includes(action);
}

export function getKDSStations(role: UserRole, employeeStation?: string | null): string[] {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return [];

  // If employee has a specific station assigned, use that
  if (employeeStation) {
    if (employeeStation === 'all') {
      return ['grill', 'prep', 'bar', 'expo'];
    }
    return [employeeStation];
  }

  // Otherwise use role's default stations
  return permissions.kdsStations;
}

export function getAccessibleSections(role: UserRole): AppSection[] {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return [];
  return permissions.sections;
}

export function getRoleInfo(role: UserRole) {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.server;
}

// PIN reference card for login screen
export const PIN_HINTS: { name: string; pin: string; role: string; emoji: string }[] = [
  { name: 'Admin User', pin: '1234', role: 'Owner', emoji: '👑' },
  { name: 'Sarah Manager', pin: '5678', role: 'Manager', emoji: '👔' },
  { name: 'Mike Server', pin: '9012', role: 'Server', emoji: '🍽️' },
  { name: 'Chef Tony', pin: '7890', role: 'Chef (Grill)', emoji: '👨‍🍳' },
  { name: 'Bartender Joe', pin: '6789', role: 'Bartender', emoji: '🍸' },
  { name: 'Carol Cashier', pin: '1111', role: 'Cashier', emoji: '💰' },
  { name: 'Tom Host', pin: '2222', role: 'Host', emoji: '🤵' },
  { name: 'Expo Rick', pin: '3333', role: 'Expeditor', emoji: '📋' },
];
