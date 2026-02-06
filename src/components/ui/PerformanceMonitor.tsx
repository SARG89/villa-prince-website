import { useEffect } from 'react';

export function PerformanceMonitor() {
  useEffect(() => {
    // Only run in development
    if (process.env.NODE_ENV === 'development') {
      // Monitor performance metrics
      if ('PerformanceObserver' in window) {
        // Monitor Long Tasks
        try {
          const perfObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.duration > 50) {
                console.warn('⚠️ Long task detected:', {
                  duration: `${entry.duration.toFixed(2)}ms`,
                  startTime: `${entry.startTime.toFixed(2)}ms`,
                });
              }
            }
          });
          perfObserver.observe({ entryTypes: ['measure', 'navigation'] });
        } catch (e) {
          // Long Tasks API not supported
        }

        // Monitor Layout Shifts
        try {
          const clsObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if ((entry as any).hadRecentInput) continue;
              const cls = (entry as any).value;
              if (cls > 0.1) {
                console.warn('⚠️ Layout shift detected:', {
                  value: cls.toFixed(4),
                  element: (entry as any).sources?.[0]?.node,
                });
              }
            }
          });
          clsObserver.observe({ entryTypes: ['layout-shift'] });
        } catch (e) {
          // Layout Shift API not supported
        }
      }

      // Log initial page metrics
      window.addEventListener('load', () => {
        setTimeout(() => {
          const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
          console.log('📊 Performance Metrics:', {
            'DOM Content Loaded': `${perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart}ms`,
            'Load Complete': `${perfData.loadEventEnd - perfData.loadEventStart}ms`,
            'DOM Interactive': `${perfData.domInteractive - perfData.fetchStart}ms`,
          });
        }, 0);
      });
    }

    // Detect slow animations
    let lastTime = performance.now();
    let frames = 0;
    let fps = 60;

    const checkFPS = () => {
      const now = performance.now();
      frames++;
      
      if (now >= lastTime + 1000) {
        fps = Math.round((frames * 1000) / (now - lastTime));
        frames = 0;
        lastTime = now;
        
        if (fps < 30 && process.env.NODE_ENV === 'development') {
          console.warn('⚠️ Low FPS detected:', fps);
        }
      }
      
      requestAnimationFrame(checkFPS);
    };

    const rafId = requestAnimationFrame(checkFPS);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}
