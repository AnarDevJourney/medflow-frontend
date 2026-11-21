import { App } from "antd";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { Appointment } from "@features/appointments/services/appointmentsService";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { AppointmentStatus } from "@models/enums";
import { encounterPath } from "@router/paths";
import { useEncounterActions } from "./useEncounters";

// The visit buttons of an appointment, with the backend's rules: only its
// own doctor starts it, and only once the patient is checked in. Starting
// again (in progress) reopens the same visit; others may only view it.
export function useVisitActions() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const navigate = useNavigate();
  const can = useCan();
  const me = useCurrentUser().data;
  const { start } = useEncounterActions();
  const canManage = can("encounters.manage");
  const canRead = can("encounters.read");

  const kindOf = useCallback(
    (a: Appointment): "start" | "continue" | "view" | null => {
      const own = canManage && a.doctorId === me?.id;
      if (own && a.status === AppointmentStatus.CHECKED_IN) return "start";
      if (own && a.status === AppointmentStatus.IN_PROGRESS) return "continue";
      if (canRead && a.encounterId) return "view";
      return null;
    },
    [canManage, canRead, me?.id],
  );

  const go = useCallback(
    (a: Appointment) => {
      const kind = kindOf(a);
      if (kind === "view" && a.encounterId) {
        navigate(encounterPath(a.encounterId));
        return;
      }
      start.mutate(a.id, {
        onSuccess: (encounter) => {
          if (kind === "start") {
            void message.success(t("encounters.started", { name: a.patientName }));
          }
          navigate(encounterPath(encounter.id));
        },
        onError: (error) => void message.error(errorMessage(error)),
      });
    },
    [kindOf, navigate, start, message, t, errorMessage],
  );

  return {
    kindOf,
    go,
    // the appointment whose visit is being started right now
    pendingId: start.isPending ? start.variables : undefined,
  };
}
