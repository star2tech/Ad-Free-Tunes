import { useState } from "react";
import { useImportSpotifyPlaylist, getListPlaylistsQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { SiSpotify } from "react-icons/si";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Import() {
  const [url, setUrl] = useState("");
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const importPlaylist = useImportSpotifyPlaylist();

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.includes("spotify.com/playlist/")) {
      toast.error("Please enter a valid Spotify playlist URL");
      return;
    }

    try {
      const result = await importPlaylist.mutateAsync({
        data: { url }
      });
      
      toast.success("Playlist imported successfully!");
      queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
      setLocation(`/playlist/${result.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to import playlist");
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto h-full flex flex-col justify-center min-h-[80vh]">
      <div className="bg-card border border-card-border rounded-2xl p-10 shadow-2xl relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#1DB954]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        
        <div className="flex items-center gap-4 mb-6 relative z-10">
          <SiSpotify className="w-12 h-12 text-[#1DB954]" />
          <h1 className="text-3xl font-bold text-white tracking-tight">Import from Spotify</h1>
        </div>
        
        <p className="text-muted-foreground mb-8 relative z-10">
          Paste a link to any public Spotify playlist to import it into Soundwave. We'll automatically find the matching tracks on YouTube.
        </p>

        <form onSubmit={handleImport} className="space-y-6 relative z-10">
          <div>
            <label className="block text-sm font-medium text-white mb-2">
              Spotify Playlist URL
            </label>
            <Input
              type="url"
              placeholder="https://open.spotify.com/playlist/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="bg-background border-border h-12 text-base"
              required
            />
          </div>

          <Button 
            type="submit" 
            disabled={importPlaylist.isPending || !url}
            className="w-full h-12 text-base font-semibold bg-[#1DB954] hover:bg-[#1ed760] text-black border-none"
          >
            {importPlaylist.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Importing... This may take a while
              </>
            ) : (
              "Import Playlist"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
