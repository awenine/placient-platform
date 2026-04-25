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

export const PrescriptionStatusSchema = z.enum(["Pending", "Dispensed"]);
export type PrescriptionStatus = z.infer<typeof PrescriptionStatusSchema>;

// Schema for a single prescription within the Medical Report form
export const PrescriptionFormSchema = z.object({
  medicine: z.string().min(1, "Medicine name is required"),
  dosage: z.string().min(1, "Dosage is required"),
});
export type PrescriptionFormData = z.infer<typeof PrescriptionFormSchema>;

// Schema for the Add Medical Report form
export const MedicalReportFormSchema = z.object({
  patientId: z.string().min(1, "Patient selection is required").refine(val => !isNaN(parseInt(val)), "Invalid Patient ID"),
  notes: z.string().min(10, "Notes must be at least 10 characters"),
  consultationTime: z.string().min(1, "Consultation time is required"), // Further date-time validation can be added
  prescriptions: z.array(PrescriptionFormSchema).optional(),
});
export type MedicalReportFormData = z.infer<typeof MedicalReportFormSchema>;
