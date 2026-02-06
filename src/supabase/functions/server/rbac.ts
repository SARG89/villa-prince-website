/**
 * E1.2: ROLE-BASED ACCESS CONTROL (RBAC)
 * 
 * Implements a comprehensive permission system with:
 * - 4 user roles: Admin, Manager, Staff, Guest
 * - Granular permissions for all operations
 * - Permission checker middleware
 * - Role hierarchy & inheritance
 */

import * as kv from './kv_store.tsx';

// ================================
// ROLE DEFINITIONS
// ================================

export type UserRole = 'admin' | 'manager' | 'staff' | 'guest';

export interface RoleDefinition {
  name: UserRole;
  displayName: string;
  description: string;
  level: number; // Higher = more powerful (admin = 100, guest = 10)
  permissions: Permission[];
}

// ================================
// PERMISSION DEFINITIONS
// ================================

export type Permission =
  // Booking permissions
  | 'bookings.view'
  | 'bookings.create'
  | 'bookings.modify'
  | 'bookings.cancel'
  | 'bookings.viewAll'
  
  // Availability permissions
  | 'availability.view'
  | 'availability.modify'
  | 'availability.blockAll'
  
  // Settings permissions
  | 'settings.view'
  | 'settings.modify'
  | 'settings.pricing'
  | 'settings.notifications'
  | 'settings.ical'
  
  // User management permissions
  | 'users.view'
  | 'users.create'
  | 'users.modify'
  | 'users.delete'
  | 'users.assignRoles'
  
  // Guest communication permissions
  | 'messages.view'
  | 'messages.send'
  | 'messages.viewAll'
  
  // Ticket permissions
  | 'tickets.view'
  | 'tickets.create'
  | 'tickets.assign'
  | 'tickets.resolve'
  | 'tickets.viewAll'
  
  // Analytics permissions
  | 'analytics.view'
  | 'analytics.export'
  | 'analytics.revenue'
  
  // Housekeeping permissions
  | 'housekeeping.view'
  | 'housekeeping.update'
  | 'housekeeping.assign'
  
  // Notification permissions
  | 'notifications.send'
  | 'notifications.settings'
  
  // Audit permissions
  | 'audit.view'
  | 'audit.export'
  
  // System permissions
  | 'system.backup'
  | 'system.restore'
  | 'system.monitor';

// ================================
// ROLE DEFINITIONS WITH PERMISSIONS
// ================================

export const ROLES: Record<UserRole, RoleDefinition> = {
  admin: {
    name: 'admin',
    displayName: 'Administrator',
    description: 'Full system access with all permissions',
    level: 100,
    permissions: [
      // All permissions
      'bookings.view',
      'bookings.create',
      'bookings.modify',
      'bookings.cancel',
      'bookings.viewAll',
      'availability.view',
      'availability.modify',
      'availability.blockAll',
      'settings.view',
      'settings.modify',
      'settings.pricing',
      'settings.notifications',
      'settings.ical',
      'users.view',
      'users.create',
      'users.modify',
      'users.delete',
      'users.assignRoles',
      'messages.view',
      'messages.send',
      'messages.viewAll',
      'tickets.view',
      'tickets.create',
      'tickets.assign',
      'tickets.resolve',
      'tickets.viewAll',
      'analytics.view',
      'analytics.export',
      'analytics.revenue',
      'housekeeping.view',
      'housekeeping.update',
      'housekeeping.assign',
      'notifications.send',
      'notifications.settings',
      'audit.view',
      'audit.export',
      'system.backup',
      'system.restore',
      'system.monitor'
    ]
  },
  
  manager: {
    name: 'manager',
    displayName: 'Manager',
    description: 'Manage bookings, staff, and day-to-day operations',
    level: 75,
    permissions: [
      'bookings.view',
      'bookings.create',
      'bookings.modify',
      'bookings.cancel',
      'bookings.viewAll',
      'availability.view',
      'availability.modify',
      'settings.view',
      'messages.view',
      'messages.send',
      'messages.viewAll',
      'tickets.view',
      'tickets.create',
      'tickets.assign',
      'tickets.resolve',
      'tickets.viewAll',
      'analytics.view',
      'analytics.revenue',
      'housekeeping.view',
      'housekeeping.update',
      'housekeeping.assign',
      'notifications.send',
      'audit.view'
    ]
  },
  
  staff: {
    name: 'staff',
    displayName: 'Staff',
    description: 'Front desk and housekeeping operations',
    level: 50,
    permissions: [
      'bookings.view',
      'bookings.create',
      'bookings.viewAll',
      'availability.view',
      'messages.view',
      'messages.send',
      'tickets.view',
      'tickets.create',
      'housekeeping.view',
      'housekeeping.update'
    ]
  },
  
  guest: {
    name: 'guest',
    displayName: 'Guest',
    description: 'Guest portal access for their own bookings',
    level: 10,
    permissions: [
      'bookings.view', // Own bookings only
      'bookings.create',
      'messages.view', // Own messages only
      'messages.send',
      'tickets.view', // Own tickets only
      'tickets.create'
    ]
  }
};

// ================================
// USER DATA MODEL
// ================================

export interface User {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  active: boolean;
  metadata?: {
    department?: string;
    phoneNumber?: string;
    lastLogin?: string;
    [key: string]: any;
  };
}

// ================================
// PERMISSION CHECKER
// ================================

export function hasPermission(role: UserRole, permission: Permission): boolean {
  const roleDefinition = ROLES[role];
  if (!roleDefinition) return false;
  
  return roleDefinition.permissions.includes(permission);
}

export function hasAnyPermission(role: UserRole, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(role, permission));
}

