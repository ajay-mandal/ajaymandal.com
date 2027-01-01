import { makeRouteHandler } from "@keystatic/next/route-handler";
import { KEYSTATIC_ENABLED } from "@/lib/keystatic";
import config from "@/keystatic.config";

// Local storage has no login, so these handlers must never exist in production without GitHub storage.
const disabled = async () => new Response("Not Found", { status: 404 });

export const { GET, POST } = KEYSTATIC_ENABLED
  ? makeRouteHandler({ config })
  : { GET: disabled, POST: disabled };
