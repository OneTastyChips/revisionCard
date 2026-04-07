-- Fix RLS policies: add WITH CHECK for INSERT operations

DROP POLICY IF EXISTS "Users own documents" ON documents;
DROP POLICY IF EXISTS "Users own decks" ON decks;
DROP POLICY IF EXISTS "Users access own flashcards" ON flashcards;
DROP POLICY IF EXISTS "Users access own mcqs" ON mcqs;
DROP POLICY IF EXISTS "Users own sessions" ON study_sessions;
DROP POLICY IF EXISTS "Users own results" ON card_results;
DROP POLICY IF EXISTS "Users own profiles" ON profiles;

CREATE POLICY "Users own profiles" ON profiles
    FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Users own documents" ON documents
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users own decks" ON decks
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users access own flashcards" ON flashcards
    FOR ALL
    USING (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()))
    WITH CHECK (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

CREATE POLICY "Users access own mcqs" ON mcqs
    FOR ALL
    USING (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()))
    WITH CHECK (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

CREATE POLICY "Users own sessions" ON study_sessions
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users own results" ON card_results
    FOR ALL
    USING (session_id IN (SELECT id FROM study_sessions WHERE user_id = auth.uid()))
    WITH CHECK (session_id IN (SELECT id FROM study_sessions WHERE user_id = auth.uid()));

-- Storage policies for the documents bucket
DROP POLICY IF EXISTS "Users upload own documents" ON storage.objects;
DROP POLICY IF EXISTS "Users read own documents" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own documents" ON storage.objects;

CREATE POLICY "Users upload own documents" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own documents" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own documents" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
