# 🏗️ Villa Prince Admin - UX Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ADMIN USER EXPERIENCE                         │
│                                                                       │
│  User Types: Admin Staff, Property Managers, Support Team          │
│  Devices: Desktop (Chrome, Firefox, Safari)                        │
│  Entry Point: villaprince.com?admin=1#/villa-admin                │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         APP.TSX (Router)                            │
│                                                                       │
│  Hash-based routing:                                                │
│  #/ → HomePage                                                       │
│  #/villa-admin → VillaAdminPanel (wrapped in AdminLayout)         │
│  #/room/:slug → IndividualRoomDetail                               │
│  #/confirmation/:bookingId → BookingConfirmation                   │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                     (User navigates to #/villa-admin)
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     ADMINLAYOUT (Wrapper)                           │
│                  /components/admin/AdminLayout.tsx                  │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐ │
│  │  INTEGRATED UX COMPONENTS                                      │ │
│  │                                                                 │ │
│  │  1. useSessionRefresh(10 minutes)                             │ │
│  │     └─ Auto-refreshes admin token                             │ │
│  │     └─ Prevents surprise logouts                              │ │
│  │     └─ Shows toast on success                                 │ │
│  │                                                                 │ │
│  │  2. useKeyboardShortcuts({ o, s, a, c, b, h, n, l, u, ? })  │ │
│  │     └─ Listens for key presses globally                       │ │
│  │     └─ Scrolls to sections on match                           │ │
│  │     └─ Shows help modal on '?'                                │ │
│  │                                                                 │ │
│  │  3. CommandPalette (⌘K / Ctrl+K)                              │ │
│  │     └─ 14 searchable commands                                 │ │
│  │     └─ Fuzzy search with keywords                             │ │
│  │     └─ Modal interface                                        │ │
│  │                                                                 │ │
│  │  4. AdminQuickActions (Floating)                              │ │
│  │     └─ New Booking button                                     │ │
│  │     └─ New Message button                                     │ │
│  │     └─ New Ticket button                                      │ │
│  │     └─ Appears after 600px scroll                             │ │
│  └───────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  {children} ← VillaAdminPanel renders here                         │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    VILLAADMINPANEL (Main Dashboard)                 │
│                  /components/VillaAdminPanel.tsx                    │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ TOP BAR                                                       │   │
│  │ • Logo + Title                                                │   │
│  │ • Message Center Button                                       │   │
│  │ • Logout Button                                               │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ MAIN CONTENT (Scrollable)                                     │   │
│  │                                                                │   │
│  │  📊 OperationsSummary                                         │   │
│  │  ⚙️ SystemStatus                                              │   │
│  │  📈 AnalyticsDashboard (Revenue metrics)                     │   │
│  │  📡 ChannelManager (iCal feeds)                              │   │
│  │  📅 BookingsManagement                                        │   │
│  │  🧹 HousekeepingDashboard                                     │   │
│  │  📲 AdminNotificationSettings                                 │   │
│  │  🔍 AuditLogViewer                                            │   │
│  │  👥 UserManagement                                            │   │
│  │  📊 AdvancedAnalyticsDashboard                                │   │
│  │  💾 BackupManager                                             │   │
│  │  📡 MonitoringDashboard                                       │   │
│  │  🔒 SystemVerificationDashboard                               │   │
│  │  🔗 IntegrationsManager                                       │   │
│  │  📈 UltimateDashboard                                         │   │
│  │  📅 Room Availability Calendar                                │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ FLOATING COMPONENTS                                           │   │
│  │ • WhatsAppWidget (bottom-right)                              │   │
│  │ • BackToTop (bottom-right, on scroll)                        │   │
│  │ • MessageCenterModal (when opened)                           │   │
│  │ • Toast (top-right corner)                                    │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## User Interaction Flow

