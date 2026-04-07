export interface Document {
  id: string;
  user_id: string;
  file_name: string;
  file_type: 'pdf' | 'image' | 'text';
  storage_path: string;
  extracted_text?: string;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  error_message?: string;
  created_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Deck {
  id: string;
  user_id: string;
  document_id?: string;
  title: string;
  description?: string;
  card_count: number;
  mcq_count: number;
  archived: boolean;
  folder_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  sort_order: number;
  created_at: string;
}

export interface Mcq {
  id: string;
  deck_id: string;
  question: string;
  choices: string[];
  correct_indices: number[];
  explanation: string;
  sort_order: number;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  deck_id: string;
  session_type: 'flashcard' | 'mcq';
  total_cards: number;
  correct_count: number;
  started_at: string;
  completed_at?: string;
}

export interface CardResult {
  id: string;
  session_id: string;
  flashcard_id?: string;
  mcq_id?: string;
  is_correct: boolean;
  answered_at: string;
}

export interface GeneratedContent {
  title: string;
  description: string;
  flashcards: { front: string; back: string }[];
  mcqs: {
    question: string;
    choices: string[];
    correct_indices: number[];
    explanation: string;
  }[];
}
