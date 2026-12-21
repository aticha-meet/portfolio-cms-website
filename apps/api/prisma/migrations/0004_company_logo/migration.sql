ALTER TABLE "entry_media"
  DROP CONSTRAINT "media_role",
  ADD CONSTRAINT "media_role" CHECK (
    role IN ('cover', 'gallery', 'inline') OR (role = 'logo' AND position = 0)
  );
