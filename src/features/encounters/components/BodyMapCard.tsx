import { AimOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, App, Button, Input, Popconfirm, Segmented, Select, Slider } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoCard } from "@components/detail-page";
import { HelpHint } from "@features/help";
import {
  BODY_REGION_CODES,
  BodyMapView,
  FINDING_SEVERITIES,
  FINDING_TYPES,
  findingColor,
  findingSummary,
  placeLabel,
  sidesFor,
  type BodyPin,
  type BodyPlace,
  type BodyPoint,
  type BodyRegion,
  type BodySide,
  type BodySurface,
  type FindingSeverity,
  type FindingType,
} from "@features/anatomy";
import { isApiError } from "@lib/api/errors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useEncounterActions } from "../hooks/useEncounters";
import type { BodyFinding } from "../services/encountersService";
import styles from "./BodyMap.module.css";

type Draft =
  | {
      mode: "new";
      place: BodyPlace;
      point: BodyPoint | null;
      manual: boolean;
      nonce: number;
    }
  | { mode: "edit"; finding: BodyFinding };

// The body map of a visit (3D phase). The visit's doctor clicks the model
// to mark pain, a wound, a fracture…; or adds one from the list (keyboard,
// no 3D). Everyone who reads the visit sees the marks.
export function BodyMapCard({
  encounterId,
  findings,
  editable,
}: {
  encounterId: string;
  findings: BodyFinding[];
  editable: boolean;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  // a new draft = a fresh form; changing its place keeps what was typed
  const [nonce, setNonce] = useState(0);
  const newDraft = (place: BodyPlace, point: BodyPoint | null, manual: boolean) => {
    setNonce((n) => n + 1);
    setDraft({ mode: "new", place, point, manual, nonce: nonce + 1 });
  };

  const pins: BodyPin[] = useMemo(
    () =>
      findings.map((f) => ({
        id: f.id,
        place: { region: f.region, side: f.side, surface: f.surface },
        point: f.point,
        type: f.findingType,
        severity: f.severity,
        selected:
          f.id === selected ||
          f.id === hovered ||
          (draft?.mode === "edit" && draft.finding.id === f.id),
      })),
    [findings, selected, hovered, draft],
  );

  const open = (f: BodyFinding) => {
    setSelected(f.id);
    if (editable) setDraft({ mode: "edit", finding: f });
  };

  // read-only and nothing marked: a line, not an empty 3D stage
  if (!editable && findings.length === 0) {
    return (
      <InfoCard
        hint={<HelpHint id="bodyMap" />}
        tour="encounter-bodyMap"
        icon={<AimOutlined />}
        title={t("bodyMap.title")}
      >
        <p className={styles.emptyLine}>{t("bodyMap.empty")}</p>
      </InfoCard>
    );
  }

  return (
    <InfoCard
      hint={<HelpHint id="bodyMap" />}
      tour="encounter-bodyMap"
      icon={<AimOutlined />}
      title={t("bodyMap.title")}
      action={
        editable && (
          <Button
            size="small"
            icon={<PlusOutlined />}
            onClick={() =>
              newDraft({ region: "KNEE", side: "LEFT", surface: "ANTERIOR" }, null, true)
            }
          >
            {t("bodyMap.add")}
          </Button>
        )
      }
    >
      <div className={styles.layout}>
        <BodyMapView
          pins={pins}
          pending={
            draft?.mode === "new" ? { place: draft.place, point: draft.point } : null
          }
          interactive={editable}
          onPick={(place, point) => {
            setSelected(null);
            newDraft(place, point, false);
          }}
          onPinClick={(id) => {
            const f = findings.find((x) => x.id === id);
            if (f) open(f);
          }}
          hint={editable && !draft ? t("bodyMap.hint") : undefined}
        />
        <div className={styles.panel}>
          {draft ? (
            <FindingForm
              key={draft.mode === "edit" ? draft.finding.id : `new-${draft.nonce}`}
              encounterId={encounterId}
              draft={draft}
              onPlaceChange={(place) =>
                setDraft((d) => (d?.mode === "new" ? { ...d, place } : d))
              }
              onDone={(id) => {
                setDraft(null);
                setSelected(id);
              }}
              onCancel={() => setDraft(null)}
            />
          ) : (
            <FindingList
              findings={findings}
              selected={selected}
              editable={editable}
              onOpen={open}
              onHover={setHovered}
            />
          )}
        </div>
      </div>
    </InfoCard>
  );
}

function FindingList({
  findings,
  selected,
  editable,
  onOpen,
  onHover,
}: {
  findings: BodyFinding[];
  selected: string | null;
  editable: boolean;
  onOpen: (f: BodyFinding) => void;
  onHover: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  if (findings.length === 0) {
    return (
      <div className={styles.empty}>
        <AimOutlined className={styles.emptyIcon} aria-hidden="true" />
        <p>{editable ? t("bodyMap.emptyEditable") : t("bodyMap.empty")}</p>
      </div>
    );
  }
  return (
    <ul className={styles.list}>
      {findings.map((f) => (
        <li key={f.id}>
          <button
            type="button"
            className={`${styles.item} ${f.id === selected ? styles.itemSelected : ""}`}
            onClick={() => onOpen(f)}
            onMouseEnter={() => onHover(f.id)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(f.id)}
            onBlur={() => onHover(null)}
          >
            <span
              className={styles.dot}
              style={{ background: findingColor(f.findingType) }}
              aria-hidden="true"
            />
            <span className={styles.itemText}>
              <span className={styles.itemPlace}>
                {placeLabel(t, { region: f.region, side: f.side, surface: f.surface })}
              </span>
              <span className={styles.itemMeta}>{findingSummary(t, f)}</span>
              {f.note && <span className={styles.itemNote}>{f.note}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function FindingForm({
  encounterId,
  draft,
  onPlaceChange,
  onDone,
  onCancel,
}: {
  encounterId: string;
  draft: Draft;
  onPlaceChange: (place: BodyPlace) => void;
  onDone: (id: string | null) => void;
  onCancel: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { addFinding, updateFinding, removeFinding } = useEncounterActions();
  const existing = draft.mode === "edit" ? draft.finding : null;
  const place: BodyPlace = existing
    ? { region: existing.region, side: existing.side, surface: existing.surface }
    : draft.mode === "new"
      ? draft.place
      : { region: "KNEE", side: "LEFT", surface: "ANTERIOR" };
  const [type, setType] = useState<FindingType>(existing?.findingType ?? "PAIN");
  const [severity, setSeverity] = useState<FindingSeverity>(
    existing?.severity ?? "MODERATE",
  );
  const [pain, setPain] = useState<number>(existing?.painScore ?? 5);
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const saving = addFinding.isPending || updateFinding.isPending;

  const regionOptions = useMemo(
    () =>
      BODY_REGION_CODES.map((r) => ({ value: r, label: t(`anatomy.regions.${r}`) })).sort(
        (a, b) => a.label.localeCompare(b.label, i18n.language),
      ),
    [t, i18n.language],
  );

  const onError = (e: unknown) => {
    const reason = isApiError(e)
      ? (e.details as { reason?: unknown } | null)?.reason
      : undefined;
    const known = typeof reason === "string" && t(`bodyMap.reasons.${reason}`, "");
    setError(known || errorMessage(e));
  };

  const submit = () => {
    setError(null);
    const values = {
      findingType: type,
      severity,
      painScore: type === "PAIN" ? pain : null,
      note: note.trim() || null,
    };
    if (existing) {
      updateFinding.mutate(
        { id: encounterId, findingId: existing.id, ...values },
        {
          onSuccess: () => {
            void message.success(t("bodyMap.updated"));
            onDone(existing.id);
          },
          onError,
        },
      );
      return;
    }
    if (draft.mode !== "new") return;
    addFinding.mutate(
      { id: encounterId, ...place, ...values, point: draft.point },
      {
        onSuccess: (visit) => {
          void message.success(t("bodyMap.added"));
          onDone(visit.bodyFindings.at(-1)?.id ?? null);
        },
        onError,
      },
    );
  };

  const remove = () => {
    if (!existing) return;
    removeFinding.mutate(
      { id: encounterId, findingId: existing.id },
      {
        onSuccess: () => {
          void message.success(t("bodyMap.removed"));
          onDone(null);
        },
        onError,
      },
    );
  };

  const manual = draft.mode === "new" && draft.manual;
  const setRegion = (region: BodyRegion) => {
    const sides = sidesFor(region);
    onPlaceChange({
      ...place,
      region,
      side: sides.includes(place.side) ? place.side : sides[0],
    });
  };

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className={styles.formHead}>
        <span className={styles.formKicker}>
          {t(existing ? "bodyMap.editTitle" : "bodyMap.newTitle")}
        </span>
        <strong className={styles.formPlace}>{placeLabel(t, place)}</strong>
        {existing && <span className={styles.muted}>{t("bodyMap.placeLocked")}</span>}
      </div>

      {manual && (
        <div className={styles.placeFields}>
          <label className={styles.field}>
            <span className={styles.label}>{t("bodyMap.region")}</span>
            <Select<BodyRegion>
              showSearch
              optionFilterProp="label"
              value={place.region}
              onChange={setRegion}
              options={regionOptions}
              autoFocus
            />
          </label>
          <div className={styles.field}>
            <span className={styles.label}>{t("bodyMap.side")}</span>
            <Segmented<BodySide>
              block
              value={place.side}
              onChange={(side) => onPlaceChange({ ...place, side })}
              options={sidesFor(place.region).map((s) => ({
                value: s,
                label: t(`anatomy.sideLabels.${s}`),
              }))}
            />
          </div>
          <div className={styles.field}>
            <span className={styles.label}>{t("bodyMap.surface")}</span>
            <Segmented<BodySurface>
              block
              value={place.surface}
              onChange={(surface) => onPlaceChange({ ...place, surface })}
              options={(["ANTERIOR", "POSTERIOR"] as const).map((s) => ({
                value: s,
                label: t(`anatomy.surfaceLabels.${s}`),
              }))}
            />
          </div>
        </div>
      )}

      <div className={styles.field} role="group" aria-label={t("bodyMap.type")}>
        <span className={styles.label}>{t("bodyMap.type")}</span>
        <div className={styles.types}>
          {FINDING_TYPES.map((ft) => (
            <button
              key={ft}
              type="button"
              aria-pressed={ft === type}
              className={`${styles.typeChip} ${ft === type ? styles.typeChipActive : ""}`}
              style={{ "--chip": findingColor(ft) } as React.CSSProperties}
              onClick={() => setType(ft)}
            >
              <span
                className={styles.dot}
                style={{ background: findingColor(ft) }}
                aria-hidden="true"
              />
              {t(`anatomy.types.${ft}`)}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t("bodyMap.severity")}</span>
        <Segmented<FindingSeverity>
          block
          value={severity}
          onChange={setSeverity}
          options={FINDING_SEVERITIES.map((s) => ({
            value: s,
            label: t(`anatomy.severities.${s}`),
          }))}
        />
      </div>

      {type === "PAIN" && (
        <div className={styles.field}>
          <span className={styles.label}>
            {t("bodyMap.painScore")} <strong className={styles.painValue}>{pain}</strong>
          </span>
          <Slider
            min={0}
            max={10}
            value={pain}
            onChange={setPain}
            marks={{ 0: "0", 5: "5", 10: "10" }}
            aria-label={t("bodyMap.painScore")}
          />
        </div>
      )}

      <label className={styles.field}>
        <span className={styles.label}>{t("bodyMap.note")}</span>
        <Input.TextArea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          autoSize={{ minRows: 2, maxRows: 5 }}
          placeholder={t("bodyMap.notePlaceholder")}
        />
      </label>

      {error && <Alert type="error" showIcon title={error} />}

      <div className={styles.formActions}>
        {existing ? (
          <Popconfirm
            title={t("bodyMap.deleteConfirm")}
            okText={t("bodyMap.delete")}
            cancelText={t("bodyMap.cancel")}
            okButtonProps={{ danger: true, loading: removeFinding.isPending }}
            onConfirm={remove}
          >
            <Button danger type="text" icon={<DeleteOutlined />}>
              {t("bodyMap.delete")}
            </Button>
          </Popconfirm>
        ) : (
          <span />
        )}
        <div className={styles.formButtons}>
          <Button onClick={onCancel}>{t("bodyMap.cancel")}</Button>
          <Button type="primary" htmlType="submit" loading={saving}>
            {t("bodyMap.save")}
          </Button>
        </div>
      </div>
    </form>
  );
}
