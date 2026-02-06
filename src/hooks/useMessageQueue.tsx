/**
 * 📱 OFFLINE MESSAGE QUEUE
 * 
 * Mobile-first resilience:
 * - Queue messages when offline
 * - Auto-send on reconnect
 * - Persistent storage (localStorage)
 * - Retry logic with exponential backoff
 * - "Sending..." state
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner@2.0.3';

interface QueuedMessage {
  id: string;
  guestId: string;
  content: string;
  channel: 'email' | 'sms' | 'whatsapp';
  timestamp: number;
  retries: number;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  error?: string;
}

interface MessageQueueContext {
  queueMessage: (message: Omit<QueuedMessage, 'id' | 'timestamp' | 'retries' | 'status'>) => void;
  queue: QueuedMessage[];
  isOnline: boolean;
  pendingCount: number;
  processQueue: () => Promise<void>;
}

const MessageQueueContext = createContext<MessageQueueContext | null>(null);

const STORAGE_KEY = 'villa_message_queue';
const MAX_RETRIES = 3;

export function MessageQueueProvider({ children, apiUrl, authToken }: { 
  children: React.ReactNode; 
  apiUrl?: string;
  authToken?: string;
}) {
  const [queue, setQueue] = useState<QueuedMessage[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isProcessing, setIsProcessing] = useState(false);

  // Load queue from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setQueue(parsed);
      } catch (e) {
        console.error('[MESSAGE_QUEUE] Failed to parse stored queue:', e);
      }
    }
  }, []);

  // Save queue to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  }, [queue]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      console.log('[MESSAGE_QUEUE] Connection restored');
      setIsOnline(true);
      toast.success('Connection restored. Sending queued messages...');
    };

    const handleOffline = () => {
      console.log('[MESSAGE_QUEUE] Connection lost');
      setIsOnline(false);
      toast.warning('You are offline. Messages will be queued.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-process queue when coming online
  useEffect(() => {
    if (isOnline && queue.some(m => m.status === 'pending' || m.status === 'failed') && !isProcessing) {
      processQueue();
    }
  }, [isOnline, queue]);

  const queueMessage = useCallback((message: Omit<QueuedMessage, 'id' | 'timestamp' | 'retries' | 'status'>) => {
    const newMessage: QueuedMessage = {
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retries: 0,
      status: isOnline ? 'pending' : 'pending',
    };

    setQueue(prev => [...prev, newMessage]);

    if (isOnline) {
      // Try to send immediately
      processQueue();
    } else {
      toast.info('Message queued. Will send when online.', {
        duration: 3000,
      });
    }
  }, [isOnline]);

  const sendMessage = async (message: QueuedMessage): Promise<boolean> => {
    if (!apiUrl || !authToken) {
      console.error('[MESSAGE_QUEUE] Missing API URL or auth token');
      return false;
    }

    try {
      const response = await fetch(`${apiUrl}/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          guestId: message.guestId,
          content: message.content,
          channel: message.channel,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to send message');
      }

      return true;
    } catch (error: any) {
      console.error('[MESSAGE_QUEUE] Failed to send message:', error);
      return false;
    }
  };

  const processQueue = useCallback(async () => {
    if (isProcessing || !isOnline) return;

    setIsProcessing(true);

    const pendingMessages = queue.filter(m => 
      (m.status === 'pending' || m.status === 'failed') && m.retries < MAX_RETRIES
    );

    if (pendingMessages.length === 0) {
      setIsProcessing(false);
      return;
    }

    console.log(`[MESSAGE_QUEUE] Processing ${pendingMessages.length} messages`);

    for (const message of pendingMessages) {
      // Update status to sending
      setQueue(prev => prev.map(m => 
        m.id === message.id ? { ...m, status: 'sending' as const } : m
      ));

      const success = await sendMessage(message);

      if (success) {
        // Mark as sent
        setQueue(prev => prev.map(m => 
          m.id === message.id ? { ...m, status: 'sent' as const } : m
        ));
        toast.success(`Message sent to guest via ${message.channel}`);
      } else {
        // Increment retries
        const newRetries = message.retries + 1;
        if (newRetries >= MAX_RETRIES) {
          setQueue(prev => prev.map(m => 
            m.id === message.id 
              ? { ...m, status: 'failed' as const, retries: newRetries, error: 'Max retries exceeded' }
              : m
          ));
          toast.error(`Failed to send message after ${MAX_RETRIES} attempts`);
        } else {
          setQueue(prev => prev.map(m => 
            m.id === message.id 
              ? { ...m, status: 'pending' as const, retries: newRetries }
              : m
          ));
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, newRetries)));
        }
      }
    }

    setIsProcessing(false);

    // Remove sent messages after 5 minutes
    setTimeout(() => {
      setQueue(prev => prev.filter(m => m.status !== 'sent' || Date.now() - m.timestamp < 300000));
    }, 300000);
  }, [isProcessing, isOnline, queue, apiUrl, authToken]);

  const pendingCount = queue.filter(m => m.status === 'pending' || m.status === 'sending').length;

  return (
    <MessageQueueContext.Provider value={{ queueMessage, queue, isOnline, pendingCount, processQueue }}>
      {children}
    </MessageQueueContext.Provider>
  );
}

export function useMessageQueue() {
  const context = useContext(MessageQueueContext);
  if (!context) {
    throw new Error('useMessageQueue must be used within MessageQueueProvider');
  }
  return context;
}

/**
 * Message Queue Status Badge (for admin UI)
 */
export function MessageQueueStatus() {
  const { queue, isOnline, pendingCount, processQueue } = useMessageQueue();

  if (pendingCount === 0 && queue.filter(m => m.status === 'failed').length === 0) {
    return null;
  }

  const failedCount = queue.filter(m => m.status === 'failed').length;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl border-2 border-gray-200 p-4 max-w-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
          <div>
            <div className="font-semibold text-gray-900">
              {isOnline ? 'Online' : 'Offline'}
            </div>
            <div className="text-sm text-gray-600">
              {pendingCount > 0 && `${pendingCount} message${pendingCount !== 1 ? 's' : ''} queued`}
              {failedCount > 0 && ` • ${failedCount} failed`}
            </div>
          </div>
        </div>

        {pendingCount > 0 && (
          <button
            onClick={processQueue}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
          >
            Retry Now
          </button>
        )}

        {failedCount > 0 && (
          <div className="mt-2 text-xs text-red-600">
            {failedCount} message{failedCount !== 1 ? 's' : ''} failed after max retries
          </div>
        )}
      </div>
    </div>
  );
}
