'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../../lib/api';
import { useCenters } from './centers-context';

export type Employee = {
  id: string;
  serialNumber: number | null;
  centerId: string;
  departmentId: string | null;
  employeeProfileId: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  department: { id: string; name: string } | null;
};

type EmployeesContextValue = {
  employees: Employee[];
  loading: boolean;
  error: string;
  addEmployee: (centerId: string, employeeProfileId: string) => Promise<Employee>;
};

const EmployeesContext = createContext<EmployeesContextValue | null>(null);

export function EmployeesProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { selectedCenterId } = useCenters();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!selectedCenterId) {
      setEmployees([]);
      setLoading(false);
      setError('');
      return () => {
        active = false;
      };
    }

    setLoading(true);
    void apiRequest<Employee[]>(`/centers/${encodeURIComponent(selectedCenterId)}/employees`)
      .then((currentEmployees) => {
        if (active) {
          setEmployees(currentEmployees);
          setError('');
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setEmployees([]);
          setError(
            requestError instanceof Error ? requestError.message : 'تعذر تحميل موظفي المركز.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCenterId]);

  const addEmployee = useCallback(
    async (centerId: string, employeeProfileId: string) => {
      const employee = await apiRequest<Employee>(
        `/centers/${encodeURIComponent(centerId)}/employees`,
        {
          method: 'POST',
          body: JSON.stringify({ employeeProfileId }),
        },
      );
      if (centerId === selectedCenterId) {
        setEmployees((currentEmployees) => [employee, ...currentEmployees]);
        setError('');
      }
      return employee;
    },
    [selectedCenterId],
  );

  return (
    <EmployeesContext.Provider value={{ employees, loading, error, addEmployee }}>
      {children}
    </EmployeesContext.Provider>
  );
}

export function useEmployees() {
  const context = useContext(EmployeesContext);
  if (!context) {
    throw new Error('useEmployees must be used within an EmployeesProvider');
  }
  return context;
}
