// Scene names used in `data-scene`. The page and the registry share this list.
export const VIEWS = [
  "main", "metrics", "chat", "community", "stock", "catalog", "paid", "verdict", "methods", "delivery", "meta-ads",
  "studio", "publish", "email", "app", "backup", "business", "emod", "plans", "closing",
] as const;
export type ViewName = (typeof VIEWS)[number];
export const isViewName = (v: string | undefined): v is ViewName => (VIEWS as readonly string[]).includes(v ?? "");
