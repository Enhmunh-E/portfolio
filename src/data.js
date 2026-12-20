// ─────────────────────────────────────────────────────────────
//  All site content lives here. Edit this file to update the site.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: 'Enkhmunkh',
  fullName: 'Enkhmunkh Enkhbayar',
  role: 'Mobile + Fullstack Developer',
  tagline: 'Where innovation meets creativity in the world of web design and development.',
  email: 'enkhmunkh.enkhbyr@gmail.com',
  resume: '/Enkhmunkh-Resume.pdf',
  archive: 'https://emu-portfolio.vercel.app',
};

export const socials = [
  { label: 'GitHub', handle: 'Enhmunh-E', url: 'https://github.com/Enhmunh-E' },
  { label: 'LinkedIn', handle: 'enkhmunkh-enkhbayar', url: 'https://www.linkedin.com/in/enkhmunkh-enkhbayar-32312022b' },
  { label: 'Instagram', handle: '@emu_ee', url: 'https://www.instagram.com/emu_ee/' },
  { label: 'LeetCode', handle: 'Enhmunh', url: 'https://leetcode.com/u/Enhmunh/' },
  { label: 'Facebook', handle: 'enhuush.enhmunh', url: 'https://www.facebook.com/enhuush.enhmunh' },
];

// Pages that still live on the previous site.
export const archiveLinks = [
  { label: 'Blogs', url: 'https://emu-portfolio.vercel.app/blogs' },
  { label: 'Calendar', url: 'https://emu-portfolio.vercel.app/calendar' },
  { label: 'Course plan', url: 'https://emu-portfolio.vercel.app/courseplan' },
];

// ── Selected work (carried over from the previous portfolio) ──
export const works = [
  {
    field: 'Education',
    projects: [
      {
        title: 'Tuuri.mn',
        image: '/assets/poster/Tuuri.mn.webp',
        purpose: 'Digitalize and revive Mongolian history',
        desc: 'Collaborated with a well-known Professor; Made the first local history website; Reached +2k students in Mongolia; Created flexible dynamic website using NextJS, PixiJS, and Contentful',
        stack: ['Next.js', 'PixiJS', 'Contentful'],
      },
      {
        title: 'Vici.Mag',
        image: '/assets/poster/Vici.Mag.webp',
        purpose: 'Opportunities and knowledge for Mongolian students',
        desc: 'Helped 1k+ students worldwide struggling with college apps by providing blogs, interviews, articles; Created multi-language website, led 4 developers, developed using GatsbyJS and Contentful',
        stack: ['Gatsby', 'Contentful', 'i18n'],
      },
      {
        title: 'KnowShare',
        image: '/assets/poster/KnowShare.webp',
        purpose: 'Student engagement platform',
        desc: 'Led a team of 4 students to make a student platform categorized by lessons; Built post and comment features; Integrated the database with an efficient paginated reading system',
        stack: ['React', 'Database', 'Team lead'],
      },
    ],
  },
  {
    field: 'Health',
    projects: [
      {
        title: 'HelloLady',
        image: '/assets/poster/HelloLady.webp',
        purpose: "Women's healthcare application",
        desc: "Conducted research on women's period & ovulation; Created an algorithm for the tracking; Developed an additional healthcare application",
        stack: ['React Native', 'Algorithms'],
      },
      {
        title: 'WeCare',
        image: '/assets/poster/WeCare.webp',
        purpose: 'Making blood donation easier',
        desc: 'Implemented a donation process with a timer, authentication and database; Built multiple screens — FAQ, Calendar, Home',
        stack: ['React Native', 'Auth', 'Firebase'],
      },
    ],
  },
  {
    field: 'Public',
    projects: [
      {
        title: 'RideShare',
        image: '/assets/poster/RideShare.webp',
        purpose: 'Reducing transportation cost',
        desc: "Made for the +12k employees of MCS Group, Mongolia's largest group company; Designed & developed the initial version; Realtime location tracking with sockets; Made with React Native and Firebase",
        stack: ['React Native', 'Firebase', 'Sockets'],
      },
      {
        title: 'DevSummit',
        image: '/assets/poster/DevSummit.webp',
        purpose: 'Bridging local developers with the world',
        desc: 'Connected 2k+ developers in Mongolia with seniors from top companies worldwide; Helped the diversity of our community through knowledge sharing; Application made with NextJS',
        stack: ['Next.js', 'Community'],
      },
    ],
  },
];

