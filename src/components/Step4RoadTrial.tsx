import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mic,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Tag,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  AcousticEvent,
  AcousticEventLabel,
  DrivingPromptId,
  Step1IntakeState,
  Step4RoadTrialState,
} from '../types/pdi';
import {
  ACOUSTIC_TAG_BUTTONS,
  formatRoadTimestamp,
  getAcousticTagMeta,
  ROAD_TRIAL_PROMPTS,
} from '../data/roadTrialConfig';

interface Step4RoadTrialProps {
  intakeState: Step1IntakeState;
  roadTrialState: Step4RoadTrialState;
  onBackToStep3: () => void;
  onProceedToStep5: () => void;
  onTogglePrompt: (promptId: DrivingPromptId) => void;
  onUpdateAudioTake: (payload: {
    durationSeconds: number;
    waveformBars: number[];
    audioFilePath: string | null;
  }) => void;
  onAddAcousticEvent: (event: Omit<AcousticEvent, 'id'>) => AcousticEvent;
  onUpdateAcousticEventNote: (eventId: string, note: string) => void;
  onDeleteAcousticEvent: (eventId: string) => void;
  onResetAudioTake: () => void;
}

type RecorderPhase = 'idle' | 'recording' | 'paused' | 'review';

const LIVE_BAR_COUNT = 44;

function downsampleBars(samples: number[], targetCount: number): number[] {
  if (samples.length === 0) return [];
  if (samples.length <= targetCount) return samples;
  const out: number[] = [];
  const step = samples.length / targetCount;
  for (let i = 0; i < targetCount; i += 1) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = start; j < end && j < samples.length; j += 1) {
      sum += samples[j];
    }
    out.push(Math.round(sum / (end - start)));
  }
  return out;
}

