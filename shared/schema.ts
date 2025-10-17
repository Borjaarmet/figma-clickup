import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Job runs table for audit log and batch re-runs
export const jobRuns = pgTable("job_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  client: text("client").notNull(),
  project: text("project").notNull(),
  slot: text("slot").notNull(),
  figmaData: jsonb("figma_data").notNull(), // Store Figma JSON for re-runs
  spaceId: text("space_id"),
  listId: text("list_id"),
  syncStatus: text("sync_status").notNull().default("pending"), // pending, synced, failed
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertJobRunSchema = createInsertSchema(jobRuns).omit({
  id: true,
  createdAt: true,
});

export type InsertJobRun = z.infer<typeof insertJobRunSchema>;
export type JobRun = typeof jobRuns.$inferSelect;

// Task results table for tracking created tasks
export const taskResults = pgTable("task_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobRuns.id, { onDelete: "cascade" }),
  clickupTaskId: text("clickup_task_id").notNull(),
  taskName: text("task_name").notNull(),
  taskUrl: text("task_url").notNull(),
  taskStatus: text("task_status").default("To Do"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertTaskResultSchema = createInsertSchema(taskResults).omit({
  id: true,
  createdAt: true,
});

export type InsertTaskResult = z.infer<typeof insertTaskResultSchema>;
export type TaskResult = typeof taskResults.$inferSelect;
