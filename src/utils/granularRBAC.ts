/**
 * 👥 GRANULAR ROLE-BASED ACCESS CONTROL (RBAC)
 * 
 * Enterprise-grade role system:
 * - Owner: Full access (everything)
 * - Manager: Bookings + pricing + reports
 * - Front Desk: Check-in/out + guest messages
 * - Finance: Payments + invoices + reports
 * - Housekeeping: Room status + cleaning schedules
 * - Staff: Read-only access
 */

export type Role = 'owner' | 'manager' | 'front_desk' | 'finance' | 'housekeeping' | 'staff';

export interface Permission {
  resource: string;
  actions: ('read' | 'create' | 'update' | 'delete')[];
}

export interface RoleDefinition {
  name: Role;
  displayName: string;
  description: string;
  permissions: Permission[];
  color: string;
  icon: string;
}

/**
 * Complete role definitions with granular permissions
 */
export const ROLES: Record<Role, RoleDefinition> = {
  owner: {
    name: 'owner',
    displayName: 'Owner',
    description: 'Full system access - can do everything',
    color: 'purple',
    icon: '👑',
    permissions: [
      { resource: '*', actions: ['read', 'create', 'update', 'delete'] }, // God mode
    ],
  },

  manager: {
    name: 'manager',
    displayName: 'Manager',
    description: 'Manage bookings, pricing, staff, and reports',
    color: 'blue',
    icon: '👔',
    permissions: [
      { resource: 'bookings', actions: ['read', 'create', 'update', 'delete'] },
      { resource: 'pricing', actions: ['read', 'update'] },
      { resource: 'rooms', actions: ['read', 'update'] },
      { resource: 'guests', actions: ['read', 'create', 'update'] },
      { resource: 'messages', actions: ['read', 'create'] },
      { resource: 'reports', actions: ['read'] },
      { resource: 'analytics', actions: ['read'] },
      { resource: 'staff', actions: ['read'] },
      { resource: 'housekeeping', actions: ['read', 'update'] },
      { resource: 'tickets', actions: ['read', 'create', 'update'] },
    ],
  },

  front_desk: {
    name: 'front_desk',
    displayName: 'Front Desk',
    description: 'Check-in/out, guest messages, room assignments',
    color: 'emerald',
    icon: '🏨',
    permissions: [
      { resource: 'bookings', actions: ['read', 'update'] }, // Can check-in/out
      { resource: 'guests', actions: ['read', 'create', 'update'] },
      { resource: 'messages', actions: ['read', 'create'] },
      { resource: 'rooms', actions: ['read'] },
      { resource: 'housekeeping', actions: ['read'] },
      { resource: 'tickets', actions: ['read', 'create'] },
    ],
  },

  finance: {
    name: 'finance',
    displayName: 'Finance',
    description: 'Payments, invoices, refunds, financial reports',
    color: 'amber',
    icon: '💰',
    permissions: [
      { resource: 'payments', actions: ['read', 'create', 'update'] },
      { resource: 'invoices', actions: ['read', 'create', 'update'] },
      { resource: 'refunds', actions: ['read', 'create'] },
      { resource: 'bookings', actions: ['read'] }, // View only
      { resource: 'guests', actions: ['read'] },
      { resource: 'reports', actions: ['read'] },
      { resource: 'analytics', actions: ['read'] },
      { resource: 'pricing', actions: ['read'] },
    ],
  },

  housekeeping: {
    name: 'housekeeping',
    displayName: 'Housekeeping',
    description: 'Room status, cleaning schedules, maintenance',
    color: 'teal',
    icon: '🧹',
    permissions: [
      { resource: 'rooms', actions: ['read', 'update'] }, // Update cleaning status
      { resource: 'housekeeping', actions: ['read', 'create', 'update'] },
      { resource: 'bookings', actions: ['read'] }, // See check-in/out dates
      { resource: 'tickets', actions: ['read', 'create'] }, // Report maintenance issues
    ],
  },

  staff: {
    name: 'staff',
    displayName: 'Staff',
    description: 'Read-only access to basic information',
    color: 'gray',
    icon: '👤',
    permissions: [
      { resource: 'bookings', actions: ['read'] },
      { resource: 'guests', actions: ['read'] },
      { resource: 'rooms', actions: ['read'] },
      { resource: 'housekeeping', actions: ['read'] },
    ],
  },
};

/**
 * Check if a role has permission to perform an action on a resource
 */
