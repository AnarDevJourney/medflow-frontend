import { EditOutlined, PlusOutlined, TagsOutlined } from "@ant-design/icons";
import { App, Form, Input, InputNumber } from "antd";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useFormDraft } from "@lib/drafts";
import { FormField } from "@components/ui/FormField";
import { isApiError } from "@lib/api/errors";
import { applyFieldErrors } from "@lib/api/formErrors";
import { useErrorMessage } from "@lib/api/useErrorMessage";
import { useCatalogActions } from "../hooks/useCatalog";
import {
  categoryOf,
  SERVICE_CODE,
  type CatalogService,
} from "../services/billingService";
import { decimalSeparator } from "../utils/money";
import { CategoryTag } from "./CategoryTag";
import styles from "./Billing.module.css";

interface Values {
  code: string;
  name: string;
  nameAz: string;
  nameRu: string;
  price: number | null;
}

const EMPTY: Values = { code: "", name: "", nameAz: "", nameRu: "", price: null };

// Prefill for a new entry (e.g. a department without its own consultation)
export type ServicePreset = Partial<Values>;

const toValues = (s: CatalogService): Values => ({
  code: s.code,
  name: s.name,
  nameAz: s.nameAz ?? "",
  nameRu: s.nameRu ?? "",
  price: Number(s.price),
});

// Add (service = null) or edit one. Code and category are fixed after
// creation — invoices reference the code; the category follows it.
export function ServiceModal({
  open,
  service: selected,
  preset,
  onClose,
}: {
  open: boolean;
  service: CatalogService | null;
  preset?: ServicePreset;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const errorMessage = useErrorMessage();
  const { create, update } = useCatalogActions();
  const [service, setService] = useState(selected);
  if (selected && selected !== service) setService(selected);
  const editing = service !== null;

  const form = useForm<Values>({
    mode: "onSubmit",
    defaultValues: EMPTY,
    values: service ? toValues(service) : { ...EMPTY, ...preset },
  });
  const { control, handleSubmit, formState, reset, setError } = form;
  // Unfinished input survives a closed tab or modal
  const draft = useFormDraft(form, {
    key: service
      ? `service:${service.code}`
      : `service:new:${JSON.stringify(preset ?? {})}`,
    enabled: open,
    version: service?.updatedAt,
  });
  const code = useWatch({ control, name: "code" });
  const { errors } = formState;

  const onError = (error: unknown) => {
    if (isApiError(error, "CONFLICT")) {
      setError("code", { message: t("prices.codeTaken") });
      return;
    }
    if (!applyFieldErrors(error, setError)) void message.error(errorMessage(error));
  };

  const submit = handleSubmit((v) => {
    const names = {
      name: v.name.trim(),
      nameAz: v.nameAz.trim() || null,
      nameRu: v.nameRu.trim() || null,
      price: v.price!,
    };
    if (service) {
      update.mutate(
        { code: service.code, ...names },
        {
          onSuccess: () => {
            void message.success(t("prices.saved"));
            draft.clear();
            onClose();
          },
          onError,
        },
      );
    } else {
      create.mutate(
        { code: v.code.trim(), ...names },
        {
          onSuccess: (created) => {
            void message.success(t("prices.created", { code: created.code }));
            draft.clear();
            onClose();
          },
          onError,
        },
      );
    }
  });

  const normalized = code.trim().toUpperCase();
  return (
    <AppModal
      open={open}
      onClose={onClose}
      afterClose={() => {
        setService(null);
        reset(EMPTY);
      }}
      title={t(editing ? "prices.editTitle" : "prices.createTitle")}
      description={t(editing ? "prices.editText" : "prices.createText")}
      icon={editing ? <EditOutlined /> : <TagsOutlined />}
      onSubmit={(event) => void submit(event)}
      dirty={formState.isDirty}
      draft={draft}
      primaryAction={{
        label: t(editing ? "common.save" : "prices.addButton"),
        icon: editing ? undefined : <PlusOutlined />,
        loading: create.isPending || update.isPending,
      }}
    >
      <Form layout="vertical" requiredMark={false} component="div">
        <div className={styles.formRow}>
          <FormField
            label={t("prices.fields.code")}
            error={errors.code}
            htmlFor="service-code"
            extra={
              !editing && normalized && SERVICE_CODE.test(normalized) ? (
                <span className={styles.categoryHint}>
                  {t("prices.categoryHint")}{" "}
                  <CategoryTag category={categoryOf(normalized)} />
                </span>
              ) : (
                t("prices.codeHint")
              )
            }
          >
            <Controller
              name="code"
              control={control}
              rules={{
                validate: (value) => {
                  const v = value.trim().toUpperCase();
                  if (!v) return t("prices.codeRequired");
                  return SERVICE_CODE.test(v) || t("prices.codeInvalid");
                },
              }}
              render={({ field }) => (
                <Input
                  {...field}
                  id="service-code"
                  disabled={editing}
                  maxLength={30}
                  autoFocus={!editing}
                  placeholder="ECHO"
                  onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                  className={styles.codeInput}
                />
              )}
            />
          </FormField>
          <FormField
            label={t("prices.fields.price")}
            error={errors.price}
            htmlFor="service-price"
          >
            <Controller
              name="price"
              control={control}
              rules={{
                validate: (value) =>
                  (value !== null && value >= 0) || t("prices.priceRequired"),
              }}
              render={({ field }) => (
                <InputNumber
                  id="service-price"
                  value={field.value}
                  onChange={(v) => field.onChange(v)}
                  onBlur={field.onBlur}
                  min={0}
                  max={99999.99}
                  precision={2}
                  step={0.5}
                  inputMode="decimal"
                  suffix="₼"
                  decimalSeparator={decimalSeparator(i18n.language)}
                  autoFocus={editing}
                  className={styles.fullWidth}
                />
              )}
            />
          </FormField>
        </div>
        <FormField
          label={t("prices.fields.name")}
          error={errors.name}
          htmlFor="service-name"
        >
          <Controller
            name="name"
            control={control}
            rules={{
              validate: (value) => value.trim().length > 0 || t("prices.nameRequired"),
            }}
            render={({ field }) => (
              <Input
                {...field}
                id="service-name"
                maxLength={150}
                placeholder="Echocardiography"
              />
            )}
          />
        </FormField>
        <div className={styles.formRow}>
          <FormField
            label={t("prices.fields.nameAz")}
            error={errors.nameAz}
            htmlFor="service-name-az"
          >
            <Controller
              name="nameAz"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  id="service-name-az"
                  maxLength={150}
                  placeholder="Exokardioqrafiya"
                />
              )}
            />
          </FormField>
          <FormField
            label={t("prices.fields.nameRu")}
            error={errors.nameRu}
            htmlFor="service-name-ru"
          >
            <Controller
              name="nameRu"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  id="service-name-ru"
                  maxLength={150}
                  placeholder="Эхокардиография"
                />
              )}
            />
          </FormField>
        </div>
        {editing && <p className={styles.note}>{t("prices.snapshotNote")}</p>}
      </Form>
    </AppModal>
  );
}
