"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ConsignmentItem } from "@/types/inventory";
import { useShopperSession } from "./useShopperSession";
import styles from "./QrScannerPage.module.css";

type Props = { seedItems: readonly ConsignmentItem[] };

function parseSecondLookItemId(text: string): string | null {
  try {
    const url = new URL(text);
    const match = url.pathname.match(/^\/items\/(.+)$/);
    if (match) return match[1];
  } catch {
    const match = text.match(/\/items\/([^/?#]+)/);
    if (match) return match[1];
  }
  return null;
}

export function QrScannerPage({ seedItems }: Props) {
  const router = useRouter();
  const { photo, clearPhoto } = useShopperSession();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [scannerState, setScannerState] = useState<"idle" | "starting" | "scanning" | "denied" | "unavailable">("idle");
  const [scanError, setScanError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => { stopRef.current?.(); };
  }, []);

  // Redirect to photo onboarding (which also collects measurements) when no photo in session
  useEffect(() => {
    if (!photo) {
      router.replace("/shopper/photo?returnTo=/shopper");
    }
  }, [photo, router]);

  async function startScanner() {
    setScannerState("starting");
    setScanError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });

      if (!videoRef.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const { BrowserQRCodeReader } = await import("@zxing/browser");
      const reader = new BrowserQRCodeReader();

      setScannerState("scanning");

      const controls = await reader.decodeFromVideoElement(videoRef.current, (result, error) => {
        if (!result) return;
        const text = result.getText();
        if (text === lastScanned) return;
        const itemId = parseSecondLookItemId(text);
        if (itemId) {
          setLastScanned(text);
          controls.stop();
          stopRef.current = null;
          stream.getTracks().forEach((t) => t.stop());
          router.push(`/items/${itemId}`);
        } else {
          setScanError("This QR is not a SecondLook item. Keep scanning…");
          if (!error) setTimeout(() => setScanError(null), 3000);
        }
      });

      stopRef.current = () => {
        try { controls.stop(); } catch { /* ignore */ }
        stream.getTracks().forEach((t) => t.stop());
      };
    } catch (err) {
      if (err instanceof Error && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
        setScannerState("denied");
      } else {
        setScannerState("unavailable");
      }
    }
  }

  function stopScanner() {
    stopRef.current?.();
    stopRef.current = null;
    setScannerState("idle");
  }

  function handleChangePhoto() {
    clearPhoto();
    stopScanner();
    router.push("/shopper/photo?returnTo=/shopper");
  }

  if (!photo) return null;

  return (
    <div className={styles.page}>
      {/* Photo strip */}
      <div className={styles.photoStrip}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.previewUrl} alt="Your photo" className={styles.photoThumb} />
        <span className={styles.photoStripLabel}>Your photo</span>
        <button className={styles.changePhotoBtn} onClick={handleChangePhoto}>
          Change
        </button>
      </div>

      <div className={styles.scanArea}>
        {(scannerState === "scanning" || scannerState === "starting") && (
          <>
            <video ref={videoRef} className={styles.video} playsInline muted autoPlay />
            <div className={styles.overlay}>
              <div className={styles.viewfinder} />
              {scanError && <p className={styles.scanError}>{scanError}</p>}
              {scannerState === "starting" && <p className={styles.scanHint}>Starting camera…</p>}
            </div>
            <button className={styles.stopBtn} onClick={stopScanner}>Stop</button>
          </>
        )}

        {scannerState === "idle" && (
          <div className={styles.idleState}>
            <div className={styles.qrIcon}>📷</div>
            <p className={styles.idleTitle}>Scan a garment tag</p>
            <p className={styles.idleHint}>Point your camera at the QR code on the price tag</p>
            <button className={styles.startBtn} onClick={startScanner}>
              Start camera
            </button>
          </div>
        )}

        {scannerState === "denied" && (
          <div className={styles.errorState}>
            <p className={styles.errorTitle}>Camera access denied</p>
            <p className={styles.errorHint}>Allow camera access in your browser settings, then try again.</p>
            <button className={styles.startBtn} onClick={startScanner}>Try again</button>
          </div>
        )}

        {scannerState === "unavailable" && (
          <div className={styles.errorState}>
            <p className={styles.errorTitle}>Camera unavailable</p>
            <p className={styles.errorHint}>Camera could not be started on this device or browser.</p>
          </div>
        )}
      </div>

      {/* Browse fallback */}
      <div className={styles.browseSection}>
        <h2 className={styles.browseTitle}>Browse demo items</h2>
        <div className={styles.browseList}>
          {seedItems.map((item) => (
            <Link key={item.id} href={`/items/${item.id}`} className={styles.browseItem}>
              <span className={styles.browseItemName}>{item.brand} {item.name}</span>
              <span className={styles.browseItemSize}>{item.labelSize}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
