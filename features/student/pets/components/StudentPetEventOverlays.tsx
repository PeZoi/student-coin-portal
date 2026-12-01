import React from "react";
import { connection } from "next/server";
import { UserRole } from "@/constants";
import { getAuthSession } from "@/lib/auth/jwt";
import { getStudentPetOverlayEventsServer } from "../services/studentPetServerService";
import { StudentPetEventOverlaysClient } from "./StudentPetEventOverlaysClient";

export async function StudentPetEventOverlays() {
  await connection();
  const session = await getAuthSession();

  if (!session || session.role !== UserRole.STUDENT) {
    return null;
  }

  const events = await getStudentPetOverlayEventsServer(session.userId);

  if (!events.shouldShowStarterGacha && events.unseenEvolutions.length === 0) {
    return null;
  }

  return <StudentPetEventOverlaysClient initialEvents={events} />;
}
