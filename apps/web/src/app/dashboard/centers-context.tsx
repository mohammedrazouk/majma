'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../../lib/api';

export type Center = {
  id: string;
  serialNumber: number;
  name: string;
  slug: string;
};

type CentersContextValue = {
  centers: Center[];
  loading: boolean;
  error: string;
  selectedCenterId: string;
  setSelectedCenterId: (id: string) => void;
  addCenter: (center: Pick<Center, 'name' | 'slug'>) => Promise<Center>;
  renameCenter: (id: string, name: string) => Promise<Center>;
  removeCenter: (id: string) => Promise<void>;
};

const CentersContext = createContext<CentersContextValue | null>(null);

export function CentersProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [centers, setCenters] = useState<Center[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCenterId, setSelectedCenterId] = useState('');

  const refreshCenters = useCallback(async () => {
    try {
      const currentCenters = await apiRequest<Center[]>('/centers');
      setCenters(currentCenters);
      setSelectedCenterId((currentId) =>
        currentCenters.some((center) => center.id === currentId)
          ? currentId
          : (currentCenters[0]?.id ?? ''),
      );
      setError('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل المراكز.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCenters();
  }, [refreshCenters]);

  const value: CentersContextValue = {
    centers,
    loading,
    error,
    selectedCenterId,
    setSelectedCenterId,
    addCenter: async (center) => {
      const createdCenter = await apiRequest<Center>('/centers', {
        method: 'POST',
        body: JSON.stringify(center),
      });
      setCenters((currentCenters) => [...currentCenters, createdCenter]);
      setSelectedCenterId(createdCenter.id);
      return createdCenter;
    },
    renameCenter: async (id, name) => {
      const updatedCenter = await apiRequest<Center>(`/centers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      });
      setCenters((currentCenters) =>
        currentCenters.map((center) => (center.id === id ? updatedCenter : center)),
      );
      return updatedCenter;
    },
    removeCenter: async (id) => {
      await apiRequest<{ id: string }>(`/centers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setCenters((currentCenters) => currentCenters.filter((center) => center.id !== id));
      setSelectedCenterId((currentId) => {
        if (currentId !== id) return currentId;
        const remainingCenters = centers.filter((center) => center.id !== id);
        return remainingCenters[0]?.id ?? '';
      });
    },
  };

  return <CentersContext.Provider value={value}>{children}</CentersContext.Provider>;
}

export function useCenters() {
  const context = useContext(CentersContext);
  if (!context) {
    throw new Error('useCenters must be used within a CentersProvider');
  }
  return context;
}

export function CenterSelector() {
  const { centers, loading, selectedCenterId, setSelectedCenterId } = useCenters();

  return (
    <label className="flex items-center gap-3 text-sm text-slate-600">
      <span className="shrink-0 font-medium">المركز النشط</span>
      <select
        aria-label="اختيار المركز النشط"
        value={selectedCenterId}
        onChange={(event) => setSelectedCenterId(event.target.value)}
        disabled={loading || centers.length === 0}
        className="min-h-10 min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
      >
        {centers.length === 0 ? (
          <option value="">{loading ? 'جارٍ تحميل المراكز...' : 'لا توجد مراكز'}</option>
        ) : (
          centers.map((center) => (
            <option key={center.id} value={center.id}>
              {center.name}
            </option>
          ))
        )}
      </select>
    </label>
  );
}
