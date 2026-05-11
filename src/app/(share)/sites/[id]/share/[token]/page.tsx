import { notFound } from "next/navigation";
import { getShareAccess } from "@/actions/shares";
import { getDb, sites } from "@/db";
import { eq } from "drizzle-orm";
import { listMaterials } from "@/actions/materials";
import { listSiteHours } from "@/actions/hours";
import { listSiteContactLinks } from "@/actions/contacts";
import { normalizePhone } from "@/lib/dedupe";
import { Badge } from "@/components/ui/badge";

export default async function PublicSiteSharePage({
  params,
}: {
  params: Promise<{ id: string; token: string }>;
}) {
  const { id, token } = await params;
  const access = await getShareAccess(id, token);
  if (!access) notFound();

  const db = getDb();
  const [site] = await db.select().from(sites).where(eq(sites.id, id)).limit(1);
  if (!site) notFound();

  const [materials, hours, links] = await Promise.all([
    listMaterials(id),
    listSiteHours(id),
    listSiteContactLinks(id),
  ]);

  const mapsUrl = site.address
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.address)}`
    : null;

  return (
    <div className="space-y-6 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div>
        <p className="text-xs text-zinc-500">Shared site brief</p>
        <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge>{site.type}</Badge>
          <Badge className="capitalize">{site.status}</Badge>
        </div>
        <p className="mt-3 text-zinc-700 dark:text-zinc-300">{site.address}</p>
        {mapsUrl ? (
          <a
            className="mt-2 inline-block text-sm font-medium underline"
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open in Maps
          </a>
        ) : null}
      </div>

      {site.notes ? (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Notes
          </h2>
          <p className="mt-1 whitespace-pre-wrap text-sm">{site.notes}</p>
        </section>
      ) : null}

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Materials
        </h2>
        {materials.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {materials.map((m) => (
              <li key={m.id}>
                <span className="font-medium">{m.name}</span>{" "}
                <span className="text-zinc-500">
                  {m.price}/{m.unit} · {m.category}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-zinc-500">No materials listed.</p>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Hours
        </h2>
        <ul className="mt-2 space-y-1 text-sm">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => {
            const h = hours.find((x) => x.weekday === i);
            return (
              <li key={d}>
                <span className="font-medium">{d}:</span>{" "}
                {h?.closed
                  ? "Closed"
                  : h?.openTime && h?.closeTime
                    ? `${h.openTime}–${h.closeTime}`
                    : "—"}
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Contacts
        </h2>
        {links.length ? (
          <ul className="mt-2 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.linkId}>
                <div className="font-medium">
                  {l.contact.company || l.contact.name || "Contact"}
                </div>
                <div className="text-zinc-500">{l.relationship}</div>
                {l.contact.phone ? (
                  <a
                    className="underline"
                    href={`tel:${normalizePhone(l.contact.phone)}`}
                  >
                    {l.contact.phone}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-zinc-500">No contacts linked.</p>
        )}
      </section>
    </div>
  );
}
