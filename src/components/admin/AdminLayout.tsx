/**
 * AdminLayout - Enterprise UX Integration Layer
 * 
 * Wires together all Linear/Notion-tier UX components:
 * - Session refresh (prevents admin logouts)
 * - Keyboard shortcuts (power-user navigation)
 * - Command palette (⌘K search)
 * - Floating quick actions (contextual buttons)
 * - Back to top (integrated in VillaAdminPanel)
 * 
 * ✅ Figma Make Compatible - Defensive React imports
 */

import * as React from 'react';
const { useState, useEffect, useMemo, useCallback } = React;

import { useSessionRefresh } from '../../hooks/useSessionRefresh';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { CommandPalette } from '../ui/CommandPalette';
import { AdminQuickActions } from '../ui/FloatingQuickActions';
import { ToastProvider } from './ToastManager'; // ✅ Add toast system
import { 
  LayoutDashboard, 
  Calendar, 
  MessageSquare, 
  Users, 
  Settings,
  BarChart3,
  Wifi,
  ClipboardList,
  Shield,
  Database,
  Bell
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
  /** Current active tab for conditional quick actions */
  activeTab?: string;
  /** Callback when user wants to scroll to specific section */
  onNavigate?: (section: string) => void;
}

export function AdminLayout({ children, activeTab, onNavigate }: AdminLayoutProps) {
  // 🔐 Prevent session expiry - refreshes token every 10 minutes
  useSessionRefresh(10);

  // ⌨️ Power-user keyboard shortcuts
  useKeyboardShortcuts(
    useMemo(
      () => ({
        // Navigate to admin hash sections (simulated for now)
        'o': () => scrollToSection('operations'),
        's': () => scrollToSection('system'),
        'a': () => scrollToSection('analytics'),
        'c': () => scrollToSection('channel'),
        'b': () => scrollToSection('bookings'),
        'h': () => scrollToSection('housekeeping'),
        'n': () => scrollToSection('notifications'),
        'l': () => scrollToSection('audit-logs'),
        'u': () => scrollToSection('user-management'),
        
        // Utility shortcuts
        '/': () => {
          // Trigger command palette (will be handled by CommandPalette itself)
          window.dispatchEvent(new CustomEvent('open-command-palette'));
        },
        '?': () => {
          showKeyboardShortcutsHelp();
        },
      }),
      []
    )
  );

  // Helper: Scroll to section by ID
  const scrollToSection = (sectionId: string) => {
    if (onNavigate) {
      onNavigate(sectionId);
    } else {
      // Fallback: try to find and scroll to element
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Helper: Show keyboard shortcuts modal
  const showKeyboardShortcutsHelp = () => {
    alert(`⌨️ Villa Prince Admin Keyboard Shortcuts:

Navigation:
• O - Operations Summary
• S - System Status
• A - Analytics Dashboard
• C - Channel Manager
• B - Bookings Management
• H - Housekeeping Dashboard
• N - Notification Settings
• L - Audit Logs
• U - User Management

Utility:
• / - Open Command Palette
• ? - Show this help
• ⌘K (Ctrl+K) - Command Palette

Tip: These shortcuts work when not typing in input fields.`);
  };

  // 🔍 Command Palette Commands
  const commands = useMemo(
    () => [
      {
        id: 'operations',
        label: 'Operations Summary',
        icon: '📊',
        action: () => scrollToSection('operations'),
        keywords: ['dashboard', 'overview', 'ops'],
      },
      {
        id: 'system',
        label: 'System Status',
        icon: '⚙️',
        action: () => scrollToSection('system'),
        keywords: ['health', 'status', 'monitoring'],
      },
      {
        id: 'analytics',
        label: 'Revenue Analytics',
        icon: '📈',
        action: () => scrollToSection('analytics'),
        keywords: ['revenue', 'stats', 'performance', 'metrics'],
      },
      {
        id: 'channel',
        label: 'Channel Manager',
        icon: '📡',
        action: () => scrollToSection('channel'),
        keywords: ['ical', 'booking.com', 'airbnb', 'sync'],
      },
      {
        id: 'bookings',
        label: 'Bookings Management',
        icon: '📅',
        action: () => scrollToSection('bookings'),
        keywords: ['reservations', 'booking', 'calendar'],
      },
      {
        id: 'housekeeping',
        label: 'Housekeeping Dashboard',
        icon: '🧹',
        action: () => scrollToSection('housekeeping'),
        keywords: ['cleaning', 'rooms', 'staff'],
      },
      {
        id: 'notifications',
        label: 'Notification Settings',
        icon: '📲',
        action: () => scrollToSection('notifications'),
        keywords: ['email', 'sms', 'whatsapp', 'alerts'],
      },
      {
        id: 'audit',
        label: 'Audit Logs',
        icon: '🔍',
        action: () => scrollToSection('audit-logs'),
        keywords: ['logs', 'history', 'compliance', 'governance'],
      },
      {
        id: 'users',
        label: 'User Management',
        icon: '👥',
        action: () => scrollToSection('user-management'),
        keywords: ['staff', 'roles', 'permissions', 'rbac'],
      },
      {
        id: 'advanced-analytics',
        label: 'Advanced Analytics',
        icon: '📊',
        action: () => scrollToSection('advanced-analytics'),
        keywords: ['reports', 'insights', 'business intelligence'],
      },
      {
        id: 'backup',
        label: 'Backup & Restore',
        icon: '💾',
        action: () => scrollToSection('backup'),
        keywords: ['backup', 'restore', 'recovery', 'data'],
      },
      {
        id: 'monitoring',
        label: 'Real-time Monitoring',
        icon: '📡',
        action: () => scrollToSection('monitoring'),
        keywords: ['alerts', 'uptime', 'performance'],
      },
      {
        id: 'integrations',
        label: 'Integrations Manager',
        icon: '🔌',
        action: () => scrollToSection('integrations'),
        keywords: ['paynow', 'email', 'sms', 'api'],
      },
      {
        id: 'messages',
        label: 'Message Center',
        icon: '💬',
        action: () => {
          // Trigger message center button
          const messageBtn = document.querySelector('[title="Open Message Center"]') as HTMLButtonElement;
          if (messageBtn) messageBtn.click();
        },
        keywords: ['messages', 'chat', 'communication', 'whatsapp'],
      },
      {
        id: 'logout',
        label: 'Logout',
        icon: '🚪',
        action: () => {
          const logoutBtn = document.querySelector('button:has(.lucide-log-out)') as HTMLButtonElement;
          if (logoutBtn) logoutBtn.click();
        },
        keywords: ['sign out', 'exit', 'logout'],
      },
    ],
    []
  );

  // 🎯 Floating Quick Actions (contextual)
  const handleNewBooking = useCallback(() => {
    // Navigate to bookings section
    scrollToSection('bookings');
    // In a real implementation, this would open a "New Booking" modal
    // For now, just alert
    setTimeout(() => {
      alert('💡 Tip: To create a new booking, use the Bookings Management section below or book directly from the main Villa Prince website.');
    }, 500);
  }, []);

  const handleNewMessage = useCallback(() => {
    // Open message center
    const messageBtn = document.querySelector('[title="Open Message Center"]') as HTMLButtonElement;
    if (messageBtn) {
      messageBtn.click();
    }
  }, []);

  const handleNewTicket = useCallback(() => {
    alert('🎫 Ticketing system is available in the admin panel. Scroll down to find the Ticketing section.');
  }, []);

  return (
    <ToastProvider>
      {/* Main Content */}
      {children}

      {/* ⌘K Command Palette */}
      <CommandPalette commands={commands} />

      {/* 🎯 Floating Quick Actions */}
      <AdminQuickActions
        onNewBooking={handleNewBooking}
        onNewMessage={handleNewMessage}
        onNewTicket={handleNewTicket}
      />

      {/* Note: BackToTop is already integrated in VillaAdminPanel */}
    </ToastProvider>
  );
}

/**
 * Utility: Add section IDs to admin cards
 * 
 * Usage in VillaAdminPanel.tsx:
 * <div id="operations">
 *   <LuxuryCard title="Operations Summary">...</LuxuryCard>
 * </div>
 */
export function withSectionId(sectionId: string, children: React.ReactNode) {
  return (
    <div id={sectionId} className="scroll-mt-24">
      {children}
    </div>
  );
}