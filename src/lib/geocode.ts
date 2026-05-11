export type GeocodeResult = { lat: number; lng: number; displayName?: string };

/** Nominatim — respect usage policy: cache results, no bulk. */
export async function geocodeAddress(
  address: string
): Promise<GeocodeResult | null> {
  const q = address.trim();
  if (!q) return null;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("q", q);
  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent": "SitesOperationsHub/1.0 (internal ops tool)",
    },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    lat: string;
    lon: string;
    display_name?: string;
  }[];
  const first = data[0];
  if (!first) return null;
  return {
    lat: Number(first.lat),
    lng: Number(first.lon),
    displayName: first.display_name,
  };
}
