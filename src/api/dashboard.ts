import { api } from './client';

export interface DashboardSummary {
  activeKitties: number;
  kittiesByStatus: {
    forAdoption: number;
    underTreatment: number;
    quarantine: number;
  };
  adoptionsThisMonth: number;
  totalAdoptions: number;
}

export function getDashboardSummary() {
  return api.get<DashboardSummary>('/dashboard/summary').then((res) => res.data);
}
