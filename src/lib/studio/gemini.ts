type GeminiPart = {
  text?: string;
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; mimeType?: string; data?: string };
};

type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
  error?: { message?: string };
};

function apiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() ?? "";
}

export function geminiConfigured(): boolean {
  return Boolean(apiKey());
}

function textModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

function imageModel(): string {
  return process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
}

async function generate(
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<GeminiResponse> {
  const key = apiKey();
  if (!key) throw new Error("GEMINI_API_KEY を設定してください。");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    },
  );
  const payload = (await response.json().catch(() => null)) as GeminiResponse | null;
  if (!response.ok) {
    const detail = payload?.error?.message || response.statusText;
    throw new Error(`Gemini error ${response.status}: ${detail.slice(0, 300)}`);
  }
  return payload ?? {};
}

function textFrom(payload: GeminiResponse): string {
  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((part) => part.text ?? "")
    .join("\n")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  return text;
}

export async function geminiText(system: string, user: string): Promise<string> {
  const contents = [{ role: "user", parts: [{ text: user }] }];
  const withSearch = {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    tools: [{ google_search: {} }],
  };
  try {
    return textFrom(await generate(textModel(), withSearch, 45000));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("Gemini error 400")) throw error;
  }
  return textFrom(
    await generate(
      textModel(),
      {
        systemInstruction: { parts: [{ text: system }] },
        contents,
      },
      45000,
    ),
  );
}

export async function geminiImage(prompt: string): Promise<{ bytes: Buffer; mime: string }> {
  const payload = await generate(
    imageModel(),
    {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Photorealistic documentary photograph. No text, no watermark, no logo, no caption, no identifiable person's face. Natural light. ${prompt}`,
            },
          ],
        },
      ],
      generationConfig: { responseModalities: ["IMAGE"] },
    },
    25000,
  );
  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    const inline = part.inlineData ?? part.inline_data;
    const data = inline?.data;
    if (!data) continue;
    const mime =
      part.inlineData?.mimeType ||
      part.inline_data?.mime_type ||
      part.inline_data?.mimeType ||
      "image/png";
    return { bytes: Buffer.from(data, "base64"), mime };
  }
  throw new Error("Gemini returned no image.");
}
