export type PortfolioCategory =
  | 'branding'
  | 'esports'
  | 'sports'
  | '3d'
  | 'illustration'
  | 'design';

export interface PortfolioProject {
  id: string;
  title: string;
  category: PortfolioCategory;
  subtitle: string;
  desc: string;
  fullCaseStudy?: string;
  tags: string[];
  badges: string[];
  image_url?: string;
  animated_graphic_url?: string;
  gallery_urls?: string[];
  file_url?: string;
  file_name?: string;
  client_name?: string;
  project_date?: string;
  svg_key?: string;
  is_custom?: boolean;
  created_at?: string;
}

export function slugifyPortfolioId(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export const STATIC_PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'apex-predator-overlays',
    title: 'Apex Predator Overlays',
    category: 'esports',
    subtitle: 'Broadcast & Stream Motion Package',
    desc: 'Complete broadcast graphics overhaul built around competitive Predator-tier geometry, modular stinger transitions, and animated alert sequences.',
    fullCaseStudy:
      'Designed for competitive FPS broadcasters requiring broadcast-grade visual clarity at 60fps. Every scene—starting soon, intermission, tournament bracket, and live HUD overlay—was engineered as modular WebM alpha-channel loops alongside editable After Effects and Photoshop source compositions.',
    tags: ['Stream Assets', 'Motion Graphics', 'After Effects', 'Photoshop'],
    badges: ['Featured', 'Motion'],
    image_url:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    gallery_urls: [
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
    ],
    client_name: 'Apex Predator Collective',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'hyper-wallpaper',
    title: 'Hyper Wallpaper Series',
    category: 'illustration',
    subtitle: 'Illustrator | Vector Key Art',
    desc: 'Custom high-resolution key art and desktop wallpaper suite crafted for competitive FPS rosters.',
    fullCaseStudy:
      'Constructed entirely from precision vector paths in Adobe Illustrator for infinite resolution scaling from ultrawide desktop displays to event stage backdrops.',
    tags: ['Wallpaper', 'Key Art', 'Vector Illustration'],
    badges: ['Featured', 'Client'],
    svg_key: 'hyper',
    client_name: 'Hyper Gaming',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'midas-networks',
    title: 'Midas Networks',
    category: 'branding',
    subtitle: 'Brand Identity & Emblem System',
    desc: 'Visual identity and geometric crest system for a multi-region esports and creator network across EU and NA.',
    fullCaseStudy:
      'We developed a sharp, heraldic monogram crest paired with a gold-and-obsidian brand book covering social avatars, tournament broadcast watermarks, and apparel embroidery specs.',
    tags: ['Brand Identity', 'Network', 'Vector Crest'],
    badges: ['Client', 'Brand'],
    svg_key: 'midas',
    client_name: 'Midas Networks',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'eternals-studio-identity',
    title: 'Eternals Studio Identity',
    category: 'branding',
    subtitle: 'Flagship Brand System',
    desc: 'Core diamond-S emblem, motion identity, and web design language for our multidisciplinary studio.',
    fullCaseStudy:
      'Our internal flagship identity combining angular diamond geometry with deep obsidian surfaces and controlled teal-indigo spectral accents across web, print, and motion.',
    tags: ['Brand System', 'Design Engineering', 'Identity'],
    badges: ['Featured', 'Brand'],
    image_url: '/eternals-logo.jpg',
    gallery_urls: ['/eternals-logo.jpg'],
    svg_key: 'eternals',
    client_name: 'Eternals Studio',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'eternals-vfx',
    title: 'Eternals VFX Showreel Kit',
    category: 'esports',
    subtitle: 'VFX & Matchday Broadcast Visuals',
    desc: 'High-impact matchday banners, kinetic typography sequences, and highlight thumbnails for tournament broadcasts.',
    fullCaseStudy:
      'Built to give tournament organizers fast-turnaround matchday graphics with consistent lighting, color grading, and typography.',
    tags: ['VFX', 'Esports', 'Broadcast'],
    badges: ['Featured'],
    svg_key: 'vfx',
    client_name: 'Eternals VFX Division',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'midas-football-logo',
    title: 'Midas Athletics Club Crest',
    category: 'sports',
    subtitle: '15th Anniversary Club Rebrand',
    desc: 'Commemorative football club crest and kit identity marking the organization’s 15-year milestone.',
    fullCaseStudy:
      'Balanced heritage athletic badge proportions with modern single-weight linework suitable for jersey woven patches and digital scoreboard displays.',
    tags: ['Football', 'Sports Crest', 'Apparel'],
    badges: ['Client'],
    svg_key: 'sports',
    client_name: 'Midas Athletics',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'nave-esports-mascot',
    title: 'Nave Esports Mascot',
    category: 'esports',
    subtitle: 'Custom Mascot & Emblem',
    desc: 'Futuristic character mascot and lockup system tailored for competitive streaming and merchandise.',
    fullCaseStudy:
      'Delivered with full primary lockup, standalone avatar mark, monotone jersey stencil, and animated stream stinger.',
    tags: ['Mascot', 'Esports Logo', 'Illustration'],
    badges: ['Client', 'Brand'],
    svg_key: 'mascot',
    client_name: 'Nave Esports',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'nave-dev-page',
    title: 'Nave Developer Brand Kit',
    category: 'design',
    subtitle: 'Creator-to-Studio Rebrand',
    desc: 'Unified social and web layout architecture for a variety creator expanding into independent game development.',
    fullCaseStudy:
      'Bridged creator personality with clean technical documentation cards, Steam capsule layouts, and devlog social templates.',
    tags: ['Game Dev', 'Social System', 'UI Layouts'],
    badges: ['Featured'],
    svg_key: 'nave',
    client_name: 'Nave Interactive',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'youtube-thumbnails',
    title: 'High-CTR Thumbnail Architecture',
    category: 'design',
    subtitle: 'Editorial & Gaming Packaging',
    desc: 'Data-informed YouTube thumbnail systems crafted to maximize click-through clarity and channel recognition.',
    fullCaseStudy:
      'Modular focal-point hierarchy, custom 3D rim-lighting composites, and bold typographic contrast tested across mobile and desktop feeds.',
    tags: ['YouTube', 'Packaging', 'Compositing'],
    badges: ['Featured'],
    svg_key: 'thumb',
    client_name: 'Creator Network Partners',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: '3d-work-collection',
    title: 'Spatial 3D Render Collection',
    category: '3d',
    subtitle: '3D Modeling & PBR Lookdev',
    desc: 'Selected hard-surface 3D product renders, stage lighting environments, and physically based shader studies.',
    fullCaseStudy:
      'Modeled and rendered in Blender and Cinema 4D using 4K PBR material pipelines for web hero showcases and motion title sequences.',
    tags: ['3D Modeling', 'Cinema 4D', 'Blender', 'PBR'],
    badges: ['Client'],
    svg_key: '3d',
    client_name: 'Studio Archive',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'clone-wars-cgi',
    title: 'Clone Wars Tribute Short',
    category: 'illustration',
    subtitle: 'CGI Animation & Lookdev',
    desc: 'Stylized CGI sequence tribute exploring cinematic lighting, atmospheric compositing, and helmet shader detailing.',
    fullCaseStudy:
      'A specialized CGI short production focusing on hand-painted brush normal maps, volumetric fog grading, and anamorphic lens flare compositing.',
    tags: ['CGI Animation', 'Lookdev', 'Compositing'],
    badges: ['Featured', 'Client'],
    svg_key: 'clone',
    client_name: 'Film Showcase',
    project_date: '2026',
    is_custom: false,
  },
  {
    id: 'esports-banners',
    title: 'Cross-Platform Esports Headers',
    category: 'design',
    subtitle: 'Social & Roster Campaign Kit',
    desc: 'Cohesive social banner suites engineered for X, YouTube, Twitch, and Discord roster announcements.',
    fullCaseStudy:
      'Safe-zone calibrated master templates ensuring player photography, sponsor lockups, and typography align cleanly on every viewport.',
    tags: ['Social Banners', 'Esports', 'Campaign'],
    badges: ['Client'],
    svg_key: 'banner',
    client_name: 'Multiple Organizations',
    project_date: '2026',
    is_custom: false,
  },
];
