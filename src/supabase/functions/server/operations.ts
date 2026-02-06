/**
 * F4: STAFF & OPERATIONS SYSTEM
 * 
 * Complete operations management with:
 * - Staff scheduling & shifts
 * - Time tracking
 * - Inventory management (amenities, linens, supplies)
 * - Maintenance work orders
 * - Asset tracking
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface StaffMember {
  id: string;
  tenantId: string;
  
  // Basic Info
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  
  // Employment
  role: 'housekeeper' | 'front_desk' | 'maintenance' | 'manager' | 'chef' | 'security' | 'other';
  department: string;
  employmentType: 'full_time' | 'part_time' | 'contractor';
  hireDate: string;
  
  // Schedule
  availability: {
    monday: boolean;
    tuesday: boolean;
    wednesday: boolean;
    thursday: boolean;
    friday: boolean;
    saturday: boolean;
    sunday: boolean;
  };
  
  // Status
  status: 'active' | 'on_leave' | 'terminated';
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Shift {
  id: string;
  tenantId: string;
  
  // Shift Details
  staffId: string;
  staffName: string;
  role: StaffMember['role'];
  
  // Schedule
  date: string;
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
  
  // Time Tracking
  clockIn?: string; // ISO timestamp
  clockOut?: string; // ISO timestamp
  actualHours?: number;
  
  // Status
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  
  // Tasks
  assignedTasks?: string[];
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  tenantId: string;
  
  // Item Details
  name: string;
  category: 'linens' | 'toiletries' | 'cleaning_supplies' | 'food_beverage' | 'maintenance' | 'other';
  sku?: string;
  
  // Quantity
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string; // e.g., 'pieces', 'liters', 'kg'
  
  // Pricing
  unitCost: number;
  currency: string;
  
  // Supplier
  supplier?: string;
  supplierContact?: string;
  
  // Status
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued';
  
  // Location
  storageLocation?: string;
  
  // Metadata
  notes?: string;
  lastRestocked?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  tenantId: string;
  inventoryItemId: string;
  
  // Movement Details
  type: 'purchase' | 'usage' | 'adjustment' | 'waste';
  quantity: number;
  
  // Context
  reason?: string;
  performedBy: string;
  
  // Balance
  previousStock: number;
  newStock: number;
  
  // Metadata
  timestamp: string;
}

export interface MaintenanceRequest {
  id: string;
  tenantId: string;
  
  // Request Details
  title: string;
  description: string;
  category: 'hvac' | 'plumbing' | 'electrical' | 'appliance' | 'furniture' | 'structural' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  
  // Location
  location: string; // e.g., "Room 101", "Lobby", "Kitchen"
  roomId?: string;
  
  // Assignment
  assignedTo?: string;
  assignedToName?: string;
  
  // Status
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  
  // Dates
  reportedDate: string;
  dueDate?: string;
  completedDate?: string;
  
  // Work Details
  estimatedCost?: number;
  actualCost?: number;
  timeSpent?: number; // in minutes
  
  // Reporter
  reportedBy: string;
  reportedByName: string;
  
  // Attachments
  photoUrls?: string[];
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  id: string;
  tenantId: string;
  
  // Asset Details
  name: string;
  type: 'appliance' | 'furniture' | 'equipment' | 'electronics' | 'vehicle' | 'other';
  model?: string;
  serialNumber?: string;
  
  // Purchase Info
  purchaseDate?: string;
  purchaseCost?: number;
  supplier?: string;
  
  // Warranty
  warrantyExpiry?: string;
  
  // Location
  location: string;
  roomId?: string;
  
  // Maintenance
  lastMaintenanceDate?: string;
  nextMaintenanceDate?: string;
  maintenanceInterval?: number; // in days
  
  // Status
  status: 'operational' | 'needs_maintenance' | 'out_of_service' | 'retired';
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ================================
// STAFF MANAGEMENT
// ================================

/**
 * Create staff member
 */
