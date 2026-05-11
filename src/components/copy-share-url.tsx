"use client";

import { Button } from "@/components/ui/button";

export function CopyShareUrl({
  siteId,
  token,
}: {
  siteId: string;
  token: string;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      onClick={() => {
        const url = `${window.location.origin}/sites/${siteId}/share/${token}`;
        void navigator.clipboard.writeText(url);
      }}
    >
      Copy link
    </Button>
  );
}
