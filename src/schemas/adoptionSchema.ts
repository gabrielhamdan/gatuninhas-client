import { z } from 'zod';
import { localTodayIso } from '../lib/dates';

export const adoptionSchema = z.object({
  kittyId: z.string().min(1, 'Selecione o gatinho'),
  adopterId: z.string().min(1, 'Selecione o adotante'),
  adoptionDate: z
    .string()
    .min(1, 'Informe a data da adoção')
    .refine((v) => v <= localTodayIso(), 'A data da adoção não pode ser futura'),
});

export type AdoptionFormInput = z.input<typeof adoptionSchema>;
export type AdoptionFormData = z.output<typeof adoptionSchema>;

export function createReturnAdoptionSchema(adoptionDate?: string) {
  return z.object({
    returnDate: z
      .string()
      .min(1, 'Informe a data da devolução')
      .refine((v) => v <= localTodayIso(), 'A data da devolução não pode ser futura')
      .refine((v) => !adoptionDate || v >= adoptionDate, 'Não pode ser anterior à data da adoção'),
    returnReason: z
      .string()
      .trim()
      .max(500, 'Máximo de 500 caracteres')
      .transform((v) => v || null),
  });
}

export type ReturnAdoptionFormInput = z.input<ReturnType<typeof createReturnAdoptionSchema>>;
export type ReturnAdoptionFormData = z.output<ReturnType<typeof createReturnAdoptionSchema>>;
