export const DASHBOARD_ROUTES = [
  "/chat",
  "/docs",
  "/inbox",
  "/calendar",
  "/tasks",
  "/training",
] as const;

export type DashboardRoute = (typeof DASHBOARD_ROUTES)[number];
