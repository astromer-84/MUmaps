"use client";

import { useMemo, useState, useTransition } from "react";
import { closestSitesFrom } from "@/actions/distances";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";

type SiteOpt = { id: string; name: string };

export function ClosestSitesTool({ sites }: { sites: SiteOpt[] }) {
  const options = useMemo(() => sites, [sites]);
  const [origin, setOrigin] = useState(sites[0]?.id ?? "");
  const [kind, setKind] = useState<"pit" | "dump" | "all">("pit");
  const [pending, start] = useTransition();
  const [rows, setRows] = useState<
    { name: string; id: string; miles: number }[] | null
  >(null);
  const [err, setErr] = useState<string | null>(null);

  if (!options.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Closest (straight-line miles)</CardTitle>
          <CardDescription>
            Add sites with addresses so coordinates exist.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-zinc-500">No sites yet.</p>
        </CardContent>
      </Card>
    );
  }

  function run() {
    setErr(null);
    setRows(null);
    if (!origin) return;
    start(async () => {
      const res = await closestSitesFrom(origin, kind);
      if ("error" in res && res.error) {
        setErr(res.error);
        return;
      }
      if ("closest" in res && res.closest) {
        setRows(
          res.closest.map((c) => ({
            id: c.site.id,
            name: c.site.name,
            miles: c.miles,
          }))
        );
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Closest (straight-line miles)</CardTitle>
        <CardDescription>
          Quick screening using coordinates. Add accurate addresses so geocode
          can place pins.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">From site</span>
            <select
              className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
            >
              {options.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Show</span>
            <select
              className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              value={kind}
              onChange={(e) =>
                setKind(e.target.value as "pit" | "dump" | "all")
              }
            >
              <option value="pit">Pits</option>
              <option value="dump">Dumps</option>
              <option value="all">All types</option>
            </select>
          </label>
        </div>
        <Button type="button" onClick={run} disabled={pending || !origin}>
          {pending ? "Calculating…" : "Calculate"}
        </Button>
        {err ? (
          <p className="text-sm text-red-600 dark:text-red-400">{err}</p>
        ) : null}
        {rows?.length ? (
          <ul className="space-y-1 text-sm">
            {rows.map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <Link className="underline" href={`/sites/${r.id}`}>
                  {r.name}
                </Link>
                <span className="text-zinc-500">{r.miles.toFixed(1)} mi</span>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