export async function createStaffMember(
  tenantId: string,
  data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: StaffMember['role'];
    department: string;
    employmentType: StaffMember['employmentType'];
    hireDate: string;
    availability?: StaffMember['availability'];
    notes?: string;
  }
): Promise<StaffMember> {
  const staffId = `staff_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const staff: StaffMember = {
    id: staffId,
    tenantId,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    role: data.role,
    department: data.department,
    employmentType: data.employmentType,
    hireDate: data.hireDate,
    availability: data.availability || {
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: true,
      sunday: true
    },
    status: 'active',
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `staff:${tenantId}:${staffId}`;
  await kv.set(key, staff);
  
  return staff;
}

/**
 * List staff members
 */
export async function listStaffMembers(
  tenantId: string,
  filters?: {
    role?: StaffMember['role'];
    status?: StaffMember['status'];
  }
): Promise<StaffMember[]> {
  const prefix = `staff:${tenantId}:staff_`;
  const allStaff = await kv.getByPrefix(prefix);
  
  let staff = allStaff
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as StaffMember);
  
  if (filters?.role) {
    staff = staff.filter(s => s.role === filters.role);
  }
  
  if (filters?.status) {
    staff = staff.filter(s => s.status === filters.status);
  }
  
  return staff.sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`));
}

// ================================
// SHIFT MANAGEMENT
// ================================

/**
 * Create shift
 */
