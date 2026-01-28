import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// We'll track recent searches to make the app feel alive
export const searches = pgTable("searches", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  project: text("project").notNull(), // e.g., "en.wikipedia.org"
  foundCount: integer("found_count").default(0),
  searchedAt: timestamp("searched_at").defaultNow(),
});

export const insertSearchSchema = createInsertSchema(searches).omit({ id: true, searchedAt: true });

// === API TYPES ===

export const contributionSchema = z.object({
  title: z.string(),
  pageid: z.number(),
  timestamp: z.string(),
  comment: z.string().optional(),
  snippet: z.string().optional(),
  isTranslation: z.boolean(),
  url: z.string(),
});

export type Contribution = z.infer<typeof contributionSchema>;

export const contributionsResponseSchema = z.object({
  username: z.string(),
  project: z.string(),
  stats: z.object({
    total: z.number(),
    regular: z.number(),
    translations: z.number(),
  }),
  regular: z.array(contributionSchema),
  translations: z.array(contributionSchema),
});

export type ContributionsResponse = z.infer<typeof contributionsResponseSchema>;
