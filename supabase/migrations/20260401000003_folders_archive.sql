-- Folders
CREATE TABLE folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#6366F1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users own folders" ON folders FOR ALL USING (auth.uid() = user_id);

-- Archive + folder on decks
ALTER TABLE decks ADD COLUMN archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE decks ADD COLUMN folder_id UUID REFERENCES folders(id) ON DELETE SET NULL;

CREATE INDEX idx_folders_user ON folders(user_id);
CREATE INDEX idx_decks_folder ON decks(folder_id);
CREATE INDEX idx_decks_archived ON decks(archived);
