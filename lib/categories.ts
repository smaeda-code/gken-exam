// G検定シラバスに沿った分野定義。問題データの category と一致させる。
export const CATEGORIES = [
  "AI史・基礎",
  "機械学習",
  "深層学習基礎",
  "CNN・画像",
  "RNN・自然言語",
  "生成AI・強化学習",
  "法律・倫理",
] as const;

export type Category = (typeof CATEGORIES)[number];

// 各分野のテーマカラー(UI用)
export const CATEGORY_COLOR: Record<string, string> = {
  "AI史・基礎": "#6366f1",
  "機械学習": "#0ea5e9",
  "深層学習基礎": "#10b981",
  "CNN・画像": "#f59e0b",
  "RNN・自然言語": "#ef4444",
  "生成AI・強化学習": "#a855f7",
  "法律・倫理": "#64748b",
};
