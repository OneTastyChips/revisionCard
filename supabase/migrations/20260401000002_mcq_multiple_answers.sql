-- Replace correct_index (single) with correct_indices (array)
ALTER TABLE mcqs ADD COLUMN correct_indices INTEGER[] NOT NULL DEFAULT '{}';

-- Migrate existing data
UPDATE mcqs SET correct_indices = ARRAY[correct_index];

ALTER TABLE mcqs DROP COLUMN correct_index;
