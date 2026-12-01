"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/paths";
import type { Project, WorkAccent } from "@/content/work";
import { useSiteContent } from "@/lib/site-content";
import { RevealLine } from "@/components/motion/reveal";
import { SectionPattern } from "@/components/ui/section-pattern";
import { useSectionProgressValue } from "@/lib/use-section-progress";
import { useStageSize } from "@/lib/use-stage-size";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

const INTRO_SVH = 80;
const STEP_SVH = 38;

/* The row of cards reads as one wall receding to the right: every slot back
   adds depth and yaw, so the panels line up along a single vanishing point
   (set as perspective-origin on .work-viewport). */
interface ScrollDriver {
  scrollTo: (target: number, options?: { duration?: number }) => void;
}

const WALL_YAW = 16; // degrees of yaw per slot of distance
const WALL_DEPTH = 480; // px of depth per slot of distance
const WALL_RAMP = 0.12; // conveyor fraction over which the wall unfolds

const WASH: Record<WorkAccent, string> = {
  violet: "bg-violet/55",
  sky: "bg-sky/55",
  peach: "bg-peach/55",
  lime: "bg-lime/55",
};

const FILL: Record<WorkAccent, string> = {
  violet: "bg-violet/80",
  sky: "bg-sky/80",
  peach: "bg-peach/80",
  lime: "bg-lime/80",
};

const GRID_STYLE = {
  backgroundImage:
    "linear-gradient(to right, var(--color-pattern-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--color-pattern-grid) 1px, transparent 1px)",
  backgroundSize: "48px 48px",
};

