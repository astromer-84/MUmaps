import Link from "next/link";
import { notFound } from "next/navigation";
import { getContact, listSitesForContact, updateContact } from "@/actions/contacts";
import { normalizePhone } from "@/lib/dedupe";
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

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const c = await getContact(id);
  if (!c) notFound();
  const linked = await listSitesForContact(id);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {c.company || c.name || "Contact"}
          </h1>
          {c.phone ? (
            <a className="text-sm underline" href={`tel:${normalizePhone(c.phone)}`}>
              {c.phone}
            </a>
          ) : null}
        </div>
        <Button variant="outline" asChild>
          <Link href="/contacts">Back</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateContact.bind(null, id)} className="space-y-4">
            <div className="grid gap-1">
              <Label htmlFor="company">Company</Label>
              <Input id="company" name="company" defaultValue={c.company ?? ""} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={c.name ?? ""} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={c.phone ?? ""} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={c.email ?? ""}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                defaultValue={c.role}
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["trucking", "broker", "operator", "customer", "other"].map(
                  (r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="truckCount">Truck count</Label>
              <Input
                id="truckCount"
                name="truckCount"
                type="number"
                min={0}
                defaultValue={c.truckCount ?? ""}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="equipment">Equipment</Label>
              <Textarea
                id="equipment"
                name="equipment"
                rows={2}
                defaultValue={c.equipment ?? ""}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="hourlyRate">Hourly rate</Label>
              <Input
                id="hourlyRate"
                name="hourlyRate"
                defaultValue={c.hourlyRate ?? ""}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={3}
                defaultValue={c.notes ?? ""}
              />
            </div>
            <Button type="submit">Save</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Linked sites</CardTitle>
          <CardDescription>Relationship shown per site record.</CardDescription>
        </CardHeader>
        <CardContent>
          {linked.length ? (
            <ul className="space-y-2 text-sm">
              {linked.map(({ site, relationship }) => (
                <li key={site.id}>
                  <Link className="font-medium underline" href={`/sites/${site.id}`}>
                    {site.name}
                  </Link>{" "}
                  <span className="text-zinc-500">· {relationship}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Not linked to any site yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
