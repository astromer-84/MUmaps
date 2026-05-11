"use client";

import { useTransition } from "react";
import { submitOrsDistance } from "@/actions/distances";
import { Button } from "@/components/ui/button";

export function OrsDistanceButton({
  fromSiteId,
  toSiteId,
}: {
  fromSiteId: string;
  toSiteId: string;
}) {
  const [pending, start] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      disabled={pending || !toSiteId}
      onClick={() => {
        start(async () => {
          const fd = new FormData();
          fd.set("toSiteId", toSiteId);
          const res = await submitOrsDistance(fromSiteId, fd);
          if (res && "error" in res && res.error) {
            window.alert(res.error);
          }
        });
      }}
    >
      {pending ? "Routing…" : "ORS drive"}
    </Button>
  );
}
