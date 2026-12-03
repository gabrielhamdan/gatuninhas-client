import { api } from './client';
import type { Adopter, AdopterAdoption } from '../types/adopter';
import type { PagedResponse } from '../types/kitty';

export interface AdopterPayload {
  name: string;
  birthDate: string | null;
  phone: string;
  address: string;
  instagram: string | null;
  cpf: string;
  email: string;
  profession: string | null;
}

export interface UpdateAdopterPayload extends AdopterPayload {
  id: string;
}

export function listAdopters(page: number, size: number, sort = 'name,asc', search?: string) {
  return api
    .get<PagedResponse<Adopter>>('/adopter', {
      params: {
        page,
        size,
        sort,
        ...(search ? { search } : {}),
      },
    })
    .then((res) => res.data);
}

export function getAdopter(id: string) {
  return api.get<Adopter>(`/adopter/${id}`).then((res) => res.data);
}

export function createAdopter(payload: AdopterPayload) {
  return api.post<Adopter>('/adopter', payload).then((res) => res.data);
}

export function updateAdopter(payload: UpdateAdopterPayload) {
  return api.put<Adopter>('/adopter', payload).then((res) => res.data);
}

export function deleteAdopter(id: string) {
  return api.delete(`/adopter/${id}`).then((res) => res.data);
}

export function listAdopterAdoptions(adopterId: string, page: number, size: number) {
  return api
    .get<PagedResponse<AdopterAdoption>>(`/adoption/adopter/${adopterId}`, { params: { page, size } })
    .then((res) => res.data);
}
