// Inlined migration — avoids Metro needing to bundle .sql files
const migration0000 = `
CREATE TABLE \`budget_limits\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`category_id\` integer NOT NULL,
  \`month\` text NOT NULL,
  \`limit_amount\` real NOT NULL,
  \`created_at\` text DEFAULT (datetime('now')) NOT NULL,
  FOREIGN KEY (\`category_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE \`categories\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`name\` text NOT NULL,
  \`icon\` text DEFAULT '💰' NOT NULL,
  \`type\` text DEFAULT 'expense' NOT NULL,
  \`is_default\` integer DEFAULT false NOT NULL,
  \`created_at\` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`recurring_entries\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`amount\` real NOT NULL,
  \`type\` text NOT NULL,
  \`category_id\` integer NOT NULL,
  \`note\` text,
  \`frequency\` text NOT NULL,
  \`start_date\` text NOT NULL,
  \`next_due_date\` text NOT NULL,
  \`is_active\` integer DEFAULT true NOT NULL,
  \`created_at\` text DEFAULT (datetime('now')) NOT NULL,
  FOREIGN KEY (\`category_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE \`settings\` (
  \`key\` text PRIMARY KEY NOT NULL,
  \`value\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`transactions\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`amount\` real NOT NULL,
  \`type\` text NOT NULL,
  \`category_id\` integer NOT NULL,
  \`note\` text,
  \`date\` text NOT NULL,
  \`is_recurring_instance\` integer DEFAULT false NOT NULL,
  \`recurring_id\` integer,
  \`created_at\` text DEFAULT (datetime('now')) NOT NULL,
  FOREIGN KEY (\`category_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE no action
);
`;

export default {
  journal: {
    version: '6',
    dialect: 'sqlite',
    entries: [
      {
        idx: 0,
        version: '6',
        when: 0,
        tag: '0000_fine_wolfsbane',
        breakpoints: true,
      },
    ],
  },
  migrations: {
    m0000: migration0000,
  },
};
