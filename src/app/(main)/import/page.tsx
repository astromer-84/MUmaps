import Link from "next/link";
import { startImportJobFromForm } from "@/actions/import-ai";
import { importCsvFromForm } from "@/actions/csv-import";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const e = typeof sp.e === "string" ? sp.e : undefined;
  const csv = typeof sp.csv === "string" ? sp.csv : undefined;
  const created = typeof sp.created === "string" ? sp.created : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          AI paste extraction or CSV for sites.
        </p>
      </div>

      {e === "key" ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950">
          Add <code className="text-xs">OPENAI_API_KEY</code> or{" "}
          <code className="text-xs">AI_GATEWAY_API_KEY</code> to enable AI import.
        </p>
      ) : null}
      {e && e !== "key" ? (
        <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm dark:border-red-900 dark:bg-red-950">
          Import failed ({e}). Try again or check logs.
        </p>
      ) : null}
      {csv === "ok" ? (
        <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm dark:border-green-900 dark:bg-green-950">
          CSV import finished. Created {created ?? "?"} rows.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>AI paste</CardTitle>
          <CardDescription>
            Paste emails, notes, or spreadsheet text. You will review rows before
            applying.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={startImportJobFromForm} className="space-y-3">
            <div className="grid gap-1">
              <Label htmlFor="label">Source label</Label>
              <Input
                id="label"
                name="label"
                placeholder="ABC price email / old spreadsheet"
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="raw">Raw text</Label>
              <Textarea id="raw" name="raw" rows={10} required />
            </div>
            <Button type="submit">Extract with AI</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CSV sites</CardTitle>
          <CardDescription>
            Header row: <code className="text-xs">name,type,status,address,notes,tags</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={importCsvFromForm} className="space-y-3">
            <Textarea id="csv" name="csv" rows={8} required />
            <Button type="submit" variant="secondary">
              Import CSV
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-sm text-zinc-500">
        After AI extract, open the job from the redirect, or browse{" "}
        <Link href="/sites" className="underline">
          sites
        </Link>
        .
      </p>
    </div>
  );
}