interface WorkConfig {
  visible: number;
  steps: number;
  introFraction: number;
  stagger: number;
  lift: number;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function clampRange(min: number, value: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function useVisibleCards() {
  const [visible, setVisible] = useState(2);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setVisible(query.matches ? 2 : 1);

    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return visible;
}

function useMounted() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return mounted;
}

function CoverArt({ project }: { project: Project }) {
  if (project.visual === "halo") {
    return (
      <div className="relative aspect-square h-[56%]">
        <span className="absolute inset-0 rounded-full border border-foreground/10" />
        <span className="absolute inset-[11%] rounded-full border border-foreground/[0.07]" />
        <span
          className={cn(
            "absolute inset-[28%] rounded-full shadow-[0_24px_60px_-20px_rgb(0_0_0/0.4)]",
            FILL[project.accent]
          )}
        />
        <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/70" />
      </div>
    );
  }

  if (project.visual === "arch") {
    return (
      <div className="relative h-[62%] w-[42%]">
        <span className="absolute inset-0 overflow-hidden rounded-t-full border border-foreground/10 bg-[var(--color-glass-soft)]">
          <span
            className={cn(
              "absolute inset-x-0 bottom-0 h-[78%] rounded-t-full",
              FILL[project.accent]
            )}
          />
          <span className="absolute inset-x-0 bottom-[32%] h-px bg-foreground/15" />
        </span>
        <span className="absolute -right-6 top-[32%] h-14 w-14 translate-x-full rounded-full border border-foreground/10 bg-[var(--color-glass)] backdrop-blur-sm" />
      </div>
    );
  }

  if (project.visual === "stack") {
    return (
      <div className="relative h-[56%] w-[55%]">
        <span className="absolute left-0 top-[18%] h-2/3 w-2/3 -rotate-6 rounded-[18px] border border-foreground/10 bg-[var(--color-glass)] shadow-[0_16px_36px_-24px_rgb(0_0_0/0.35)]" />
        <span className="absolute left-[16%] top-[6%] h-2/3 w-2/3 rotate-3 rounded-[18px] border border-foreground/10 bg-[var(--color-surface)] shadow-[0_16px_36px_-24px_rgb(0_0_0/0.3)]" />
        <span
          className={cn(
            "absolute bottom-0 right-0 h-2/3 w-2/3 rotate-12 rounded-[18px] border border-foreground/10 shadow-[0_20px_40px_-24px_rgb(0_0_0/0.4)]",
            FILL[project.accent]
          )}
        />
      </div>
    );
  }

  return (
    <div className="flex h-[56%] items-end gap-2.5 md:gap-3.5">
      {[38, 62, 46, 82, 57].map((height, index) => (
        <span
          key={height}
          className={cn(
            "w-4 rounded-full md:w-5",
            index === 3 ? FILL[project.accent] : "bg-foreground/10"
          )}
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}

function ProjectCover({
  project,
  index,
  isPlaceholder,
  className,
}: {
  project: Project;
  index: number;
  isPlaceholder: boolean;
  className?: string;
}) {
  const cover = project.cover ? withBase(project.cover) : undefined;
  const hasCover = Boolean(cover);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_28px_70px_-56px_rgb(0_0_0/0.35)]",
        className
      )}
    >
      {hasCover ? (
        <>
          <img
            src={cover}
            alt=""
            loading={index < 2 ? "eager" : "lazy"}
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/0 to-black/65" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 opacity-70" style={GRID_STYLE} />
          <div
            className={cn(
              "absolute -left-20 -top-24 h-64 w-64 rounded-full opacity-70 blur-[90px]",
              WASH[project.accent]
            )}
          />
          <div
            className={cn(
              "absolute -bottom-28 -right-16 h-72 w-72 rounded-full opacity-45 blur-[100px]",
              WASH[project.accent]
            )}
          />

          <div className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out group-hover:scale-[1.035]">
            <CoverArt project={project} />
          </div>
        </>
      )}

      <div
        className={cn(
          "absolute inset-x-5 top-4 flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.2em] md:inset-x-6 md:top-5",
          hasCover ? "text-white/80 drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]" : "text-foreground/50"
        )}
      >
        <span>N° {String(index + 1).padStart(2, "0")}</span>
        <span>{project.year}</span>
      </div>

      <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-4 md:inset-x-6 md:bottom-5">
        <span
          className={cn(
            "font-display text-[2.4rem] italic leading-none drop-shadow-sm md:text-[2.8rem]",
            hasCover ? "text-white/90" : "text-foreground/80"
          )}
        >
          {project.mark}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-glass-strong)] px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.16em] text-foreground/75 backdrop-blur-sm transition-colors duration-300",
            !isPlaceholder && "group-hover:bg-[var(--color-glass-strong)] group-hover:text-foreground"
          )}
        >
          {isPlaceholder ? "Case study soon" : "View project"}
          {!isPlaceholder && (
            <ArrowUpRight
              className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </span>
      </div>
    </div>
  );
}

