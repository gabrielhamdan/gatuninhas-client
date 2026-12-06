import { api } from './client';
import type { Kitty, KittyDobPrecision, KittyListItem, KittyPersonality, PagedResponse } from '../types/kitty';
import type { KittyCoatOption } from './kittyCoat';
import type { KittyStatus } from '../schemas/kittyStatus';

export interface ListKittiesOptions {
  search?: string;
  adoptable?: boolean;
}

export function listKitties(page: number, size: number, sort = 'id,asc', options?: ListKittiesOptions) {
  return api
    .get<PagedResponse<KittyListItem>>('/kitty', {
      params: {
        page,
        size,
        sort,
        ...(options?.search ? { search: options.search } : {}),
        ...(options?.adoptable ? { adoptable: true } : {}),
      },
    })
    .then((res) => res.data);
}

export function getKitty(id: string) {
  return api.get<Kitty>(`/kitty/${id}`).then((res) => res.data);
}

export interface CreateKittyPayload {
  name: string;
  sex: string;
  neuteredDate: string | null;
  dob: {
    date: string | null;
    precision: string;
  };
  coat: KittyCoatOption;
  intakeNotes: string;
  temperament: string;
  profileImage?: File;
  observations: string;
}

export function createKitty(payload: CreateKittyPayload) {
  console.log(payload);
  const formData = new FormData();
  formData.append('name', payload.name);
  formData.append('sex', payload.sex);
  formData.append('neuteredDate', payload.neuteredDate ?? '');
  formData.append('dob.date', payload.dob.date ?? '');
  formData.append('dob.precision', payload.dob.precision);
  if (payload.coat.id != null) formData.append('coat.id', String(payload.coat.id));
  formData.append('coat.type', payload.coat.type);
  formData.append('intakeNotes', payload.intakeNotes);
  formData.append('temperament', payload.temperament);
  formData.append('observations', payload.observations);
  if (payload.profileImage) formData.append('profileImage', payload.profileImage);

  return api
    .post<Kitty>('/kitty', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((res) => res.data);
}

export interface UpdateKittyPayload {
  id: string;
  name: string;
  status: KittyStatus;
  sex: string;
  neuteredDate: string | null;
  dob: {
    date: string | null;
    precision: string;
  };
  coat: KittyCoatOption;
  intakeNotes: string;
  temperament: string;
  observations: string;
}

export function updateKitty(payload: UpdateKittyPayload) {
  return api.put<Kitty>('/kitty', payload).then((res) => res.data);
}

export function updateKittyStatus(id: string, status: KittyStatus) {
  return api.patch<Kitty>(`/kitty/${id}/status`, { status }).then((res) => res.data);
}

export function updateKittyProfileImage(id: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return api
    .put<Kitty>(`/kitty-images/kitty/${id}/profile`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((res) => res.data);
}

export function addKittyImages(id: string, files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  return api
    .post<Kitty>(`/kitty-images/kitty/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((res) => res.data);
}

export function deleteKittyImage(imageUrl: string) {
  const fileName = imageUrl.split('/').pop() ?? imageUrl;
  return api.delete<Kitty>(`/kitty-images/${encodeURIComponent(fileName)}`).then((res) => res.data);
}

export function deleteKitty(id: string) {
  return api.delete(`/kitty/${id}`).then((res) => res.data);
}

export function setKittyPersonality(personality: KittyPersonality) {
  return api.post(`/kitty/${personality.id}/personality`, personality).then((res) => res.data);
}

export interface PendingNeuter {
  kittyId: string;
  name: string;
  birthDate: string;
  precision: KittyDobPrecision;
  ageInMonths: number;
}

export async function listPendingNeuter(page: number, size: number) {
  const { data } = await api.get<PagedResponse<PendingNeuter>>('/kitty/pending-neuter', { params: { page, size } });
  return data;
}

export async function exportKittyData(id: string) {
  const { data } = await api.get<Blob>(`/kitty/${id}/pdf`, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ficha-${id}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}