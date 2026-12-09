const BATCHES = 4;

export default async () => {
  const site = (process.env.URL || process.env.DEPLOY_PRIME_URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET?.trim();
  if (!site || !secret) {
    return new Response("Set URL and CRON_SECRET.", { status: 500 });
  }

  let topped = 0;
  try {
    const top = await fetch(`${site}/api/studio/stock/top-up`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (top.ok) {
      const payload = JSON.parse(await top.text());
      topped = Number(payload.added) || 0;
    }
  } catch {
    topped = 0;
  }

  let added = 0;
  for (let index = 0; index < BATCHES; index += 1) {
    const response = await fetch(`${site}/api/studio/stock/replenish`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ count: 5 }),
    });
    const text = await response.text();
    if (!response.ok) {
      return new Response(text, { status: response.status });
    }
    try {
      const payload = JSON.parse(text);
      added += Number(payload.added) || 0;
    } catch {
      return new Response(text, { status: 500 });
    }
  }

  return new Response(JSON.stringify({ added, topped }), {
    headers: { "Content-Type": "application/json" },
  });
};

export const config = {
  // Live deploy schedule. 02:00, 06:00, 11:00, 16:00, and 21:00 UTC.
  schedule: "0 2,6,11,16,21 * * *",
};
