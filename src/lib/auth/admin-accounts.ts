import { z } from "zod";

export const adminAccountInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(12, "Use at least 12 characters.").max(128, "Use at most 128 characters."),
  confirmation: z.string(),
}).refine(input => input.password === input.confirmation, {
  message: "Passwords do not match.", path: ["confirmation"],
});
