import { Suspense } from "react";
import { IntakeWizard } from "@/features/intake/IntakeWizard";

export const metadata = { title: "New consignment item · Try the Rack" };

export default function IntakePage() {
  return (
    <Suspense>
      <IntakeWizard />
    </Suspense>
  );
}
