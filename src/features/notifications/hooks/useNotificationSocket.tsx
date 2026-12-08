import { useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useSignOut } from "@features/auth/hooks/useAuthActions";
import { currentUserQueryKey } from "@features/auth/hooks/useCurrentUser";
import type { CurrentUser } from "@features/auth/services/authService";
import {
  myPermissionsKey,
  permissionsMatrixKey,
} from "@features/permissions/hooks/usePermissions";
import type { MyPermissions } from "@features/permissions/services/permissionsService";
import { refreshSession } from "@lib/api/client";
import type { Permission } from "@models/permissions";
import { useAppDispatch } from "@store/index";
import { setUnreadCount } from "@store/uiSlice";
import type { NotificationItem } from "../services/notificationsService";
import { notificationsKey, useNotificationText } from "./useNotifications";
import { NotificationIcon } from "../components/NotificationIcon";

type HandshakeError = Error & { data?: { code?: string } };

// One Socket.io connection per signed-in session (through the gateway,
// cookie auth). Server events (DOC 6.7):
//   notification       → toast + refresh the lists
//   notification:count → unread badge (the server owns the number)
//   session:expired    → the access token ran out: refresh, reconnect
//   session:revoked    → signed out elsewhere / password changed / deactivated
//   permissions:updated → the admin changed this role's permissions: menus,
//                         buttons and page guards follow without a reload
export function useNotificationSocket() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const text = useNotificationText();
  const { notification } = App.useApp();

  // Latest handlers without reconnecting when they change (e.g. language)
  const handlers = useRef({ navigate, signOut, text, notification });
  useEffect(() => {
    handlers.current = { navigate, signOut, text, notification };
  });

  useEffect(() => {
    const socket = io({ path: "/socket.io", withCredentials: true, autoConnect: false });
    let refreshing = false;

    // New cookies, new socket — or the session is really over
    const refreshAndReconnect = async (reason?: "revoked") => {
      if (refreshing) return;
      refreshing = true;
      try {
        // the shared refresh: never a second one next to a request's
        await refreshSession();
        socket.connect();
      } catch {
        void handlers.current.signOut({ callServer: false, reason });
      } finally {
        refreshing = false;
      }
    };

    socket.on("notification", (n: NotificationItem) => {
      void queryClient.invalidateQueries({ queryKey: notificationsKey });
      // A lab result arrived: an open visit page shows it at once
      if (n.type.startsWith("LAB_")) {
        void queryClient.invalidateQueries({ queryKey: ["encounters"] });
      }
      // An export finished or failed: "Exports" shows it at once
      if (n.type.startsWith("EXPORT_")) {
        void queryClient.invalidateQueries({ queryKey: ["exports"] });
      }
      const { title, message } = handlers.current.text(n);
      handlers.current.notification.open({
        title,
        description: message,
        icon: <NotificationIcon type={n.type} urgent={n.isUrgent} />,
        duration: n.isUrgent ? 0 : 6, // urgent ones stay until closed
        onClick: () => n.link && void handlers.current.navigate(n.link),
      });
    });
    // An appointment changed somewhere: lists and calendars refetch
    socket.on("appointments:changed", () => {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });
    // A lab order changed: open lab queues and lab statistics refetch
    socket.on("lab-queue:updated", () => {
      void queryClient.invalidateQueries({ queryKey: ["lab", "queue"] });
      void queryClient.invalidateQueries({ queryKey: ["lab", "stats"] });
    });
    socket.on("notification:count", ({ count }: { count: number }) =>
      dispatch(setUnreadCount(count)),
    );
    socket.on(
      "permissions:updated",
      ({ role, permissions }: { role: string; permissions: Permission[] }) => {
        const user = queryClient.getQueryData<CurrentUser>(currentUserQueryKey);
        if (user?.role === role) {
          queryClient.setQueryData<MyPermissions>(myPermissionsKey(user.id), {
            role: user.role,
            permissions,
          });
        }
        void queryClient.invalidateQueries({ queryKey: permissionsMatrixKey });
      },
    );
    socket.on("session:expired", () => void refreshAndReconnect());
    // After changing the own password this session got new cookies before
    // the event arrived → the refresh works and we simply reconnect
    socket.on("session:revoked", () => {
      socket.disconnect();
      void refreshAndReconnect("revoked");
    });
    // Rejected handshake (expired / revoked token): the client does not retry
    // by itself; network errors are retried automatically
    socket.on("connect_error", (error: HandshakeError) => {
      if (error.data?.code === "UNAUTHORIZED") void refreshAndReconnect();
    });

    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      dispatch(setUnreadCount(null));
    };
  }, [dispatch, queryClient]);
}
