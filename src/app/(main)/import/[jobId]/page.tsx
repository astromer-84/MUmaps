import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getImportJob,
  listImportItemsForJob,
  getDuplicateHintsForJob,
} from "@/actions/import-ai";
import { applyImportItem, skipImportItem } from "@/actions/import-apply";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function ImportJobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const job = await getImportJob(jobId);
  if (!job) notFound();
  const items = await listImportItemsForJob(jobId);
  const hints = await getDuplicateHintsForJob(jobId);
  const hintById = new Map(hints.map((h) => [h.itemId, h.matches]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import job</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {job.sourceLabel ?? "Untitled"} · {items.length} rows
        </p>
        <Button variant="outline" className="mt-2" asChild>
          <Link href="/import">Back</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Review</CardTitle>
          <CardDescription>
            Apply creates records. Skip leaves the row rejected.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((it) => (
            <div
              key={it.id}
              className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{it.targetType}</Badge>
                  <span className="text-zinc-500">conf {it.confidence}</span>
                  <Badge className="capitalize">{it.status}</Badge>
                </div>
                <div className="flex gap-2">
                  {it.status === "pending" ? (
                    <>
                      <form action={applyImportItem.bind(null, it.id)}>
                        <Button size="sm" type="submit">
                          Apply
                        </Button>
                      </form>
                      <form action={skipImportItem.bind(null, it.id)}>
                        <Button size="sm" variant="secondary" type="submit">
                          Skip
                        </Button>
                      </form>
                    </>
                  ) : null}
                </div>
              </div>
              <pre className="mt-2 max-h-40 overflow-auto rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-900">
                {JSON.stringify(it.proposedData, null, 2)}
              </pre>
              {hintById.get(it.id)?.length ? (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                  Possible duplicates:{" "}
                  {hintById
                    .get(it.id)!
                    .map((m) => m.label)
                    .join(" · ")}
                </p>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
