# ⌨️ Villa Prince Admin - Keyboard Shortcuts Guide

## Quick Reference Card

```
╔════════════════════════════════════════════════════════════╗
║         VILLA PRINCE ADMIN KEYBOARD SHORTCUTS             ║
╠════════════════════════════════════════════════════════════╣
║                                                            ║
║  NAVIGATION                                                ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                            ║
║  O  →  Operations Summary                                 ║
║  S  →  System Status                                      ║
║  A  →  Analytics Dashboard                                ║
║  C  →  Channel Manager                                    ║
║  B  →  Bookings Management                                ║
║  H  →  Housekeeping Dashboard                             ║
║  N  →  Notification Settings                              ║
║  L  →  Audit Logs                                         ║
║  U  →  User Management                                    ║
║                                                            ║
║  UTILITY                                                   ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                            ║
║  ⌘K (Ctrl+K)  →  Command Palette (Search)                ║
║  /            →  Open Command Palette                     ║
║  ?            →  Show This Help                           ║
║  ESC          →  Close Dialogs/Modals                     ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
```

---

## Detailed Guide

### 📍 Navigation Shortcuts

#### **O** - Operations Summary
Jump to the top-level operations dashboard showing:
- Today's check-ins/check-outs
- Current occupancy
- Pending tasks

#### **S** - System Status
View system health and integration status:
- Paynow integration status
- Email service status
- Database connection

#### **A** - Analytics Dashboard
Access revenue metrics:
- Occupancy rate
- ADR (Average Daily Rate)
- RevPAR (Revenue Per Available Room)
- Booking trends

#### **C** - Channel Manager
Manage OTA (Online Travel Agency) integrations:
- Booking.com iCal feeds
- Airbnb calendar sync
- Double-booking prevention

#### **B** - Bookings Management
The most-used section - manage all reservations:
- View all bookings
- Confirm/cancel bookings
- Manage payments
- Guest communications

#### **H** - Housekeeping Dashboard
Room status and cleaning operations:
- Room cleaning status
- Staff assignments
- Maintenance tasks

