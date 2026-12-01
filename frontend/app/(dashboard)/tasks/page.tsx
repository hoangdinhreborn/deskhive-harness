"use client";

import { useDashboard } from "@/components/layout/dashboard-shell";
import { TasksView } from "@/components/views/tasks-view";

export default function TasksPage() {
  const { setPendingTasksCount } = useDashboard();
  return <TasksView onTasksCountChange={setPendingTasksCount} />;
}
