import { z } from "zod";

export const createGuardianSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Guardian name must be at least 2 characters")
    .max(100, "Guardian name is too long"),

  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9]{10,15}$/,
      "Please provide a valid phone number"
    ),

  relation: z
    .string()
    .trim()
    .min(2, "Relationship is required")
    .max(50, "Relationship is too long"),

  notifyBySMS: z.boolean().default(true),

  notifyByCall: z.boolean().default(true),

  isPrimary: z.boolean().default(false),
});

export type CreateGuardianInput = z.infer<
  typeof createGuardianSchema
>;

export const updateGuardianSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),

    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/)
      .optional(),

    relation: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .optional(),

    notifyBySMS: z.boolean().optional(),

    notifyByCall: z.boolean().optional(),

    isPrimary: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

export type UpdateGuardianInput = z.infer<
  typeof updateGuardianSchema
>;