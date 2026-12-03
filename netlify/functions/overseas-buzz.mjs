const ROUNDS = 6;

export default async () => {
  const site = (process.env.URL || process.env.DEPLOY_PRIME_URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET?.trim();
  if (!site || !secret) {
    return new Response("Set URL and CRON_SECRET.", { status: 500 });
  }

  let added = 0;
  let checked = 0;
  for (let index = 0; index < ROUNDS; index += 1) {
    const response = await fetch(`${site}/api/studio/overseas`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ limit: 3 }),
    });
    const text = await response.text();
    if (!response.ok) return new Response(text, { status: response.status });
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      return new Response(text, { status: 500 });
    }
    added += Number(payload.added) || 0;
    checked += Number(payload.checked) || 0;
    if (!payload.checked || !payload.remaining || payload.rateLimited) break;
  }

  return new Response(JSON.stringify({ added, checked }), {
    headers: { "Content-Type": "application/json" },
  });
};

// 00:15 and 12:15 UTC = 09:15 and 21:15 JST.
export const config = {
  schedule: "15 0,12 * * *",
};
