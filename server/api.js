import {
  cities,
  normalizeSearchApostrophes,
  searchApostrophes,
  statuses,
  shipmentFields,
  vehicleFields,
} from "../public/domain.js";
import { seed } from "./seed.js";

class InputError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new InputError(status, message);
};
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const fleetView =
  "SELECT v.*, EXISTS(SELECT 1 FROM shipments s WHERE s.vehicle_id=v.id AND s.status='transit') AS busy FROM vehicles v";
const tripView =
  "SELECT s.*, v.model, v.plate, v.driver FROM shipments s LEFT JOIN vehicles v ON v.id=s.vehicle_id";
const prepare = (db, query, params) =>
  params.length ? db.prepare(query).bind(...params) : db.prepare(query);
function searchColumn(column) {
  return searchApostrophes.reduce(
    (sql, mark) => "replace(" + sql + ", char(" + mark.codePointAt(0) + "), char(39))",
    "lower(" + column + ")",
  );
}
const labels = {
  weight: "Yuk og‘irligi", capacity: "Transport sig‘imi", vehicle_id: "Transport raqami",
  cargo: "Yuk nomi", origin: "Jo‘natish shahri", destination: "Manzil shahri",
  model: "Transport modeli", driver: "Haydovchi", plate: "Davlat raqami", status: "Holat"
};

function validate(body, vehicle) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail(400, "JSON obyekt yuboring.");
  const fields = vehicle ? vehicleFields : shipmentFields;
  if (Object.keys(body).some((key) => !fields.includes(key)))
    fail(400, "So‘rovda noma’lum maydon bor.");
  const clean = {};
  const number = (key) => {
    const value = body[key];
    if (!Number.isSafeInteger(value) || value < 1 || value > 1000000)
      fail(422, labels[key] + " musbat butun son bo‘lishi kerak (1–1 000 000).");
    return value;
  };
  for (const key of fields) {
    if (key === "vehicle_id") {
      clean[key] = body[key] == null ? null : number(key);
    } else if (key === "capacity" || key === "weight") clean[key] = number(key);
    else {
      if (
        typeof body[key] !== "string" ||
        !body[key].trim() ||
        body[key].trim().length > 100
      )
        fail(422, labels[key] + " maydoniga 1–100 ta belgi kiriting.");
      clean[key] = body[key].trim();
    }
  }
  if (vehicle) {
    clean.plate = clean.plate.toUpperCase().replace(/\s+/g, " ");
    if (!/^[A-Z0-9][A-Z0-9 -]{2,15}$/.test(clean.plate))
      fail(422, "Davlat raqamiga 3–16 ta harf va raqam kiriting.");
  } else {
    if (!cities.includes(clean.origin) || !cities.includes(clean.destination))
      fail(422, "Shaharni ro‘yxatdan tanlang.");
    if (clean.origin === clean.destination)
      fail(422, "Jo‘natish va manzil shaharlari turlicha bo‘lishi kerak.");
    if (!Object.hasOwn(statuses, clean.status))
      fail(422, "Yuk holati noto‘g‘ri.");
    if (clean.status !== "waiting" && !clean.vehicle_id)
      fail(422, "Reys uchun transport tanlang.");
  }
  return clean;
}

