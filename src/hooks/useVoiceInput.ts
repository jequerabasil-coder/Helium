import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal: boolean;
  [index: number]: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

export function useVoiceInput(onTranscript: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as WindowWithSpeech).SpeechRecognition ||
        (window as WindowWithSpeech).webkitSpeechRecognition
    );

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      // Ignore already stopped instances
    }
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    setVoiceNotice(null);
    if (listening) {
      stop();
      return;
    }
    const w = window as WindowWithSpeech;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNotice('Browser ini belum mendukung dikte suara. Gunakan keyboard HP untuk mengetik.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const transcript = event.results[lastIdx]?.[0]?.transcript?.trim();
        if (transcript) {
          onTranscriptRef.current(transcript);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setVoiceNotice('Izin mikrofon ditolak. Aktifkan izin mic di browser untuk dikte suara.');
        } else {
          setVoiceNotice('Suara tidak terbaca. Coba ulangi atau ketik langsung.');
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setVoiceNotice('Gagal membuka mikrofon pada perangkat ini.');
      setListening(false);
    }
  }, [listening, stop]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  return { isSupported, listening, voiceNotice, toggle, clearNotice: () => setVoiceNotice(null) };
}
