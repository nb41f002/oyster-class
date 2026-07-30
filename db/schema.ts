import { mysqlTable, serial, varchar, mediumtext, bigint, timestamp, index } from "drizzle-orm/mysql-core";

export const rooms = mysqlTable(
  "rooms",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 12 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    state: mediumtext("state").notNull(),
    version: bigint("version", { mode: "number", unsigned: true }).notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [index("idx_rooms_code").on(t.code)],
);

export type Room = typeof rooms.$inferSelect;
