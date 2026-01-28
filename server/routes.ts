import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { type Contribution } from "@shared/schema";

async function seedDatabase() {
  const existing = await storage.getRecentSearches();
  if (existing.length === 0) {
    await storage.createSearch({
      username: "Jimbo Wales",
      project: "en.wikipedia.org",
      foundCount: 0 
    });
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Seed on startup
  seedDatabase().catch(err => console.error("Failed to seed database:", err));

  app.get(api.searches.list.path, async (_req, res) => {
    const recent = await storage.getRecentSearches();
    res.json(recent);
  });

  app.get(api.contributions.search.path, async (req, res) => {
    try {
      const { username, project } = api.contributions.search.input.parse(req.query);

      // Recursive function to fetch all pages
      const fetchAllContributions = async () => {
        let allContribs: any[] = [];
        let continueToken: string | null = null;
        
        // Safety limit to prevent infinite loops on massive users (can be adjusted)
        const MAX_PAGES = 50; 
        let pageCount = 0;

        do {
          const params = new URLSearchParams({
            action: 'query',
            list: 'usercontribs',
            ucuser: username,
            ucshow: 'new', // Only new page creations
            uclimit: '500', // Max per request
            ucprop: 'ids|title|timestamp|comment|tags',
            format: 'json',
            origin: '*'
          });

          if (continueToken) {
            params.append('uccontinue', continueToken);
          }

          const apiUrl = `https://${project}/w/api.php?${params.toString()}`;
          console.log(`Fetching: ${apiUrl}`);
          
          const response = await fetch(apiUrl);
          if (!response.ok) {
            throw new Error(`Wikimedia API error: ${response.statusText}`);
          }

          const data = await response.json();
          
          if (data.error) {
             throw new Error(data.error.info || "Unknown API Error");
          }

          if (data.query && data.query.usercontribs) {
            allContribs = allContribs.concat(data.query.usercontribs);
          }

          if (data.continue && data.continue.uccontinue) {
            continueToken = data.continue.uccontinue;
          } else {
            continueToken = null;
          }

          pageCount++;
        } while (continueToken && pageCount < MAX_PAGES);

        return allContribs;
      };

      const rawContribs = await fetchAllContributions();

      // Categorize
      const regular: Contribution[] = [];
      const translations: Contribution[] = [];

      for (const item of rawContribs) {
        // Detect translation
        // Common tags: "contenttranslation", "cx"
        // Sometimes in comments
        const tags = item.tags || [];
        const comment = (item.comment || "").toLowerCase();
        
        const isTranslation = 
          tags.includes("contenttranslation") || 
          tags.includes("cx") || 
          comment.includes("contenttranslation") ||
          comment.includes("created by translating");

        const contrib: Contribution = {
          title: item.title,
          pageid: item.pageid,
          timestamp: item.timestamp,
          comment: item.comment,
          snippet: item.comment, // Using comment as snippet
          isTranslation: isTranslation,
          url: `https://${project}/wiki/${encodeURIComponent(item.title)}`
        };

        if (isTranslation) {
          translations.push(contrib);
        } else {
          regular.push(contrib);
        }
      }

      // Store search in history asynchronously
      storage.createSearch({
        username,
        project,
        foundCount: rawContribs.length
      }).catch(err => console.error("Failed to save search history:", err));

      res.json({
        username,
        project,
        stats: {
          total: rawContribs.length,
          regular: regular.length,
          translations: translations.length,
        },
        regular,
        translations,
      });

    } catch (err) {
      console.error("Search error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: err instanceof Error ? err.message : "Failed to fetch contributions" });
    }
  });

  return httpServer;
}
