import { api } from './client';
import type { Adoption } from '../types/adoption';
import type { PagedResponse } from '../types/kitty';

export interface CreateAdoptionPayload {
  kittyId: string;
  adopterId: string;
  adoptionDate: string;
}

export interface ReturnAdoptionPayload {
  returnDate: string;
  returnReason: string | null;
}

export function listAdoptions(page: number, size: number) {
  return api
    .get<PagedResponse<Adoption>>('/adoption', { params: { page, size } })
    .then((res) => res.data);
}

export function listKittyAdoptions(kittyId: string, page: number, size: number) {
  return api
    .get<PagedResponse<Adoption>>(`/adoption/kitty/${kittyId}`, { params: { page, size } })
    .then((res) => res.data);
}

export function createAdoption(payload: CreateAdoptionPayload) {
  return api.post<Adoption>('/adoption', payload).then((res) => res.data);
}

export function returnAdoption(id: string, payload: ReturnAdoptionPayload) {
  return api.post<Adoption>(`/adoption/${id}/return`, payload).then((res) => res.data);
}
