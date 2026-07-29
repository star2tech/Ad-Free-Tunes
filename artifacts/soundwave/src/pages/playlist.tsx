import { useRoute } from "wouter";
import { useRef, useState } from "react";
import { 
  useGetPlaylist, 
  getGetPlaylistQueryKey, 
  useDeletePlaylist, 
  getListPlaylistsQueryKey,
  useUpdatePlaylist,
  useListTracks,
  getListTracksQueryKey,
  useAddTrackToPlaylist,
} from "@workspace/api-client-react";
import { Play, Music, MoreHorizontal, Trash, Image, Link as LinkIcon, X, Plus, Search, Loader2 } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { usePlayer } from "@/context/PlayerContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function PlaylistDetail() {
  const [match, params] = useRoute("/playlist/:id");
  const id = params?.id ? parseInt(params.id) : 0;
  const [, setLocation] = useLocation();
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  const { data: playlist, isLoading } = useGetPlaylist(id, {
    query: { enabled: !!id, queryKey: getGetPlaylistQueryKey(id) }
  });

  // All library tracks for the "add song" dialog
  const { data: allTracks } = useListTracks(
    searchQ ? { q: searchQ } : {},
    { query: { enabled: addDialogOpen, queryKey: getListTracksQueryKey(searchQ ? { q: searchQ } : {}) } }
  );

  const { playTrack } = usePlayer();
  const deletePlaylist = useDeletePlaylist();
  const updatePlaylist = useUpdatePlaylist();
  const addTrack = useAddTrackToPlaylist();
  const queryClient = useQueryClient();

  if (!match) return null;

  const handlePlayAll = () => {
    if (playlist && playlist.tracks.length > 0) {
      playTrack(playlist.tracks[0], playlist.tracks);
    }
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this playlist?")) {
      deletePlaylist.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
          setLocation("/library");
        }
      });
    }
  };

  const refreshPlaylist = () => {
    queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
  };

  const updateCoverArt = (coverArt: string) => {
    updatePlaylist.mutate({ id, data: { coverArt } }, { onSuccess: refreshPlaylist });
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") updateCoverArt(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleImageUrl = () => {
    const url = prompt("Paste an image URL for this playlist");
    if (!url) return;
    updateCoverArt(url.trim());
  };

  const handleRemoveImage = () => {
    updateCoverArt("");
  };

  const handleAddTrack = (trackId: number) => {
    addTrack.mutate({ id, data: { trackId } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
        toast.success("Song added to playlist");
      },
      onError: () => {
        toast.error("Failed to add song");
      }
    });
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="flex gap-6 mb-8 items-end">
          <Skeleton className="w-52 h-52 bg-card rounded-md shadow-2xl" />
          <div className="space-y-4 flex-1">
            <Skeleton className="w-24 h-4 bg-card" />
            <Skeleton className="w-2/3 h-12 bg-card" />
            <Skeleton className="w-1/3 h-4 bg-card" />
          </div>
        </div>
      </div>
    );
  }

  if (!playlist) return <div className="p-8 text-center text-muted-foreground">Playlist not found</div>;

  return (
    <div className="pb-8">
      {/* Header */}
      <div className="bg-gradient-to-b from-card/80 to-background p-8 pt-12 flex flex-col md:flex-row gap-6 md:items-end">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          className="w-52 h-52 bg-secondary rounded-md overflow-hidden shadow-2xl flex-shrink-0 relative group text-left"
          title="Change playlist image"
        >
          {playlist.coverArt ? (
            <img src={playlist.coverArt} alt={playlist.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <Music className="w-20 h-20 opacity-50" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
            <Image className="w-8 h-8 mb-2" />
            <span className="text-sm font-medium">Choose image</span>
          </div>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">Playlist</p>
          <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tight truncate">{playlist.name}</h1>
          <p className="text-muted-foreground mb-2">{playlist.description}</p>
          <p className="text-sm font-medium text-white/80">
            Soundwave • {playlist.trackCount} songs
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="px-8 py-6 flex items-center gap-6">
        <button 
          onClick={handlePlayAll}
          className="w-14 h-14 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-xl"
        >
          <Play className="w-7 h-7 fill-current ml-1" />
        </button>

        <button
          onClick={() => { setSearchQ(""); setAddDialogOpen(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" />
          Add Songs
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="text-muted-foreground hover:text-white transition">
              <MoreHorizontal className="w-8 h-8" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-48 bg-card border-card-border">
            <DropdownMenuItem className="cursor-pointer" onClick={() => imageInputRef.current?.click()}>
              <Image className="mr-2 h-4 w-4" />
              <span>Upload Image</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer" onClick={handleImageUrl}>
              <LinkIcon className="mr-2 h-4 w-4" />
              <span>Use Image URL</span>
            </DropdownMenuItem>
            {playlist.coverArt && (
              <DropdownMenuItem className="cursor-pointer" onClick={handleRemoveImage}>
                <X className="mr-2 h-4 w-4" />
                <span>Remove Image</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer" onClick={handleDelete}>
              <Trash className="mr-2 h-4 w-4" />
              <span>Delete Playlist</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Track List */}
      <div className="px-8 max-w-7xl mx-auto">
        {playlist.tracks.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Music className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg">This playlist is empty</p>
            <button
              onClick={() => { setSearchQ(""); setAddDialogOpen(true); }}
              className="mt-4 text-primary hover:underline text-sm"
            >
              Add songs from your library
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center px-4 py-2 text-sm text-muted-foreground font-medium border-b border-border/50 mb-4">
              <div className="w-12 text-center">#</div>
              <div className="flex-1">Title</div>
              <div className="flex-1 hidden md:block">Album</div>
              <div className="w-28 text-right pr-4">Time</div>
            </div>

            {playlist.tracks.map((track, i) => (
              <TrackRow 
                key={`${track.id}-${i}`}
                track={track} 
                index={i} 
                queue={playlist.tracks} 
                playlistId={playlist.id} 
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Songs Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-white">Add Songs to Playlist</DialogTitle>
          </DialogHeader>

          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search your library…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="pl-9 bg-background border-border"
              autoFocus
            />
          </div>

          <div className="flex-1 overflow-y-auto mt-3 space-y-1 min-h-0">
            {!allTracks ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : allTracks.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                {searchQ ? "No songs match your search" : "Your library is empty. Import some songs first."}
              </div>
            ) : (
              allTracks.map((track) => (
                <div
                  key={track.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/5 transition-colors group"
                >
                  <div className="w-9 h-9 bg-secondary rounded overflow-hidden flex-shrink-0">
                    {track.albumArt && <img src={track.albumArt} alt={track.title} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">{track.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{track.artist}</div>
                  </div>
                  <button
                    onClick={() => handleAddTrack(track.id)}
                    disabled={addTrack.isPending}
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
