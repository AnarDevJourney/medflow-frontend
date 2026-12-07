import {
  ArrowLeftOutlined,
  BulbOutlined,
  CloseOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  PlayCircleOutlined,
  QuestionCircleOutlined,
  RightOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Button, Input, Skeleton, Tooltip, type InputRef } from "antd";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { ShortcutKeys, useShortcuts } from "@features/shortcuts";
import { useHelp } from "../HelpContext";
import { useHelpContent } from "../hooks/useHelpContent";
import {
  HELP_GROUPS,
  HELP_SECTIONS,
  HELP_TOPIC_BY_ID,
  hasTour,
  type HelpContent,
  type HelpSection,
  type HelpSectionId,
  type HelpTopicId,
} from "../topics";
import { searchHelp } from "../utils/search";
import { Highlighted, HelpText } from "./HelpText";
import styles from "./HelpPanel.module.css";

const sectionDomId = (topic: HelpTopicId, section: string) => `help-${topic}-${section}`;

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scroll a section into view inside the panel and flash it briefly
function revealSection(body: HTMLElement | null, id: string) {
  const element = body?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  if (!element) return;
  element.scrollIntoView({
    block: "start",
    behavior: reducedMotion() ? "auto" : "smooth",
  });
  element.classList.remove(styles.flash);
  void element.offsetWidth; // restart the animation
  element.classList.add(styles.flash);
}

// The help panel: docked on the right next to the page (not a dialog — the
// page keeps working), over it on narrow screens. Shows the current page's
// topic, the topic list or search results.
export function HelpPanel() {
  const { open } = useHelp();
  if (!open) return null;
  return <PanelBody />;
}

function PanelBody() {
  const { t } = useTranslation();
  const { view, pageTopic, visibleTopics, openHelp, showHome, closeHelp } = useHelp();
  const content = useHelpContent();
  const [query, setQuery] = useState("");
  const searchRef = useRef<InputRef>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const titles = useMemo(
    () =>
      Object.fromEntries(
        Object.keys(HELP_SECTIONS).map((id) => [id, t(`help.topics.${id}`)]),
      ) as Record<HelpTopicId, string>,
    [t],
  );

  // Focus the search when the panel opens; give focus back when it closes.
  // <html data-help-open> lets corner cards move out of the panel's way.
  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    document.documentElement.dataset.helpOpen = "";
    searchRef.current?.focus({ preventScroll: true });
    return () => {
      delete document.documentElement.dataset.helpOpen;
      const back = returnFocus.current;
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
  }, []);

  // A new view: top of the panel, or the requested section
  const viewKey =
    view.kind === "topic" ? `${view.topic}:${view.section ?? ""}:${view.nonce}` : "home";
  useEffect(() => {
    if (!content.data) return;
    if (view.kind === "topic" && view.section) {
      revealSection(bodyRef.current, sectionDomId(view.topic, view.section));
    } else {
      bodyRef.current?.scrollTo({ top: 0 });
    }
    // viewKey stands for the view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, content.data]);

  const go = (topic: HelpTopicId, section?: HelpSectionId) => {
    setQuery("");
    openHelp({ topic, section });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    if (query) setQuery("");
    else closeHelp();
  };

  const searching = query.trim().length > 0;

  return (
    <aside
      className={styles.panel}
      aria-label={t("help.title")}
      onKeyDown={onKeyDown}
      data-help-panel
    >
      <header className={styles.header}>
        <span className={styles.brandIcon}>
          <QuestionCircleOutlined />
        </span>
        <div className={styles.headerText}>
          <h2 className={styles.headerTitle}>{t("help.title")}</h2>
          <span className={styles.headerSub}>{t("help.subtitle")}</span>
        </div>
        <Tooltip title={t("help.close")}>
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined />}
            aria-label={t("help.close")}
            onClick={closeHelp}
          />
        </Tooltip>
      </header>

      <div className={styles.searchRow}>
        <Input
          ref={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          prefix={<SearchOutlined className={styles.searchIcon} />}
          placeholder={t("help.searchPlaceholder")}
          aria-label={t("help.searchPlaceholder")}
          allowClear
        />
      </div>

      <div ref={bodyRef} className={styles.body}>
        {content.isPending ? (
          <PanelSkeleton />
        ) : content.isError ? (
          <div className={styles.state}>
            <strong>{t("help.loadError")}</strong>
            <Button size="small" onClick={() => void content.refetch()}>
              {t("help.retry")}
            </Button>
          </div>
        ) : searching ? (
          <SearchResults
            query={query}
            content={content.data}
            titles={titles}
            visible={visibleTopics}
            onPick={go}
          />
        ) : view.kind === "topic" && visibleTopics.includes(view.topic) ? (
          <TopicView
            topic={view.topic}
            content={content.data}
            titles={titles}
            isPage={view.topic === pageTopic}
            visible={visibleTopics}
            onHome={showHome}
            onPick={go}
            bodyRef={bodyRef}
          />
        ) : (
          <HomeView
            content={content.data}
            titles={titles}
            pageTopic={pageTopic}
            visible={visibleTopics}
            onPick={go}
          />
        )}
      </div>

      <PanelFooter />
    </aside>
  );
}

function PanelSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy>
      <Skeleton.Avatar active shape="square" size={40} />
      <Skeleton active title={{ width: "60%" }} paragraph={{ rows: 2 }} />
      <Skeleton active title={false} paragraph={{ rows: 5 }} />
    </div>
  );
}

