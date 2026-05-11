"use client";

import { useState } from "react";
import { submitManualDistance } from "@/actions/distances";
import { OrsDistanceButton } from "@/components/ors-distance-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Opt = { id: string; name: string };

export function SiteDistancePanel({
  siteId,
  sites,
}: {
  siteId: string;
  sites: Opt[];
}) {
  const choices = sites.filter((s) => s.id !== siteId);
  const [toId, setToId] = useState(choices[0]?.id ?? "");

  return (
    <div className="space-y-3">
      <div className="grid gap-1 max-w-md">
        <Label htmlFor={`to-${siteId}`}>To site</Label>
        <select
          id={`to-${siteId}`}
          className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
          value={toId}
          onChange={(e) => setToId(e.target.value)}
        >
          {choices.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <form
        action={submitManualDistance.bind(null, siteId)}
        className="flex flex-wrap items-end gap-2"
      >
        <input type="hidden" name="toSiteId" value={toId} />
        <div className="grid gap-1">
          <Label htmlFor={`mi-${siteId}`}>Miles</Label>
          <Input id={`mi-${siteId}`} name="miles" placeholder="12.4" className="w-28" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`mn-${siteId}`}>Minutes</Label>
          <Input
            id={`mn-${siteId}`}
            name="minutes"
            type="number"
            className="w-24"
          />
        </div>
        <Button type="submit" variant="secondary">
          Save manual
        </Button>
      </form>

      <div className="flex items-center gap-2">
        <OrsDistanceButton fromSiteId={siteId} toSiteId={toId} />
        <span className="text-xs text-zinc-500">
          Uses OpenRouteService when OPENROUTESERVICE_API_KEY is set.
        </span>
      </div>
    </div>
  );
}
