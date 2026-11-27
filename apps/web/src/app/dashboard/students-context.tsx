'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { StudentGender } from '@mjma/shared';
import { apiRequest } from '../../lib/api';
import { useCenters } from './centers-context';

export type Student = {
  id: string;
  serialNumber: number;
  centerId: string;
  fullName: string;
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthDate: string;
  birthPlace: string;
  gender: StudentGender | null;
  residence: string;
  guardianPhone: string;
  notes: string | null;
  isOrphan: boolean;
  fatherIsMartyr: boolean;
  illness: string;
  fatherProfession: string | null;
  photoDataUrl: string | null;
  registrationDocumentDataUrl: string | null;
  isActive: boolean;
  className: string;
  sectionName: string;
  joinedAt: string;
};

type StudentsContextValue = {
  students: Student[];
  loading: boolean;
  error: string;
  refreshStudents: (centerId?: string) => Promise<void>;
};

const StudentsContext = createContext<StudentsContextValue | null>(null);

export function StudentsProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { selectedCenterId } = useCenters();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshStudents = useCallback(
    async (centerId = selectedCenterId) => {
      if (!centerId) {
        setStudents([]);
        return;
      }

      setLoading(true);
      try {
        const currentStudents = await apiRequest<Student[]>(
          `/centers/${encodeURIComponent(centerId)}/students`,
        );
        setStudents(currentStudents);
        setError('');
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل الطلاب.');
      } finally {
        setLoading(false);
      }
    },
    [selectedCenterId],
  );

  useEffect(() => {
    void refreshStudents();
  }, [refreshStudents]);

  return (
    <StudentsContext.Provider value={{ students, loading, error, refreshStudents }}>
      {children}
    </StudentsContext.Provider>
  );
}

export function useStudents() {
  const context = useContext(StudentsContext);
  if (!context) {
    throw new Error('useStudents must be used within a StudentsProvider');
  }
  return context;
}
