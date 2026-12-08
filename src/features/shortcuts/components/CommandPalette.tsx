import {
  BgColorsOutlined,
  CalendarOutlined,
  EnterOutlined,
  LoadingOutlined,
  MacCommandOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  SearchOutlined,
  SwapOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Modal } from "antd";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { NAV_ITEMS } from "@components/layout/navigation";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import { openProfileTransfer } from "@features/profile-transfer";
import { useHelp } from "@features/help/HelpContext";
import { HELP_TOPIC_BY_ID } from "@features/help/topics";
import { fold } from "@features/help/utils/search";
import { useCan } from "@features/permissions/hooks/usePermissions";
import { listPatients } from "@features/patients/services/patientsService";
import { ageOf, fullName } from "@features/patients/utils/patient";
import { PATHS, patientPath } from "@router/paths";
import { navShortcutFor } from "../catalog";
import { Kbd, ShortcutKeys } from "./Kbd";
import styles from "./CommandPalette.module.css";

type GroupId = "patients" | "actions" | "pages" | "help";

interface PaletteItem {
  id: string;
  group: GroupId;
  label: string;
  meta?: string;
  icon: ReactNode;
  shortcut?: string;
  muted?: boolean;
  run: () => void;
}

const normalize = (text: string) => text.toLocaleLowerCase().trim();

// Ctrl/⌘ K: find a patient (name, MRN, FIN, phone), jump to a page or
// start a common action — without the mouse.
export function CommandPalette({
  open,
  onClose,
  onAppearance,
  onHelp,
}: {
  open: boolean;
  onClose: () => void;
  onAppearance: () => void;
  onHelp: () => void;
}) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={640}
      style={{ top: "12vh" }}
      destroyOnHidden
      styles={{
        container: {
          padding: 0,
          overflow: "hidden",
          borderRadius: "var(--radius-lg)",
        },
        body: { padding: 0 },
      }}
      aria-label="Command palette"
    >
      <PaletteBody onClose={onClose} onAppearance={onAppearance} onHelp={onHelp} />
    </Modal>
  );
}

