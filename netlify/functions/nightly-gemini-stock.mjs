export default async () => {
  const site = (process.env.URL || process.env.DEPLOY_PRIME_URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET?.trim();
  if (!site || !secret) {
    return new Response("Set URL and CRON_SECRET.", { status: 500 });
  }

  const response = await fetch(`${site}/api/studio/stock/gemini`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  const text = await response.text();
  if (!response.ok) return new Response(text, { status: response.status });
  return new Response(text, { headers: { "Content-Type": "application/json" } });
};

export const config = {
  schedule: "30 17 * * *",
};
