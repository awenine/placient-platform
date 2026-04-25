import { z } from 'zod';

// Schema for the Add Patient form, derived from `components['schemas']['PatientCreate']`
export const PatientCreateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format"),
  gender: z.enum(["Male", "Female", "Other"]),
  address: z.string().min(5, "Address must be at least 5 characters"),
});
export type PatientCreateData = z.infer<typeof PatientCreateSchema>;

// Schema for the Login form
export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});
export type LoginData = z.infer<typeof LoginSchema>;