function WorkCardBody({
  project,
  isPlaceholder,
}: {
  project: Project;
  isPlaceholder: boolean;
}) {
  return (
    <div className="work-card-body mt-4 border-t border-[var(--color-border)] md:mt-5">
      <div className="px-6 pt-3 md:px-10 md:pt-4 lg:px-16">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground md:text-[10px]">
            {project.category}
            <span aria-hidden="true" className="mx-2 text-muted-foreground/40">
              /
            </span>
            {project.year}
          </p>
          <h3 className="mt-1.5 font-display text-[1.35rem] leading-[0.95] tracking-[-0.01em] md:text-[1.65rem]">
            {project.title}
          </h3>
        </div>

        {isPlaceholder ? (
          <span
            aria-hidden="true"
            className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-foreground/35"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
          </span>
        ) : (
          <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-foreground/60 transition-colors duration-300 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        )}
      </div>

      <p className="work-card-summary mt-2 line-clamp-2 max-w-[46ch] text-[12px] leading-relaxed text-muted-foreground md:text-[13px]">
        {project.summary}
      </p>

      <ul className="work-card-tags mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] font-medium uppercase tracking-[0.16em] text-muted-foreground/80">
        {project.tags.map((tag, tagIndex) => (
          <li key={`${tag}-${tagIndex}`} className="flex items-center gap-3">
            {tagIndex > 0 && (
              <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-foreground/25" />
            )}
            {tag}
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}

function WorkCard({
  project,
  index,
  visible,
  config,
  progress,
  align,
  wall,
  mounted,
  reduced,
}: {
  project: Project;
  index: number;
  visible: number;
  config: { current: WorkConfig };
  progress: MotionValue<number>;
  align: MotionValue<number>;
  wall: MotionValue<number>;
  mounted: boolean;
  reduced: boolean;
}) {
  const [inView, setInView] = useState(index < visible);

  const relative = useTransform(progress, (p) => {
    const c = config.current;
    const conveyor =
      c.steps === 0 ? 0 : clamp01((p - c.introFraction) / (1 - c.introFraction));
    return index - conveyor * c.steps;
  });

  const exit = useTransform(relative, (r) => clamp01(-r));

  // Distance back along the wall (slots to the right) and how far the card has
  // passed the camera on the left.
  const recede = useTransform(relative, (r) => clampRange(0, r, 12));
  const pass = exit;

  const yaw = useTransform<number, number>(
    [recede, pass, wall],
    ([r, p, w]) => (-r * WALL_YAW + p * 10) * w
  );
  const z = useTransform<number, number>(
    [recede, pass, wall],
    ([r, p, w]) => (-r * WALL_DEPTH + p * 150) * w
  );
  const opacity = useTransform<number, number>([recede, pass], ([r, p]) =>
    clampRange(0, 1 - clampRange(0, r - 1.1, 12) * 0.22 - p * 1.1, 1)
  );
  const y = useTransform(align, (a) => {
    const c = config.current;
    return index % 2 === 1 && index < c.visible ? c.stagger * (1 - a) : 0;
  });

  useMotionValueEvent(relative, "change", (r) => {
    // Every card that has not yet passed the camera stays interactive, so the
    // receding wall is hoverable/clickable too, not just the front pair.
    const next = r > -0.99;
    setInView((previous) => (previous === next ? previous : next));
  });

  useEffect(() => {
    setInView(relative.get() > -0.99);
  }, [relative]);

  const isPlaceholder = !project.href || project.href === "#";
  const inert = mounted && !reduced && !inView;

  const content = (
    <>
      <ProjectCover project={project} index={index} isPlaceholder={isPlaceholder} className="work-cover" />
      <WorkCardBody project={project} isPlaceholder={isPlaceholder} />
    </>
  );

  const cardClassName = cn(
    "work-card group relative block bg-background focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
  );

  if (isPlaceholder) {
    return (
      <motion.div
        data-work-card=""
        style={{ y, z, rotateY: yaw, opacity }}
        className={cn(cardClassName, "cursor-default")}
      >
        {content}
      </motion.div>
    );
  }

  return (
    <motion.a
      data-work-card=""
      href={withBase(project.href)}
      style={{ y, z, rotateY: yaw, opacity }}
      inert={inert}
      className={cardClassName}
    >
      {content}
    </motion.a>
  );
}

export function Work() {
  const { work } = useSiteContent();
  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rawProgress = useSectionProgressValue(wrapperRef, stageRef);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.5,
  });

  const visible = useVisibleCards();
  const { height } = useStageSize();
  const mounted = useMounted();
  const reduced = usePrefersReducedMotion();

  const count = work.projects.length;
  const visibleCount = Math.max(1, Math.min(visible, Math.max(1, count)));
  // Conveyor travel in card slots: run until the last card reaches the front,
  // then the landing ramp below centres it before the pin releases.
  const steps = Math.max(0, count - 1);
  const introFraction = steps === 0 ? 1 : INTRO_SVH / (INTRO_SVH + steps * STEP_SVH);
  const stagger = clampRange(40, height * 0.08, 96);
  const lift = clampRange(28, height * 0.055, 72);

  const configRef = useRef<WorkConfig>({
    visible: visibleCount,
    steps,
    introFraction,
    stagger,
    lift,
  });
  configRef.current = { visible: visibleCount, steps, introFraction, stagger, lift };

  const align = useTransform(smoothProgress, (p) => {
    const c = configRef.current;
    return c.introFraction > 0 ? clamp01(p / c.introFraction) : 0;
  });

  const activeIndex = useTransform(rawProgress, (p) => {
    const c = configRef.current;
    if (c.steps === 0) return 0;
    return clamp01((p - c.introFraction) / (1 - c.introFraction)) * c.steps;
  });

  const trackLift = useTransform(align, (a) => (1 - a) * configRef.current.lift);

  // Final landing: over the last card slot, ease the track right by the empty
  // side margin so the last card ends dead centre; the pin then releases.
  const landing = useTransform(rawProgress, (p) => {
    const c = configRef.current;
    if (c.steps <= 0) return 0;
    const conveyor = clamp01((p - c.introFraction) / (1 - c.introFraction));
    const start = Math.max(0, (c.steps - 1) / c.steps);
    const span = 1 - start;
    return span <= 0 ? conveyor : clamp01((conveyor - start) / span);
  });

  // Inset padding at rest, easing to 0 exactly when the conveyor starts, so the
  // intro cards sit a little off the screen edges and then run full-bleed.
  const trackInset = useTransform(align, (a) => 1 - a);

  // Wall unfolds over the first sliver of the conveyor so the intro keeps the
  // flat staggered pair, then the row settles into a steep receding plane.
  const wall = useTransform(smoothProgress, (p) => {
    const c = configRef.current;
    if (c.steps === 0) return 0;
    const conveyor = clamp01((p - c.introFraction) / (1 - c.introFraction));
    return clamp01(conveyor / WALL_RAMP);
  });

  const headerOpacity = useTransform(smoothProgress, (p) => {
    const c = configRef.current;
    const fadeDistance = Math.max(0.001, c.introFraction * 0.62);
    return 1 - clamp01(p / fadeDistance);
  });
  const headerY = useTransform(headerOpacity, (o) => (1 - o) * -18);

  const [current, setCurrent] = useState(1);

  useMotionValueEvent(activeIndex, "change", (value) => {
    const c = configRef.current;
    const conveyor = c.steps === 0 ? 0 : value / c.steps;
    const next = Math.min(
      Math.max(1, count),
      Math.round(conveyor * Math.max(0, count - 1)) + 1
    );
    setCurrent((previous) => (previous === next ? previous : next));
  });

  useEffect(() => {
    setCurrent(1);
  }, [count]);

  // Scroll snapping: once the runway is pinned, ease the page to the nearest
  // card slot after the user pauses, so one full card always settles in front
  // and every card becomes hoverable/clickable in turn.
  useEffect(() => {
    if (reduced || steps === 0) return;
    const el = wrapperRef.current;
    const stage = stageRef.current;
    if (!el || !stage) return;

    const points = [
      0,
      ...Array.from(
        { length: steps + 1 },
        (_, k) => introFraction + (k / steps) * (1 - introFraction)
      ),
    ];

    let timer = 0;
    let animating = false;

    const state = () => {
      const rect = el.getBoundingClientRect();
      const vh = stage.getBoundingClientRect().height;
      const travel = rect.height - vh;
      if (travel <= 0) return null;
      const p = Math.min(1, Math.max(0, -rect.top / travel));
      const pinned = rect.top <= 0.5 && rect.bottom >= vh - 0.5;
      return { p, travel, pinned };
    };

    const end = () => {
      animating = false;
    };

    const settle = () => {
      if (animating) return;
      const s = state();
      if (!s || !s.pinned) return;
      let best = points[0];
      for (const q of points) {
        if (Math.abs(q - s.p) < Math.abs(best - s.p)) best = q;
      }
      const delta = (best - s.p) * s.travel;
      if (Math.abs(delta) < 2) return;
      animating = true;
      window.addEventListener("scrollend", end, { once: true });
      window.clearTimeout(timer);
      timer = window.setTimeout(end, 800);
      const top = window.scrollY + delta;
      const lenis = (window as unknown as { __lenis?: ScrollDriver }).__lenis;
      if (lenis) lenis.scrollTo(top, { duration: 0.6 });
      else window.scrollTo({ top, behavior: "smooth" });
    };

    const onScroll = () => {
      if (animating) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", end);
      window.clearTimeout(timer);
    };
  }, [reduced, steps, introFraction]);

  const wrapperHeight = `calc(100svh + ${INTRO_SVH + steps * STEP_SVH}svh)`;
  const projectCount = `${String(count).padStart(2, "0")} projects`;
  const totalLabel = String(count).padStart(2, "0");
  const currentLabel = String(current).padStart(2, "0");

  return (
    <section
      id="work"
      ref={wrapperRef}
      data-work-pin=""
      aria-labelledby="work-heading"
      className="work-gallery relative border-t border-[var(--color-border)]"
      style={{ height: wrapperHeight }}
    >
      <div
        ref={stageRef}
        data-work-stage=""
        className="work-stage sticky top-0 h-svh overflow-hidden"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-[16%] -top-40 h-[620px] w-[620px] rounded-full bg-[var(--color-blob-3)] opacity-35 blur-[160px]" />
          <SectionPattern edge="right" variant="grid" />
        </div>

        <div className="work-stage-inner relative flex h-full flex-col">
          <header className="work-header pointer-events-none absolute inset-x-0 top-0 z-20">
            <div className="w-full px-6 md:px-10 lg:px-16">
            <div className="work-topbar flex items-center justify-between gap-4 pt-7 md:pt-9">
              <p className="flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.26em] text-muted-foreground">
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-foreground" />
                {work.eyebrow}
              </p>
              <p className="hidden text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70 md:block">
                {work.period}
              </p>
            </div>

            <motion.div
              className="work-header-intro mt-5 md:mt-7"
              style={{ opacity: headerOpacity, y: headerY }}
            >
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px] md:items-end md:gap-12 lg:gap-20">
                <h2
                  id="work-heading"
                  className="font-display text-[clamp(2.6rem,5vw,4.6rem)] font-normal leading-[0.9] tracking-[-0.025em]"
                >
                  <RevealLine>{work.heading[0]}</RevealLine>
                  <RevealLine delay={0.08}>
                    <em className="italic">{work.heading[1]}</em>
                  </RevealLine>
                </h2>

                <div className="md:pb-1">
                  <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">
                    {work.intro}
                  </p>
                  <p className="mt-4 text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">
                    {projectCount} · {work.period}
                  </p>
                </div>
              </div>
            </motion.div>
            </div>
          </header>

          <div className="work-viewport relative min-h-0 flex-1 overflow-hidden">
            <motion.div
              className="work-track"
              data-single={count <= 1 ? 'true' : undefined}
              style={
                {
                  "--work-shift": activeIndex,
                  "--work-lift": trackLift,
                  "--work-inset": trackInset,
                  "--work-landing": landing,
                } as unknown as MotionStyle
              }
            >
              {work.projects.map((project, index) => (
                <WorkCard
                  key={`${project.title}-${index}`}
                  project={project}
                  index={index}
                  visible={visibleCount}
                  config={configRef}
                  progress={smoothProgress}
                  align={align}
                  wall={wall}
                  mounted={mounted}
                  reduced={reduced}
                />
              ))}
            </motion.div>
          </div>

          <footer className="work-footer pointer-events-none absolute inset-x-0 bottom-0 z-20">
            <div className="w-full px-6 md:px-10 lg:px-16">
            <div className="flex items-center gap-4 pb-6 md:gap-6 md:pb-8">
              <p className="flex items-baseline gap-1.5 tabular-nums">
                <span className="font-display text-lg leading-none">{currentLabel}</span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  / {totalLabel}
                </span>
              </p>

              <div className="relative h-px flex-1 overflow-hidden bg-[var(--color-border)]">
                <motion.span
                  className="absolute inset-y-0 left-0 w-full origin-left bg-foreground/60"
                  style={{ scaleX: smoothProgress }}
                />
              </div>

              <p className="hidden text-[10px] uppercase tracking-[0.18em] text-muted-foreground md:block">
                Scroll
              </p>
            </div>
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}
