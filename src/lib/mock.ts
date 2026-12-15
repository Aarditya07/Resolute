// Mock data. Replace with Drizzle queries once the backend exists.
export type Goal = {
  id: string; title: string; target: string;
  done: number; total: number; streak: number; checkedToday: boolean;
};

export const goals: Goal[] = [
  { id: "1", title: "Read 20 books", target: "20 books by 31 Dec", done: 3, total: 20, streak: 5, checkedToday: false },
  { id: "2", title: "Run 3 times a week", target: "156 runs this year", done: 18, total: 156, streak: 9, checkedToday: true },
  { id: "3", title: "Solve 1 DSA problem daily", target: "365 problems", done: 33, total: 365, streak: 33, checkedToday: false },
];

export const circle = { name: "Hostel gang", code: "HG-4821", members: ["Riya", "Kabir", "Meera", "You"] };

export const feed = [
  { who: "Riya", goal: "Read 20 books", note: "Finished chapter 3 of Atomic Habits.", when: "2h ago" },
  { who: "Kabir", goal: "Run 3 times a week", note: "5 km before breakfast. Legs hurt.", when: "5h ago" },
  { who: "Meera", goal: "Learn guitar", note: "Played the whole intro without stopping.", when: "Yesterday" },
];

export const board = [
  { name: "Meera", streak: 12 }, { name: "You", streak: 9 },
  { name: "Riya", streak: 7 }, { name: "Kabir", streak: 4 },
];

export const journal = [
  { date: "11 Feb", mood: "Good", note: "Finished chapter 3. Reading before bed works better than reading in the morning." },
  { date: "9 Feb", mood: "Tired", note: "Skipped today. Exam prep took the whole evening. Will double up on Saturday." },
  { date: "6 Feb", mood: "Good", note: "Started a new book. Twenty pages without checking my phone." },
];

export const sharedGoal = {
  title: "30 days of 5 km runs",
  ends: "Ends 28 Feb",
  total: 30,
  members: [
    { name: "Kabir", done: 21 }, { name: "You", done: 18 },
    { name: "Riya", done: 15 }, { name: "Meera", done: 12 },
  ],
};
