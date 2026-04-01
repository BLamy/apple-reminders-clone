import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import type { reminderLists, reminders } from './schema';

export type ReminderList = InferSelectModel<typeof reminderLists>;
export type NewReminderList = InferInsertModel<typeof reminderLists>;
export type Reminder = InferSelectModel<typeof reminders>;
export type NewReminder = InferInsertModel<typeof reminders>;
