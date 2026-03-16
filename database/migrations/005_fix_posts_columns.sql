-- Fix posts table column names to match application expectations
-- Migration 002 used old names (media_url, media_type, blob_id).
-- The app expects shelby_file_url, file_type, shelby_file_id.
-- Uses conditional renaming so this is safe to run on either old or new schemas.

DO $$
BEGIN
  -- media_url -> shelby_file_url
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'media_url'
  ) THEN
    ALTER TABLE posts RENAME COLUMN media_url TO shelby_file_url;
  END IF;

  -- media_type -> file_type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'media_type'
  ) THEN
    ALTER TABLE posts RENAME COLUMN media_type TO file_type;
  END IF;

  -- blob_id -> shelby_file_id
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'posts' AND column_name = 'blob_id'
  ) THEN
    ALTER TABLE posts RENAME COLUMN blob_id TO shelby_file_id;
  END IF;
END $$;

-- Add columns that may be missing on either old or new schema variants
ALTER TABLE posts ADD COLUMN IF NOT EXISTS shelby_file_id TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS shelby_file_url TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS file_type TEXT CHECK (file_type IN ('image', 'video'));
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_width INTEGER;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_height INTEGER;
