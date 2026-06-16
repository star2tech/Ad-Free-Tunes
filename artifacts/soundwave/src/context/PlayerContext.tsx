import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { Track } from '@workspace/api-client-react/src/generated/api.schemas';

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  volume: number;
  progress: number;
  duration: number;
}

interface PlayerContextType extends PlayerState {
  playTrack: (track: Track, newQueue?: Track[]) => void;
  pause: () => void;
  resume: () => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setVolumeLevel: (vol: number) => void;
  seekTo: (seconds: number) => void;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(50);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const playerRef = useRef<any>(null);
  const progressInterval = useRef<number | null>(null);

  useEffect(() => {
    // Load YouTube API
    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

    (window as any).onYouTubeIframeAPIReady = () => {
      // API Ready
    };

    return () => {
      if (progressInterval.current) {
        window.clearInterval(progressInterval.current);
      }
    };
  }, []);

  const startProgressTimer = useCallback(() => {
    if (progressInterval.current) window.clearInterval(progressInterval.current);
    progressInterval.current = window.setInterval(() => {
      if (playerRef.current && playerRef.current.getCurrentTime) {
        setProgress(playerRef.current.getCurrentTime());
      }
    }, 1000);
  }, []);

  const stopProgressTimer = useCallback(() => {
    if (progressInterval.current) {
      window.clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
  }, []);

  const initPlayer = useCallback((videoId: string) => {
    if (!videoId) return;

    if (playerRef.current) {
      playerRef.current.loadVideoById(videoId);
      setIsPlaying(true);
      startProgressTimer();
      return;
    }

    // Create player div if not exists
    let playerDiv = document.getElementById('youtube-player-hidden');
    if (!playerDiv) {
      playerDiv = document.createElement('div');
      playerDiv.id = 'youtube-player-hidden';
      playerDiv.style.position = 'absolute';
      playerDiv.style.top = '-9999px';
      playerDiv.style.left = '-9999px';
      document.body.appendChild(playerDiv);
    }

    playerRef.current = new (window as any).YT.Player('youtube-player-hidden', {
      height: '0',
      width: '0',
      videoId: videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1
      },
      events: {
        onReady: (event: any) => {
          event.target.setVolume(volume);
          event.target.playVideo();
          setIsPlaying(true);
          startProgressTimer();
        },
        onStateChange: (event: any) => {
          if (event.data === (window as any).YT.PlayerState.PLAYING) {
            setIsPlaying(true);
            setDuration(event.target.getDuration());
            startProgressTimer();
          } else if (event.data === (window as any).YT.PlayerState.PAUSED) {
            setIsPlaying(false);
            stopProgressTimer();
          } else if (event.data === (window as any).YT.PlayerState.ENDED) {
            setIsPlaying(false);
            stopProgressTimer();
            nextTrack();
          }
        }
      }
    });
  }, [volume, startProgressTimer, stopProgressTimer]);

  const playTrack = useCallback((track: Track, newQueue?: Track[]) => {
    setCurrentTrack(track);
    if (newQueue) {
      setQueue(newQueue);
    }
    setProgress(0);
    setDuration(track.durationMs / 1000);
    
    if (track.youtubeVideoId) {
      initPlayer(track.youtubeVideoId);
    } else {
      setIsPlaying(false);
      // Wait for the UI component to fetch the youtubeId and update the track
    }
  }, [initPlayer]);

  // Effect to handle late arriving youtubeId
  useEffect(() => {
    if (currentTrack?.youtubeVideoId && !isPlaying && playerRef.current?.getVideoData?.()?.video_id !== currentTrack.youtubeVideoId) {
      initPlayer(currentTrack.youtubeVideoId);
    }
  }, [currentTrack?.youtubeVideoId, isPlaying, initPlayer]);

  const pause = useCallback(() => {
    if (playerRef.current && playerRef.current.pauseVideo) {
      playerRef.current.pauseVideo();
    }
    setIsPlaying(false);
  }, []);

  const resume = useCallback(() => {
    if (currentTrack && !currentTrack.youtubeVideoId) return; // Cannot play yet
    if (playerRef.current && playerRef.current.playVideo) {
      playerRef.current.playVideo();
    }
    setIsPlaying(true);
  }, [currentTrack]);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else resume();
  }, [isPlaying, pause, resume]);

  const nextTrack = useCallback(() => {
    if (!currentTrack || queue.length === 0) return;
    const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
    if (currentIndex >= 0 && currentIndex < queue.length - 1) {
      playTrack(queue[currentIndex + 1]);
    } else {
      // Loop back to start or stop
      setIsPlaying(false);
      setProgress(0);
      if (playerRef.current && playerRef.current.stopVideo) {
        playerRef.current.stopVideo();
      }
    }
  }, [currentTrack, queue, playTrack]);

  const prevTrack = useCallback(() => {
    if (!currentTrack || queue.length === 0) return;
    if (progress > 3) {
      // If played for more than 3 seconds, restart current
      seekTo(0);
      return;
    }
    const currentIndex = queue.findIndex(t => t.id === currentTrack.id);
    if (currentIndex > 0) {
      playTrack(queue[currentIndex - 1]);
    }
  }, [currentTrack, queue, playTrack, progress]);

  const setVolumeLevel = useCallback((vol: number) => {
    setVolume(vol);
    if (playerRef.current && playerRef.current.setVolume) {
      playerRef.current.setVolume(vol);
    }
  }, []);

  const seekTo = useCallback((seconds: number) => {
    if (playerRef.current && playerRef.current.seekTo) {
      playerRef.current.seekTo(seconds, true);
      setProgress(seconds);
    }
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        isPlaying,
        volume,
        progress,
        duration,
        playTrack,
        pause,
        resume,
        togglePlay,
        nextTrack,
        prevTrack,
        setVolumeLevel,
        seekTo,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
