-- Keep extension helpers outside the API-exposed public schema.
CREATE SCHEMA IF NOT EXISTS extensions;
--> statement-breakpoint
ALTER EXTENSION btree_gist SET SCHEMA extensions;
