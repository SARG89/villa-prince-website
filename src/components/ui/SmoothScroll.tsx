import { useEffect } from 'react';

export function SmoothScroll() {
  useEffect(() => {
    // Enable smooth scrolling
    const style = document.createElement('style');
    style.textContent = `
      * {
        scroll-behavior: smooth;
      }
      
      /* Custom scrollbar */
      ::-webkit-scrollbar {
        width: 10px;
      }
      
      ::-webkit-scrollbar-track {
        background: rgba(15, 23, 42, 1);
      }
      
      ::-webkit-scrollbar-thumb {
        background: linear-gradient(180deg, rgba(168, 85, 247, 0.5), rgba(59, 130, 246, 0.5));
        border-radius: 10px;
      }
      
      ::-webkit-scrollbar-thumb:hover {
        background: linear-gradient(180deg, rgba(168, 85, 247, 0.7), rgba(59, 130, 246, 0.7));
      }
      
      /* Smooth transitions for all elements */
      * {
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return null;
}
