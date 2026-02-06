import { useEffect, useState } from 'react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

export function VillaDataInitializer() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const initReviews = async () => {
      // Check if already initialized
      const alreadyInit = localStorage.getItem('villa-reviews-initialized');
      if (alreadyInit === 'true') {
        setInitialized(true);
        return;
      }

      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/init-reviews`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (response.ok) {
          localStorage.setItem('villa-reviews-initialized', 'true');
          setInitialized(true);
          console.log('Villa Prince reviews initialized successfully');
        }
      } catch (err) {
        console.error('Error initializing reviews:', err);
      }
    };

    initReviews();
  }, []);

  return null; // This component doesn't render anything
}
