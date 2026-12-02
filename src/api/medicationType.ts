import { api } from './client';
import type { PagedResponse } from '../types/kitty';

export interface MedicationType {
  id: string;
  name: string;
}

export async function listMedicationTypes() {
  const { data } = await api.get<PagedResponse<MedicationType>>('/medication-type', {
    params: { size: 100, sort: 'name,asc' },
  });
  return data.content;
}

export async function createMedicationType(name: string) {
  const { data } = await api.post<MedicationType>('/medication-type', { name });
  return data;
}

export async function updateMedicationType(id: string, name: string) {
  const { data } = await api.put<MedicationType>('/medication-type', { id, name });
  return data;
}

export async function deleteMedicationType(id: string) {
  const { data } = await api.delete(`/medication-type/${id}`);
  return data;
}