"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, ListChecks, Loader2, ShieldAlert, X } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { CheckinOutcomeView, toOutcome, type Outcome } from "@/components/coordinator/checkin-outcome";
import { Button } from "@/components/ui/button";
import { checkInAction } from "@/lib/actions/applications";
import { extractCheckinCode } from "@/lib/checkin";
import { fill } from "@/lib/i18n/format";

type CameraState = "checking" | "prompt" | "starting" | "scanning" | "denied" | "no-camera" | "insecure";

/** Frames are decoded a few times per second on a canvas at most this wide. */
const DECODE_WIDTH = 480;
const DECODE_INTERVAL_MS = 250;
const RESULT_MS = 2000;
const REPEAT_IGNORE_MS = 5000;

type JsQr = (data: Uint8ClampedArray, width: number, height: number, options?: { inversionAttempts?: "dontInvert" | "onlyInvert" | "attemptBoth" | "invertFirst" }) => { data: string } | null;

export function Scanner({
  today,
  participantsHref,
  homeHref,
}: {
  today: { projectIds: string[]; done: number; total: number } | null;
  participantsHref: string;
  /** Where the close button goes when there is no page to go back to. */
  homeHref: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.scanner;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const decoderRef = useRef<JsQr | null>(null);
  const busyRef = useRef(false);
  const lastRef = useRef<{ code: string; at: number } | null>(null);
  const wantCameraRef = useRef(false);
  const [state, setState] = useState<CameraState>("checking");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [done, setDone] = useState(today?.done ?? 0);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const handleCode = useCallback(async (code: string) => {
    const last = lastRef.current;
    if (last && last.code === code && Date.now() - last.at < REPEAT_IGNORE_MS) return;
    lastRef.current = { code, at: Date.now() };
    busyRef.current = true;
    const answer = await checkInAction(code).catch(() => ({ success: false as const, error: "unknown" }));
    const next = toOutcome(answer);
    setOutcome(next);
    if (next.kind === "checked_in") {
      navigator.vibrate?.(80);
      if (today && next.result && today.projectIds.includes(next.result.project_id ?? "")) setDone((value) => value + 1);
    }
  }, [today]);

  const decodeFrame = useCallback(() => {
    const video = videoRef.current;
    const decode = decoderRef.current;
    if (!video || !decode || busyRef.current || video.readyState < 2 || !video.videoWidth) return;
    const scale = Math.min(1, DECODE_WIDTH / video.videoWidth);
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    const canvas = (canvasRef.current ??= document.createElement("canvas"));
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(video, 0, 0, width, height);
    const found = decode(context.getImageData(0, 0, width, height).data, width, height, { inversionAttempts: "dontInvert" });
    if (!found?.data) return;
    const code = extractCheckinCode(found.data);
    if (code) {
      void handleCode(code);
    } else {
      const last = lastRef.current;
      if (last && last.code === found.data && Date.now() - last.at < REPEAT_IGNORE_MS) return;
      lastRef.current = { code: found.data, at: Date.now() };
      busyRef.current = true;
      setOutcome({ kind: "not_found" });
    }
  }, [handleCode]);

  const startCamera = useCallback(async () => {
    wantCameraRef.current = true;
    setState("starting");
    try {
      if (!decoderRef.current) {
        // jsQR is loaded on this page only.
        const loaded = await import("jsqr");
        decoderRef.current = (loaded.default ?? loaded) as unknown as JsQr;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (!wantCameraRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      setState("scanning");
      timerRef.current = window.setInterval(decodeFrame, DECODE_INTERVAL_MS);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      setState(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "no-camera");
    }
  }, [decodeFrame]);

  // First look: https, a camera API, and whether permission was already given.
  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!window.isSecureContext) return setState("insecure");
      if (!navigator.mediaDevices?.getUserMedia) return setState("no-camera");
      let permission: PermissionState | null = null;
      try {
        permission = (await navigator.permissions?.query({ name: "camera" as PermissionName }))?.state ?? null;
      } catch {
        permission = null;
      }
      if (cancelled) return;
      if (permission === "granted") void startCamera();
      else if (permission === "denied") setState("denied");
      else setState("prompt");
    }
    void check();
    return () => {
      cancelled = true;
      wantCameraRef.current = false;
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  // The camera stops when the page is hidden and comes back when it is shown.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (streamRef.current) {
          stopCamera();
          setState("starting");
        }
      } else if (wantCameraRef.current && !streamRef.current) {
        void startCamera();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", stopCamera);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", stopCamera);
    };
  }, [startCamera, stopCamera]);

  // The result closes by itself after about two seconds; scanning continues.
  useEffect(() => {
    if (!outcome) return;
    const timer = window.setTimeout(() => {
      setOutcome(null);
      busyRef.current = false;
    }, RESULT_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  function dismiss() {
    setOutcome(null);
    busyRef.current = false;
  }

  function close() {
    wantCameraRef.current = false;
    stopCamera();
    if (window.history.length > 1) router.back();
    else router.push(homeHref);
  }

  const noPicture = state === "prompt" || state === "denied" || state === "no-camera" || state === "insecure";

  return (
    <main className="flex min-h-dvh flex-col bg-ink text-white">
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-4 pt-[calc(0.75rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))]">
        <div className="grid grid-cols-[44px_1fr_44px] items-center">
          <button type="button" onClick={close} aria-label={copy.close} className="flex size-11 items-center justify-center rounded-full bg-surface text-ink transition-colors hover:bg-page">
            <X aria-hidden="true" className="size-5" />
          </button>
          <h1 className="text-center text-lg font-extrabold">{copy.title}</h1>
        </div>

        {today ? (
          <p aria-live="polite" className="mt-3 text-center text-[15px] font-semibold text-white">
            {fill(copy.progress, { done, total: today.total })}
          </p>
        ) : null}

        {noPicture ? (
          <div className="mt-8 flex flex-1 flex-col items-center text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-white/10">
              {state === "insecure" ? <ShieldAlert aria-hidden="true" className="size-8" /> : state === "prompt" ? <Camera aria-hidden="true" className="size-8" /> : <CameraOff aria-hidden="true" className="size-8" />}
            </span>
            {state === "prompt" ? (
              <>
                <p className="mt-5 max-w-sm text-[15px] leading-6">{copy.promptText}</p>
                <Button size="lg" className="mt-6 bg-surface text-ink hover:bg-surface/90" onClick={() => void startCamera()}><Camera />{copy.allowCamera}</Button>
              </>
            ) : (
              <>
                <p className="mt-5 text-lg font-extrabold">{state === "denied" ? copy.deniedTitle : state === "insecure" ? copy.insecureTitle : copy.noCameraTitle}</p>
                <p className="mt-2 max-w-sm text-[15px] leading-6 text-white/85">{state === "denied" ? copy.deniedText : state === "insecure" ? copy.insecureText : copy.noCameraText}</p>
              </>
            )}
            <Button asChild size="lg" variant="ghost" className="mt-4 text-white underline underline-offset-4 hover:bg-white/10">
              <Link href={participantsHref}><ListChecks />{copy.participants}</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-5 flex flex-1 flex-col items-center">
            <div className="relative aspect-square w-full max-w-[420px] overflow-hidden rounded-[28px] bg-black">
              <video ref={videoRef} aria-label={copy.cameraLabel} playsInline muted className="size-full object-cover" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-[20px] border-4 border-white/90 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" />
              {state !== "scanning" ? (
                <div className="absolute inset-0 flex items-center justify-center gap-2 text-[15px] font-semibold">
                  <Loader2 aria-hidden="true" className="size-5 animate-spin" />{copy.starting}
                </div>
              ) : null}
            </div>
            <p className="mt-4 max-w-sm text-center text-[15px] leading-6">{copy.hint}</p>
            <Button asChild variant="ghost" className="mt-2 text-white underline underline-offset-4 hover:bg-white/10">
              <Link href={participantsHref}><ListChecks />{copy.participants}</Link>
            </Button>
          </div>
        )}
      </div>

      <div id="scan-result" aria-live="assertive" className="pointer-events-none fixed inset-x-0 bottom-0 z-40">
        {outcome ? (
          <button
            type="button"
            onClick={dismiss}
            className="pointer-events-auto mx-auto block w-full max-w-[560px] rounded-t-card bg-surface px-5 pt-5 pb-[calc(1.25rem+var(--safe-bottom))] text-left text-ink shadow-2xl md:mb-6 md:rounded-card"
          >
            <CheckinOutcomeView outcome={outcome} />
            <span className="mt-4 block text-center text-sm text-ink-secondary">{copy.tapToContinue}</span>
          </button>
        ) : null}
      </div>
    </main>
  );
}