function PanelFooter() {
  const { t } = useTranslation();
  const { openHelp: openShortcuts } = useShortcuts();
  return (
    <footer className={styles.footer}>
      <span className={styles.footerHint}>
        <Trans
          i18nKey="help.footerToggle"
          components={{ key: <ShortcutKeys combo="f1" /> }}
        />
      </span>
      <button type="button" className={styles.footerLink} onClick={openShortcuts}>
        <ShortcutKeys combo="?" />
        {t("help.allShortcuts")}
      </button>
    </footer>
  );
}

// ---- One topic ----

function TopicView({
  topic,
  content,
  titles,
  isPage,
  visible,
  onHome,
  onPick,
  bodyRef,
}: {
  topic: HelpTopicId;
  content: HelpContent;
  titles: Record<HelpTopicId, string>;
  isPage: boolean;
  visible: HelpTopicId[];
  onHome: () => void;
  onPick: (topic: HelpTopicId, section?: HelpSectionId) => void;
  bodyRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation();
  const { startTour } = useHelp();
  const meta = HELP_TOPIC_BY_ID.get(topic)!;
  const text = content[topic];
  const sections = text.sections as Record<string, HelpSection>;
  const order = HELP_SECTIONS[topic] as readonly string[];
  const related = (meta.related ?? []).filter((id) => visible.includes(id));

  return (
    <article className={styles.topic} key={topic}>
      <div className={styles.crumbs}>
        <button type="button" className={styles.backLink} onClick={onHome}>
          <ArrowLeftOutlined />
          {t("help.allTopics")}
        </button>
        {isPage && <span className={styles.pageChip}>{t("help.thisPage")}</span>}
      </div>

      <div className={styles.hero}>
        <span className={styles.heroIcon}>{meta.icon}</span>
        <div className={styles.heroText}>
          <h3 className={styles.topicTitle}>{titles[topic]}</h3>
          <p className={styles.summary}>
            <HelpText text={text.summary} />
          </p>
          {isPage && hasTour(topic) && (
            <Button
              size="small"
              icon={<PlayCircleOutlined />}
              className={styles.tourButton}
              onClick={() => startTour(topic)}
            >
              {t("help.tour.showMe")}
            </Button>
          )}
        </div>
      </div>

      {order.length > 2 && (
        <nav className={styles.toc} aria-label={t("help.inThisTopic")}>
          <span className={styles.tocLabel}>{t("help.inThisTopic")}</span>
          <div className={styles.tocItems}>
            {order.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.tocItem}
                onClick={() => revealSection(bodyRef.current, sectionDomId(topic, id))}
              >
                {sections[id].title}
              </button>
            ))}
          </div>
        </nav>
      )}

      {order.map((id) => (
        <SectionBlock key={id} id={sectionDomId(topic, id)} section={sections[id]} />
      ))}

      {text.tips && text.tips.length > 0 && (
        <Block icon={<BulbOutlined />} title={t("help.tips")} tone="tips">
          <ul className={styles.tipList}>
            {text.tips.map((tip) => (
              <li key={tip}>
                <HelpText text={tip} />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {meta.shortcuts && meta.shortcuts.length > 0 && (
        <div className={styles.shortcuts}>
          <h4 className={styles.blockTitle}>{t("help.shortcuts")}</h4>
          {meta.shortcuts.map((shortcut) => (
            <div key={shortcut.labelKey} className={styles.shortcutRow}>
              <span>{t(shortcut.labelKey)}</span>
              <ShortcutKeys combo={shortcut.combo} />
            </div>
          ))}
        </div>
      )}

      {related.length > 0 && (
        <div className={styles.related}>
          <h4 className={styles.blockTitle}>{t("help.related")}</h4>
          {related.map((id) => (
            <TopicRow
              key={id}
              topic={id}
              title={titles[id]}
              summary={content[id].summary}
              onClick={() => onPick(id)}
              compact
            />
          ))}
        </div>
      )}
    </article>
  );
}

function SectionBlock({ id, section }: { id: string; section: HelpSection }) {
  return (
    <section id={id} className={styles.section}>
      <h4 className={styles.sectionTitle}>{section.title}</h4>
      {section.intro && (
        <p className={styles.paragraph}>
          <HelpText text={section.intro} />
        </p>
      )}
      {section.steps && (
        <ol className={styles.steps}>
          {section.steps.map((step) => (
            <li key={step}>
              <HelpText text={step} />
            </li>
          ))}
        </ol>
      )}
      {section.points && (
        <ul className={styles.points}>
          {section.points.map((point) => (
            <li key={point}>
              <HelpText text={point} />
            </li>
          ))}
        </ul>
      )}
      {section.note && (
        <div
          className={`${styles.note} ${section.note.tone === "warning" ? styles.noteWarning : ""}`}
          role="note"
        >
          {section.note.tone === "warning" ? (
            <ExclamationCircleOutlined className={styles.noteIcon} />
          ) : (
            <InfoCircleOutlined className={styles.noteIcon} />
          )}
          <span>
            <HelpText text={section.note.text} />
          </span>
        </div>
      )}
    </section>
  );
}

function Block({
  icon,
  title,
  tone,
  children,
}: {
  icon: ReactNode;
  title: string;
  tone: "tips";
  children: ReactNode;
}) {
  return (
    <div className={`${styles.block} ${styles[tone]}`}>
      <h4 className={styles.blockTitle}>
        <span className={styles.blockIcon}>{icon}</span>
        {title}
      </h4>
      {children}
    </div>
  );
}

// ---- Topic list ----

function HomeView({
  content,
  titles,
  pageTopic,
  visible,
  onPick,
}: {
  content: HelpContent;
  titles: Record<HelpTopicId, string>;
  pageTopic: HelpTopicId | undefined;
  visible: HelpTopicId[];
  onPick: (topic: HelpTopicId) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.home}>
      {pageTopic && (
        <button
          type="button"
          className={styles.feature}
          onClick={() => onPick(pageTopic)}
        >
          <span className={styles.featureLabel}>{t("help.aboutThisPage")}</span>
          <span className={styles.featureMain}>
            <span className={styles.heroIcon}>
              {HELP_TOPIC_BY_ID.get(pageTopic)!.icon}
            </span>
            <span className={styles.featureText}>
              <strong>{titles[pageTopic]}</strong>
              <span>{content[pageTopic].summary}</span>
            </span>
            <RightOutlined className={styles.chevron} />
          </span>
        </button>
      )}

      {HELP_GROUPS.map((group) => {
        const topics = visible.filter(
          (id) => HELP_TOPIC_BY_ID.get(id)!.group === group && id !== pageTopic,
        );
        if (topics.length === 0) return null;
        return (
          <div key={group} className={styles.group}>
            <h4 className={styles.groupTitle}>{t(`help.groups.${group}`)}</h4>
            {topics.map((id) => (
              <TopicRow
                key={id}
                topic={id}
                title={titles[id]}
                summary={content[id].summary}
                onClick={() => onPick(id)}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function TopicRow({
  topic,
  title,
  summary,
  onClick,
  compact,
}: {
  topic: HelpTopicId;
  title: string;
  summary: string;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className={`${styles.row} ${compact ? styles.rowCompact : ""}`}
      onClick={onClick}
    >
      <span className={styles.rowIcon}>{HELP_TOPIC_BY_ID.get(topic)!.icon}</span>
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{title}</span>
        <span className={styles.rowSummary}>{summary}</span>
      </span>
      <RightOutlined className={styles.chevron} />
    </button>
  );
}

// ---- Search ----

function SearchResults({
  query,
  content,
  titles,
  visible,
  onPick,
}: {
  query: string;
  content: HelpContent;
  titles: Record<HelpTopicId, string>;
  visible: HelpTopicId[];
  onPick: (topic: HelpTopicId, section?: HelpSectionId) => void;
}) {
  const { t } = useTranslation();
  const hits = useMemo(
    () => searchHelp(query, content, titles, visible),
    [query, content, titles, visible],
  );

  if (hits.length === 0) {
    return (
      <div className={styles.state}>
        <span className={styles.stateIcon}>
          <SearchOutlined />
        </span>
        <strong>{t("help.noResults", { query: query.trim() })}</strong>
        <span>{t("help.noResultsText")}</span>
      </div>
    );
  }

  return (
    <div className={styles.results} role="list" aria-live="polite">
      <span className={styles.groupTitle}>
        {t("help.results", { count: hits.length })}
      </span>
      {hits.map((hit) => (
        <button
          key={hit.topic}
          type="button"
          role="listitem"
          className={styles.result}
          onClick={() => onPick(hit.topic, hit.section)}
        >
          <span className={styles.rowIcon}>{HELP_TOPIC_BY_ID.get(hit.topic)!.icon}</span>
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>
              <Highlighted text={titles[hit.topic]} query={query} />
              {hit.sectionTitle && (
                <span className={styles.resultSection}>
                  {" · "}
                  <Highlighted text={hit.sectionTitle} query={query} />
                </span>
              )}
            </span>
            {hit.snippet && (
              <span className={styles.resultSnippet}>
                <Highlighted text={hit.snippet} query={query} />
              </span>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
