export type OrsRouteSummary = {
  miles: number;
  minutes: number;
};

/** OpenRouteService driving distance (requires API key). */
export async function getDrivingRoute(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): Promise<OrsRouteSummary | null> {
  const key = process.env.OPENROUTESERVICE_API_KEY;
  if (!key) return null;
  const body = {
    coordinates: [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ],
  };
  const res = await fetch(
    "https://api.openrouteservice.org/v2/directions/driving-car",
    {
      method: "POST",
      headers: {
        Authorization: key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) return null;
  const json = (await res.json()) as {
    routes?: { summary: { distance: number; duration: number } }[];
  };
  const summary = json.routes?.[0]?.summary;
  if (!summary) return null;
  const miles = summary.distance / 1609.34;
  const minutes = Math.round(summary.duration / 60);
  return { miles, minutes };
}
