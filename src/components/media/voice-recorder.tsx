"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Pause, Play, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
  onRecordingComplete: (file: File) => void;
}

const MAX_RECORDING_SECONDS = 600;

type RecorderState = "idle" | "recording" | "paused" | "done";

export function VoiceRecorder({ onRecordingComplete }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setState("done");
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      setState("paused");
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "paused") {
      mediaRecorderRef.current.resume();
      setState("recording");
      let elapsed = seconds;
      timerRef.current = setInterval(() => {
        elapsed += 1;
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS) stopRecording();
      }, 1000);
    }
  }, [seconds, stopRecording]);

  const startRecording = useCallback(async () => {
    setRecError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setRecError("Microphone access was denied or is unavailable.");
      return;
    }
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    // Safari records audio/mp4, Chrome/Firefox record webm/ogg — use what the browser actually produced
    const mime = (recorder.mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
    const ext = mime === "audio/mp4" ? "m4a" : mime === "audio/ogg" ? "ogg" : "webm";

    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime });
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      const file = new File([blob], `recording-${Date.now()}.${ext}`, { type: mime });
      onRecordingComplete(file);
      stream.getTracks().forEach((t) => t.stop());
    };

    recorder.start();
    mediaRecorderRef.current = recorder;
    setState("recording");
    setSeconds(0);
    let elapsed = 0;
    timerRef.current = setInterval(() => {
      elapsed += 1;
      setSeconds(elapsed);
      // Auto-stop at 10 minutes so recordings stay under the upload size cap
      if (elapsed >= MAX_RECORDING_SECONDS) stopRecording();
    }, 1000);
  }, [onRecordingComplete, stopRecording]);

  const reset = useCallback(() => {
    setAudioUrl(null);
    setSeconds(0);
    setState("idle");
  }, []);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center gap-3">
      {recError && <p className="text-xs text-red-600">{recError}</p>}
      {state === "idle" && (
        <Button
          type="button"
          variant="outline"
          className="h-12 gap-2 border-blue-200 text-blue-600 hover:bg-blue-50"
          onClick={startRecording}
        >
          <Mic className="h-4 w-4" />
          Record voice message
        </Button>
      )}

      {(state === "recording" || state === "paused") && (
        <div className="flex items-center gap-3">
          <span className={cn("flex h-2 w-2 rounded-full bg-red-500", state === "recording" && "animate-pulse")} />
          <span className="font-mono text-sm text-gray-700">{formatTime(seconds)}</span>
          {state === "recording" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5 border-gray-200 text-gray-600"
              onClick={pauseRecording}
            >
              <Pause className="h-3 w-3" />
              Pause
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5 border-blue-200 text-blue-600"
              onClick={resumeRecording}
            >
              <Play className="h-3 w-3" />
              Resume
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            className="gap-1.5 bg-red-500 hover:bg-red-600 text-white"
            onClick={stopRecording}
          >
            <Square className="h-3 w-3" />
            Stop
          </Button>
        </div>
      )}

      {state === "done" && audioUrl && (
        <div className="flex w-full items-center gap-3">
          <audio src={audioUrl} controls className="h-9 flex-1 min-w-0" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn("shrink-0 border-gray-200 text-gray-500 hover:text-red-500")}
            onClick={reset}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
