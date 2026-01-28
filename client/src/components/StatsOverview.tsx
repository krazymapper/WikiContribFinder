import { BookOpen, Languages, Trophy } from "lucide-react";
import type { ContributionsResponse } from "@shared/schema";

interface StatsOverviewProps {
  data: ContributionsResponse;
}

export function StatsOverview({ data }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-border/50 flex items-center gap-4">
        <div className="p-3 bg-primary/10 rounded-xl text-primary">
          <Trophy className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Total Created</p>
          <p className="text-2xl font-bold font-serif">{data.stats.total}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-border/50 flex items-center gap-4">
        <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
          <BookOpen className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Original Articles</p>
          <p className="text-2xl font-bold font-serif text-emerald-700">{data.stats.regular}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-border/50 flex items-center gap-4">
        <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
          <Languages className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Translations</p>
          <p className="text-2xl font-bold font-serif text-blue-700">{data.stats.translations}</p>
        </div>
      </div>
    </div>
  );
}
