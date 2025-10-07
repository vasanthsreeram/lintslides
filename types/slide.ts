export interface Slide {
  id: string;
  title?: string;
  content: string;
  html?: string; // Optional raw HTML body for precise layout
  notes?: string;
  layout: 'default' | 'title' | 'two-column' | 'image' | 'quote';
  background?: string;
  backgroundColor?: string;
  textColor?: string;
  titleColor?: string;
  transition?: string;
  order: number;
  image?: {
    url: string;
    position: 'background' | 'inline';
    size?: 'cover' | 'contain';
    alt?: string;
    // Classification and placement for subject images
    role?: 'background' | 'subject';
    align?: 'left' | 'right' | 'center';
    vAlign?: 'top' | 'middle' | 'bottom';
    widthPercent?: number; // for two-column layouts, default ~40
    blur?: number; // px blur to apply to inline image or via overlay for background
  };
  // Readability overlay for backgrounds
  overlayColor?: string; // default '#000000'
  overlayOpacity?: number; // 0..1 default 0.35 when background image/video
  overlayBlur?: number; // px backdrop blur over background
  // Reveal.js advanced features
  fragmentsAll?: boolean; // Apply fragments to all bullet items
  autoAnimate?: boolean;
  autoAnimateEasing?: string;
  autoAnimateDuration?: number; // ms
  // Advanced backgrounds
  backgroundVideo?: string; // URL to background video
  backgroundIframe?: string; // URL to background iframe
  backgroundPosition?: string; // e.g. 'center', 'top', '50% 50%'
  backgroundRepeat?: string; // e.g. 'no-repeat', 'repeat'
  backgroundTransition?: string; // e.g. 'fade', 'slide', 'convex'
  // Slide state hook
  dataState?: string;
  // Optional vertical children (nested slides)
  children?: Slide[];
}

export interface Presentation {
  id: string;
  title: string;
  slides: Slide[];
  theme: string;
  transition: string;
  metadata: {
    author?: string;
    date: Date;
    description?: string;
  };
  settings: {
    showNotes: boolean;
    autoSlide?: number;
    loop: boolean;
    controls: boolean;
    progress: boolean;
    slideNumber?: boolean | string;
    transitionSpeed?: 'default' | 'fast' | 'slow';
    parallaxBackgroundImage?: string;
    parallaxBackgroundSize?: string; // e.g. '2100px 900px'
    parallaxBackgroundHorizontal?: number;
    parallaxBackgroundVertical?: number;
  };
}
