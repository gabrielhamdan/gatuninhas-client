import { api } from './client';
import type { PagedResponse } from '../types/kitty';

export interface TestType {
  id: string;
  name: string;
}

export async function listTestTypes() {
  const { data } = await api.get<PagedResponse<TestType>>('/test-type', { params: { size: 100, sort: 'name,asc' } });
  return data.content;
}

export async function createTestType(name: string) {
  const { data } = await api.post<TestType>('/test-type', { name });
  return data;
}

export async function updateTestType(id: string, name: string) {
  const { data } = await api.put<TestType>('/test-type', { id, name });
  return data;
}

export async function deleteTestType(id: string) {
  const { data } = await api.delete(`/test-type/${id}`);
  return data;
}