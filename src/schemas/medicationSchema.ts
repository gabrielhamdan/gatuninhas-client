import { z } from 'zod';

export const medicationSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome'),
  laboratory: z.string().trim().min(1, 'Informe o laboratório'),
  typeId: z.string().min(1, 'Selecione o tipo'),
});

export type MedicationFormData = z.infer<typeof medicationSchema>;