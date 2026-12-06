import { api } from './client';
import type { PagedResponse } from '../types/kitty';

export interface KittyCoatOption {
  id: number | null;
  type: string;
}

export function searchKittyCoats(type: string) {
  return api
    .get<PagedResponse<KittyCoatOption>>('/kitty-coat', { params: { type, size: 10 } })
    .then((res) => res.data.content);
}

export interface KittyCoat {
  id: number;
  type: string;
}

export async function listKittyCoats() {
  const { data } = await api.get<PagedResponse<KittyCoat>>('/kitty-coat', {
    params: { size: 100, sort: 'type,asc' },
  });
  return data.content;
}

export async function createKittyCoat(type: string) {
  const { data } = await api.post<KittyCoat>('/kitty-coat', { type });
  return data;
}

export async function updateKittyCoat(id: number, type: string) {
  const { data } = await api.put<KittyCoat>('/kitty-coat', { id, type });
  return data;
}

export async function deleteKittyCoat(id: number) {
  const { data } = await api.delete(`/kitty-coat/${id}`);
  return data;
}