export async function handleApi(request, db) {
  try {
    const url = new URL(request.url);
    const match = /^\/api\/(vehicles|shipments)(?:\/([1-9]\d*))?\/?$/.exec(
      url.pathname,
    );
    if (!match) fail(404, "API manzili topilmadi.");
    const [, table, rawId] = match;
    const vehicle = table === "vehicles";
    const id = rawId ? Number(rawId) : null;
    const methods = id ? ["GET", "PUT", "DELETE"] : ["GET", "POST"];
    if (!methods.includes(request.method))
      return json({ error: "Usul qo‘llab-quvvatlanmaydi." }, 405, {
        Allow: methods.join(", "),
      });
    if (
      request.method !== "GET" &&
      request.headers.has("origin") &&
      request.headers.get("origin") !== url.origin
    )
      fail(403, "Boshqa saytdan yozish taqiqlangan.");
    await seed(db);
    const view = vehicle ? fleetView : tripView;
    const get = (key) =>
      db
        .prepare("SELECT * FROM (" + view + ") WHERE id=?")
        .bind(key)
        .first();
    if (id && !(await get(id))) fail(404, "Yozuv topilmadi.");
    if (request.method === "GET") {
      if (id) return json(await get(id));
      const where = [],
        params = [];
      const q = url.searchParams.get("q")?.trim();
      if (q) {
        const columns = vehicle
          ? ["model", "plate", "driver"]
          : [
              "cargo",
              "origin",
              "destination",
              "plate",
              "driver",
              "'YK-' || printf('%04d', id)",
            ];
        where.push(
          "(" +
            columns
              .map((col) => "instr(" + searchColumn(col) + ",lower(?))>0")
              .join(" OR ") +
            ")",
        );
        const term = normalizeSearchApostrophes(q);
        params.push(...columns.map(() => term));
      }
      const status = url.searchParams.get("status");
      if (status) {
        if (
          vehicle
            ? !["free", "busy"].includes(status)
            : !Object.hasOwn(statuses, status)
        )
          fail(400, "Filtr qiymati noto‘g‘ri.");
        where.push(vehicle ? "busy=?" : "status=?");
        params.push(vehicle ? Number(status === "busy") : status);
      }
      const sql =
        "SELECT * FROM (" +
        view +
        ")" +
        (where.length ? " WHERE " + where.join(" AND ") : "") +
        " ORDER BY id DESC";
      return json((await prepare(db, sql, params).all()).results);
    }
    if (request.method === "DELETE") {
      const row = await db
        .prepare("DELETE FROM " + table + " WHERE id=? RETURNING id")
        .bind(id)
        .first();
      if (!row) fail(404, "Yozuv topilmadi.");
      return json({ deleted: row.id });
    }
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      fail(415, "Content-Type application/json bo‘lishi kerak.");
    const raw = await request.text();
    if (raw.length > 8192) fail(413, "So‘rov juda katta.");
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      fail(400, "JSON sintaksisi xato.");
    }
    const clean = validate(body, vehicle);
    const fields = Object.keys(clean);
    const values = Object.values(clean);
    let guard = "1",
      guardValues = [];
    if (!vehicle && clean.vehicle_id) {
      guard = "EXISTS(SELECT 1 FROM vehicles WHERE id=? AND capacity>=?)";
      guardValues = [clean.vehicle_id, clean.weight];
    }
    if (vehicle && id) {
      guard =
        "NOT EXISTS(SELECT 1 FROM shipments WHERE vehicle_id=? AND weight>?)";
      guardValues = [id, clean.capacity];
    }
    const sql = id
      ? "UPDATE " +
        table +
        " SET " +
        fields.map((k) => k + "=?").join(",") +
        " WHERE id=? AND " +
        guard
      : "INSERT INTO " +
        table +
        "(" +
        fields.join(",") +
        ") SELECT " +
        fields.map(() => "?").join(",") +
        " WHERE " +
        guard;
    const params = [...values, ...(id ? [id] : []), ...guardValues];
    const result = await prepare(db, sql + " RETURNING id", params).first();
    if (!result)
      fail(
        409,
        "Transport mavjudligini va uning sig‘imi yuk og‘irligiga yetishini tekshiring.",
      );
    return json(
      await get(result.id),
      id ? 200 : 201,
      id ? {} : { Location: "/api/" + table + "/" + result.id },
    );
  } catch (error) {
    if (error instanceof InputError)
      return json({ error: error.message }, error.status);
    const reason = String(error.message);
    if (/UNIQUE.*shipments\.vehicle_id/i.test(reason))
      return json({ error: "Bu transport boshqa faol reysda." }, 409);
    if (/UNIQUE.*vehicles\.plate/i.test(reason))
      return json({ error: "Bu davlat raqami avval kiritilgan." }, 409);
    if (/FOREIGN KEY/i.test(reason))
      return json(
        {
          error:
            "Transport yuk bilan bog‘langan. Avval yuk yozuvini tahrirlang.",
        },
        409,
      );
    console.error("Logistics & Mobility database operation failed", reason);
    return json(
      { error: "Ma’lumotlar bazasiga ulanib bo‘lmadi. Qayta urinib ko‘ring." },
      500,
    );
  }
}