```
┌───────────────────────────────────────────────────────────────────┐
│                    USER LOGS INTO ADMIN PANEL                      │
└───────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌───────────────────────────────────────────────────────────────────┐
│  BACKGROUND: Session Refresh Hook Starts                          │
│  • Sets interval for 10-minute refresh                            │
│  • First refresh happens immediately                              │
└───────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌───────────────────────────────────────────────────────────────────┐
│  BACKGROUND: Keyboard Shortcuts Hook Listens                      │
│  • Adds global keydown event listener                             │
│  • Ignores keys when typing in inputs                             │
└───────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌───────────────────────────────────────────────────────────────────┐
│  USER INTERACTIONS (Choose any)                                    │
├───────────────────────────────────────────────────────────────────┤
│                                                                     │
│  OPTION A: Press Keyboard Shortcut                                │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ User presses 'B'                                              │ │
│  │   ↓                                                           │ │
│  │ useKeyboardShortcuts detects keypress                         │ │
│  │   ↓                                                           │ │
│  │ scrollToSection('bookings') called                            │ │
│  │   ↓                                                           │ │
│  │ Smooth scroll to bookings section                             │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  OPTION B: Use Command Palette                                    │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ User presses ⌘K (or Ctrl+K)                                  │ │
│  │   ↓                                                           │ │
│  │ CommandPalette modal opens                                    │ │
│  │   ↓                                                           │ │
│  │ User types "book"                                             │ │
│  │   ↓                                                           │ │
│  │ Fuzzy search filters to "Bookings Management"                │ │
│  │   ↓                                                           │ │
│  │ User presses Enter (or clicks)                               │ │
│  │   ↓                                                           │ │
│  │ Command action executes → scrollToSection('bookings')        │ │
│  │   ↓                                                           │ │
│  │ Modal closes, smooth scroll to bookings                       │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  OPTION C: Use Floating Quick Actions                             │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ User scrolls down >600px                                      │ │
│  │   ↓                                                           │ │
│  │ FloatingQuickActions buttons appear (fade in)                 │ │
│  │   ↓                                                           │ │
│  │ User hovers over button                                       │ │
│  │   ↓                                                           │ │
│  │ Button label expands to show text                             │ │
│  │   ↓                                                           │ │
│  │ User clicks "New Message"                                     │ │
│  │   ↓                                                           │ │
│  │ Message center modal opens                                    │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  OPTION D: Manual Scroll & Click                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ User scrolls manually (mouse or trackpad)                     │ │
│  │   ↓                                                           │ │
│  │ User finds desired section                                    │ │
│  │   ↓                                                           │ │
│  │ User interacts with section content                           │ │
│  └──────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌───────────────────────────────────────────────────────────────────┐
│  BACKGROUND: Session Refresh (Every 10 Minutes)                   │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ Timer triggers refresh function                               │ │
│  │   ↓                                                           │ │
│  │ GET /villa/admin/refresh (with current token)                │ │
│  │   ↓                                                           │ │
│  │ Server validates token, returns new token + expiry           │ │
│  │   ↓                                                           │ │
│  │ localStorage updated with new token                           │ │
│  │   ↓                                                           │ │
│  │ Toast notification: "Session Extended"                        │ │
│  │   ↓                                                           │ │
│  │ adminTokenManager.setToken(newToken, expiresAtMs)            │ │
│  │   ↓                                                           │ │
│  │ User continues working (no interruption)                      │ │
│  └──────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
```

---

## Component Hierarchy (Visual Tree)

