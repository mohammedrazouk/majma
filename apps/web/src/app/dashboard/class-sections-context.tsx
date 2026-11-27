'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { GenderGroup } from '@mjma/shared';
import { apiRequest } from '../../lib/api';
import { useCenters } from './centers-context';

export type ClassSection = {
  id: string;
  className: string;
  classSerialNumber: number;
  sectionName: string;
  genderGroup: GenderGroup | null;
  studentCount: number;
  capacity?: number | null;
};

type ClassSectionsByCenter = Record<string, ClassSection[]>;

type ClassSectionsContextValue = {
  classSectionsByCenter: ClassSectionsByCenter;
  loading: boolean;
  error: string;
  refreshClassSections: (centerId?: string) => Promise<void>;
  addClassSection: (
    centerId: string,
    classSection: Pick<ClassSection, 'className' | 'sectionName' | 'genderGroup'>,
  ) => Promise<ClassSection>;
};

const ClassSectionsContext = createContext<ClassSectionsContextValue | null>(null);

export function ClassSectionsProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { selectedCenterId } = useCenters();
  const [classSectionsByCenter, setClassSectionsByCenter] = useState<ClassSectionsByCenter>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshClassSections = useCallback(
    async (centerId = selectedCenterId) => {
      if (!centerId) return;
      setLoading(true);
      try {
        const classSections = await apiRequest<ClassSection[]>(
          `/centers/${encodeURIComponent(centerId)}/class-sections`,
        );
        setClassSectionsByCenter((current) => ({ ...current, [centerId]: classSections }));
        setError('');
      } catch (requestError) {
        setError(
          requestError instanceof Error ? requestError.message : 'تعذر تحميل الصفوف والشعب.',
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedCenterId],
  );

  useEffect(() => {
    void refreshClassSections();
  }, [refreshClassSections]);

  const value: ClassSectionsContextValue = {
    classSectionsByCenter,
    loading,
    error,
    refreshClassSections,
    addClassSection: async (centerId, classSection) => {
      const createdSection = await apiRequest<ClassSection>(
        `/centers/${encodeURIComponent(centerId)}/class-sections`,
        {
          method: 'POST',
          body: JSON.stringify(classSection),
        },
      );
      setClassSectionsByCenter((current) => ({
        ...current,
        [centerId]: [...(current[centerId] ?? []), createdSection],
      }));
      return createdSection;
    },
  };

  return <ClassSectionsContext.Provider value={value}>{children}</ClassSectionsContext.Provider>;
}

export function useClassSections() {
  const context = useContext(ClassSectionsContext);
  if (!context) {
    throw new Error('useClassSections must be used within a ClassSectionsProvider');
  }
  return context;
}
