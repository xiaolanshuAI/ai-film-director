import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const workspace = sqliteTable("workspace", {
  id: integer("id").primaryKey(),
  rev: text("rev").notNull()
});
export const briefs=sqliteTable("briefs",{
 id:text("id").primaryKey(),title:text("title").notNull(),kind:text("kind").notNull(),stamp:integer("stamp").notNull(),reply:text("reply")
})
export const renders=sqliteTable("renders",{
 id:text("id").primaryKey(),project:text("project").notNull(),shot:text("shot").notNull(),stamp:integer("stamp").notNull(),params:text("params").notNull(),state:text("state").notNull(),ticket:text("ticket"),link:text("link")
})
