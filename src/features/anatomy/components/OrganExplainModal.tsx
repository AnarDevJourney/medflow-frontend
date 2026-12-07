import { EyeOutlined, PauseOutlined, CaretRightOutlined } from "@ant-design/icons";
import { Button, Skeleton } from "antd";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppModal } from "@components/modal";
import { useLastDefined } from "@hooks/useLastDefined";
import { useTheme } from "@lib/theme/useTheme";
import { ORGAN_ATTRIBUTION, type Organ } from "../model/organs";
import { placeLabel } from "../model/labels";
import { hasWebGL } from "../utils/webgl";
import { BodyDiagram2D } from "./BodyDiagram2D";
import { SceneBoundary } from "./SceneBoundary";
import styles from "./Anatomy.module.css";

const OrganScene = lazy(() => import("./OrganScene"));

export interface OrganExplainTarget {
  organ: Organ;
  // the diagnosis in plain words
  title: string;
  code: string | null;
}

// "Show the patient" (3D phase): the organ a diagnosis is about, big, in a
// see-through body, with one plain sentence. 2D without WebGL.
export function OrganExplainModal({
  target: selected,
  onClose,
}: {
  target: OrganExplainTarget | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { reducedMotion } = useTheme();
  const target = useLastDefined(selected);
  const [rotating, setRotating] = useState(!reducedMotion);
  const [failed, setFailed] = useState(false);
  const webgl = hasWebGL() && !failed;

  const diagram = target && (
    <BodyDiagram2D
      pins={[]}
      markedPartIds={new Set(target.organ.parts)}
      pending={null}
      interactive={false}
      labelFor={(place) => placeLabel(t, place)}
    />
  );

  return (
    <AppModal
      open={selected !== null}
      onClose={onClose}
      afterClose={() => setRotating(!reducedMotion)}
      title={target?.title ?? ""}
      description={target ? t(`organs.names.${target.organ.id}`) : undefined}
      icon={<EyeOutlined />}
      size="xl"
      cancelText={t("common.close")}
      footerStart={
        webgl ? (
          <Button
            icon={rotating ? <PauseOutlined /> : <CaretRightOutlined />}
            onClick={() => setRotating((r) => !r)}
          >
            {rotating ? t("organs.stop") : t("organs.rotate")}
          </Button>
        ) : undefined
      }
    >
      {target && (
        <div className={styles.explain}>
          <div className={styles.explainStage}>
            {webgl ? (
              <SceneBoundary fallback={diagram} onError={() => setFailed(true)}>
                <Suspense fallback={<Skeleton.Node active className={styles.loading} />}>
                  <OrganScene
                    organ={target.organ}
                    autoRotate={rotating}
                    ariaLabel={t(`organs.names.${target.organ.id}`)}
                  />
                </Suspense>
              </SceneBoundary>
            ) : (
              diagram
            )}
          </div>
          <aside className={styles.explainText}>
            {target.code && <span className={styles.explainCode}>{target.code}</span>}
            <h3 className={styles.explainOrgan}>{t(`organs.names.${target.organ.id}`)}</h3>
            <p>{t(`organs.about.${target.organ.id}`)}</p>
            <p className={styles.explainHint}>{t("organs.hint")}</p>
            {target.organ.model && (
              <p className={styles.attribution}>
                {t("organs.attribution")} {ORGAN_ATTRIBUTION}
              </p>
            )}
          </aside>
        </div>
      )}
    </AppModal>
  );
}
