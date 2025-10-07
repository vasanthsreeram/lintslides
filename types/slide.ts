export interface Slide {
  id: string;
  title?: string;
  content: string;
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
  };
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
  };
}
