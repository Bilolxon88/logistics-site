const fleet = [
  ["Volvo FH 500", "J. Karimov", "01 A 240 YA", 20000],
  ["MAN TGX", "S. Akbarov", "30 B 108 YA", 18000],
  ["Isuzu NPR", "A. Nazarov", "80 C 412 YA", 5000],
  ["Mercedes Actros", "B. Aliyev", "85 D 706 YA", 22000],
  ["Isuzu FVR", "M. Umarov", "25 E 582 YA", 10000],
  ["DAF XF", "O. Zokirov", "10 F 933 YA", 16000],
];
const trips = [
  ["To‘qimachilik mahsulotlari", "Samarqand", "Buxoro", 4200, "delivered", 2],
  ["Sopol idishlar", "Buxoro", "Navoiy", 1800, "delivered", 3],
  ["Ehtiyot qismlar", "Jizzax", "Toshkent", 3200, "delivered", 5],
  ["Ofis mebellari", "Toshkent", "Guliston", 2800, "delivered", 1],
  ["Don mahsulotlari", "Qarshi", "Buxoro", 8600, "delivered", 4],
  ["Qadoqlangan oziq-ovqat", "Guliston", "Jizzax", 3400, "delivered", 3],
  ["Paxta tolasi", "Navoiy", "Samarqand", 7500, "waiting", null],
  ["Qurilish materiallari", "Buxoro", "Navoiy", 12500, "transit", 2],
  ["Uy jihozlari", "Jizzax", "Qarshi", 4600, "waiting", null],
  ["Meva-sabzavot", "Samarqand", "Buxoro", 3600, "transit", 3],
  ["Elektr jihozlari", "Toshkent", "Jizzax", 5200, "waiting", null],
  ["To‘qimachilik mahsulotlari", "Toshkent", "Samarqand", 8400, "transit", 1],
];
export async function seed(db) {
  if (await db.prepare("SELECT key FROM settings WHERE key='demo-v1'").first())
    return;
  const missing =
    " WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='demo-v1')";
  const statements = [
    ...fleet.map((row) =>
      db
        .prepare(
          "INSERT INTO vehicles(model,driver,plate,capacity) SELECT ?,?,?,?" +
            missing,
        )
        .bind(...row),
    ),
    ...trips.map((row) =>
      db
        .prepare(
          "INSERT INTO shipments(cargo,origin,destination,weight,status,vehicle_id) SELECT ?,?,?,?,?,?" +
            missing,
        )
        .bind(...row),
    ),
    db.prepare("INSERT OR IGNORE INTO settings(key) VALUES('demo-v1')"),
  ];
  await db.batch(statements);
}