export function hasPermission(
  role: Role,
  resource: string,
  action: 'read' | 'create' | 'update' | 'delete'
): boolean {
  const roleDefinition = ROLES[role];
  if (!roleDefinition) return false;

  // Check for wildcard permission (owner)
  const wildcardPermission = roleDefinition.permissions.find(p => p.resource === '*');
  if (wildcardPermission && wildcardPermission.actions.includes(action)) {
    return true;
  }

  // Check for specific resource permission
  const resourcePermission = roleDefinition.permissions.find(p => p.resource === resource);
  if (resourcePermission && resourcePermission.actions.includes(action)) {
    return true;
  }

  return false;
}

/**
 * Get all resources a role has access to
 */
export function getRoleResources(role: Role): string[] {
  const roleDefinition = ROLES[role];
  if (!roleDefinition) return [];

  if (roleDefinition.permissions.some(p => p.resource === '*')) {
    return ['*']; // Full access
  }

  return roleDefinition.permissions.map(p => p.resource);
}

/**
 * Get available actions for a role on a specific resource
 */
export function getRoleActions(role: Role, resource: string): ('read' | 'create' | 'update' | 'delete')[] {
  const roleDefinition = ROLES[role];
  if (!roleDefinition) return [];

  // Check wildcard
  const wildcardPermission = roleDefinition.permissions.find(p => p.resource === '*');
  if (wildcardPermission) {
    return wildcardPermission.actions;
  }

  // Check specific resource
  const resourcePermission = roleDefinition.permissions.find(p => p.resource === resource);
  return resourcePermission?.actions || [];
}

/**
 * Filter UI elements based on role permissions
 */
export function canView(role: Role, resource: string): boolean {
  return hasPermission(role, resource, 'read');
}

export function canCreate(role: Role, resource: string): boolean {
  return hasPermission(role, resource, 'create');
}

export function canEdit(role: Role, resource: string): boolean {
  return hasPermission(role, resource, 'update');
}

export function canDelete(role: Role, resource: string): boolean {
  return hasPermission(role, resource, 'delete');
}

/**
 * Role selector component for admin UI
 */
export function getRoleColor(role: Role): string {
  const colors: Record<string, string> = {
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200',
    gray: 'bg-gray-50 text-gray-700 border-gray-200',
  };

  return colors[ROLES[role].color] || colors.gray;
}

/**
 * Get role hierarchy (for escalation)
 */
export function getRoleLevel(role: Role): number {
  const levels: Record<Role, number> = {
    owner: 100,
    manager: 80,
    finance: 70,
    front_desk: 60,
    housekeeping: 50,
    staff: 10,
  };

  return levels[role] || 0;
}

export function canEscalateTo(currentRole: Role, targetRole: Role): boolean {
  return getRoleLevel(currentRole) >= getRoleLevel(targetRole);
}

/**
 * Admin panel section visibility based on role
 */
export interface AdminSection {
  id: string;
  name: string;
  resource: string;
  requiredAction: 'read' | 'create' | 'update' | 'delete';
}

export const ADMIN_SECTIONS: AdminSection[] = [
  { id: 'dashboard', name: 'Dashboard', resource: 'analytics', requiredAction: 'read' },
  { id: 'bookings', name: 'Bookings', resource: 'bookings', requiredAction: 'read' },
  { id: 'guests', name: 'Guests', resource: 'guests', requiredAction: 'read' },
  { id: 'rooms', name: 'Rooms', resource: 'rooms', requiredAction: 'read' },
  { id: 'messages', name: 'Messages', resource: 'messages', requiredAction: 'read' },
  { id: 'housekeeping', name: 'Housekeeping', resource: 'housekeeping', requiredAction: 'read' },
  { id: 'tickets', name: 'Tickets', resource: 'tickets', requiredAction: 'read' },
  { id: 'payments', name: 'Payments', resource: 'payments', requiredAction: 'read' },
  { id: 'invoices', name: 'Invoices', resource: 'invoices', requiredAction: 'read' },
  { id: 'pricing', name: 'Pricing', resource: 'pricing', requiredAction: 'read' },
  { id: 'reports', name: 'Reports', resource: 'reports', requiredAction: 'read' },
  { id: 'staff', name: 'Staff', resource: 'staff', requiredAction: 'read' },
  { id: 'settings', name: 'Settings', resource: 'settings', requiredAction: 'read' },
];

export function getVisibleSections(role: Role): AdminSection[] {
  return ADMIN_SECTIONS.filter(section => 
    hasPermission(role, section.resource, section.requiredAction)
  );
}
