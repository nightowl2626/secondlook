"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ConsignmentItem } from "@/types/inventory";
import { useShopperSession } from "@/features/shopper/useShopperSession";
import { useShopperPersistenceContext } from "@/features/shopper/ShopperPersistenceProvider";
import { useRack } from "@/features/rack/useRack";
import { useVtoTask } from "./useVtoTask";
import { VtoProgress } from "@/components/vto/VtoProgress";
import { VtoResult } from "@/components/vto/VtoResult";
import { VtoError } from "@/components/vto/VtoError";
import styles from "./SingleItemVto.module.css";

type Props = { item: ConsignmentItem; referenceBlob?: Blob };

export function SingleItemVto({ item, referenceBlob }: Props) {
  const { photo } = useShopperSession();
  const { state, start, retry: _retry, reset } = useVtoTask();
  const { state: rackState, addItem, removeItem } = useRack();
  const { measurements, addToFittingRoom, addSkipped } = useShopperPersistenceContext();
  const router = useRouter();

  const inRack = !!rackState.byItemId[item.id];

  const returnTo = `/items/${item.id}`;
  const photoOnboardingHref = `/shopper/photo?returnTo=${returnTo}`;

  async function handleStart() {
    if (!photo) return;
    await start({ item, shopperFile: photo.file, referenceBlob });
  }

  function handleFittingRoom() {
    addToFittingRoom(item.id);
  }

  function handleSkip() {
    addSkipped(item.id);
  }

  if (state.phase === "processing" || state.phase === "submitting") {
    return <VtoProgress />;
  }

  if (state.phase === "success") {
    return (
      <VtoResult
        resultUrl={state.resultUrl}
        item={item}
        measurements={measurements}
        onFittingRoom={handleFittingRoom}
        onSkip={handleSkip}
        onBrowse={() => router.push("/shopper")}
      />
    );
  }

  if (state.phase === "error" || state.phase === "timeout") {
    const message =
      state.phase === "timeout"
        ? "The virtual try-on is taking too long. Please try again."
        : (state as { message: string }).message;
    return (
      <VtoError
        message={message}
        onRetry={() => {
          reset();
        }}
      />
    );
  }

  const rackToggle = inRack ? (
    <button className={styles.rackBtn} onClick={() => removeItem(item.id)}>
      In my rack — remove
    </button>
  ) : (
    <button className={styles.rackBtn} onClick={() => addItem(item.id)}>
      Add to my rack
    </button>
  );

  if (!photo) {
    return (
      <div className={styles.noPhoto}>
        <Link
          href={photoOnboardingHref}
          className={styles.tryBtn}
          aria-label="Try it on"
        >
          Try it on
        </Link>
        {rackToggle}
        <p className={styles.hint}>Upload one photo to virtually try this on.</p>
      </div>
    );
  }

  return (
    <div className={styles.hasPhoto}>
      <button className={styles.tryBtn} onClick={handleStart}>
        Try it on
      </button>
      {rackToggle}
    </div>
  );
}
