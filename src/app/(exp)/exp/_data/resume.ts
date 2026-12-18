/* The resume, from the 2026-12-17 revision (121726_cs_resume), as data.
 * The page and the printable PDF both read this, so they can't drift.
 *
 * No GPA. Not here, not in a comment, not in the PDF's text layer: the PDF is
 * printed from this page (scripts/exp-resume-pdf.mjs), never edited from the
 * original, so there is nothing underneath to recover. */

export type Entry = {
  what: string;
  where?: string;
  when: string;
  lines: string[];
  site?: string; // the same position as one lowercase line, for /exp
};

export const CONTACT = {
  place: "New York, NY",
  email: "brendanlo@uchicago.edu",
  site: "brendanlo.dev",
  github: "github.com/patriotsbreeze",
  linkedin: "https://www.linkedin.com/in/brendan-lo-8b0b80247/",
};

export const EDUCATION: Entry = {
  what: "University of Chicago",
  where: "B.S., Computer Science and Mathematics",
  when: "Expected May 2030",
  lines: [
    "Coursework: CMSC 14100 Introduction to Computer Science I",
    "Activities: Kappa Theta Pi (professional technology fraternity), ACM@UChicago, TechTeam, Asian Leadership Initiative",
  ],
};

export const RESEARCH: Entry[] = [
  {
    what: "Software Engineer Intern, Shasha Lab",
    where: "New York University",
    when: "Summer 2026",
    site: "software engineer intern at nyu’s shasha lab, summer 2026.",
    lines: [
      "Built an AI calorie-tracking app beating commercial-app accuracy with Bayesian MAP estimation, LiDAR depth capture, ARKit, and the Gemini API in Swift; first author on the resulting manuscript (in submission).",
    ],
  },
  {
    what: "Data Analysis Intern, Kuhn & Liu Lab",
    where: "Weill Cornell Medical College",
    when: "Summer 2025",
    site: "data analysis intern at the kuhn & liu lab, weill cornell, summer 2025.",
    lines: [
      "Characterized calcium’s role in cardiomyocyte proliferation via computational image and signal analysis in Python and Fiji/ImageJ; published in the Journal of Cell Biology.",
    ],
  },
  {
    what: "Data Analysis Intern (Genomics), Long Lab",
    where: "Weill Cornell Medical College",
    when: "Summer 2024",
    site: "genomics data analysis intern at the long lab, weill cornell, summer 2024.",
    lines: [
      "Applied RNA-seq analysis, PCR, Western blot, and cloning in R and Python to identify JARID2 gene targets and probe PRC2 in congenital heart disease.",
    ],
  },
];

export const LEADERSHIP: Entry[] = [
  {
    what: "Co-Founder & Co-President, Web Development Club",
    when: "Oct 2024 – June 2026",
    lines: [
      "Led full-stack teams across 70+ members in TypeScript, React, and Supabase; shipped and maintained 20+ sites for nonprofits, businesses, and school organizations.",
    ],
  },
  {
    what: "Chief Technology Officer, Kudos Connect",
    when: "Jan 2024 – Present",
    lines: ["Directed a 15-person team building the site and newsletter, reaching 7,000+ students."],
  },
  {
    what: "Head Webmaster & Lead Programmer, FIRST Robotics Team 2638",
    when: "Sep 2024 – June 2026",
    lines: [
      "Wrote trajectory-generation algorithms and robot control code; team advanced to the FRC World Championship (2025).",
    ],
  },
  {
    what: "Software & App Lead, Programming Club",
    when: "Jan 2024 – June 2026",
    lines: [
      "Taught 20+ students Python, Java, and applied ML; led 10 students building a Swift school app serving 1,300+ students.",
    ],
  },
];

export const RESUME_PROJECTS: Entry[] = [
  {
    what: "Sidewalk",
    where: "2nd Place, NYC Hackathon (Shopify × Base44)",
    when: "2026",
    lines: [
      // Changed from the pdf's line, which said "built a marketplace app"
      // (teammates built it), "for the first time", "offline-capable" (no
      // service worker; the map needs online tiles) and "180+ automated
      // tests" (155 test declarations in the repo). Brendan to approve.
      "Built Street Rules for a four-person street-vendor app, converting the city’s 190-row restricted-streets PDF into map data with a Deno/TypeScript pipeline and graph search over NYC street centerlines, shown on a React/Leaflet map in seven languages.",
    ],
  },
  {
    what: "SATsaurus",
    where: "Co-Founder & Software Lead",
    when: "2025 – 2026",
    lines: ["Led a team of five shipping a gamified SAT-prep web app in Next.js and Supabase, reaching 1,000+ students."],
  },
  {
    what: "ML Drug-Discovery Pipeline",
    where: "Lead Developer",
    when: "2024 – 2025",
    lines: [
      "Ran Random Forest virtual screening and GROMACS molecular dynamics to find PRC2-targeting drug candidates.",
      "Extended the work into three co-authored workshop posters at the International Conference on Machine Learning (ICML) 2026 on drug-binding prediction, retrovirus reactivation, and biological-forecasting scaling laws.",
    ],
  },
  {
    what: "Force Network",
    where: "Co-Founder & Software Lead",
    when: "2022 – Present",
    lines: ["Built and operate a Linux hosting hub for 100+ game servers, providing Docker tooling and bandwidth to 800+ users."],
  },
];

