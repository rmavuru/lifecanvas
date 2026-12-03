import { calendarDaysBetween } from "./calendar";

export const wisdomCategories = [
  ["inspiration", "Inspirational"],
  ["discipline", "Discipline and success"],
  ["stoic", "Stoic philosophy"],
  ["life", "Life and happiness"],
  ["gita", "Bhagavad Gita"],
  ["bible", "Bible"],
  ["buddhist", "Buddhist wisdom"],
  ["tao", "Taoist philosophy"],
  ["gratitude", "Gratitude and mindfulness"],
] as const;

type Category = (typeof wisdomCategories)[number][0];
export const optInWisdom = new Set<Category>([
  "gita",
  "bible",
  "buddhist",
  "tao",
]);

export interface WisdomSettings {
  enabled: boolean;
  inFocus: boolean;
  categories: Category[];
  favorites: string[];
}

export const defaultWisdom: WisdomSettings = {
  enabled: true,
  inFocus: false,
  categories: ["inspiration", "discipline", "stoic", "life", "gratitude"],
  favorites: [],
};

type Quote = {
  id: string;
  category: Category;
  text: string;
  source: string;
  url?: string;
};

export const wisdomQuotes: Quote[] = [
  {
    id: "start",
    category: "inspiration",
    text: "Begin where you can. The next step often appears once you take the first.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "curiosity",
    category: "inspiration",
    text: "A little curiosity can turn an ordinary afternoon into a beginning.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "repeat",
    category: "discipline",
    text: "Choose a pace you can return to tomorrow.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "promise",
    category: "discipline",
    text: "Keep one small promise to yourself today.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "control",
    category: "stoic",
    text: "Give your effort to the choices that are yours to make.",
    source: "Original paraphrase · Epictetus, Enchiridion §1",
    url: "https://www.gutenberg.org/ebooks/45109",
  },
  {
    id: "judgment",
    category: "stoic",
    text: "Notice the story you tell about an event. It can shape how the event feels.",
    source: "Original paraphrase · Epictetus, Enchiridion §5",
    url: "https://www.gutenberg.org/ebooks/45109",
  },
  {
    id: "room",
    category: "life",
    text: "A good day can make room for both effort and rest.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "enough",
    category: "life",
    text: "Let something ordinary be enough to make today memorable.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "action",
    category: "gita",
    text: "Give yourself to the work while leaving room for outcomes you cannot choose.",
    source: "Original paraphrase · Bhagavad Gita 2.47",
    url: "https://www.gitasupersite.iitk.ac.in/srimad?language=dv&field_chapter_value=2&field_nsutra_value=47",
  },
  {
    id: "balance",
    category: "gita",
    text: "Practice steadiness in your work, through success and disappointment alike.",
    source: "Original paraphrase · Bhagavad Gita 2.48",
    url: "https://www.gitasupersite.iitk.ac.in/srimad?language=dv&field_chapter_value=2&field_nsutra_value=48",
  },
  {
    id: "season",
    category: "bible",
    text: "Different seasons ask different things of us.",
    source: "Original paraphrase · Ecclesiastes 3:1",
    url: "https://www.biblegateway.com/passage/?search=Ecclesiastes%203%3A1&version=KJV",
  },
  {
    id: "tomorrow",
    category: "bible",
    text: "Let tomorrow have its own concerns. Give today the care it needs.",
    source: "Original paraphrase · Matthew 6:34",
    url: "https://www.biblegateway.com/passage/?search=Matthew%206%3A34&version=KJV",
  },
  {
    id: "kindness",
    category: "buddhist",
    text: "Let your response interrupt the cycle of hostility.",
    source: "Original paraphrase · Dhammapada 5",
    url: "https://suttacentral.net/dhp1-20",
  },
  {
    id: "attention",
    category: "buddhist",
    text: "Careful attention is a practice worth returning to.",
    source: "Original paraphrase · Dhammapada 21",
    url: "https://suttacentral.net/dhp21-32",
  },
  {
    id: "journey",
    category: "tao",
    text: "Long journeys grow out of the steps we take close to home.",
    source: "Original paraphrase · Tao Te Ching 64",
    url: "https://ctext.org/dao-de-jing",
  },
  {
    id: "water",
    category: "tao",
    text: "Water serves what it meets and finds strength in taking the low place.",
    source: "Original paraphrase · Tao Te Ching 8",
    url: "https://ctext.org/dao-de-jing",
  },
  {
    id: "pause",
    category: "gratitude",
    text: "Take one breath and notice something that is already here.",
    source: "Original MyNextSelf reflection",
  },
  {
    id: "good",
    category: "gratitude",
    text: "Name one thing that made the day a little easier.",
    source: "Original MyNextSelf reflection",
  },
];

export function quoteForDay(now: Date, categories: readonly Category[]) {
  const choices = wisdomQuotes.filter(({ category }) =>
    categories.includes(category),
  );
  if (!choices.length) return undefined;
  const day = calendarDaysBetween(new Date(2020, 0, 1), now);
  return choices[((day % choices.length) + choices.length) % choices.length];
}

export function validWisdom(value: unknown): value is WisdomSettings {
  if (!value || typeof value !== "object") return false;
  const settings = value as Partial<WisdomSettings>;
  return (
    typeof settings.enabled === "boolean" &&
    typeof settings.inFocus === "boolean" &&
    Array.isArray(settings.categories) &&
    settings.categories.length <= wisdomCategories.length &&
    settings.categories.every((id) =>
      wisdomCategories.some(([key]) => key === id),
    ) &&
    Array.isArray(settings.favorites) &&
    settings.favorites.length <= wisdomQuotes.length &&
    settings.favorites.every((id) =>
      wisdomQuotes.some((quote) => quote.id === id),
    )
  );
}
