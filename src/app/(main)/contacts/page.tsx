import Link from "next/link";
import { listContacts } from "@/actions/contacts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function ContactsPage() {
  const rows = await listContacts();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contacts</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Trucking companies, dispatch, brokers.
          </p>
        </div>
        <Button asChild>
          <Link href="/contacts/new">New contact</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Directory</CardTitle>
          <CardDescription>{rows.length} contacts</CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No contacts yet.{" "}
              <Link href="/contacts/new" className="underline">
                Add one
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {rows.map((c) => (
                <li key={c.id} className="py-3">
                  <Link
                    href={`/contacts/${c.id}`}
                    className="font-medium hover:underline"
                  >
                    {c.company || c.name || "Contact"}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Badge>{c.role}</Badge>
                    {c.phone ? <span className="text-sm text-zinc-500">{c.phone}</span> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
