import { useState } from "react";
import { useImportTextPlaylist, getListPlaylistsQueryKey, getGetPlaylistQueryKey, useListPlaylists } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Music2, Loader2, ListMusic, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function Import() {
  const [playlistName, setPlaylistName] = useState("");
  const [songsText, setSongsText] = useState("");
  const [targetMode, setTargetMode] = useState<"new" | "existing">("new");
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<number | null>(null);
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const importPlaylist = useImportTextPlaylist();
  const { data: existingPlaylists } = useListPlaylists({ query: { queryKey: getListPlaylistsQueryKey() } });

  const songLines = songsText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const canSubmit = songLines.length > 0 && (
    targetMode === "existing" ? !!selectedPlaylistId : !!playlistName.trim()
  );

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      if (!songLines.length) toast.error("Please add at least one song");
      else if (targetMode === "new" && !playlistName.trim()) toast.error("Please enter a playlist name");
      else if (targetMode === "existing" && !selectedPlaylistId) toast.error("Please select a playlist");
      return;
    }

    try {
      const body =
        targetMode === "existing" && selectedPlaylistId
          ? { songs: songLines, playlistId: selectedPlaylistId }
          : { songs: songLines, name: playlistName.trim() };

      const result = await importPlaylist.mutateAsync({ data: body });

      const added = result.tracks?.length ?? 0;
      toast.success(
        targetMode === "existing"
          ? `Added ${added} song${added !== 1 ? "s" : ""} to playlist!`
          : `Playlist created with ${added} track${added !== 1 ? "s" : ""}!`
      );
      queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
      if (targetMode === "existing" && selectedPlaylistId) {
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey(selectedPlaylistId) });
      }
      setLocation(`/playlist/${result.id}`);
    } catch (err: unknown) {
      const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Failed to import";
      toast.error(msg);
    }
  };

  const handleExampleFill = () => {
    setSongsText(
      "The Weeknd - Blinding Lights\nDua Lipa - Levitating\nHarry Styles - As It Was\nOlivia Rodrigo - drivers license\nBillie Eilish - bad guy"
    );
    if (targetMode === "new" && !playlistName) setPlaylistName("My Playlist");
  };

  return (
    <div className="p-8 max-w-2xl mx-auto min-h-[80vh] flex flex-col justify-center">
      <div className="bg-card border border-card-border rounded-2xl p-10 shadow-2xl relative overflow-hidden">
        {/* Background glows */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        <div className="flex items-center gap-4 mb-2 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
            <ListMusic className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Import Songs</h1>
        </div>

        <p className="text-muted-foreground mb-6 relative z-10 text-sm leading-relaxed">
          Paste songs — one per line — using <span className="text-white font-medium">Artist - Song Title</span> format.
          We'll find each track on YouTube automatically.
        </p>

        {/* Target mode toggle */}
        <div className="flex gap-2 mb-6 relative z-10">
          <button
            type="button"
            onClick={() => setTargetMode("new")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${targetMode === "new" ? "bg-primary text-primary-foreground" : "bg-white/10 text-muted-foreground hover:text-white"}`}
          >
            Create New Playlist
          </button>
          <button
            type="button"
            onClick={() => setTargetMode("existing")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${targetMode === "existing" ? "bg-primary text-primary-foreground" : "bg-white/10 text-muted-foreground hover:text-white"}`}
          >
            Add to Existing Playlist
          </button>
        </div>

        <form onSubmit={handleImport} className="space-y-5 relative z-10">
          {/* Name or select */}
          {targetMode === "new" ? (
            <div>
              <label className="block text-sm font-medium text-white mb-2">Playlist Name</label>
              <Input
                type="text"
                placeholder="My Awesome Playlist"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                className="bg-background border-border h-11"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-white mb-2">Choose Playlist</label>
              {!existingPlaylists || existingPlaylists.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No playlists yet.{" "}
                  <button type="button" className="text-primary hover:underline" onClick={() => setTargetMode("new")}>
                    Create one first.
                  </button>
                </p>
              ) : (
                <div className="grid gap-2 max-h-40 overflow-y-auto pr-1">
                  {existingPlaylists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setSelectedPlaylistId(pl.id)}
                      className={`flex items-center gap-3 p-3 rounded-lg border text-left transition ${
                        selectedPlaylistId === pl.id
                          ? "border-primary bg-primary/10 text-white"
                          : "border-border bg-background/50 text-muted-foreground hover:text-white hover:border-white/30"
                      }`}
                    >
                      <ListMusic className="w-4 h-4 shrink-0" />
                      <span className="text-sm font-medium truncate">{pl.name}</span>
                      <span className="text-xs ml-auto shrink-0">{pl.trackCount} songs</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Songs textarea */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-white">
                Songs{songLines.length > 0 && (
                  <span className="ml-2 text-primary text-xs font-normal">{songLines.length} song{songLines.length !== 1 ? "s" : ""}</span>
                )}
              </label>
              <button
                type="button"
                onClick={handleExampleFill}
                className="text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                Fill example
              </button>
            </div>
            <Textarea
              placeholder={"The Weeknd - Blinding Lights\nDua Lipa - Levitating\nHarry Styles - As It Was\n..."}
              value={songsText}
              onChange={(e) => setSongsText(e.target.value)}
              className="bg-background border-border min-h-[180px] font-mono text-sm resize-none"
            />
            <p className="text-xs text-muted-foreground mt-2">
              One song per line. Format: <code className="text-primary">Artist - Title</code> or just <code className="text-primary">Song Title</code>
            </p>
          </div>

          {/* Preview */}
          {songLines.length > 0 && (
            <div className="bg-background/50 border border-border rounded-xl p-4 max-h-40 overflow-y-auto">
              <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-widest">Preview</p>
              <div className="space-y-1.5">
                {songLines.slice(0, 15).map((line, i) => {
                  const dashIdx = line.indexOf(" - ");
                  const artist = dashIdx !== -1 ? line.slice(0, dashIdx) : null;
                  const title = dashIdx !== -1 ? line.slice(dashIdx + 3) : line;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-5 text-right shrink-0">{i + 1}</span>
                      <Music2 className="w-3 h-3 text-primary shrink-0" />
                      <span className="text-sm text-white truncate">
                        {artist && <span className="text-muted-foreground">{artist} — </span>}
                        {title}
                      </span>
                    </div>
                  );
                })}
                {songLines.length > 15 && (
                  <p className="text-xs text-muted-foreground text-center pt-1">
                    +{songLines.length - 15} more
                  </p>
                )}
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={importPlaylist.isPending || !canSubmit}
            className="w-full h-12 text-base font-semibold"
          >
            {importPlaylist.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Finding tracks on YouTube… ({songLines.length} songs)
              </>
            ) : (
              <>
                <Plus className="mr-2 h-5 w-5" />
                {targetMode === "existing" ? "Add to Playlist" : "Create Playlist"}
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
