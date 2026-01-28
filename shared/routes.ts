import { z } from 'zod';
import { insertSearchSchema, searches, contributionsResponseSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  contributions: {
    search: {
      method: 'GET' as const,
      path: '/api/contributions',
      input: z.object({
        username: z.string().min(1, "Username is required"),
        project: z.string().default("en.wikipedia.org"),
      }),
      responses: {
        200: contributionsResponseSchema,
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      },
    },
  },
  searches: {
    list: {
      method: 'GET' as const,
      path: '/api/recent-searches',
      responses: {
        200: z.array(z.custom<typeof searches.$inferSelect>()),
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
