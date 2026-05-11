import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteSite, getSite, listSites, updateSite } from "@/actions/sites";
import {
  addMaterial,
  deleteMaterial,
  listMaterials,
} from "@/actions/materials";
import { listSiteHours, saveSiteHours } from "@/actions/hours";
import {
  linkContactToSiteForm,
  listContacts,
  listSiteContactLinks,
  unlinkContact,
} from "@/actions/contacts";
import { listDistancesForSite, deleteDistance } from "@/actions/distances";
import { addSiteNoteForm, listSiteNotes } from "@/actions/notes";
import {
  createSiteShareFromForm,
  listSiteShares,
  revokeSiteShare,
} from "@/actions/shares";
import { listSitePhotos, listSiteDocuments } from "@/actions/uploads";
import { normalizePhone } from "@/lib/dedupe";
import { SiteBlobForms } from "@/components/site-blob-forms";
import { SiteDistancePanel } from "@/components/site-distance-panel";
import { CopyShareUrl } from "@/components/copy-share-url";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function SiteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const site = await getSite(id);
  if (!site) notFound();

  const [
    materials,
    hoursRows,
    contactLinks,
    allContacts,
    dist,
    notes,
    photos,
    docs,
    shares,
    allSites,
  ] = await Promise.all([
    listMaterials(id),
    listSiteHours(id),
    listSiteContactLinks(id),
    listContacts(),
    listDistancesForSite(id),
    listSiteNotes(id),
    listSitePhotos(id),
    listSiteDocuments(id),
    listSiteShares(id),
    listSites(),
  ]);

  const hourByDay = new Map(hoursRows.map((h) => [h.weekday, h]));

  const mapsUrl = site.address
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.address)}`
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
            <Badge>{site.type}</Badge>
            <Badge className="capitalize">{site.status}</Badge>
          </div>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">{site.address || "—"}</p>
          {site.lat != null && site.lng != null ? (
            <p className="text-xs text-zinc-500">
              {site.lat.toFixed(5)}, {site.lng.toFixed(5)}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {mapsUrl ? (
            <Button variant="secondary" asChild>
              <a href={mapsUrl} target="_blank" rel="noreferrer">
                Navigate
              </a>
            </Button>
          ) : null}
          <Button variant="outline" asChild>
            <Link href="/sites">Back</Link>
          </Button>
          <form action={deleteSite.bind(null, id)}>
            <Button type="submit" variant="destructive">
              Delete site
            </Button>
          </form>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit</CardTitle>
          <CardDescription>Save to refresh geocode from address.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateSite.bind(null, id)} className="space-y-4">
            <div className="grid gap-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required defaultValue={site.name} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="type">Type</Label>
              <select
                id="type"
                name="type"
                defaultValue={site.type}
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["pit", "dump", "jobsite", "yard", "shop", "other"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                defaultValue={site.status}
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["active", "inactive", "pending"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" defaultValue={site.address} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                name="tags"
                defaultValue={(site.tags ?? []).join(", ")}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={4}
                defaultValue={site.notes ?? ""}
              />
            </div>
            <Button type="submit">Save changes</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Materials &amp; prices</CardTitle>
          <CardDescription>Price changes log history rows.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form action={addMaterial.bind(null, id)} className="grid gap-2 md:grid-cols-5 md:items-end">
            <div className="grid gap-1 md:col-span-2">
              <Label htmlFor="mname">Material</Label>
              <Input id="mname" name="name" required placeholder="3/4 minus" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="cat">Category</Label>
              <select
                id="cat"
                name="category"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["rock", "sand", "fill", "dump_fee", "other"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="price">Price</Label>
              <Input id="price" name="price" required placeholder="18.50" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="unit">Unit</Label>
              <select
                id="unit"
                name="unit"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["ton", "yard", "load", "hour"].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="stk">Stockpile</Label>
              <select
                id="stk"
                name="stockpileStatus"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["none", "low", "ok", "high"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <Button type="submit">Add material</Button>
            </div>
          </form>

          {materials.length ? (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {materials.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <div>
                    <span className="font-medium">{m.name}</span>{" "}
                    <span className="text-zinc-500">
                      {m.price}/{m.unit} · {m.category} · {m.stockpileStatus}
                    </span>
                  </div>
                  <form action={deleteMaterial.bind(null, id, m.id)}>
                    <Button type="submit" size="sm" variant="ghost">
                      Remove
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No materials yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hours</CardTitle>
          <CardDescription>Weekly schedule.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={saveSiteHours.bind(null, id)} className="space-y-3">
            {DAYS.map((label, weekday) => {
              const h = hourByDay.get(weekday);
              return (
                <div
                  key={weekday}
                  className="grid gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-900 sm:grid-cols-4 sm:items-center"
                >
                  <div className="font-medium">{label}</div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name={`closed_${weekday}`}
                      defaultChecked={h?.closed ?? false}
                    />
                    Closed
                  </label>
                  <Input
                    name={`open_${weekday}`}
                    placeholder="06:00"
                    defaultValue={h?.openTime ?? ""}
                  />
                  <Input
                    name={`close_${weekday}`}
                    placeholder="16:00"
                    defaultValue={h?.closeTime ?? ""}
                  />
                </div>
              );
            })}
            <Button type="submit">Save hours</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contacts</CardTitle>
          <CardDescription>Trucking, dispatch, owners.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            action={linkContactToSiteForm.bind(null, id)}
            className="flex flex-wrap items-end gap-2"
          >
            <div className="grid gap-1">
              <Label htmlFor="cid">Contact</Label>
              <select
                id="cid"
                name="contactId"
                className="h-10 min-w-[200px] rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
                required
              >
                <option value="">Select…</option>
                {allContacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {(c.company || c.name || c.phone || "Contact") + ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="rel">Relationship</Label>
              <select
                id="rel"
                name="relationship"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["owner", "dispatch", "hauler", "foreman"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">Link</Button>
            <Button variant="outline" asChild>
              <Link href="/contacts/new">New contact</Link>
            </Button>
          </form>

          {contactLinks.length ? (
            <ul className="space-y-2 text-sm">
              {contactLinks.map((row) => (
                <li
                  key={row.linkId}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <Link
                      href={`/contacts/${row.contact.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.contact.company || row.contact.name || "Contact"}
                    </Link>
                    <span className="text-zinc-500">
                      {" "}
                      · {row.relationship}
                      {row.contact.phone ? (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            className="underline"
                            href={`tel:${normalizePhone(row.contact.phone)}`}
                          >
                            {row.contact.phone}
                          </a>
                        </>
                      ) : null}
                    </span>
                  </div>
                  <form action={unlinkContact.bind(null, id, row.linkId)}>
                    <Button size="sm" variant="ghost" type="submit">
                      Unlink
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No linked contacts.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Distances</CardTitle>
          <CardDescription>
            Manual miles or OpenRouteService driving distance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SiteDistancePanel
            siteId={id}
            sites={allSites.map((s) => ({ id: s.id, name: s.name }))}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Outbound</p>
              <ul className="mt-2 space-y-1 text-sm">
                {dist.outbound.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <span>{r.otherName}</span>
                    <span className="text-zinc-500">
                      {r.miles ?? "?"} mi · {r.driveMinutes ?? "?"} min · {r.source}
                    </span>
                    <form action={deleteDistance.bind(null, r.id, id)}>
                      <Button size="sm" variant="ghost" type="submit">
                        ×
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Inbound</p>
              <ul className="mt-2 space-y-1 text-sm">
                {dist.inbound.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <span>{r.otherName}</span>
                    <span className="text-zinc-500">
                      {r.miles ?? "?"} mi · {r.driveMinutes ?? "?"} min · {r.source}
                    </span>
                    <form action={deleteDistance.bind(null, r.id, id)}>
                      <Button size="sm" variant="ghost" type="submit">
                        ×
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form action={addSiteNoteForm.bind(null, id)} className="space-y-2">
            <Textarea name="body" rows={3} placeholder="Timestamped note…" />
            <Button type="submit">Add note</Button>
          </form>
          <ul className="space-y-2 text-sm">
            {notes.map((n) => (
              <li key={n.id} className="rounded-md border border-zinc-200 p-2 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">
                  {n.createdAt.toISOString?.() ?? String(n.createdAt)} · {n.userId}
                </p>
                <p className="whitespace-pre-wrap">{n.body}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Photos &amp; documents</CardTitle>
          <CardDescription>
            Requires <code className="text-xs">BLOB_READ_WRITE_TOKEN</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SiteBlobForms siteId={id} />
          {photos.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {photos.map((p) => (
                <a
                  key={p.id}
                  href={p.blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm underline"
                >
                  {p.caption || "Photo"}
                </a>
              ))}
            </div>
          ) : null}
          {docs.length ? (
            <ul className="text-sm">
              {docs.map((d) => (
                <li key={d.id}>
                  <a className="underline" href={d.blobUrl} target="_blank" rel="noreferrer">
                    {d.label}
                    {d.expiresOn ? ` (expires ${d.expiresOn})` : ""}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Share links</CardTitle>
          <CardDescription>Read-only brief for drivers / subs.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            action={createSiteShareFromForm.bind(null, id)}
            className="flex flex-wrap items-end gap-2"
          >
            <div className="grid gap-1">
              <Label htmlFor="slabel">Label</Label>
              <Input id="slabel" name="label" placeholder="Driver brief" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="sexp">Expires (optional)</Label>
              <Input id="sexp" name="expires" type="datetime-local" />
            </div>
            <Button type="submit">Create link</Button>
          </form>

          <ul className="space-y-2 text-sm">
            {shares.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 p-2 dark:border-zinc-800"
              >
                <div>
                  <span className="font-mono text-xs">{s.token}</span>
                  {s.revokedAt ? (
                    <Badge className="ml-2">revoked</Badge>
                  ) : null}
                  {s.label ? (
                    <span className="ml-2 text-zinc-500">{s.label}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!s.revokedAt ? (
                    <CopyShareUrl siteId={id} token={s.token} />
                  ) : null}
                  {!s.revokedAt ? (
                    <form action={revokeSiteShare.bind(null, id, s.id)}>
                      <Button size="sm" variant="destructive" type="submit">
                        Revoke
                      </Button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
