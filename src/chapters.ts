export const chapterColors = {
  jade: "#49a28c",
  indigo: "#818cf8",
  amber: "#db9a42",
  rose: "#d77892",
} as const;
export type LifeChapter = {
  id: string;
  title: string;
  start: string;
  end: string;
  color: keyof typeof chapterColors;
};
