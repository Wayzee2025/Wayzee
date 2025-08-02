import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
} from "drizzle-orm/pg-core";

// Session storage table.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  location: varchar("location"),
  values: jsonb("values"),
  blockers: jsonb("blockers"),
  primaryGoal: varchar("primary_goal"),
  subscriptionStatus: varchar("subscription_status").default("trial"),
  trialStartDate: timestamp("trial_start_date"),
  trialEndDate: timestamp("trial_end_date"),
  onboardingComplete: varchar("onboarding_complete").default("false"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hero responses table for capturing future vision inputs
export const heroResponses = pgTable("hero_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  questionType: varchar("question_type").notNull(), // "what_see", "how_feel", "next_step"
  response: text("response").notNull(),
  sentiment: varchar("sentiment"), // AI-analyzed sentiment
  keywords: jsonb("keywords"), // AI-extracted keywords
  confidenceLevel: varchar("confidence_level"), // user's confidence in their response
  createdAt: timestamp("created_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type HeroResponse = typeof heroResponses.$inferSelect;
export type InsertHeroResponse = typeof heroResponses.$inferInsert;