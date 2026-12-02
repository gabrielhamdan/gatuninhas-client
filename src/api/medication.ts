import { api } from './client';
import type { PagedResponse } from '../types/kitty';

export interface Medication {
  id: string;
  name: string;
  laboratory: string;
  type: { id: string; name: string };
}

export async function listMedications() {
  const { data } = await api.get<PagedResponse<Medication>>('/medication', { params: { size: 100, sort: 'name,asc' } });
  return data.content;
}

export interface MedicationPayload {
  name: string;
  laboratory: string;
  typeId: string;
}

export async function createMedication(payload: MedicationPayload) {
  const { data } = await api.post<Medication>('/medication', payload);
  return data;
}

export async function updateMedication(id: string, payload: MedicationPayload) {
  const { data } = await api.put<Medication>('/medication', { id, ...payload });
  return data;
}

export async function deleteMedication(id: string) {
  const { data } = await api.delete(`/medication/${id}`);
  return data;
}