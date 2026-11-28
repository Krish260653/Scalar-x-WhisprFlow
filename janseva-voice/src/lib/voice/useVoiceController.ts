"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ClientProviderConfig,
  LanguageMode,
  ProviderName,
} from "@/types/grievance";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface VoiceCaptureResult {
  transcript: string;
  audioBase64?: string;
  mimeType?: string;
}

interface UseVoiceControllerOptions {
  languageMode: LanguageMode;
  providerConfig: ClientProviderConfig;
  onCaptureComplete: (result: VoiceCaptureResult) => void;
}

const DEFAULT_BARS = [0.22, 0.3, 0.24, 0.34, 0.24, 0.3, 0.22];

function pickBestIndianVoice(
  voices: SpeechSynthesisVoice[],
  lang: "hi-IN" | "en-IN"
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (lang === "hi-IN") {
    return (
      voices.find((v) => v.lang.toLowerCase() === "hi-in") ??
      voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ??
      null
    );
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === "en-in") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en-gb")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

export function useVoiceController({
  languageMode,
  providerConfig,
  onCaptureComplete,
}: UseVoiceControllerOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [needsCloudKeyHint, setNeedsCloudKeyHint] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [serverProvider, setServerProvider] =
    useState<ProviderName>("built-in");
  const [waveformBars, setWaveformBars] = useState<number[]>(DEFAULT_BARS);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const finalBufferRef = useRef("");
  const interimBufferRef = useRef("");
  const silenceTimerRef = useRef<number | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const retriedLangRef = useRef(false);
  const voicesCacheRef = useRef<SpeechSynthesisVoice[]>([]);
  const onCaptureRef = useRef(onCaptureComplete);

  useEffect(() => {
    onCaptureRef.current = onCaptureComplete;
  }, [onCaptureComplete]);

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      Boolean(
        window.SpeechRecognition ||
          window.webkitSpeechRecognition ||
          navigator.mediaDevices?.getUserMedia
      );
    setSpeechSupported(supported);

    fetch("/api/voice/capabilities")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { serverProvider?: ProviderName } | null) => {
        if (data?.serverProvider) {
          setServerProvider(data.serverProvider);
        }
      })
      .catch(() => undefined);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const syncVoices = () => {
        voicesCacheRef.current = window.speechSynthesis.getVoices();
      };
      syncVoices();
      window.speechSynthesis.addEventListener("voiceschanged", syncVoices);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", syncVoices);
      };
    }
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopWaveformAnimation = useCallback(() => {
    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
      animTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    setWaveformBars(DEFAULT_BARS);
  }, []);

  const startWaveformAnimation = useCallback(() => {
    stopWaveformAnimation();
    animTimerRef.current = window.setInterval(() => {
      setWaveformBars(
        Array.from({ length: 7 }, (_, idx) => {
          const centerBias = 1 - Math.abs(idx - 3) * 0.14;
          return Number((0.25 + Math.random() * 0.7 * centerBias).toFixed(2));
        })
      );
    }, 140);
  }, [stopWaveformAnimation]);

  const attachLiveMicMeter = useCallback((stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(bins);
        const bars = Array.from({ length: 7 }, (_, idx) => {
          const val = bins[idx + 1] ?? 0;
          return Number(Math.max(0.18, Math.min(1, val / 180)).toFixed(2));
        });
        setWaveformBars(bars);
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
      return true;
    } catch {
      return false;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const stopMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped instances
      }
      recognitionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    stopWaveformAnimation();
    setIsListening(false);
  }, [clearSilenceTimer, stopWaveformAnimation]);

  const hasCloudAudioProvider =
    serverProvider !== "built-in" ||
    (providerConfig.preferredProvider === "gemini" &&
      Boolean(providerConfig.geminiApiKey?.trim())) ||
    (providerConfig.preferredProvider === "openai" &&
      Boolean(providerConfig.openaiApiKey?.trim())) ||
    (providerConfig.preferredProvider === "sarvam" &&
      Boolean(providerConfig.sarvamApiKey?.trim()));

  const startMediaRecorderCapture = useCallback(
    async (hasTranscriptionBackend: boolean) => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setMicError(
          "Microphone access is unavailable in this browser. Tap any Quick Voice Sample below or use 'Type instead'."
        );
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const mimeType =
          typeof MediaRecorder !== "undefined" &&
          MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "audio/mp4";
        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks: BlobPart[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = () => {
          stopMediaStream();
          stopWaveformAnimation();
          setIsListening(false);

          if (!hasTranscriptionBackend) {
            setNeedsCloudKeyHint(true);
            setMicError(
              "Mic audio captured! Your browser blocked free Web Speech API (common in embedded/privacy browsers). Add a Gemini/Sarvam/OpenAI key in Settings to transcribe live audio, or use Quick Samples / Type below."
            );
            return;
          }

          const blob = new Blob(chunks, { type: mimeType });
          const reader = new FileReader();
          reader.onloadend = () => {
            const dataUrl = String(reader.result || "");
            const base64 = dataUrl.split(",")[1] || "";
            if (base64) {
              onCaptureRef.current({
                transcript: "",
                audioBase64: base64,
                mimeType,
              });
            }
          };
          reader.readAsDataURL(blob);
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
        if (!attachLiveMicMeter(stream)) {
          startWaveformAnimation();
        }
        return true;
      } catch {
        stopMediaStream();
        setMicError(
          "Microphone permission denied or no mic detected. Please allow mic access in browser settings."
        );
        return false;
      }
    },
    [
      attachLiveMicMeter,
      startWaveformAnimation,
      stopMediaStream,
      stopWaveformAnimation,
    ]
  );

  const startWebSpeech = useCallback(
    (langOverride?: "hi-IN" | "en-IN") => {
      const RecognitionCtor =
        typeof window !== "undefined"
          ? window.SpeechRecognition || window.webkitSpeechRecognition
          : undefined;

      if (!RecognitionCtor) {
        return false;
      }

      finalBufferRef.current = "";
      interimBufferRef.current = "";
      setInterimTranscript("");

      const recognition = new RecognitionCtor();
      recognition.lang =
        langOverride ?? (languageMode === "en-IN" ? "en-IN" : "hi-IN");
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        startWaveformAnimation();
      };

      recognition.onresult = (event) => {
        let finalChunk = "";
        let interimChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const piece = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalChunk += piece + " ";
          } else {
            interimChunk += piece;
          }
        }
        if (finalChunk.trim()) {
          finalBufferRef.current =
            `${finalBufferRef.current} ${finalChunk}`.trim();
        }
        interimBufferRef.current = interimChunk.trim();
        const combined =
          `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
        setInterimTranscript(combined);

        // Auto-complete after 2.2s pause once user has spoken words
        clearSilenceTimer();
        if (combined) {
          silenceTimerRef.current = window.setTimeout(() => {
            if (recognitionRef.current === recognition) {
              try {
                recognition.stop();
              } catch {
                // Ignore
              }
            }
          }, 2200);
        }
      };

      recognition.onerror = (event) => {
        clearSilenceTimer();
        stopWaveformAnimation();
        setIsListening(false);
        recognitionRef.current = null;

        if (event.error === "language-not-supported" && !retriedLangRef.current) {
          retriedLangRef.current = true;
          startWebSpeech("en-IN");
          return;
        }

        if (event.error === "network" || event.error === "service-not-allowed") {
          void startMediaRecorderCapture(hasCloudAudioProvider);
          return;
        }

        if (event.error === "not-allowed") {
          setMicError(
            "Mic permission blocked. Allow microphone access in your browser address bar, then tap the mic again."
          );
        } else if (event.error === "audio-capture") {
          setMicError(
            "No working microphone detected on this device. Connect a mic or use Quick Samples / Type below."
          );
        } else if (event.error === "no-speech") {
          setMicError(
            "Koi aawaz nahi sunai di. Mic ke paas bolkar dubara try karein."
          );
        } else if (event.error !== "aborted") {
          setMicError(
            `Mic error (${event.error}). Tap mic again or use Quick Samples below.`
          );
        }
      };

      recognition.onend = () => {
        clearSilenceTimer();
        stopWaveformAnimation();
        setIsListening(false);
        recognitionRef.current = null;
        const captured =
          `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
        setInterimTranscript("");
        if (captured) {
          onCaptureRef.current({ transcript: captured });
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        return true;
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        stopWaveformAnimation();
        return false;
      }
    },
    [
      clearSilenceTimer,
      hasCloudAudioProvider,
      languageMode,
      startMediaRecorderCapture,
      startWaveformAnimation,
      stopWaveformAnimation,
    ]
  );

  const startListening = useCallback(async () => {
    setMicError(null);
    setNeedsCloudKeyHint(false);
    retriedLangRef.current = false;
    stopSpeaking();

    if (isListening) {
      stopListening();
      return;
    }

    // Prefer MediaRecorder if a cloud audio provider (Gemini / Sarvam / OpenAI) is configured
    if (hasCloudAudioProvider) {
      const ok = await startMediaRecorderCapture(true);
      if (ok) return;
    }

    // Standard zero-config Web Speech API
    if (startWebSpeech()) {
      return;
    }

    // Fallback to MediaRecorder if Web Speech API is absent in this browser
    await startMediaRecorderCapture(hasCloudAudioProvider);
  }, [
    hasCloudAudioProvider,
    isListening,
    startMediaRecorderCapture,
    startWebSpeech,
    stopListening,
    stopSpeaking,
  ]);

  const speak = useCallback(
    async (text: string, lang: "hi-IN" | "en-IN") => {
      if (muted || !text.trim() || typeof window === "undefined") {
        return;
      }

      stopSpeaking();

      const useCloudTts =
        serverProvider === "sarvam" ||
        serverProvider === "openai" ||
        (providerConfig.preferredProvider === "sarvam" &&
          Boolean(providerConfig.sarvamApiKey?.trim())) ||
        (providerConfig.preferredProvider === "openai" &&
          Boolean(providerConfig.openaiApiKey?.trim()));

      if (useCloudTts) {
        try {
          setIsSpeaking(true);
          const res = await fetch("/api/voice/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, lang, providerConfig }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              audioBase64?: string;
              mimeType?: string;
            };
            if (data.audioBase64 && data.mimeType) {
              const audio = new Audio(
                `data:${data.mimeType};base64,${data.audioBase64}`
              );
              audioPlayerRef.current = audio;
              audio.onended = () => setIsSpeaking(false);
              audio.onerror = () => setIsSpeaking(false);
              await audio.play();
              return;
            }
          }
        } catch {
          setIsSpeaking(false);
        }
      }

      if (!("speechSynthesis" in window)) {
        setIsSpeaking(false);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.94;
        utterance.pitch = 1.0;

        const voices =
          voicesCacheRef.current.length > 0
            ? voicesCacheRef.current
            : window.speechSynthesis.getVoices();
        const chosen = pickBestIndianVoice(voices, lang);
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        } else {
          utterance.lang = lang;
        }

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [muted, providerConfig, serverProvider, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
      stopMediaStream();
    };
  }, [stopListening, stopMediaStream, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    muted,
    setMuted: (next: boolean) => {
      if (next) stopSpeaking();
      setMuted(next);
    },
    interimTranscript,
    micError,
    setMicError,
    needsCloudKeyHint,
    speechSupported,
    waveformBars,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
