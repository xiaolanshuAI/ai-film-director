CREATE TABLE `briefs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`stamp` integer NOT NULL,
	`reply` text
);
--> statement-breakpoint
CREATE TABLE `renders` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`shot` text NOT NULL,
	`stamp` integer NOT NULL,
	`params` text NOT NULL,
	`state` text NOT NULL,
	`ticket` text,
	`link` text
);
