import { sql } from "drizzle-orm";
import {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const vehicles = sqliteTable("vehicles", {
  id: integer().primaryKey({ autoIncrement: true }),
  model: text().notNull(),
  plate: text().notNull().unique(),
  capacity: integer().notNull(),
  driver: text().notNull(),
});
export const shipments = sqliteTable(
  "shipments",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    cargo: text().notNull(),
    origin: text().notNull(),
    destination: text().notNull(),
    weight: integer().notNull(),
    status: text().notNull(),
    vehicle_id: integer().references(() => vehicles.id, {
      onDelete: "restrict",
    }),
  },
  (table) => [
    uniqueIndex("one_active_trip")
      .on(table.vehicle_id)
      .where(sql`status = 'transit'`),
  ],
);
export const settings = sqliteTable("settings", { key: text().primaryKey() });