export function Step4RoadTrial({
  intakeState,
  roadTrialState,
  onBackToStep3,
  onProceedToStep5,
  onTogglePrompt,
  onUpdateAudioTake,
  onAddAcousticEvent,
  onUpdateAcousticEventNote,
  onDeleteAcousticEvent,
  onResetAudioTake,
}: Step4RoadTrialProps) {
  const [phase, setPhase] = useState<RecorderPhase>(() =>
    roadTrialState.durationSeconds > 0 ? 'review' : 'idle'
  );
  const [captureSource, setCaptureSource] = useState<'mic' | 'simulated' | null>(
    null
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    roadTrialState.durationSeconds
  );
  const [liveBars, setLiveBars] = useState<number[]>(() =>
    Array.from({ length: LIVE_BAR_COUNT }, () => 12)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSeconds, setPlayheadSeconds] = useState(0);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [lastTagFeedback, setLastTagFeedback] = useState<string | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);

  // Refs for timers, real MediaRecorder/Analyser, and playback audio
  const recordedSamplesRef = useRef<number[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const simPhaseRef = useRef(0);

  // Sync phase when sample data or reset changes external state
  useEffect(() => {
    if (phase === 'recording' || phase === 'paused') return;
    if (roadTrialState.durationSeconds > 0) {
      setPhase('review');
      setElapsedSeconds(roadTrialState.durationSeconds);
      if (playheadSeconds > roadTrialState.durationSeconds) {
        setPlayheadSeconds(0);
      }
    } else {
      setPhase('idle');
      setElapsedSeconds(0);
      setPlayheadSeconds(0);
      setIsPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roadTrialState.durationSeconds, roadTrialState.audioFilePath]);

  // Cleanup audio streams & object URLs on unmount
  useEffect(() => {
    return () => {
      stopMediaHardware();
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clear tag confirmation notice after 2.5s
  useEffect(() => {
    if (!lastTagFeedback) return;
    const timer = window.setTimeout(() => setLastTagFeedback(null), 2500);
    return () => window.clearTimeout(timer);
  }, [lastTagFeedback]);

  // Recording elapsed timer + live animated amplitude meter (100ms tick)
  useEffect(() => {
    if (phase !== 'recording') return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => Number((prev + 0.1).toFixed(1)));

      let level = 18;
      if (analyserRef.current) {
        const data = new Uint8Array(analyserRef.current.fftSize);
        analyserRef.current.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        level = Math.max(10, Math.min(98, Math.round(rms * 280 + 12)));
      } else {
        // Realistic road-surface amplitude curve when mic unavailable
        simPhaseRef.current += 0.35;
        const baseRoad =
          28 +
          Math.sin(simPhaseRef.current) * 14 +
          Math.sin(simPhaseRef.current * 2.7) * 11;
        const bumpSpike = Math.random() > 0.86 ? 24 + Math.random() * 22 : 0;
        level = Math.max(12, Math.min(96, Math.round(baseRoad + bumpSpike)));
      }

      recordedSamplesRef.current.push(level);
      setLiveBars((prev) => [...prev.slice(1), level]);
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase]);

  // Review playback progression (real <audio> sync or simulated timeline playhead)
  useEffect(() => {
    if (phase !== 'review' || !isPlaying) return;
    const total = roadTrialState.durationSeconds;
    if (total <= 0) {
      setIsPlaying(false);
      return;
    }

    const audioEl = audioElementRef.current;
    if (audioEl && recordedAudioUrl) {
      audioEl.currentTime = Math.min(playheadSeconds, total);
      void audioEl.play().catch(() => {
        // Fallback to visual playhead tick below if autoplay blocked
      });
    }

    const tick = window.setInterval(() => {
      setPlayheadSeconds((prev) => {
        if (audioEl && recordedAudioUrl && !audioEl.paused) {
          const t = Number(audioEl.currentTime.toFixed(1));
          if (t >= total) {
            setIsPlaying(false);
            return total;
          }
          return t;
        }
        const next = Number((prev + 0.1).toFixed(1));
        if (next >= total) {
          setIsPlaying(false);
          return total;
        }
        return next;
      });
    }, 100);

    return () => {
      window.clearInterval(tick);
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isPlaying, roadTrialState.durationSeconds, recordedAudioUrl]);

  const stopMediaHardware = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const startFreshOrResumeRecording = async () => {
    setIsPlaying(false);

    if (phase === 'paused') {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === 'paused'
      ) {
        try {
          mediaRecorderRef.current.resume();
        } catch {
          // Ignore resume errors
        }
      }
      setPhase('recording');
      return;
    }

    // Starting a brand new recording take
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
    recordedSamplesRef.current = [];
    audioChunksRef.current = [];
    setElapsedSeconds(0);
    setPlayheadSeconds(0);
    setLiveBars(Array.from({ length: LIVE_BAR_COUNT }, () => 12));

    let startedLiveMic = false;
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
        }

        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunksRef.current.push(e.data);
          };
          recorder.onstop = () => {
            if (audioChunksRef.current.length > 0) {
              const blob = new Blob(audioChunksRef.current, {
                type: recorder.mimeType || 'audio/webm',
              });
              const url = URL.createObjectURL(blob);
              setRecordedAudioUrl(url);
            }
          };
          recorder.start(250);
          mediaRecorderRef.current = recorder;
        }

        startedLiveMic = true;
      } catch {
        startedLiveMic = false;
      }
    }

    setCaptureSource(startedLiveMic ? 'mic' : 'simulated');
    setPhase('recording');
  };

  const handlePauseRecording = () => {
    if (phase !== 'recording') return;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === 'recording'
    ) {
      try {
        mediaRecorderRef.current.pause();
      } catch {
        // Ignore pause errors
      }
    }
    setPhase('paused');
  };

  const handleStopRecording = () => {
    if (phase !== 'recording' && phase !== 'paused') return;
    stopMediaHardware();

    const finalDuration = Math.max(0.5, Number(elapsedSeconds.toFixed(1)));
    const finalBars =
      recordedSamplesRef.current.length > 0
        ? downsampleBars(recordedSamplesRef.current, 48)
        : liveBars;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
    const filePath = `/storage/emulated/0/Music/BayCheckPDI/ROAD_TRIAL_${intakeState.vehicle.powertrain}_${stamp}.m4a`;

    onUpdateAudioTake({
      durationSeconds: finalDuration,
      waveformBars: finalBars,
      audioFilePath: filePath,
    });
    setPlayheadSeconds(0);
    setPhase('review');
  };

  const handleDiscardTake = () => {
    stopMediaHardware();
    setIsPlaying(false);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
    recordedSamplesRef.current = [];
    setElapsedSeconds(0);
    setPlayheadSeconds(0);
    setActiveEventId(null);
    setCaptureSource(null);
    setLiveBars(Array.from({ length: LIVE_BAR_COUNT }, () => 12));
    setPhase('idle');
    onResetAudioTake();
  };

  const handleOneTapTag = (label: AcousticEventLabel) => {
    const timestamp =
      phase === 'recording' || phase === 'paused'
        ? Number(elapsedSeconds.toFixed(1))
        : phase === 'review'
          ? Number(playheadSeconds.toFixed(1))
          : 0;

    const created = onAddAcousticEvent({
      timestampSeconds: timestamp,
      label,
      note: '',
    });
    setActiveEventId(created.id);
    setLastTagFeedback(
      `Tagged "${label}" at ${formatRoadTimestamp(timestamp)}`
    );
  };

  const handleJumpToEvent = (event: AcousticEvent) => {
    setActiveEventId(event.id);
    if (phase === 'recording' || phase === 'paused') {
      // Finalize into review so inspector can immediately inspect that timestamp
      handleStopRecording();
    }
    const maxDur = Math.max(
      roadTrialState.durationSeconds,
      elapsedSeconds,
      event.timestampSeconds
    );
    const clamped = Math.max(0, Math.min(maxDur, event.timestampSeconds));
    setPlayheadSeconds(clamped);

    if (audioElementRef.current && recordedAudioUrl) {
      audioElementRef.current.currentTime = clamped;
    }
    if (maxDur > 0) {
      setIsPlaying(true);
    }
  };

  const handleSeekTimeline = (event: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'review' || roadTrialState.durationSeconds <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const targetSec = Number((ratio * roadTrialState.durationSeconds).toFixed(1));
    setPlayheadSeconds(targetSec);
    if (audioElementRef.current && recordedAudioUrl) {
      audioElementRef.current.currentTime = targetSec;
    }
  };

  const handleNudgePlayhead = (deltaSec: number) => {
    if (phase !== 'review' || roadTrialState.durationSeconds <= 0) return;
    const next = Number(
      Math.max(
        0,
        Math.min(roadTrialState.durationSeconds, playheadSeconds + deltaSec)
      ).toFixed(1)
    );
    setPlayheadSeconds(next);
    if (audioElementRef.current && recordedAudioUrl) {
      audioElementRef.current.currentTime = next;
    }
  };

  const completedPromptCount = useMemo(
    () =>
      ROAD_TRIAL_PROMPTS.filter((p) => Boolean(roadTrialState.prompts[p.id]))
        .length,
    [roadTrialState.prompts]
  );

  const sortedEvents = useMemo(
    () =>
      [...roadTrialState.events].sort(
        (a, b) => a.timestampSeconds - b.timestampSeconds
      ),
    [roadTrialState.events]
  );

  const activeTotalDuration =
    phase === 'review' ? roadTrialState.durationSeconds : elapsedSeconds;
  const displayBars =
    phase === 'review' && roadTrialState.waveformBars.length > 0
      ? roadTrialState.waveformBars
      : liveBars;
  const playheadRatio =
    phase === 'review' && roadTrialState.durationSeconds > 0
      ? Math.max(
          0,
          Math.min(100, (playheadSeconds / roadTrialState.durationSeconds) * 100)
        )
      : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 space-y-6">
      {recordedAudioUrl && (
        <audio
          ref={audioElementRef}
          src={recordedAudioUrl}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Step 4 of 5</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">
              {intakeState.vehicle.make} {intakeState.vehicle.model}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {intakeState.vehicle.vinNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-blue-700">
              {intakeState.vehicle.powertrain}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Road Trial Audio &amp; Acoustic Tagging
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
            <span>
              Maneuvers:{' '}
              <strong className="text-slate-900">
                {completedPromptCount}/{ROAD_TRIAL_PROMPTS.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              Clip:{' '}
              <strong className="text-slate-900">
                {activeTotalDuration > 0
                  ? formatRoadTimestamp(activeTotalDuration)
                  : 'Not recorded'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              Acoustic events:{' '}
              <strong className="text-slate-900">{sortedEvents.length}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToStep3}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Step 3 Meters &amp; OBD</span>
          </button>

          <button
            type="button"
            onClick={onProceedToStep5}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <span>Proceed to Final Report</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 1. Compact Road Trial Driving Prompts Banner */}
      <section
        aria-labelledby="driving-prompts-heading"
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2
              id="driving-prompts-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Road Trial Driving Prompts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Check off each driving maneuver during the road test while logging cabin and chassis audio.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
            {completedPromptCount}/{ROAD_TRIAL_PROMPTS.length} completed
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ROAD_TRIAL_PROMPTS.map((prompt) => {
            const checked = Boolean(roadTrialState.prompts[prompt.id]);
            return (
              <button
                key={prompt.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onTogglePrompt(prompt.id)}
                className={`min-h-[58px] px-3.5 py-2.5 rounded-xl border text-left transition-colors flex items-start gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  checked
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/80 text-slate-800'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    checked
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white border-slate-300'
                  }`}
                >
                  {checked && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs sm:text-sm font-semibold leading-tight">
                    {prompt.title}
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {prompt.cue}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Audio Recording Console + One-Tap Tag Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recorder, Animated Amplitude Bar & Event Marker Timeline */}
        <section
          aria-labelledby="audio-recorder-heading"
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
        >
          {/* Recorder Header & Elapsed Timer */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Cabin NVH Audio Logger</span>
                {captureSource && phase !== 'idle' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {captureSource === 'mic'
                        ? 'Live microphone'
                        : 'Simulated cabin feed'}
                    </span>
                  </>
                )}
              </div>
              <h2
                id="audio-recorder-heading"
                className="text-lg font-semibold tracking-tight text-slate-900 mt-0.5"
              >
                Audio Recording &amp; Event Timeline
              </h2>
            </div>

            <div className="text-right">
              <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-slate-900">
                {phase === 'review'
                  ? formatRoadTimestamp(playheadSeconds)
                  : formatRoadTimestamp(elapsedSeconds)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                {phase === 'recording'
                  ? 'Recording active'
                  : phase === 'paused'
                    ? 'Recording paused'
                    : phase === 'review'
                      ? `Total ${formatRoadTimestamp(roadTrialState.durationSeconds)}`
                      : 'Ready to record'}
              </div>
            </div>
          </div>

          {/* Animated Amplitude Bar & Interactive Event Marker Timeline */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {phase === 'review'
                  ? 'Click timeline or any event below to jump to timestamp'
                  : 'Live cabin acoustic amplitude'}
              </span>
              <span className="font-mono tabular-nums text-[11px]">
                {sortedEvents.length} markers on track
              </span>
            </div>

            {/* Waveform & Marker Track */}
            <div
              role={phase === 'review' ? 'slider' : undefined}
              aria-label="Audio waveform and acoustic event marker timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(roadTrialState.durationSeconds)}
              aria-valuenow={Math.round(playheadSeconds)}
              onClick={handleSeekTimeline}
              className={`relative rounded-xl bg-slate-950 border border-slate-800 px-3.5 pt-6 pb-5 select-none overflow-hidden ${
                phase === 'review' ? 'cursor-pointer' : ''
              }`}
            >
              {/* Amplitude Bars */}
              <div className="h-24 flex items-end gap-[3px]">
                {displayBars.map((val, idx) => {
                  const barPercent = ((idx + 0.5) / displayBars.length) * 100;
                  const isBeforePlayhead =
                    phase === 'review' && barPercent <= playheadRatio;
                  const barColor =
                    phase === 'recording'
                      ? val > 72
                        ? 'bg-amber-400'
                        : 'bg-blue-500'
                      : isBeforePlayhead
                        ? 'bg-blue-400'
                        : 'bg-slate-600/80';

                  return (
                    <div
                      key={idx}
                      style={{ height: `${Math.max(10, Math.min(100, val))}%` }}
                      className={`flex-1 rounded-full transition-[height,background-color] duration-100 ${barColor}`}
                    />
                  );
                })}
              </div>

              {/* Review Playhead Vertical Line */}
              {phase === 'review' && roadTrialState.durationSeconds > 0 && (
                <div
                  style={{ left: `${playheadRatio}%` }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-2 w-0.5 bg-white shadow-sm"
                />
              )}

              {/* Event Marker Pins Along Track */}
              {activeTotalDuration > 0 &&
                sortedEvents.map((evt, idx) => {
                  const leftPct = Math.max(
                    2,
                    Math.min(
                      98,
                      (evt.timestampSeconds / activeTotalDuration) * 100
                    )
                  );
                  const meta = getAcousticTagMeta(evt.label);
                  const isSelected = evt.id === activeEventId;

                  return (
                    <button
                      key={evt.id}
                      type="button"
                      title={`${formatRoadTimestamp(evt.timestampSeconds)} — ${evt.label}`}
                      aria-label={`Jump to ${evt.label} at ${formatRoadTimestamp(evt.timestampSeconds)}`}
                      style={{ left: `${leftPct}%` }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJumpToEvent(evt);
                      }}
                      className={`absolute top-2 -translate-x-1/2 w-5 h-5 rounded-full text-[10px] font-mono font-bold text-white ring-2 flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                        meta.markerColorClass
                      } ${isSelected ? 'ring-white scale-110' : 'ring-slate-900'}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}

              {/* Timeline Axis Labels */}
              <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>00:00.0</span>
                <span>
                  {activeTotalDuration > 0
                    ? formatRoadTimestamp(activeTotalDuration / 2)
                    : '—'}
                </span>
                <span>
                  {activeTotalDuration > 0
                    ? formatRoadTimestamp(activeTotalDuration)
                    : '00:00.0'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Record / Pause / Stop & Review Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              {phase === 'idle' || phase === 'paused' ? (
                <button
                  type="button"
                  onClick={() => void startFreshOrResumeRecording()}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                >
                  <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{phase === 'paused' ? 'Resume Recording' : 'Record'}</span>
                </button>
              ) : null}

              {phase === 'recording' && (
                <button
                  type="button"
                  onClick={handlePauseRecording}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                >
                  <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Pause</span>
                </button>
              )}

              {(phase === 'recording' || phase === 'paused') && (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                >
                  <Square
                    className="w-3.5 h-3.5 shrink-0 fill-current"
                    aria-hidden="true"
                  />
                  <span>Stop &amp; Review</span>
                </button>
              )}

              {phase === 'review' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (playheadSeconds >= roadTrialState.durationSeconds) {
                        setPlayheadSeconds(0);
                      }
                      setIsPlaying((prev) => !prev);
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Pause Review</span>
                      </>
                    ) : (
                      <>
                        <Play
                          className="w-4 h-4 shrink-0 fill-current"
                          aria-hidden="true"
                        />
                        <span>Play Audio</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNudgePlayhead(-5)}
                    aria-label="Jump back 5 seconds"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>-5s</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNudgePlayhead(5)}
                    aria-label="Jump forward 5 seconds"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>+5s</span>
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {phase === 'review' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void startFreshOrResumeRecording()}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                  <span>New Take</span>
                </button>
                <button
                  type="button"
                  onClick={handleDiscardTake}
                  className="min-h-[42px] px-3 py-2 rounded-lg text-red-700 hover:bg-red-50 text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Clear Audio
                </button>
              </div>
            )}
          </div>

          {roadTrialState.audioFilePath && phase === 'review' && (
            <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{roadTrialState.audioFilePath}</span>
            </div>
          )}
        </section>

        {/* Right: Large One-Tap Acoustic Event Tag Buttons */}
        <section
          aria-labelledby="one-tap-tags-heading"
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2
                id="one-tap-tags-heading"
                className="text-base font-semibold text-slate-900"
              >
                One-Tap Acoustic Tagging
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap while recording or reviewing to stamp an event at{' '}
                <span className="font-mono font-semibold text-slate-700">
                  {phase === 'review'
                    ? formatRoadTimestamp(playheadSeconds)
                    : formatRoadTimestamp(elapsedSeconds)}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {ACOUSTIC_TAG_BUTTONS.map((tag) => (
              <button
                key={tag.label}
                type="button"
                onClick={() => handleOneTapTag(tag.label)}
                className="w-full min-h-[60px] px-4 py-3 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 text-left transition-all flex items-center justify-between gap-3 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 leading-snug">
                    {tag.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {tag.shortHint}
                  </div>
                </div>
                <span className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono font-semibold text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tag</span>
                </span>
              </button>
            ))}
          </div>

          {lastTagFeedback && (
            <div
              role="status"
              className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs font-medium text-blue-900"
            >
              {lastTagFeedback}
            </div>
          )}
        </section>
      </div>

      {/* 3. Live AcousticEvent Timeline List (Tap Any Event to Jump to Timestamp) */}
      <section
        aria-labelledby="acoustic-events-heading"
        className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="acoustic-events-heading"
              className="text-base font-semibold text-slate-900"
            >
              Logged Acoustic Events
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tap any event timestamp to jump the audio timeline directly to that moment and add context notes.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {sortedEvents.length} {sortedEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No acoustic events tagged yet
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Press Record and tap any of the five acoustic event buttons above whenever you hear a clunk, creak, squeal, rattle, or whine.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedEvents.map((event, idx) => {
              const meta = getAcousticTagMeta(event.label);
              const isSelected = event.id === activeEventId;

              return (
                <div
                  key={event.id}
                  className={`px-5 sm:px-6 py-4 transition-colors ${
                    isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-3.5">
                    {/* Clickable Timestamp Jump Button + Event Label */}
                    <button
                      type="button"
                      onClick={() => handleJumpToEvent(event)}
                      className="flex items-center gap-3 text-left min-w-0 md:w-[46%] shrink-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
                    >
                      <span
                        className={`w-6 h-6 rounded-full font-mono text-[11px] font-bold text-white flex items-center justify-center shrink-0 ${meta.markerColorClass}`}
                      >
                        {idx + 1}
                      </span>

                      <span className="px-2.5 py-1.5 rounded-lg bg-slate-900 group-hover:bg-blue-700 text-white font-mono text-xs font-semibold tabular-nums inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0">
                        <Play
                          className="w-3 h-3 fill-current"
                          aria-hidden="true"
                        />
                        <span>{formatRoadTimestamp(event.timestampSeconds)}</span>
                      </span>

                      <span
                        className={`px-2.5 py-1 rounded-md border text-xs font-semibold truncate ${meta.badgeClasses}`}
                      >
                        {event.label}
                      </span>
                    </button>

                    {/* Editable Note + Delete */}
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <input
                        type="text"
                        maxLength={160}
                        aria-label={`Note for ${event.label} at ${formatRoadTimestamp(event.timestampSeconds)}`}
                        placeholder="Add short note (e.g. front-left over speed bump)..."
                        value={event.note}
                        onChange={(e) =>
                          onUpdateAcousticEventNote(event.id, e.target.value)
                        }
                        className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15"
                      />

                      <button
                        type="button"
                        onClick={() => onDeleteAcousticEvent(event.id)}
                        aria-label={`Delete ${event.label} event`}
                        className="min-h-[42px] min-w-[42px] rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-700 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