function PaletteBody({
  onClose,
  onAppearance,
  onHelp,
}: {
  onClose: () => void;
  onAppearance: () => void;
  onHelp: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const help = useHelp();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const q = normalize(query);
  const search = useDebouncedValue(q, 200);

  const canSearchPatients = can("patients.read");
  const patients = useQuery({
    queryKey: ["patients", "palette", search],
    queryFn: () => listPatients({ page: 1, limit: 6, search }),
    enabled: canSearchPatients && search.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const go = (path: string) => () => {
    onClose();
    void navigate(path);
  };

  const actions = useMemo<PaletteItem[]>(() => {
    const list: (PaletteItem | false)[] = [
      can("patients.create") && {
        id: "new-patient",
        group: "actions",
        label: t("shortcuts.palette.actions.newPatient"),
        icon: <UserAddOutlined />,
        run: go(`${PATHS.patients}?new=1`),
      },
      can("appointments.book") &&
        can("appointments.availability") && {
          id: "new-appointment",
          group: "actions",
          label: t("shortcuts.palette.actions.newAppointment"),
          icon: <CalendarOutlined />,
          run: go(`${PATHS.appointments}?new=1`),
        },
      can("users.invite") && {
        id: "invite-staff",
        group: "actions",
        label: t("shortcuts.palette.actions.inviteStaff"),
        icon: <UserAddOutlined />,
        run: go(`${PATHS.staff}?new=1`),
      },
      can("departments.manage") && {
        id: "new-department",
        group: "actions",
        label: t("shortcuts.palette.actions.newDepartment"),
        icon: <PlusOutlined />,
        run: go(`${PATHS.departments}?new=1`),
      },
      {
        id: "appearance",
        group: "actions",
        label: t("appearance.title"),
        icon: <BgColorsOutlined />,
        run: () => {
          onClose();
          onAppearance();
        },
      },
      {
        id: "profile-transfer",
        group: "actions",
        label: t("profileTransfer.title"),
        icon: <SwapOutlined />,
        run: () => {
          onClose();
          openProfileTransfer();
        },
      },
      {
        id: "help",
        group: "actions",
        label: t("help.paletteThisPage"),
        icon: <QuestionCircleOutlined />,
        shortcut: "f1",
        run: () => {
          onClose();
          help.openHelp();
        },
      },
      {
        id: "shortcuts",
        group: "actions",
        label: t("shortcuts.title"),
        icon: <MacCommandOutlined />,
        shortcut: "?",
        run: onHelp,
      },
    ];
    return list.filter((item): item is PaletteItem => Boolean(item));
    // go/onClose are stable enough for one open palette
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [can, t]);

  const pages = useMemo<PaletteItem[]>(
    () => [
      ...NAV_ITEMS.filter((item) => can(item.permission)).map((item) => ({
        id: `page-${item.key}`,
        group: "pages" as const,
        label: t(item.labelKey),
        icon: item.icon,
        shortcut: navShortcutFor(item.key),
        run: go(item.path),
      })),
      {
        id: "page-profile",
        group: "pages" as const,
        label: t("profile.title"),
        icon: <UserOutlined />,
        run: go(PATHS.profile),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [can, t],
  );

  const patientItems: PaletteItem[] =
    q.length >= 2 && patients.data
      ? patients.data.items.map((p) => ({
          id: `patient-${p.id}`,
          group: "patients",
          label: fullName(p),
          meta: [
            p.mrn,
            t("patients.years", { count: ageOf(p.dateOfBirth) }),
            !p.isActive && t("patients.status.inactive"),
          ]
            .filter(Boolean)
            .join(" · "),
          icon: <UserOutlined />,
          muted: !p.isActive,
          run: go(patientPath(p.id)),
        }))
      : [];

  // Help topics by title ("Help: Appointments and calendar")
  const helpItems: PaletteItem[] = q
    ? help.visibleTopics
        .map((id) => ({ id, title: t(`help.topics.${id}`) }))
        .filter(({ title }) => fold(title).includes(fold(q)))
        .map(({ id, title }) => ({
          id: `help-${id}`,
          group: "help" as const,
          label: title,
          meta: t("help.title"),
          icon: HELP_TOPIC_BY_ID.get(id)?.icon ?? <QuestionCircleOutlined />,
          run: () => {
            onClose();
            help.openHelp({ topic: id });
          },
        }))
    : [];

  const byText = (item: PaletteItem) => normalize(item.label).includes(q);
  const groups: { id: GroupId; items: PaletteItem[] }[] = q
    ? [
        { id: "patients", items: patientItems },
        { id: "pages", items: pages.filter(byText) },
        { id: "actions", items: actions.filter(byText) },
        { id: "help", items: helpItems },
      ]
    : [
        { id: "actions", items: actions },
        { id: "pages", items: pages },
      ];
  const flat = groups.flatMap((g) => g.items);
  const searching =
    canSearchPatients && q.length >= 2 && (search !== q || patients.isFetching);

  // New text → back to the first result (adjusted during render)
  const [lastQuery, setLastQuery] = useState(q);
  if (lastQuery !== q) {
    setLastQuery(q);
    setActive(0);
  }
  const current = Math.min(active, Math.max(flat.length - 1, 0));

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${current}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + flat.length) % flat.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      flat[current]?.run();
    }
  };

  let index = -1;
  return (
    <div className={styles.palette}>
      <div className={styles.searchRow}>
        {searching ? (
          <LoadingOutlined className={styles.searchIcon} />
        ) : (
          <SearchOutlined className={styles.searchIcon} />
        )}
        <input
          className={styles.input}
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t(
            canSearchPatients
              ? "shortcuts.palette.placeholder"
              : "shortcuts.palette.placeholderNoPatients",
          )}
          aria-label={t("shortcuts.palette.placeholder")}
          role="combobox"
          aria-expanded
          aria-controls="command-palette-list"
          aria-activedescendant={
            flat[current] ? `palette-${flat[current].id}` : undefined
          }
        />
        <Kbd>Esc</Kbd>
      </div>

      <div ref={listRef} id="command-palette-list" role="listbox" className={styles.list}>
        {flat.length === 0 ? (
          <div className={styles.empty}>
            {searching ? (
              t("shortcuts.palette.searching")
            ) : (
              <>
                <strong>
                  {t("shortcuts.palette.emptyTitle", { query: query.trim() })}
                </strong>
                <span>
                  {q.length < 2 && canSearchPatients
                    ? t("shortcuts.palette.typeMore")
                    : t("shortcuts.palette.emptyText")}
                </span>
              </>
            )}
          </div>
        ) : (
          groups.map(
            (group) =>
              group.items.length > 0 && (
                <div
                  key={group.id}
                  role="group"
                  aria-label={t(`shortcuts.palette.groups.${group.id}`)}
                >
                  <div className={styles.groupTitle}>
                    {t(`shortcuts.palette.groups.${group.id}`)}
                  </div>
                  {group.items.map((item) => {
                    index += 1;
                    const i = index;
                    const selected = i === current;
                    return (
                      <div
                        key={item.id}
                        id={`palette-${item.id}`}
                        role="option"
                        aria-selected={selected}
                        data-index={i}
                        className={`${styles.item} ${selected ? styles.active : ""} ${
                          item.muted ? styles.muted : ""
                        }`}
                        onMouseMove={() => !selected && setActive(i)}
                        onClick={item.run}
                      >
                        <span className={styles.itemIcon}>{item.icon}</span>
                        <span className={styles.itemText}>
                          <span className={styles.itemLabel}>{item.label}</span>
                          {item.meta && (
                            <span className={styles.itemMeta}>{item.meta}</span>
                          )}
                        </span>
                        {selected ? (
                          <EnterOutlined className={styles.enter} />
                        ) : (
                          item.shortcut && <ShortcutKeys combo={item.shortcut} />
                        )}
                      </div>
                    );
                  })}
                </div>
              ),
          )
        )}
      </div>

      <div className={styles.footer}>
        <span className={styles.hint}>
          <ShortcutKeys combo={["arrowup", "arrowdown"]} />
          {t("shortcuts.palette.hintMove")}
        </span>
        <span className={styles.hint}>
          <ShortcutKeys combo="enter" />
          {t("shortcuts.palette.hintOpen")}
        </span>
        <button type="button" className={styles.helpLink} onClick={onHelp}>
          <ShortcutKeys combo="?" />
          {t("shortcuts.palette.hintAll")}
        </button>
      </div>
    </div>
  );
}
