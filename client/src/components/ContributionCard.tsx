import { ExternalLink, Calendar, MessageSquare, Globe } from "lucide-react";
import { format } from "date-fns";
import type { Contribution } from "@shared/schema";
import { Badge } from "@/components/ui/badge";

interface ContributionCardProps {
  contribution: Contribution;
  project: string;
}

export function ContributionCard({ contribution, project }: ContributionCardProps) {
  // Construct URL if not provided by API
  const articleUrl = contribution.url || `https://${project}/wiki/${encodeURIComponent(contribution.title)}`;

  return (
    <div className="group relative bg-card hover:bg-accent/50 border border-border/40 rounded-xl p-5 transition-all duration-300 hover:shadow-md hover:border-border">
      <div className="flex justify-between items-start gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-serif font-bold text-foreground group-hover:text-primary transition-colors">
              <a 
                href={articleUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2"
              >
                {contribution.title}
                <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground" />
              </a>
            </h3>
            
            {contribution.isTranslation && (
              <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 gap-1">
                <Globe className="h-3 w-3" />
                Translation
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {format(new Date(contribution.timestamp), "MMM d, yyyy 'at' h:mm a")}
            </span>
            {contribution.pageid > 0 && (
              <span className="text-muted-foreground/60">ID: {contribution.pageid}</span>
            )}
          </div>

          {contribution.snippet && (
            <p className="text-sm text-foreground/80 mt-2 italic border-l-2 border-primary/20 pl-3 py-1">
              "{contribution.snippet}"
            </p>
          )}
          
          {contribution.comment && (
            <div className="flex items-start gap-2 mt-3 text-sm text-muted-foreground bg-muted/30 p-2 rounded-lg">
              <MessageSquare className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{contribution.comment}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
