import { z } from "zod";
import { clientKinds } from "./events";

export const eventSchema = z.object({
  kind: z.enum(clientKinds),
  subject: z.string().max(100).optional(),
  device: z.enum(["mobile", "tablet", "desktop"]).optional(),
  referrerHost: z.string().max(253).optional(),
}).strict();