'use client';

import { useEffect, useRef, useState } from 'react';
import Player from '@vimeo/player';
import { FiCheck, FiVideo } from 'react-icons/fi';

import { apiPost } from '@/lib/apiClient';

export interface VimeoPlayerProps {
  url: string;
  className?: string;
  /** Optional title shown on the iframe for accessibility. */
  title?: string;
  /** When set, watch progress is reported to the API. */
  lessonId?: string;
  initialProgress?: number;
  isVideoWatched?: boolean;
  onWatchUpdate?: (percent: number, watched: boolean) => void;
}

const VIMEO_RE = /vimeo\.com\/(?:.*\/)?(\d+)/;
const WATCH_THRESHOLD = 80;

function extractVideoId(url: string): string | null {
  const match = VIMEO_RE.exec(url ?? '');
  return match?.[1] ?? null;
}

export function VimeoPlayer({
  url,
  className = '',
  title = 'Vimeo player',
  lessonId,
  initialProgress = 0,
  isVideoWatched = false,
  onWatchUpdate,
}: VimeoPlayerProps) {
  const videoId = extractVideoId(url);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastReportedRef = useRef(initialProgress);
  const lastReportAtRef = useRef(0);
  const lastPlaybackSecondsRef = useRef(0);
  const videoWatchedRef = useRef(isVideoWatched);

  const [watchPercent, setWatchPercent] = useState(initialProgress);
  const [videoWatched, setVideoWatched] = useState(isVideoWatched);

  useEffect(() => {
    setWatchPercent(initialProgress);
    setVideoWatched(isVideoWatched);
    lastReportedRef.current = initialProgress;
    videoWatchedRef.current = isVideoWatched;
  }, [lessonId, initialProgress, isVideoWatched]);

  useEffect(() => {
    if (!videoId || !containerRef.current) return;

    const player = new Player(containerRef.current, {
      url: `https://vimeo.com/${videoId}`,
      responsive: true,
      title: false,
      byline: false,
      portrait: false,
    });

    async function reportProgress(
      percent: number,
      playbackSeconds?: number,
    ) {
      if (!lessonId) return;

      const rounded = Math.min(100, Math.max(0, Math.round(percent)));
      const crossedThreshold = rounded >= WATCH_THRESHOLD;
      const now = Date.now();

      let watchTimeDeltaSeconds = 0;
      if (typeof playbackSeconds === 'number' && playbackSeconds >= 0) {
        const delta = playbackSeconds - lastPlaybackSecondsRef.current;
        if (delta > 0 && delta <= 30) {
          watchTimeDeltaSeconds = Math.round(delta);
        }
        lastPlaybackSecondsRef.current = playbackSeconds;
      }

      if (
        rounded <= lastReportedRef.current &&
        !crossedThreshold &&
        videoWatchedRef.current &&
        watchTimeDeltaSeconds === 0
      ) {
        return;
      }

      if (
        !crossedThreshold &&
        rounded - lastReportedRef.current < 5 &&
        now - lastReportAtRef.current < 4000 &&
        watchTimeDeltaSeconds === 0
      ) {
        return;
      }

      try {
        const res = await apiPost<{
          watchProgressPercent: number;
          isVideoWatched: boolean;
        }>(`/progress/lessons/${lessonId}/watch`, {
          watchProgressPercent: rounded,
          ...(watchTimeDeltaSeconds > 0
            ? { watchTimeDeltaSeconds }
            : {}),
        });

        if (res.success && res.data) {
          lastReportedRef.current = res.data.watchProgressPercent;
          lastReportAtRef.current = now;
          videoWatchedRef.current = res.data.isVideoWatched;
          setWatchPercent(res.data.watchProgressPercent);
          setVideoWatched(res.data.isVideoWatched);
          onWatchUpdate?.(
            res.data.watchProgressPercent,
            res.data.isVideoWatched,
          );
        }
      } catch {
        /* ignore transient network errors while watching */
      }
    }

    const onTimeUpdate = (data: { seconds: number; duration: number }) => {
      if (!data.duration) return;
      const percent = (data.seconds / data.duration) * 100;
      setWatchPercent((prev) => Math.max(prev, percent));
      if (percent >= WATCH_THRESHOLD) {
        videoWatchedRef.current = true;
        setVideoWatched(true);
      }
      void reportProgress(percent, data.seconds);
    };

    const onEnded = () => {
      videoWatchedRef.current = true;
      setWatchPercent(100);
      setVideoWatched(true);
      void reportProgress(100, lastPlaybackSecondsRef.current);
    };

    player.on('timeupdate', onTimeUpdate);
    player.on('ended', onEnded);

    return () => {
      player.off('timeupdate', onTimeUpdate);
      player.off('ended', onEnded);
      void player.destroy();
    };
  }, [videoId, lessonId, onWatchUpdate]);

  if (!videoId) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-lg bg-gray-100 ${className}`}
        style={{ paddingTop: '56.25%' }}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
          <FiVideo className="h-8 w-8" />
          <p className="mt-2 text-sm">Invalid Vimeo URL</p>
        </div>
      </div>
    );
  }

  const showTracking = Boolean(lessonId);
  const displayPercent = Math.min(100, Math.round(watchPercent));

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        className="relative w-full overflow-hidden rounded-lg bg-black"
        style={{ paddingTop: '56.25%' }}
      >
        <div
          ref={containerRef}
          className="absolute inset-0 h-full w-full"
          aria-label={title}
        />
      </div>

      {showTracking ? (
        <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between text-xs text-gray-600">
            <span className="flex items-center gap-1.5">
              {videoWatched ? (
                <>
                  <FiCheck className="h-3.5 w-3.5 text-indigo-600" />
                  Video watched
                </>
              ) : (
                'Watch progress'
              )}
            </span>
            <span>{displayPercent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
            <div
              className={[
                'h-full rounded-full transition-all duration-300',
                videoWatched ? 'bg-indigo-500' : 'bg-indigo-400',
              ].join(' ')}
              style={{ width: `${displayPercent}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default VimeoPlayer;
