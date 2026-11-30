
export default async (req) => {
  const out = (x, s = 200) =>
    Response.json(x, {
      status: s,
      headers: { "Cache-Control": "no-store" }
    });

  if (req.method !== "POST")
    return out({ message: "روش نامعتبر" }, 405);

  try {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if (!url || !key) {
      console.error("Missing Supabase environment variables");
      return out({ message: "خطای تنظیمات سرور" }, 503);
    }

    const raw = await req.text();

    if (raw.length > 4096)
      return out({ message: "درخواست نامعتبر" }, 400);

    let b;
    try {
      b = JSON.parse(raw);
    } catch {
      return out({ message: "درخواست نامعتبر" }, 400);
    }

    const keys = [
      "first_name",
      "last_name",
      "national_code",
      "mobile"
    ];

    if (
      !b ||
      !keys.every(k =>
        typeof b[k] === "string" &&
        b[k].trim().length > 0 &&
        b[k].length <= 100
      ) ||
      b.consent !== true
    ) {
      return out({ message: "اطلاعات را کامل کنید" }, 400);
    }

    const headers = {
      apikey: key,
      "Content-Type": "application/json"
    };

    if (key.startsWith("eyJ")) {
      headers.Authorization = "Bearer " + key;
    }

    const r = await fetch(
      url.replace(/\/+$/, "") +
      "/rest/v1/rpc/register_participant",
      {
        method: "POST",
        headers,
        body: JSON.stringify(
          Object.fromEntries(
            keys.map(k => ["p_" + k, b[k]])
          )
        )
      }
    );

    if (!r.ok) {
      const error = await r.json().catch(() => ({}));

      console.error("Supabase error", {
        status: r.status,
        code: error.code || "unknown"
      });

      return out({
        message: "خطای ارتباط با سامانه"
      }, 503);
    }

    return out(await r.json());

  } catch (error) {
    console.error("Register error:", error.name);
    return out({
      message: "خطای ارتباط با سامانه"
    }, 503);
  }
};
