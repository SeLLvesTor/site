export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const prompt = (body?.prompt || "").trim();
  if (!prompt) {
    return Response.json({ error: "Пустой запрос" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "На сервере не задана переменная GEMINI_API_KEY" },
      { status: 500 }
    );
  }

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    "Ответь кратко, точно и по делу на русском языке (3-5 предложений). " +
                    "Не называй старые таблицы или редакции актуальными на текущий момент, если не уверен в дате. " +
                    "Формулы пиши аккуратно в $...$, без \\% внутри долларов.\n\n" +
                    `Вопрос: ${prompt}`,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      return Response.json(
        { error: data?.error?.message || `Ошибка API (${res.status})` },
        { status: res.status }
      );
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      "Не удалось получить текст ответа.";

    return Response.json({ text });
  } catch (err) {
    return Response.json(
      { error: "Сбой соединения с API: " + (err?.message || "неизвестно") },
      { status: 502 }
    );
  }
};
