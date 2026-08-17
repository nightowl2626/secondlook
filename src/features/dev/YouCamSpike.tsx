"use client";

import { useState, useRef, useCallback } from "react";
import styles from "./youcam-spike.module.css";

type SpikeStatus =
  | { state: "idle" }
  | { state: "uploading" }
  | { state: "submitted"; taskId: string }
  | { state: "processing"; taskId: string }
  | { state: "success"; taskId: string; resultUrl: string }
  | { state: "error"; message: string }
  | { state: "timeout"; taskId: string };

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_DURATION_MS = 120_000;

export function YouCamSpike() {
  const [status, setStatus] = useState<SpikeStatus>({ state: "idle" });
  const [category, setCategory] = useState("upper_body");
  const srcRef = useRef<HTMLInputElement>(null);
  const refRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stopPolling = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const pollStatus = useCallback(
    async (taskId: string, signal: AbortSignal) => {
      const deadline = Date.now() + MAX_POLL_DURATION_MS;

      while (!signal.aborted && Date.now() < deadline) {
        await new Promise((res) => setTimeout(res, POLL_INTERVAL_MS));
        if (signal.aborted) break;

        const res = await fetch(`/api/youcam/clothes/tasks/${encodeURIComponent(taskId)}`, {
          signal,
        });
        if (!res.ok) {
          setStatus({ state: "error", message: `Status check failed (${res.status})` });
          return;
        }

        const data = await res.json();

        if (data.status === "success") {
          setStatus({ state: "success", taskId, resultUrl: data.resultUrl });
          return;
        }
        if (data.status === "error") {
          setStatus({ state: "error", message: data.message ?? "Task failed" });
          return;
        }

        setStatus({ state: "processing", taskId });
      }

      if (!signal.aborted) {
        setStatus({ state: "timeout", taskId });
      }
    },
    []
  );

  const handleRun = useCallback(async () => {
    const srcFile = srcRef.current?.files?.[0];
    const refFile = refRef.current?.files?.[0];

    if (!srcFile || !refFile) {
      setStatus({ state: "error", message: "Select both images first" });
      return;
    }

    stopPolling();

    setStatus({ state: "uploading" });

    const fd = new FormData();
    fd.append("srcFile", srcFile);
    fd.append("refFile", refFile);
    fd.append("garmentCategory", category);

    let taskId: string;
    try {
      const res = await fetch("/api/youcam/clothes/tasks", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.taskId) {
        setStatus({ state: "error", message: data.error ?? "Task creation failed" });
        return;
      }
      taskId = data.taskId;
    } catch (err) {
      setStatus({ state: "error", message: String(err) });
      return;
    }

    setStatus({ state: "submitted", taskId });

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    pollStatus(taskId, ctrl.signal);
  }, [category, pollStatus, stopPolling]);

  const stateLabel = {
    idle: "Idle",
    uploading: "Uploading images…",
    submitted: "Submitted — waiting for first status…",
    processing: "Processing…",
    success: "Success",
    error: "Error",
    timeout: "Timed out after 120 s",
  }[status.state];

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>YouCam Clothes V3 — API Spike</h1>
      <p className={styles.note}>Dev-only. Raw JSON output allowed on this page.</p>

      <div className={styles.form}>
        <label className={styles.label}>
          Shopper image (source)
          <input type="file" accept="image/*" ref={srcRef} className={styles.input} />
        </label>

        <label className={styles.label}>
          Garment reference image
          <input type="file" accept="image/*" ref={refRef} className={styles.input} />
        </label>

        <label className={styles.label}>
          Garment category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={styles.input}
          >
            <option value="upper_body">upper_body</option>
            <option value="lower_body">lower_body</option>
            <option value="full_body">full_body</option>
          </select>
        </label>

        <button className={styles.button} onClick={handleRun}>
          Run Clothes V3
        </button>
      </div>

      <div className={styles.status}>
        <p>
          <strong>State:</strong> {stateLabel}
        </p>
        {"taskId" in status && (
          <p>
            <strong>Task ID:</strong> {status.taskId}
          </p>
        )}
        {status.state === "error" && (
          <p className={styles.error}>
            <strong>Error:</strong> {status.message}
          </p>
        )}
        {status.state === "success" && (
          <>
            <p className={styles.successMsg}>Virtual try-on complete.</p>
            <img
              src={status.resultUrl}
              alt="YouCam VTO result"
              className={styles.result}
            />
            <p>
              <a href={status.resultUrl} target="_blank" rel="noreferrer">
                Open result image
              </a>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
