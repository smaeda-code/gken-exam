export type QuestionType = "single" | "multiple" | "truefalse";

export interface Question {
  id: string;
  category: string;
  subcategory: string | null;
  type: QuestionType;
  question: string;
  choices: string[];
  answer: number[]; // 正解の選択肢インデックス
  explanation: string;
  difficulty: number;
  created_at?: string;
}

export interface Attempt {
  id?: string;
  user_id: string;
  question_id: string;
  selected: number[];
  is_correct: boolean;
  answered_at?: string;
}

export interface CategoryStat {
  user_id: string;
  category: string;
  total: number;
  correct: number;
  accuracy: number;
}