export async function createShift(
  tenantId: string,
  data: {
    staffId: string;
    staffName: string;
    role: StaffMember['role'];
    date: string;
    startTime: string;
    endTime: string;
    assignedTasks?: string[];
    notes?: string;
  }
): Promise<Shift> {
  const shiftId = `shift_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const shift: Shift = {
    id: shiftId,
    tenantId,
    staffId: data.staffId,
    staffName: data.staffName,
    role: data.role,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    status: 'scheduled',
    assignedTasks: data.assignedTasks,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `shift:${tenantId}:${shiftId}`;
  await kv.set(key, shift);
  
  return shift;
}

/**
 * Clock in/out
 */
export async function updateShiftTime(
  tenantId: string,
  shiftId: string,
  action: 'clock_in' | 'clock_out'
): Promise<Shift | null> {
  const key = `shift:${tenantId}:${shiftId}`;
  const shift = await kv.get(key) as Shift | null;
  
  if (!shift) return null;
  
  const now = new Date().toISOString();
  
  if (action === 'clock_in') {
    shift.clockIn = now;
    shift.status = 'in_progress';
  } else {
    shift.clockOut = now;
    shift.status = 'completed';
    
    // Calculate actual hours
    if (shift.clockIn) {
      const start = new Date(shift.clockIn);
      const end = new Date(now);
      shift.actualHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    }
  }
  
  shift.updatedAt = now;
  await kv.set(key, shift);
  
  return shift;
}

/**
 * List shifts
 */
export async function listShifts(
  tenantId: string,
  filters?: {
    staffId?: string;
    date?: string;
    status?: Shift['status'];
  }
): Promise<Shift[]> {
  const prefix = `shift:${tenantId}:shift_`;
  const allShifts = await kv.getByPrefix(prefix);
  
  let shifts = allShifts
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Shift);
  
  if (filters?.staffId) {
    shifts = shifts.filter(s => s.staffId === filters.staffId);
  }
  
  if (filters?.date) {
    shifts = shifts.filter(s => s.date === filters.date);
  }
  
  if (filters?.status) {
    shifts = shifts.filter(s => s.status === filters.status);
  }
  
  return shifts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

// ================================
// INVENTORY MANAGEMENT
// ================================

/**
 * Create inventory item
 */
export async function createInventoryItem(
  tenantId: string,
  data: {
    name: string;
    category: InventoryItem['category'];
    sku?: string;
    currentStock: number;
    minStock: number;
    maxStock: number;
    unit: string;
    unitCost: number;
    currency: string;
    supplier?: string;
    supplierContact?: string;
    storageLocation?: string;
    notes?: string;
  }
): Promise<InventoryItem> {
  const itemId = `inventory_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Determine status
  let status: InventoryItem['status'] = 'in_stock';
  if (data.currentStock === 0) status = 'out_of_stock';
  else if (data.currentStock <= data.minStock) status = 'low_stock';
  
  const item: InventoryItem = {
    id: itemId,
    tenantId,
    name: data.name,
    category: data.category,
    sku: data.sku,
    currentStock: data.currentStock,
    minStock: data.minStock,
    maxStock: data.maxStock,
    unit: data.unit,
    unitCost: data.unitCost,
    currency: data.currency,
    supplier: data.supplier,
    supplierContact: data.supplierContact,
    status,
    storageLocation: data.storageLocation,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `inventory:${tenantId}:${itemId}`;
  await kv.set(key, item);
  
  return item;
}

/**
 * Update stock
 */
export async function updateStock(
  tenantId: string,
  itemId: string,
  movement: {
    type: StockMovement['type'];
    quantity: number;
    reason?: string;
    performedBy: string;
  }
): Promise<InventoryItem | null> {
  const key = `inventory:${tenantId}:${itemId}`;
  const item = await kv.get(key) as InventoryItem | null;
  
  if (!item) return null;
  
  const previousStock = item.currentStock;
  let newStock = previousStock;
  
  if (movement.type === 'purchase') {
    newStock += movement.quantity;
  } else if (movement.type === 'usage' || movement.type === 'waste') {
    newStock -= movement.quantity;
  } else if (movement.type === 'adjustment') {
    newStock = movement.quantity;
  }
  
  newStock = Math.max(0, newStock);
  
  // Update status
  let status: InventoryItem['status'] = 'in_stock';
  if (newStock === 0) status = 'out_of_stock';
  else if (newStock <= item.minStock) status = 'low_stock';
  
  const updated: InventoryItem = {
    ...item,
    currentStock: newStock,
    status,
    lastRestocked: movement.type === 'purchase' ? new Date().toISOString() : item.lastRestocked,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(key, updated);
  
  // Record movement
  const movementId = `movement_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const stockMovement: StockMovement = {
    id: movementId,
    tenantId,
    inventoryItemId: itemId,
    type: movement.type,
    quantity: movement.quantity,
    reason: movement.reason,
    performedBy: movement.performedBy,
    previousStock,
    newStock,
    timestamp: new Date().toISOString()
  };
  
  const movementKey = `movement:${tenantId}:${itemId}:${movementId}`;
  await kv.set(movementKey, stockMovement);
  
  return updated;
}

/**
 * List inventory
 */
export async function listInventory(
  tenantId: string,
  filters?: {
    category?: InventoryItem['category'];
    status?: InventoryItem['status'];
  }
): Promise<InventoryItem[]> {
  const prefix = `inventory:${tenantId}:inventory_`;
  const allItems = await kv.getByPrefix(prefix);
  
  let items = allItems
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as InventoryItem);
  
  if (filters?.category) {
    items = items.filter(i => i.category === filters.category);
  }
  
  if (filters?.status) {
    items = items.filter(i => i.status === filters.status);
  }
  
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

// ================================
// MAINTENANCE REQUESTS
// ================================

/**
 * Create maintenance request
 */
export async function createMaintenanceRequest(
  tenantId: string,
  data: {
    title: string;
    description: string;
    category: MaintenanceRequest['category'];
    priority: MaintenanceRequest['priority'];
    location: string;
    roomId?: string;
    assignedTo?: string;
    assignedToName?: string;
    dueDate?: string;
    reportedBy: string;
    reportedByName: string;
    photoUrls?: string[];
    notes?: string;
  }
): Promise<MaintenanceRequest> {
  const requestId = `maintenance_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const request: MaintenanceRequest = {
    id: requestId,
    tenantId,
    title: data.title,
    description: data.description,
    category: data.category,
    priority: data.priority,
    location: data.location,
    roomId: data.roomId,
    assignedTo: data.assignedTo,
    assignedToName: data.assignedToName,
    status: 'open',
    reportedDate: new Date().toISOString(),
    dueDate: data.dueDate,
    reportedBy: data.reportedBy,
    reportedByName: data.reportedByName,
    photoUrls: data.photoUrls,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `maintenance:${tenantId}:${requestId}`;
  await kv.set(key, request);
  
  return request;
}

/**
 * List maintenance requests
 */
export async function listMaintenanceRequests(
  tenantId: string,
  filters?: {
    status?: MaintenanceRequest['status'];
    priority?: MaintenanceRequest['priority'];
    assignedTo?: string;
  }
): Promise<MaintenanceRequest[]> {
  const prefix = `maintenance:${tenantId}:maintenance_`;
  const allRequests = await kv.getByPrefix(prefix);
  
  let requests = allRequests
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as MaintenanceRequest);
  
  if (filters?.status) {
    requests = requests.filter(r => r.status === filters.status);
  }
  
  if (filters?.priority) {
    requests = requests.filter(r => r.priority === filters.priority);
  }
  
  if (filters?.assignedTo) {
    requests = requests.filter(r => r.assignedTo === filters.assignedTo);
  }
  
  return requests.sort((a, b) => {
    // Sort by priority first
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    
    // Then by date
    return new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime();
  });
}
