import Link from "next/link";
import { listSites } from "@/actions/sites";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function SitesPage() {
  const rows = await listSites();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sites</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Pits, dumps, job sites, yards, and more.
          </p>
        </div>
        <Button asChild>
          <Link href="/sites/new">New site</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All sites</CardTitle>
          <CardDescription>{rows.length} total</CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No sites yet.{" "}
              <Link href="/sites/new" className="underline">
                Create one
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {rows.map((s) => (
                <li key={s.id} className="py-3">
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
                  <p className="mt-1 text-sm text-zinc-500">{s.address || "—"}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
