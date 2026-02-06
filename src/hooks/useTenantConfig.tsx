import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { tenantFetchPublic } from '../utils/tenantApi';

// Tenant configuration structure
export interface TenantTheme {
  brandName: string;
  primary: string;
  accent: string;
  logoUrl?: string;
}

export interface TenantConfig {
  tenantId: string;
  name: string;
  vertical: string;
  currency: string;
  theme: TenantTheme;
}

interface TenantConfigContextValue {
  config: TenantConfig | null;
  loading: boolean;
  error: string | null;
}

const TenantConfigContext = createContext<TenantConfigContextValue>({
  config: null,
  loading: true,
  error: null,
});

export function useTenantConfig() {
  return useContext(TenantConfigContext);
}

interface TenantConfigProviderProps {
  children: ReactNode;
}

export function TenantConfigProvider({ children }: TenantConfigProviderProps) {
  const [config, setConfig] = useState<TenantConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadTenantConfig() {
      try {
        const response = await tenantFetchPublic(`/villa/public/config`);

        if (!response.ok) {
          throw new Error(`Failed to load tenant config: ${response.status}`);
        }

        const data = await response.json();
        setConfig(data);

        // Apply theme to CSS variables
        if (data?.theme) {
          const root = document.documentElement;
          
          if (data.theme.primary) {
            root.style.setProperty('--tenant-primary', data.theme.primary);
          }
          
          if (data.theme.accent) {
            root.style.setProperty('--tenant-accent', data.theme.accent);
          }
          
          // Store in sessionStorage for quick access
          sessionStorage.setItem('tenant-config', JSON.stringify(data));
        }

        setError(null);
      } catch (err: any) {
        // Silently handle config load failures - fallback to cached config
        // Only log in development for debugging
        if (process.env.NODE_ENV === 'development') {
          console.debug('Tenant config unavailable, using fallback:', err?.message);
        }
        
        setError(err?.message || 'Failed to load configuration');
        
        // Try to restore from sessionStorage
        const cached = sessionStorage.getItem('tenant-config');
        if (cached) {
          try {
            setConfig(JSON.parse(cached));
          } catch {}
        }
      } finally {
        setLoading(false);
      }
    }

    loadTenantConfig();
  }, []);

  return (
    <TenantConfigContext.Provider value={{ config, loading, error }}>
      {children}
    </TenantConfigContext.Provider>
  );
}