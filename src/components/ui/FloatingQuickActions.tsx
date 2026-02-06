import { useState, useEffect } from 'react';
import { Plus, MessageCircle, Ticket } from 'lucide-react';

interface QuickAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color?: string;
}

interface FloatingQuickActionsProps {
  actions: QuickAction[];
  showAfterScroll?: number; // pixels scrolled before showing
}

export function FloatingQuickActions({ 
  actions, 
  showAfterScroll = 600 
}: FloatingQuickActionsProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > showAfterScroll);
    };
    
    window.addEventListener('scroll', onScroll);
    // Check on mount
    onScroll();
    
    return () => window.removeEventListener('scroll', onScroll);
  }, [showAfterScroll]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-24 right-8 flex flex-col gap-3 z-40">
      {actions.map((action, index) => (
        <button
          key={index}
          onClick={action.onClick}
          className={`
            ${action.color || 'bg-[#0E2F2B]'}
            text-white px-4 py-3 rounded-full shadow-lg
            hover:scale-105 hover:shadow-xl
            transition-all duration-200
            flex items-center gap-2
            group
          `}
          title={action.label}
        >
          <span className="flex-shrink-0">{action.icon}</span>
          <span className="text-sm font-medium hidden group-hover:inline-block whitespace-nowrap">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  );
}

// ✅ Pre-built admin quick actions
export function AdminQuickActions({ 
  onNewBooking, 
  onNewMessage, 
  onNewTicket 
}: {
  onNewBooking?: () => void;
  onNewMessage?: () => void;
  onNewTicket?: () => void;
}) {
  const actions: QuickAction[] = [];

  if (onNewBooking) {
    actions.push({
      icon: <Plus className="w-5 h-5" />,
      label: 'New Booking',
      onClick: onNewBooking,
      color: 'bg-[#0E2F2B]',
    });
  }

  if (onNewMessage) {
    actions.push({
      icon: <MessageCircle className="w-5 h-5" />,
      label: 'New Message',
      onClick: onNewMessage,
      color: 'bg-[#25D366]',
    });
  }

  if (onNewTicket) {
    actions.push({
      icon: <Ticket className="w-5 h-5" />,
      label: 'New Ticket',
      onClick: onNewTicket,
      color: 'bg-[#C9A45C]',
    });
  }

  return <FloatingQuickActions actions={actions} />;
}
