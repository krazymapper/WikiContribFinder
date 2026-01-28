import { Clock, Search } from "lucide-react";
import { useRecentSearches } from "@/hooks/use-contributions";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";

interface RecentSearchesProps {
  onSelect: (username: string, project: string) => void;
}

export function RecentSearches({ onSelect }: RecentSearchesProps) {
  const { data: searches, isLoading } = useRecentSearches();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-muted/50 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (!searches || searches.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
        <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No recent searches yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {searches.map((search) => (
        <button
          key={search.id}
          onClick={() => onSelect(search.username, search.project)}
          className="w-full text-left bg-white p-3 rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all group"
        >
          <div className="flex justify-between items-start mb-1">
            <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {search.username}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium bg-muted px-1.5 py-0.5 rounded">
              {search.project.split('.')[0]}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{search.foundCount} articles found</span>
            {search.searchedAt && (
              <span className="text-[10px]">
                {formatDistanceToNow(new Date(search.searchedAt), { addSuffix: true })}
              </span>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}
