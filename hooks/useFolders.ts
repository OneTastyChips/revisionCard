import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Folder } from '../types';

export function useFolders() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFolders = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && data) setFolders(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchFolders(); }, [fetchFolders]);

  const createFolder = async (name: string, color = '#6366F1') => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('folders')
      .insert({ name, color, user_id: user.id })
      .select()
      .single();
    if (!error && data) setFolders(prev => [...prev, data]);
    return error;
  };

  const renameFolder = async (id: string, name: string) => {
    const { error } = await supabase.from('folders').update({ name }).eq('id', id);
    if (!error) setFolders(prev => prev.map(f => f.id === id ? { ...f, name } : f));
    return error;
  };

  const deleteFolder = async (id: string) => {
    // Decks in this folder get folder_id = null (ON DELETE SET NULL in DB)
    const { error } = await supabase.from('folders').delete().eq('id', id);
    if (!error) setFolders(prev => prev.filter(f => f.id !== id));
    return error;
  };

  return { folders, loading, refresh: fetchFolders, createFolder, renameFolder, deleteFolder };
}