#### **N** - Notification Settings
Configure multi-channel alerts:
- Email notifications
- SMS alerts (Africa's Talking)
- WhatsApp messages

#### **L** - Audit Logs
Compliance and governance:
- All system actions logged
- User activity tracking
- Security events

#### **U** - User Management
Admin user control (RBAC):
- Manage admin users
- Assign roles and permissions
- Access control

---

### 🔧 Utility Shortcuts

#### **⌘K** / **Ctrl+K** - Command Palette
The power-user's best friend:

1. Press ⌘K (Mac) or Ctrl+K (Windows/Linux)
2. Start typing (e.g., "book", "analytics", "audit")
3. Hit Enter to navigate
4. Press ESC to close

**Pro Tips:**
- Use partial keywords: "chan" finds "Channel Manager"
- Search keywords work: "revenue" finds "Analytics"
- Recent commands appear first (future feature)

#### **/** - Alternative Command Palette Trigger
Press the forward slash key (when not in an input field) to open the command palette.

**Why this exists:** Some apps use ⌘K for other things, so `/` is a backup.

#### **?** - Show Help
Pressing Shift + / (which types `?`) shows the keyboard shortcuts modal.

**What you'll see:**
```
⌨️ Villa Prince Admin Keyboard Shortcuts:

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

Tip: These shortcuts work when not typing in input fields.
```

---

## 🎯 Workflow Examples

### Morning Check-In Workflow
```
1. Login to admin
2. Press O → Check today's check-ins
3. Press B → Review pending bookings
4. Press H → Verify room cleaning status
5. ⌘K → Type "messages" → Check guest messages
```

### Revenue Review Workflow
```
1. Press A → View analytics dashboard
2. Scroll through occupancy/ADR/RevPAR
3. Press B → Review booking pipeline
4. Press L → Check audit logs for any issues
```

### Guest Issue Workflow
```
1. ⌘K → Type "messages" → Open message center
2. Review guest query
3. Press B → Look up booking details
4. Press H → Check room status if maintenance issue
5. Respond to guest via message center
```

---

## 🧠 How to Remember

### Mnemonic Tricks

**O**perations - "**O**verview of the day"
**S**ystem - "**S**tatus check"
**A**nalytics - "**A**nalyze revenue"
**C**hannel - "**C**onnect to OTAs"
**B**ookings - "**B**ook reservations"
**H**ousekeeping - "**H**otel cleaning"
**N**otifications - "**N**otify guests"
**L**ogs - "**L**og everything"
**U**sers - "**U**ser management"

### Frequency-Based Learning
Start with the most-used shortcuts:
1. **B** (Bookings) - Use this 10x per day
2. **⌘K** (Search) - Use this 5x per day
3. **O** (Operations) - Use this 3x per day
4. **H** (Housekeeping) - Use this 2x per day

After 3 days, these will be muscle memory.

---

## 🚫 When Shortcuts Don't Work

### Common Situations

1. **You're typing in an input field**
   - Solution: Click outside the field first
   - Why: Prevents accidentally triggering shortcuts while typing

2. **A modal/dialog is open**
   - Solution: Close it with ESC first
   - Why: Modals capture keyboard events

3. **Your browser has conflicting shortcuts**
   - Example: Some browsers use Ctrl+N for "New Window"
   - Solution: Use the command palette (⌘K) instead

---

## 🎨 Customization

Want to change shortcuts? Edit `/components/admin/AdminLayout.tsx`:

```typescript
useKeyboardShortcuts(
  useMemo(
    () => ({
      'o': () => scrollToSection('operations'),  // Change 'o' to another key
      's': () => scrollToSection('system'),
      // ... etc
    }),
    []
  )
);
```

**Recommended keys to avoid:**
- `Ctrl+C`, `Ctrl+V`, `Ctrl+X` (copy/paste/cut)
- `Ctrl+Z`, `Ctrl+Y` (undo/redo)
- `Ctrl+A` (select all)
- `Ctrl+F` (browser find)
- `Tab`, `Enter`, `Space` (navigation)

---

## 📱 Mobile Support

**Note:** Keyboard shortcuts don't work on mobile devices (tablets/phones).

**Alternative:** Use the command palette via the search icon (if implemented), or scroll normally.

---

## 🏆 Power User Tips

### 1. Chain Shortcuts
Navigate quickly by pressing keys in sequence:
```
B → (view bookings)
⌘K → "messages" → (check messages)
H → (verify housekeeping)
O → (back to operations)
```

### 2. Muscle Memory Development
- **Week 1:** Refer to this guide
- **Week 2:** Use ⌘K to search when you forget
- **Week 3:** Press `?` for quick reference
- **Week 4:** Shortcuts are automatic

### 3. Teach Your Team
Print this guide or share `/KEYBOARD_SHORTCUTS_GUIDE.md` with your admin staff.

**Training script:**
1. Show them `?` help modal
2. Teach 3 shortcuts: B (bookings), ⌘K (search), O (operations)
3. Let them discover the rest naturally

---

## ✅ Accessibility

### Screen Reader Support
- Shortcuts announced via ARIA labels
- Command palette has keyboard navigation (↑↓ arrows)
- ESC always closes modals

### Keyboard-Only Navigation
- All shortcuts work without mouse
- Tab through command palette results
- Enter to confirm selections

---

## 🔮 Future Enhancements (Roadmap)

Potential additions:
- [ ] `Shift+B` → Create new booking
- [ ] `Shift+M` → New message
- [ ] `Ctrl+Shift+E` → Export data
- [ ] `Ctrl+Shift+P` → Print current view
- [ ] Recent command history in ⌘K

Want to request a shortcut? Add to feature backlog.

---

## 📞 Support

**Issues with shortcuts?**
1. Check browser console for errors
2. Verify you're not in an input field
3. Try the command palette (⌘K) as fallback
4. Refresh the page

**Still not working?**
Contact dev team with:
- Browser (Chrome/Firefox/Safari)
- Operating system (Mac/Windows/Linux)
- Which shortcut isn't working
- Console error messages (if any)

---

**Built for Villa Prince Admin Panel**
Enterprise UX, keyboard-first navigation.