```
App.tsx
└── VillaAdminPanel ──────────┐
                               │
    ┌──────────────────────────┘
    │
    ▼
AdminLayout ◄───────────────────── (WRAPPER - ENTRY POINT)
│
├── useSessionRefresh() ◄──────── (HOOK - Auto-refresh token)
│   └── Interval: 10 minutes
│   └── API: POST /villa/admin/refresh
│
├── useKeyboardShortcuts() ◄──── (HOOK - Global key listener)
│   └── Shortcuts: o, s, a, c, b, h, n, l, u, ?
│   └── Action: scrollToSection(id)
│
├── CommandPalette ◄──────────── (COMPONENT - Modal search)
│   ├── Trigger: ⌘K / Ctrl+K
│   ├── Commands: 14 predefined
│   ├── Search: Fuzzy matching
│   └── UI: Modal with input + list
│
├── AdminQuickActions ◄───────── (COMPONENT - Floating buttons)
│   ├── Trigger: Scroll > 600px
│   ├── Buttons: 3 (Booking, Message, Ticket)
│   ├── Position: Fixed bottom-right
│   └── Hover: Label expansion
│
└── {children} ◄──────────────── VillaAdminPanel content renders here
    │
    ├── TopBar
    │   ├── Logo + Title
    │   ├── Message Button
    │   └── Logout Button
    │
    ├── MainContent (Scrollable)
    │   ├── OperationsSummary
    │   ├── SystemStatus
    │   ├── AnalyticsDashboard
    │   ├── ChannelManager
    │   ├── BookingsManagement
    │   ├── HousekeepingDashboard
    │   ├── AdminNotificationSettings
    │   ├── AuditLogViewer
    │   ├── UserManagement
    │   ├── AdvancedAnalyticsDashboard
    │   ├── BackupManager
    │   ├── MonitoringDashboard
    │   ├── SystemVerificationDashboard
    │   ├── IntegrationsManager
    │   ├── UltimateDashboard
    │   └── Room Availability Calendar
    │
    └── FloatingComponents
        ├── WhatsAppWidget
        ├── BackToTop
        ├── MessageCenterModal (conditional)
        └── Toast (conditional)
```

---

## State Management Flow

```
┌───────────────────────────────────────────────────────────────────┐
│                         GLOBAL STATE                               │
├───────────────────────────────────────────────────────────────────┤
│                                                                     │
│  localStorage                                                      │
│  ├── villa-admin-token ◄────────── Session token                 │
│  ├── villa-admin-token-expiry ◄─── Expiry timestamp (ms)         │
│  └── [other app state]                                            │
│                                                                     │
│  adminTokenManager (Singleton)                                     │
│  ├── setToken(token, expiresAtMs)                                │
│  ├── getToken() → string | null                                  │
│  ├── clearToken()                                                │
│  └── Auto-refresh logic                                           │
└───────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌───────────────────────────────────────────────────────────────────┐
│                      COMPONENT STATE                               │
├───────────────────────────────────────────────────────────────────┤
│                                                                     │
│  VillaAdminPanel (React State)                                     │
│  ├── isAuthenticated: boolean                                     │
│  ├── authToken: string | null                                     │
│  ├── authTokenRef: useRef<string | null>                         │
│  ├── blockedRooms: { [wingId]: { [date]: { [room]: boolean } }}  │
│  ├── selectedWing: string                                         │
│  ├── currentMonth: Date                                           │
│  ├── toast: { message, type } | null                              │
│  └── showMessageCenter: boolean                                   │
│                                                                     │
│  AdminLayout (React State)                                         │
│  ├── No state! All logic in hooks                                │
│  └── Pure wrapper component                                       │
│                                                                     │
│  CommandPalette (React State)                                      │
│  ├── open: boolean                                                │
│  └── query: string                                                │
│                                                                     │
│  FloatingQuickActions (React State)                                │
│  └── visible: boolean (based on scroll)                           │
└───────────────────────────────────────────────────────────────────┘
```

---

## API Interaction Diagram