// ── Vibe Lab: things being vibecoded right now ──
// Full guide: LAB.md. Each entry:
//   slug    unique id, used in the URL: /lab/?p=<slug>
//   status  'live' | 'built' | 'wip' | 'next'
//   kind    'html' | 'python' | 'external'   (shown as a badge)
//   thumb   'lilies' | 'life' | 'yolka' | 'noise' (generative) OR an image path like '/lab/projects/<slug>/thumb.png'
//   embed   what runs inside the lab player (an iframe):
//             your own project  → '/lab/projects/<slug>/index.html'
//             a deployed site   → 'https://…'  (must allow being framed)
//           null = no "Run here" button
//   url     link for "Open ↗" (null hides it)
//   repo    link for "Source ↗" (null hides it)
export const vibes = [
  {
    slug: 'yolka',
    title: 'ASCII Yolka',
    sub: 'ёлка · numpy',
    status: 'live',
    kind: 'python',
    year: '2026',
    blurb:
      'A rotating 3D point-cloud New Year tree — matryoshkas, ruby stars, rockets, icicles and a Soviet bulb garland — rasterised to coloured ASCII by numpy, 30 fps, right in your browser.',
    stack: ['Python', 'NumPy', 'Pyodide', 'Canvas'],
    thumb: 'yolka',
    embed: '/lab/projects/yolka/index.html',
    url: null,
    repo: null,
  },
  {
    slug: 'higanbana',
    title: 'Higanbana',
    sub: '彼岸花',
    status: 'live',
    kind: 'external',
    year: '2026',
    blurb:
      'A moonlit field of white spider lilies rendered as ~1M GPU points. Move through it and the flowers bloom crimson from base to tip, shedding embers.',
    stack: ['Three.js', 'GLSL', 'Bloom', 'Vite'],
    thumb: 'lilies',
    embed: 'https://higanbana-zeta.vercel.app/',
    url: 'https://higanbana-zeta.vercel.app/',
    repo: null,
  },
  {
    slug: 'py-life',
    title: 'PyLife',
    sub: 'python in the browser',
    status: 'live',
    kind: 'python',
    year: '2026',
    blurb:
      "Conway's Game of Life written in plain Python and run client-side by Pyodide — CPython compiled to WebAssembly. No server. Click or drag to draw cells.",
    stack: ['Python', 'Pyodide', 'WebAssembly'],
    thumb: 'life',
    embed: '/lab/projects/py-life/index.html',
    url: null,
    repo: null,
  },
  {
    slug: 'emu-os',
    title: 'EMU/OS',
    sub: 'portfolio v2',
    status: 'wip',
    kind: 'html',
    year: '2026',
    blurb:
      "This site. Conway's Game of Life running as a voxel field on WebGPU, an ASCII renderer of the same simulation, and a dramatic green film grade.",
    stack: ['Three.js', 'WebGPU', 'Canvas2D', 'Lenis'],
    thumb: 'noise',
    embed: null,
    url: '/',
    repo: null,
  },
  {
    slug: 'next',
    title: 'Next drop',
    sub: 'slot open',
    status: 'next',
    year: '—',
    blurb: 'The next experiment lands here. Prompted, broken, fixed, shipped.',
    stack: ['???'],
    thumb: 'noise',
    embed: null,
    url: null,
    repo: null,
  },
];

// Lines typed out in the Vibe Lab terminal.
export const vibeLog = [
  '> python3 christmas_tree.py',
  '  31,630 points · 30 fps · ёлка ok',
  '> npm run dev -- higanbana',
  '  1,000,000 petals … bloom shader ok',
  '> python3 life.py --target=wasm',
  '  pyodide ready · B3/S23 ok',
  '> rewriting portfolio as cellular automata',
  '> next experiment: loading…',
];

// ── Experience ──
export const experience = [
  {
    years: '2023 — Present',
    roles: [{ role: 'Developer & Master Teacher', org: 'Pinecone Academy', type: 'Paid work' }],
  },
  {
    years: '2022 — 2023',
    roles: [
      { role: 'Developer & Master Teacher', org: 'Pinecone Academy', type: 'Paid work' },
      { role: 'Instructor', org: 'Nest Academy', type: 'Paid work' },
      { role: 'Co-Founder & CTO', org: 'Tuuri.mn', type: 'Volunteer' },
    ],
  },
  {
    years: '2021 — 2022',
    roles: [
      { role: 'Instructor', org: 'Nest Academy', type: 'Volunteer' },
      { role: 'Co-Founder & Lead Developer', org: 'Vici.Mag', type: 'Volunteer' },
    ],
  },
];

export const skills = [
  {
    level: 'Expert',
    items: [
      ['React Native', 'expert/reactNative'],
      ['TypeScript', 'expert/typescript'],
      ['React', 'expert/reactJs'],
      ['Next.js', 'expert/nextJs'],
      ['JavaScript', 'expert/javascript'],
      ['HTML/CSS', 'expert/web'],
      ['Gatsby', 'expert/gatsbyJs'],
      ['Firebase', 'expert/firebase'],
      ['Tailwind', 'expert/tailwind'],
      ['Sass', 'expert/sass'],
      ['MUI', 'expert/mui'],
      ['Bootstrap', 'expert/bootstrap'],
      ['Git', 'expert/github'],
    ],
  },
  {
    level: 'Advanced',
    items: [
      ['Expo', 'advanced/expo'],
      ['MongoDB', 'advanced/mongoDB'],
      ['Contentful', 'advanced/contentful'],
      ['GitLab', 'advanced/gitlab'],
      ['C++', 'advanced/cpp'],
    ],
  },
  {
    level: 'Experienced',
    items: [
      ['GraphQL', 'experienced/graphQL'],
      ['NestJS', 'experienced/nestJs'],
      ['AWS', 'experienced/aws'],
      ['Serverless', 'experienced/serverless'],
      ['Jest', 'experienced/jest'],
    ],
  },
];
