export interface OrbitCard {
  title: string;
  caption: string;
  accent: string;
  icon: string;
}

export interface SideNote {
  title: string;
  caption: string;
}

export const hero = {
  brand: "Rizky°",
  nav: [
    { label: "Work", href: "#work" },
    { label: "About", href: "#about" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "#contact" },
  ],
  navCta: { label: "Hire me", href: "#contact" },
  headline: ["Web apps, built", "end to end."],
  subheadline:
    "Full-stack developer di Bandung. Saya membangun dashboard, API, dan antarmuka yang rapi - dari skema database sampai detail terakhir.",
  ctaPrimary: { label: "View work", href: "#work" },
  ctaSecondary: { label: "Show certificate", href: "/certificates" },
  cards: [
    { title: "Focus", caption: "Deep work, bigger results.", accent: "lime", icon: "Target" },
    { title: "Ideas", caption: "Capture everything.", accent: "violet", icon: "MessageCircle" },
    { title: "Plan", caption: "Turn ideas into action.", accent: "peach", icon: "Layers" },
    { title: "Work", caption: "Selected projects.", accent: "sky", icon: "Briefcase" },
    { title: "Notes", caption: "Think in public.", accent: "sun", icon: "NotebookPen" },
    { title: "Craft", caption: "Details that matter.", accent: "rose", icon: "PenTool" },
  ] as OrbitCard[],
  sideNotes: [
    { title: "Turn thoughts into progress.", caption: "Capture, organise and do more." },
    { title: "Ideas, anytime, anywhere.", caption: "Sync across all your devices." },
  ] as SideNote[],
  trust: "9 proyek · 16 sertifikat.",
  tagline: ["Less chaos.", "More clarity."],
  sticker: "A MORE FOCUSED YOU • EVERYDAY • ",
};

export type HeroContent = typeof hero;
