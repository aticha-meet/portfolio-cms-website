import { z } from "zod";
import { entry, schema } from "./model";
export const change = z.discriminatedUnion("action", [
  z.object({
    action: z.enum([
      "draft",
      "publish",
      "unpublish",
      "trash",
      "restore",
      "feature",
    ]),
    item: entry,
  }),
  z.object({ action: z.literal("purge"), id: z.string() }),
  z.object({ action: z.literal("order"), ids: z.array(z.string()) }),
  z.object({
    action: z.literal("settings"),
    settings: schema.omit({ entries: true, revision: true }),
    assignments: z.array(z.object({ id: z.string(), category: z.string() })),
  }),
]);
export type Change = z.input<typeof change>;
