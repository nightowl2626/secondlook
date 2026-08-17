import { Suspense } from "react";
import { RackRunner } from "@/features/rack/RackRunner";

export default function RackPage() {
  return (
    <Suspense>
      <RackRunner />
    </Suspense>
  );
}
