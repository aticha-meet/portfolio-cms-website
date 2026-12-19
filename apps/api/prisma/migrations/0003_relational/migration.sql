BEGIN;
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "site_settings" (
    "id" INTEGER NOT NULL,
    "revision" INTEGER NOT NULL,
    "hero" BOOLEAN NOT NULL,
    "animation" BOOLEAN NOT NULL,
    "site_title" TEXT NOT NULL,
    "description_th" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "role_th" TEXT NOT NULL,
    "role_en" TEXT NOT NULL,
    "bio_th" TEXT NOT NULL,
    "bio_en" TEXT NOT NULL,
    "about_th" TEXT NOT NULL,
    "about_en" TEXT NOT NULL,
    "education_th" TEXT NOT NULL,
    "education_en" TEXT NOT NULL,
    "photo" TEXT,
    "about_photo" TEXT,
    "resume_th" TEXT,
    "resume_en" TEXT,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "profile_id" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "github" TEXT NOT NULL,
    "social" TEXT NOT NULL,
    "message_th" TEXT NOT NULL,
    "message_en" TEXT NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("profile_id")
);

-- CreateTable
CREATE TABLE "timelines" (
    "id" UUID NOT NULL,
    "profile_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "period_th" TEXT NOT NULL,
    "period_en" TEXT NOT NULL,
    "title_th" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "org_th" TEXT NOT NULL,
    "org_en" TEXT NOT NULL,
    "description_th" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,

    CONSTRAINT "timelines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill_groups" (
    "name" TEXT NOT NULL,
    "profile_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "skill_groups_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "skills" (
    "name" TEXT NOT NULL,
    "group_name" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "categories" (
    "name" TEXT NOT NULL,
    "site_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "entries" (
    "id" TEXT NOT NULL,
    "site_id" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL,
    "featured" BOOLEAN NOT NULL,
    "trashed" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3),
    "github" TEXT NOT NULL,
    "demo" TEXT NOT NULL,
    "category" TEXT,

    CONSTRAINT "entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entry_translations" (
    "entry_id" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "entry_translations_pkey" PRIMARY KEY ("entry_id","lang")
);

-- CreateTable
CREATE TABLE "tags" (
    "name" TEXT NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "entry_tags" (
    "entry_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "entry_tags_pkey" PRIMARY KEY ("entry_id","name")
);

-- CreateTable
CREATE TABLE "entry_skills" (
    "entry_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "entry_skills_pkey" PRIMARY KEY ("entry_id","name")
);

-- CreateTable
CREATE TABLE "entry_relations" (
    "entry_id" TEXT NOT NULL,
    "related_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "entry_relations_pkey" PRIMARY KEY ("entry_id","related_id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "path" TEXT,
    "name" TEXT NOT NULL,
    "mime" TEXT,
    "size" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entry_media" (
    "entry_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "entry_media_pkey" PRIMARY KEY ("entry_id","role","position")
);

-- CreateTable
CREATE TABLE "sections" (
    "key" TEXT NOT NULL,
    "site_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "visible" BOOLEAN NOT NULL,
    "item_limit" INTEGER,

    CONSTRAINT "sections_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "profiles_photo_idx" ON "profiles"("photo");

-- CreateIndex
CREATE INDEX "profiles_about_photo_idx" ON "profiles"("about_photo");

-- CreateIndex
CREATE INDEX "profiles_resume_th_idx" ON "profiles"("resume_th");

-- CreateIndex
CREATE INDEX "profiles_resume_en_idx" ON "profiles"("resume_en");

-- CreateIndex
CREATE INDEX "timelines_profile_id_position_idx" ON "timelines"("profile_id", "position");

-- CreateIndex
CREATE INDEX "skill_groups_profile_id_position_idx" ON "skill_groups"("profile_id", "position");

-- CreateIndex
CREATE INDEX "skills_group_name_position_idx" ON "skills"("group_name", "position");

-- CreateIndex
CREATE INDEX "categories_site_id_position_idx" ON "categories"("site_id", "position");

-- CreateIndex
CREATE INDEX "entries_site_id_published_trashed_position_idx" ON "entries"("site_id", "published", "trashed", "position");

-- CreateIndex
CREATE INDEX "entries_kind_position_idx" ON "entries"("kind", "position");

-- CreateIndex
CREATE INDEX "entries_category_idx" ON "entries"("category");

-- CreateIndex
CREATE INDEX "entry_tags_name_idx" ON "entry_tags"("name");

-- CreateIndex
CREATE INDEX "entry_skills_name_idx" ON "entry_skills"("name");

-- CreateIndex
CREATE INDEX "entry_relations_related_id_idx" ON "entry_relations"("related_id");

-- CreateIndex
CREATE UNIQUE INDEX "media_url_key" ON "media"("url");

-- CreateIndex
CREATE UNIQUE INDEX "media_path_key" ON "media"("path");

-- CreateIndex
CREATE INDEX "media_created_at_idx" ON "media"("created_at");

-- CreateIndex
CREATE INDEX "entry_media_url_idx" ON "entry_media"("url");

-- CreateIndex
CREATE INDEX "sections_site_id_position_idx" ON "sections"("site_id", "position");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "site_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_photo_fkey" FOREIGN KEY ("photo") REFERENCES "media"("url") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_about_photo_fkey" FOREIGN KEY ("about_photo") REFERENCES "media"("url") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_resume_th_fkey" FOREIGN KEY ("resume_th") REFERENCES "media"("url") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_resume_en_fkey" FOREIGN KEY ("resume_en") REFERENCES "media"("url") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timelines" ADD CONSTRAINT "timelines_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_groups" ADD CONSTRAINT "skill_groups_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_group_name_fkey" FOREIGN KEY ("group_name") REFERENCES "skill_groups"("name") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "site_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entries" ADD CONSTRAINT "entries_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "site_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entries" ADD CONSTRAINT "entries_category_fkey" FOREIGN KEY ("category") REFERENCES "categories"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_translations" ADD CONSTRAINT "entry_translations_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_tags" ADD CONSTRAINT "entry_tags_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_tags" ADD CONSTRAINT "entry_tags_name_fkey" FOREIGN KEY ("name") REFERENCES "tags"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_skills" ADD CONSTRAINT "entry_skills_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_skills" ADD CONSTRAINT "entry_skills_name_fkey" FOREIGN KEY ("name") REFERENCES "skills"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_relations" ADD CONSTRAINT "entry_relations_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_relations" ADD CONSTRAINT "entry_relations_related_id_fkey" FOREIGN KEY ("related_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_media" ADD CONSTRAINT "entry_media_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entry_media" ADD CONSTRAINT "entry_media_url_fkey" FOREIGN KEY ("url") REFERENCES "media"("url") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sections" ADD CONSTRAINT "sections_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "site_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE entries ADD CONSTRAINT entry_kind CHECK (kind IN ('projects','experience','activities')),
 ADD CONSTRAINT trash_unpublished CHECK (NOT (published AND trashed));
ALTER TABLE entry_translations ADD CONSTRAINT content_language CHECK (lang IN ('th','en'));
ALTER TABLE entry_media ADD CONSTRAINT media_role CHECK (role IN ('cover','gallery','inline'));
ALTER TABLE sections ADD CONSTRAINT display_limit CHECK (item_limit BETWEEN 1 AND 24);
ALTER TABLE timelines ADD CONSTRAINT event_kind CHECK (kind IN ('work','university'));

-- The Express API owns all reads and writes. No browser database grants.
DO $$
DECLARE
  t text;
  r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['site_settings', 'profiles', 'contacts', 'timelines', 'skill_groups', 'skills', 'categories', 'entries', 'entry_translations', 'tags', 'entry_tags', 'entry_skills', 'entry_relations', 'media', 'entry_media', 'sections'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC',t);
    FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
      EXECUTE format('REVOKE ALL ON public.%I FROM %I',t,r);
    END LOOP;
  END LOOP;
END $$;
COMMIT;