```
┌──────────────────────┐
│   Admin Frontend     │
│  (AdminLayout +      │
│   VillaAdminPanel)   │
└──────────────────────┘
          │
          │ 1. Login
          ▼
┌──────────────────────────────────────────────────────────────┐
│  POST /villa/admin/login                                      │
│  Body: { password: "admin123" }                              │
│  Response: { success: true, token: "abc123", expiresAtMs }  │
└──────────────────────────────────────────────────────────────┘
          │
          │ 2. Store Token
          ▼
┌──────────────────────────────────────────────────────────────┐
│  localStorage.setItem('villa-admin-token', token)            │
│  adminTokenManager.setToken(token, expiresAtMs)              │
└──────────────────────────────────────────────────────────────┘
          │
          │ 3. Session Refresh (Every 10 min)
          ▼
┌──────────────────────────────────────────────────────────────┐
│  POST /villa/admin/refresh                                    │
│  Headers: { Authorization: "Bearer abc123" }                 │
│  Response: { success: true, token: "xyz789", expiresAtMs }  │
└──────────────────────────────────────────────────────────────┘
          │
          │ 4. Update Token
          ▼
┌──────────────────────────────────────────────────────────────┐
│  localStorage.setItem('villa-admin-token', newToken)         │
│  adminTokenManager.setToken(newToken, expiresAtMs)           │
│  Toast: "Session Extended"                                   │
└──────────────────────────────────────────────────────────────┘
          │
          │ 5. Admin Operations (With Token)
          ▼
┌──────────────────────────────────────────────────────────────┐
│  GET /villa/bookings                                          │
│  POST /villa/availability/nancy/block                        │
│  GET /villa/analytics                                         │
│  ... (all admin endpoints)                                    │
│  Headers: { Authorization: "Bearer xyz789" }                 │
└──────────────────────────────────────────────────────────────┘
          │
          │ 6. Logout
          ▼
┌──────────────────────────────────────────────────────────────┐
│  POST /villa/admin/logout                                     │
│  Headers: { Authorization: "Bearer xyz789" }                 │
│  Response: { success: true }                                 │
└──────────────────────────────────────────────────────────────┘
          │
          │ 7. Clear Token
          ▼
┌──────────────────────────────────────────────────────────────┐
│  localStorage.removeItem('villa-admin-token')                │
│  adminTokenManager.clearToken()                              │
│  Navigate to login page                                      │
└──────────────────────────────────────────────────────────────┘
```

---

## Z-Index Layering (Visual Stacking)

