import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localDatabase, serve } from "../scripts/demo.mjs";

test("REST CRUD, server validation, assignment conflicts, restart and empty results", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "logistics-api-"));
  const filename = join(folder, "test.sqlite");
  let db, server, base;
  async function start() {
    db = localDatabase(filename);
    server = serve(db);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = "http://127.0.0.1:" + server.address().port;
  }
  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
  await start();
  t.after(async () => {
    await stop();
    rmSync(folder, { recursive: true, force: true });
  });
  async function req(path, method = "GET", data, expected = 200) {
    const r = await fetch(base + "/api/" + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const body = await r.json();
    assert.equal(r.status, expected, JSON.stringify(body));
    if (expected >= 400) assert.equal(typeof body.error, "string");
    return body;
  }
  const vehicle = {
    model: "Isuzu Test",
    driver: "Demo",
    capacity: 6000,
    plate: "01 T 777 TT",
  };
  const v = await req("vehicles", "POST", vehicle, 201);
  assert.equal((await req("vehicles/" + v.id)).plate, vehicle.plate);
  await req("vehicles", "POST", vehicle, 409);
  await req("vehicles", "POST", { ...vehicle, capacity: -40 }, 422);
  const trip = {
    cargo: "Sinov yuki",
    origin: "Toshkent",
    destination: "Samarqand",
    weight: 5000,
    status: "transit",
    vehicle_id: v.id,
  };
  await req("shipments", "POST", { ...trip, weight: 7000 }, 409);
  await req("shipments", "POST", { ...trip, destination: "Toshkent" }, 422);
  await req("shipments", "POST", { ...trip, vehicle_id: null }, 422);
  const s = await req("shipments", "POST", trip, 201);
  await req("shipments", "POST", trip, 409);
  const brick = await req("shipments", "POST", {
    ...trip, cargo: "G‘isht va yog‘och", status: "waiting", vehicle_id: null,
  }, 201);
  for (const term of ["g'isht", "G’ISHT", "gʻisht", "gʼisht"]) {
    const results = await req("shipments?q=" + encodeURIComponent(term) + "&status=waiting");
    assert.deepEqual(results.map((row) => row.id), [brick.id]);
  }
  await req("shipments/" + brick.id, "DELETE");
  await req("vehicles/" + v.id, "DELETE", undefined, 409);
  await req("vehicles/" + v.id, "PUT", { ...vehicle, capacity: 3000 }, 409);
  const found = await req("shipments?q=sinov&status=transit");
  assert.deepEqual(
    found.map((r) => r.id),
    [s.id],
  );
  assert.equal((await req("vehicles/" + v.id)).busy, 1);
  await req("shipments/" + s.id, "PUT", { ...trip, status: "delivered" });
  await req("vehicles/" + v.id, "PUT", {
    ...vehicle,
    driver: "Yangi haydovchi",
  });
  await stop();
  await start();
  assert.equal((await req("shipments/" + s.id)).driver, "Yangi haydovchi");
  assert.equal((await req("vehicles/" + v.id)).busy, 0);
  await req("shipments/" + s.id, "DELETE");
  await req("vehicles/" + v.id, "DELETE");
  await req("shipments/" + s.id, "GET", undefined, 404);
  await req("vehicles", "PATCH", vehicle, 405);
  await req("shipments?status=unknown", "GET", undefined, 400);
  assert.deepEqual(await req("shipments?q=sinov"), []);
  for (const page of [
    "/",
    "/panel",
    "/yuklar",
    "/avtopark",
    "/xarita",
    "/tahlil",
    "/yuklar/?status=transit",
    "/avtopark/",
  ])
    assert.equal((await fetch(base + page)).status, 200, page);
  assert.equal((await fetch(base + "/mavjud-emas/")).status, 404);
});
