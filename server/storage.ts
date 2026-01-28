import { db } from "./db";
import { searches, type InsertSearch } from "@shared/schema";
import { desc } from "drizzle-orm";

export interface IStorage {
  createSearch(search: InsertSearch): Promise<void>;
  getRecentSearches(): Promise<typeof searches.$inferSelect[]>;
}

export class DatabaseStorage implements IStorage {
  async createSearch(search: InsertSearch): Promise<void> {
    await db.insert(searches).values(search);
  }

  async getRecentSearches(): Promise<typeof searches.$inferSelect[]> {
    return await db.select().from(searches).orderBy(desc(searches.searchedAt)).limit(10);
  }
}

export const storage = new DatabaseStorage();
