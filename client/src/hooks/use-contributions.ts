import { useQuery } from "@tanstack/react-query";
import { api, type ContributionsResponse } from "@shared/routes";
import { searches } from "@shared/schema";
import { z } from "zod";

export function useContributions(username: string, project: string, enabled: boolean) {
  return useQuery({
    queryKey: [api.contributions.search.path, username, project],
    queryFn: async () => {
      const url = `${api.contributions.search.path}?username=${encodeURIComponent(username)}&project=${encodeURIComponent(project)}`;
      const res = await fetch(url, { credentials: "include" });
      
      if (!res.ok) {
        if (res.status === 404) throw new Error("User not found or no contributions.");
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to fetch contributions");
      }
      
      return api.contributions.search.responses[200].parse(await res.json());
    },
    enabled: enabled && !!username,
    retry: false,
  });
}

export function useRecentSearches() {
  return useQuery({
    queryKey: [api.searches.list.path],
    queryFn: async () => {
      const res = await fetch(api.searches.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch recent searches");
      return api.searches.list.responses[200].parse(await res.json());
    },
    // Refresh often to show new searches from other tabs/users
    refetchInterval: 10000, 
  });
}
