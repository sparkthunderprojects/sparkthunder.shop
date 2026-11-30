import { appHome } from "@/lib/app-api";

/** Store identity, categories and the home shelves for the mobile app. Public, read-only, this store only. */
export async function GET() {
  return Response.json(await appHome(), { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300", "Access-Control-Allow-Origin": "*" } });
}
