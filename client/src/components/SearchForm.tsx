import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface SearchFormProps {
  onSearch: (username: string, project: string) => void;
  isLoading: boolean;
  initialUsername?: string;
  initialProject?: string;
}

const PROJECTS = [
  { value: "en.wikipedia.org", label: "English Wikipedia" },
  { value: "fr.wikipedia.org", label: "French Wikipedia" },
  { value: "de.wikipedia.org", label: "German Wikipedia" },
  { value: "es.wikipedia.org", label: "Spanish Wikipedia" },
  { value: "commons.wikimedia.org", label: "Wikimedia Commons" },
  { value: "wikidata.org", label: "Wikidata" },
];

export function SearchForm({ onSearch, isLoading, initialUsername = "", initialProject = "en.wikipedia.org" }: SearchFormProps) {
  const [username, setUsername] = useState(initialUsername);
  const [project, setProject] = useState(initialProject);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onSearch(username.trim(), project);
    }
  };

  return (
    <Card className="p-6 md:p-8 shadow-xl shadow-black/5 border-border/60 backdrop-blur-sm bg-white/90">
      <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full space-y-2">
          <label className="text-sm font-medium text-muted-foreground ml-1">Username</label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="e.g. Jimbo Wales"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="pl-10 h-12 text-lg font-medium bg-background border-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all"
            />
          </div>
        </div>
        
        <div className="w-full md:w-64 space-y-2">
          <label className="text-sm font-medium text-muted-foreground ml-1">Project</label>
          <Select value={project} onValueChange={setProject}>
            <SelectTrigger className="h-12 text-base bg-background border-2 focus:ring-primary/20 focus:border-primary">
              <SelectValue placeholder="Select project" />
            </SelectTrigger>
            <SelectContent>
              {PROJECTS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          type="submit" 
          disabled={isLoading || !username}
          className="h-12 px-8 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all w-full md:w-auto"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Searching...
            </>
          ) : (
            "Find Articles"
          )}
        </Button>
      </form>
    </Card>
  );
}
