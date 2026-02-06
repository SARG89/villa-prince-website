import { useState, useEffect } from 'react';

export function LoadingOverlay() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  if (!isLoading) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] flex items-center justify-center transition-opacity duration-600"
      style={{ opacity: isLoading ? 1 : 0 }}
    >
      <div className="text-center">
        <div>
          <div className="text-5xl md:text-6xl font-serif tracking-wide mb-4 text-white font-light">
            Villa <span className="text-[#C9A45C] font-normal">Prince</span>
          </div>
          <div className="text-sm text-white/80 uppercase tracking-widest">
            Harare, Zimbabwe
          </div>
        </div>

        {/* Loading dots */}
        <div className="flex gap-2 justify-center mt-8">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="w-2 h-2 bg-[#C9A45C] rounded-full animate-pulse"
              style={{ animationDelay: `${index * 200}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}