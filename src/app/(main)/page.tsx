import Link from "next/link";
import { listSites } from "@/actions/sites";
import { DashboardAsk } from "@/components/dashboard-ask";
import { ClosestSitesTool } from "@/components/closest-sites-tool";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function DashboardPage() {
  const recent = (await listSites()).slice(0, 8);
  const allForClosest = await listSites();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Recent sites and quick tools.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/sites/new">New site</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/import">Import</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardAsk />
        <ClosestSitesTool
          sites={allForClosest.map((s) => ({ id: s.id, name: s.name }))}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent sites</CardTitle>
          <CardDescription>Updated most recently first.</CardDescription>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No sites yet.{" "}
              <Link href="/sites/new" className="underline">
                Create one
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {recent.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <Link
                      href={`/sites/${s.id}`}
                      className="font-medium hover:underline"
                    >
                      {s.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Badge>{s.type}</Badge>
                      <Badge className="capitalize">{s.status}</Badge>
                    </div>
                  </div>
                  <span className="max-w-xs truncate text-sm text-zinc-500">
                    {s.address || "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