```
┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 999 (Command Palette)                             │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  CommandPalette Modal                                   │ │
│  │  • Backdrop: bg-black/30                                │ │
│  │  • Modal: bg-white                                      │ │
│  │  • Search input + commands list                         │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 100 (Message Center Modal)                        │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  AdminMessagesInbox Modal                               │ │
│  │  • Backdrop: bg-black/60                                │ │
│  │  • Modal: bg-white                                      │ │
│  │  • Message threads list                                 │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 40 (Floating Quick Actions)                       │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  FloatingQuickActions                                   │ │
│  │  • Fixed bottom-24 right-8                              │ │
│  │  • 3 action buttons                                     │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 30 (Back to Top)                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  BackToTop Button                                       │ │
│  │  • Fixed bottom-8 right-8                               │ │
│  │  • Circular button with arrow                           │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 20 (WhatsApp Widget)                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  WhatsAppWidget                                         │ │
│  │  • Fixed bottom-4 right-4                               │ │
│  │  • WhatsApp icon button                                 │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 10 (Toast Notifications)                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Toast (Conditional)                                    │ │
│  │  • Fixed bottom-6 right-6                               │ │
│  │  • Success or error message                             │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Z-INDEX: 0 (Main Content)                                  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  VillaAdminPanel Dashboard                              │ │
│  │  • Top bar (sticky or static)                           │ │
│  │  • Main scrollable content                              │ │
│  │  • All admin sections                                   │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## Event Flow Diagram

```
┌───────────────────────────────────────────────────────────┐
│                      USER EVENTS                           │
└───────────────────────────────────────────────────────────┘
           │
           ├─ Keydown Event
           │     ▼
           │  useKeyboardShortcuts
           │     ├─ Check if input field focused → Ignore
           │     ├─ Match key to shortcut map
           │     └─ Execute: scrollToSection(id)
           │
           ├─ ⌘K / Ctrl+K Keydown
           │     ▼
           │  CommandPalette
           │     ├─ Open modal (setOpen(true))
           │     ├─ Focus search input
           │     └─ Listen for ESC → Close modal
           │
           ├─ Type in Command Palette Input
           │     ▼
           │  CommandPalette
           │     ├─ Update query state
           │     ├─ Filter commands (fuzzy match)
           │     └─ Re-render filtered list
           │
           ├─ Click Command in Palette
           │     ▼
           │  CommandPalette
           │     ├─ Execute command.action()
           │     ├─ Close modal (setOpen(false))
           │     └─ Clear query (setQuery(''))
           │
           ├─ Scroll Window
           │     ▼
           │  FloatingQuickActions
           │     ├─ Check window.scrollY > 600px
           │     ├─ setVisible(true) if threshold passed
           │     └─ Fade in buttons (CSS transition)
           │
           ├─ Click Floating Action Button
           │     ▼
           │  FloatingQuickActions
           │     └─ Execute action.onClick()
           │          ├─ onNewBooking() → Navigate + alert
           │          ├─ onNewMessage() → Open message center
           │          └─ onNewTicket() → Show alert
           │
           └─ Timer (Every 10 minutes)
                 ▼
              useSessionRefresh
                 ├─ Check localStorage for token
                 ├─ POST /villa/admin/refresh
                 ├─ Update localStorage with new token
                 ├─ Emit 'admin-token-refreshed' event
                 └─ Show toast: "Session Extended"
```

---

## Data Flow Diagram

```
┌────────────────────────────────────────────────────────────┐
│                     INITIALIZATION                          │
└────────────────────────────────────────────────────────────┘
                          │
      ┌───────────────────┼───────────────────┐
      ▼                   ▼                   ▼
┌─────────┐      ┌─────────────┐      ┌──────────────┐
│ Login   │      │ Check       │      │ Start        │
│ Flow    │      │ localStorage│      │ Session      │
│         │      │ for token   │      │ Refresh Hook │
└─────────┘      └─────────────┘      └──────────────┘
      │                   │                   │
      ▼                   ▼                   ▼
┌─────────────────────────────────────────────────────┐
│         AUTHENTICATED STATE                          │
│         (isAuthenticated = true)                     │
└─────────────────────────────────────────────────────┘
                          │
      ┌───────────────────┴───────────────────┐
      ▼                                       ▼
┌──────────────────┐              ┌──────────────────┐
│ Load Admin Data  │              │ Setup UX Hooks   │
│ • Availability   │              │ • Keyboard       │
│ • Bookings       │              │ • Command ⌘K    │
│ • Analytics      │              │ • Floating       │
└──────────────────┘              └──────────────────┘
      │                                       │
      ▼                                       ▼
┌──────────────────────────────────────────────────────┐
│              ADMIN DASHBOARD READY                    │
└──────────────────────────────────────────────────────┘
                          │
      ┌───────────────────┼───────────────────┐
      ▼                   ▼                   ▼
┌─────────────┐  ┌─────────────┐  ┌──────────────┐
│ User        │  │ Background  │  │ UI           │
│ Interactions│  │ Auto-Refresh│  │ Enhancements │
│             │  │ (10 min)    │  │ (shortcuts)  │
└─────────────┘  └─────────────┘  └──────────────┘
```

---

**Visual Architecture Documentation Complete**

This diagram explains:
- ✅ System overview
- ✅ User interaction flows
- ✅ Component hierarchy
- ✅ State management
- ✅ API interactions
- ✅ Z-index layering
- ✅ Event flows
- ✅ Data flows

Use this for onboarding new developers or explaining the architecture to stakeholders.
