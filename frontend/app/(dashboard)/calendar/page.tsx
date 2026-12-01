"use client";

import { useState } from "react";
import { useDashboard } from "@/components/layout/dashboard-shell";
import { CreateEventModal } from "@/components/modals/create-event-modal";
import { CalendarView } from "@/components/views/calendar-view";

export default function CalendarPage() {
  const { upcomingData, refreshUpcoming } = useDashboard();
  const [openCreateEvent, setOpenCreateEvent] = useState(false);

  return (
    <>
      <CalendarView
        upcomingData={upcomingData}
        onRefreshUpcoming={refreshUpcoming}
        onOpenCreateModal={() => setOpenCreateEvent(true)}
      />
      <CreateEventModal
        open={openCreateEvent}
        onOpenChange={setOpenCreateEvent}
        onSuccess={refreshUpcoming}
      />
    </>
  );
}
