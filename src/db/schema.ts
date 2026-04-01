import { pgTable, serial, text, boolean, timestamp, integer } from 'drizzle-orm/pg-core';

export const reminderLists = pgTable('reminder_lists', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color').notNull().default('#007AFF'),
  icon: text('icon').notNull().default('list'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const reminders = pgTable('reminders', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  notes: text('notes'),
  completed: boolean('completed').notNull().default(false),
  flagged: boolean('flagged').notNull().default(false),
  priority: integer('priority').notNull().default(0), // 0=none, 1=low, 2=medium, 3=high
  dueDate: timestamp('due_date', { withTimezone: true }),
  listId: integer('list_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
