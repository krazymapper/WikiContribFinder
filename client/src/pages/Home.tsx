import { useState } from "react";
import { SearchForm } from "@/components/SearchForm";
import { StatsOverview } from "@/components/StatsOverview";
import { ContributionCard } from "@/components/ContributionCard";
import { RecentSearches } from "@/components/RecentSearches";
import { useContributions } from "@/hooks/use-contributions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, BookOpen, Globe } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

export default function Home() {
  const [searchParams, setSearchParams] = useState({ username: "", project: "" });
  const [activeTab, setActiveTab] = useState("regular");

  const { data, isLoading, error, isError } = useContributions(
    searchParams.username,
    searchParams.project,
    !!searchParams.username
  );

  const handleSearch = (username: string, project: string) => {
    setSearchParams({ username, project });
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Header / Hero Section */}
      <header className="bg-white border-b border-border/60 sticky top-0 z-10 backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white font-serif font-bold text-lg shadow-lg shadow-primary/20">W</div>
            <h1 className="text-xl font-bold font-serif text-foreground tracking-tight">WikiContrib Finder</h1>
          </div>
          <div className="text-xs text-muted-foreground hidden sm:block">
            Discover Wikipedia Contributions
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Main Content Column */}
          <div className="lg:col-span-8 space-y-8">
            <div className="text-center md:text-left mb-8">
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-3">
                Find Article Creations
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl">
                Track new articles and translations created by any Wikipedia user across multiple Wikimedia projects.
              </p>
            </div>

            <SearchForm onSearch={handleSearch} isLoading={isLoading} />

            {isError && (
              <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 animate-in fade-in slide-in-from-top-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error fetching data</AlertTitle>
                <AlertDescription>{error?.message}</AlertDescription>
              </Alert>
            )}

            {data && (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-500">
                <div className="flex items-baseline justify-between mb-6">
                  <h3 className="text-xl font-serif font-bold">
                    Results for <span className="text-primary">{data.username}</span>
                  </h3>
                  <span className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded-md">
                    {data.project}
                  </span>
                </div>

                <StatsOverview data={data} />

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="w-full grid grid-cols-2 mb-6 h-12 p-1 bg-muted/50 rounded-xl">
                    <TabsTrigger value="regular" className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200">
                      <BookOpen className="h-4 w-4 mr-2" />
                      Original Articles ({data.stats.regular})
                    </TabsTrigger>
                    <TabsTrigger value="translations" className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200">
                      <Globe className="h-4 w-4 mr-2" />
                      Translations ({data.stats.translations})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="regular" className="space-y-4 focus-visible:outline-none">
                    {data.regular.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground bg-white rounded-2xl border border-dashed border-border/60">
                        <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-20" />
                        <p>No original articles found for this criteria.</p>
                      </div>
                    ) : (
                      data.regular.map((item, i) => (
                        <div key={i} className="animate-in fade-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 50}ms` }}>
                          <ContributionCard contribution={item} project={searchParams.project} />
                        </div>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="translations" className="space-y-4 focus-visible:outline-none">
                    {data.translations.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground bg-white rounded-2xl border border-dashed border-border/60">
                        <Globe className="h-10 w-10 mx-auto mb-3 opacity-20" />
                        <p>No translation articles found for this criteria.</p>
                      </div>
                    ) : (
                      data.translations.map((item, i) => (
                        <div key={i} className="animate-in fade-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 50}ms` }}>
                          <ContributionCard contribution={item} project={searchParams.project} />
                        </div>
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>

          {/* Sidebar Column */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="sticky top-24">
              <div className="bg-muted/30 rounded-2xl p-6 border border-border/50">
                <h3 className="text-lg font-serif font-bold mb-4 flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Recent Searches
                </h3>
                <RecentSearches onSelect={handleSearch} />
              </div>
              
              <div className="mt-6 p-6 bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border border-primary/10">
                <h4 className="font-semibold text-primary mb-2">Did you know?</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  This tool scans the user's creation log to distinguish between regular page creations and Content Translation tool usage. It helps communities track translation efforts accurately.
                </p>
              </div>
            </div>
          </aside>

        </div>
      </main>
    </div>
  );
}
