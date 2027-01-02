export const feedbackCategories = { bug: "Report a bug", feature: "Feature request", design: "UI/UX feedback", general: "General review" } as const;
export const feedbackPages = { dashboard: "My goals dashboard", goal: "Resolution details / creation", circles: "Circles", reminders: "Reminders / settings", home: "Home", login: "Sign in", other: "Other" } as const;
export const feedbackStatuses = { new: "New", in_progress: "In progress", resolved: "Resolved" } as const;
export type FeedbackCategory = keyof typeof feedbackCategories;
export type FeedbackPage = keyof typeof feedbackPages;
export type FeedbackStatus = keyof typeof feedbackStatuses;
export type FeedbackSummary = { total: number; new: number; in_progress: number; resolved: number; rating_count: number; average_rating: number | null };
export type FeedbackItem = { id: string; user_id: string; display_name: string; category: FeedbackCategory; affected_page: FeedbackPage; rating: number | null; message: string; status: FeedbackStatus; created_at: string; reviewed_at: string | null };