export function hasAllPermissions(role: UserRole, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(role, permission));
}

// Role hierarchy check: Does userRole outrank requiredRole?
export function canManageRole(userRole: UserRole, targetRole: UserRole): boolean {
  const userLevel = ROLES[userRole]?.level || 0;
  const targetLevel = ROLES[targetRole]?.level || 0;
  
  // Can only manage roles with lower level
  return userLevel > targetLevel;
}

// ================================
// USER MANAGEMENT
// ================================

export async function createUser(
  tenantId: string,
  userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>,
  createdBy: string
): Promise<User> {
  const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const user: User = {
    id: userId,
    ...userData,
    tenantId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy,
    active: true
  };
  
  const key = `rbac:${tenantId}:user:${userId}`;
  await kv.set(key, user);
  
  // Create email index for quick lookup
  const emailKey = `rbac:${tenantId}:user:email:${userData.email.toLowerCase()}`;
  await kv.set(emailKey, { userId, email: userData.email });
  
  return user;
}

export async function getUser(tenantId: string, userId: string): Promise<User | null> {
  const key = `rbac:${tenantId}:user:${userId}`;
  const user = await kv.get(key);
  return user as User | null;
}

export async function getUserByEmail(tenantId: string, email: string): Promise<User | null> {
  const emailKey = `rbac:${tenantId}:user:email:${email.toLowerCase()}`;
  const emailIndex = await kv.get(emailKey) as { userId: string } | null;
  
  if (!emailIndex) return null;
  
  return getUser(tenantId, emailIndex.userId);
}

export async function updateUser(
  tenantId: string,
  userId: string,
  updates: Partial<Omit<User, 'id' | 'tenantId' | 'createdAt'>>
): Promise<User | null> {
  const user = await getUser(tenantId, userId);
  if (!user) return null;
  
  const updatedUser: User = {
    ...user,
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  const key = `rbac:${tenantId}:user:${userId}`;
  await kv.set(key, updatedUser);
  
  // Update email index if email changed
  if (updates.email && updates.email !== user.email) {
    // Remove old email index
    const oldEmailKey = `rbac:${tenantId}:user:email:${user.email.toLowerCase()}`;
    await kv.del(oldEmailKey);
    
    // Create new email index
    const newEmailKey = `rbac:${tenantId}:user:email:${updates.email.toLowerCase()}`;
    await kv.set(newEmailKey, { userId, email: updates.email });
  }
  
  return updatedUser;
}

export async function deleteUser(tenantId: string, userId: string): Promise<boolean> {
  const user = await getUser(tenantId, userId);
  if (!user) return false;
  
  // Delete user record
  const key = `rbac:${tenantId}:user:${userId}`;
  await kv.del(key);
  
  // Delete email index
  const emailKey = `rbac:${tenantId}:user:email:${user.email.toLowerCase()}`;
  await kv.del(emailKey);
  
  return true;
}

export async function listUsers(tenantId: string): Promise<User[]> {
  const prefix = `rbac:${tenantId}:user:`;
  const allRecords = await kv.getByPrefix(prefix);
  
  // Filter out email index records (they don't have the full user structure)
  const users = allRecords.filter(record => 
    record && typeof record === 'object' && 'id' in record && 'role' in record
  ) as User[];
  
  return users.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function listUsersByRole(tenantId: string, role: UserRole): Promise<User[]> {
  const allUsers = await listUsers(tenantId);
  return allUsers.filter(user => user.role === role && user.active);
}

// ================================
// ROLE ASSIGNMENT
// ================================

export async function assignRole(
  tenantId: string,
  userId: string,
  newRole: UserRole,
  assignedBy: string
): Promise<User | null> {
  const user = await getUser(tenantId, userId);
  if (!user) return null;
  
  const oldRole = user.role;
  
  const updatedUser = await updateUser(tenantId, userId, {
    role: newRole
  });
  
  // Log role change in metadata
  if (updatedUser) {
    const metadata = {
      ...updatedUser.metadata,
      lastRoleChange: {
        from: oldRole,
        to: newRole,
        at: new Date().toISOString(),
        by: assignedBy
      }
    };
    
    await updateUser(tenantId, userId, { metadata });
  }
  
  return updatedUser;
}

// ================================
// PERMISSION MIDDLEWARE HELPER
// ================================

export interface AuthContext {
  userId: string;
  userEmail: string;
  userName?: string;
  role: UserRole;
  tenantId: string;
}

export async function checkPermission(
  context: AuthContext,
  permission: Permission,
  options?: {
    requireOwnership?: boolean;
    resourceOwnerId?: string;
  }
): Promise<{ allowed: boolean; reason?: string }> {
  // Check if role has permission
  if (!hasPermission(context.role, permission)) {
    return {
      allowed: false,
      reason: `Role '${context.role}' does not have permission '${permission}'`
    };
  }
  
  // For guest role with ownership requirement
  if (options?.requireOwnership && context.role === 'guest') {
    if (!options.resourceOwnerId || options.resourceOwnerId !== context.userId) {
      return {
        allowed: false,
        reason: 'Guests can only access their own resources'
      };
    }
  }
  
  return { allowed: true };
}

// ================================
// GET PERMISSION MATRIX
// ================================

export function getPermissionMatrix(): Record<UserRole, Permission[]> {
  const matrix: Record<UserRole, Permission[]> = {} as any;
  
  Object.entries(ROLES).forEach(([role, definition]) => {
    matrix[role as UserRole] = definition.permissions;
  });
  
  return matrix;
}

export function getRoleDetails(role: UserRole): RoleDefinition | null {
  return ROLES[role] || null;
}

export function getAllRoles(): RoleDefinition[] {
  return Object.values(ROLES);
}