/* Authors as printed; `me` marks the one to set in bold. `etAl` prints the
 * first author, et al., then him, so a long list doesn't read as a ranking
 * (brendan asked that the jcb paper say co-author, never a position). */
export type Pub = {
  authors: string[];
  me: number;
  etAl?: true;
  year: string;
  title: string;
  venue: string;
  note?: string;
  href?: string;
  /** /exp's link label for a poster ("everything else", icml) */
  short?: string;
};

export const PUBLICATIONS: Pub[] = [
  {
    authors: ["Lo, B.", "Jha, R.", "Yang, K.", "Sun, T.", "Long, Y.", "Shasha, D."],
    me: 0,
    year: "",
    title: "VizWeight: Estimating the nutritional content of meals through vision and weight.",
    venue: "Nutrients",
    note: "manuscript in submission",
  },
  {
    authors: [
      "Liu, H.", "Ammanamanchi, N.", "Mich-Basso, J.", "Panama, B.", "Li, Y.", "Huang, W.", "Almeida, D.", "Lewarchik, C.",
      "Lo, B.", "Wu, Y.", "Gotthardt, M.", "Kotlikoff, M.", "Baehr, W.", "Rasmusson, R.", "Salama, G.", "Kuhn, B.",
    ],
    me: 8,
    etAl: true,
    year: "2026",
    title: "Sequential changes in calcium transients during M phase regulate cardiomyocyte proliferation.",
    venue: "Journal of Cell Biology",
    note: "doi:10.1083/jcb.202505134",
    href: "https://doi.org/10.1083/jcb.202505134",
  },
  {
    authors: ["Cheng, B.", "Jin, A.", "Zhang, J.", "Pemmaraju, A.", "Lo, B.", "Chang, J."],
    me: 4,
    year: "2026",
    title: "A horizon-dependent intrinsic-dimension theory of scaling for biological forecasting.",
    venue: "HiLD Workshop, ICML 2026",
    note: "poster",
    href: "https://openreview.net/forum?id=1ZFyQRalEc",
    short: "hild",
  },
  {
    authors: ["Cheng, B.", "Jin, A.", "Zhang, J.", "Lo, B.", "Pemmaraju, A.", "Chang, J."],
    me: 3,
    year: "2026",
    title:
      "ERVNet: a three-module framework for predicting endogenous retrovirus reactivation, gene propagation, and immunogenicity.",
    venue: "FM4LS Workshop, ICML 2026",
    note: "poster",
    // the openreview forum ids from the fm4ls listing (round5 icml/dl/fm4ls.json)
    href: "https://openreview.net/forum?id=kbn0sqjGFv",
    short: "ervnet",
  },
  {
    authors: ["Cheng, B.", "Jin, A.", "Zhang, J.", "Pemmaraju, A.", "Chang, J.", "Lo, B."],
    me: 5,
    year: "2026",
    title: "PROTEUS: predicting how post-translational modifications alter drug binding affinity.",
    venue: "FM4LS Workshop, ICML 2026",
    note: "poster",
    href: "https://openreview.net/forum?id=wZVHPYvc65",
    short: "proteus",
  },
];

export const SKILLS: [string, string][] = [
  ["Languages", "Python, C++, Java, C#, TypeScript, JavaScript, Swift, SQL, R, Bash"],
  ["Infrastructure", "Linux, Docker, AWS, Google Cloud Platform, nginx, Git/GitHub, CI/CD (GitHub Actions), Playwright, Vercel"],
  ["Web & mobile", "React, Next.js, Node.js, Deno, Express, PostgreSQL, Supabase, MongoDB, SwiftUI, ARKit, Gemini API"],
  [
    "ML & scientific",
    "PyTorch, scikit-learn, NumPy, pandas, Bayesian MAP estimation, RNA-seq analysis, molecular docking, GROMACS, Schrödinger Maestro, Fiji/ImageJ",
  ],
];

export const AWARDS = [
  "Y Combinator Startup School 2026 attendee ($25K+ in API credits)",
  "Eagle Scout",
  "Science Olympiad National Qualifier and 2nd Place, New York State",
  "Engineering Inspiration Award, FIRST Robotics World Championship",
  "Honorable Mention, Long Island Science & Engineering Fair",
];
