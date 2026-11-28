import {
  AboutContent,
  BookingRules,
  BusinessHour,
  BusinessInfo,
  GalleryImage,
  ProductCategory,
  Service,
} from '../types';

// Cropped from the design mock-up: replace with higher resolution photos when available
export const HOME_BATH_IMAGE_PATH = '/src/assets/images/home_dog_bath.jpg';
export const HOME_CAT_IMAGE_PATH = '/src/assets/images/home_cat.jpg';
export const ABOUT_IMAGE_PATH = '/src/assets/images/about_interior_clean_1795784525739.jpg';

export const DEFAULT_GALLERY_IMAGES: GalleryImage[] = [
  {
    id: 'default-1',
    url: '/src/assets/images/hero_salon_clean_1795784525477.jpg',
    caption: 'Spazzolatura delicata e cura del mantello in salone',
    position: 1,
  },
  {
    id: 'default-2',
    url: '/src/assets/images/gallery_poodle_bath_1795784498863.jpg',
    caption: 'Bagno tiepido e asciugatura soffice per Barboncino',
    position: 2,
  },
  {
    id: 'default-3',
    url: '/src/assets/images/gallery_cat_grooming_1795784499825.jpg',
    caption: 'Toelettatura calma e dedicata anche per i gatti',
    position: 3,
  },
  {
    id: 'default-4',
    url: '/src/assets/images/gallery_small_dog_trim_1795784500663.jpg',
    caption: 'Taglio rifinito per Maltese',
    position: 4,
  },
];

export const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  name: 'Animal World',
  address: 'Via Gesualdo Manzella Frontini, 6, 95122 Catania (CT)',
  phone: '095 836 7460',
  whatsapp: '', // Placeholder: WHATSAPP_NUMBER to be provided by owner
  email: '', // Placeholder: email to be provided by owner
  instagram_url: '', // Placeholder: INSTAGRAM_URL
  tiktok_url: '', // Placeholder: TIKTOK_URL
  facebook_url: '', // Placeholder: FACEBOOK_URL
  logo_url: '',
};

export const DEFAULT_BOOKING_RULES: BookingRules = {
  slot_step_minutes: 30,
  max_days_ahead: 60,
  max_parallel_appointments: 1,
};

export const DEFAULT_ABOUT_CONTENT: AboutContent = {
  title: 'Chi siamo',
  body: 'Animal World è il salone di toelettatura per cani e gatti a Catania, in Via Gesualdo Manzella Frontini, 6. Ogni animale viene accolto in un ambiente pulito e tranquillo, con trattamenti su misura e una selezione di accessori e alimenti per il suo benessere quotidiano.',
  team_note: 'Sezione modificabile dal pannello riservato con la presentazione dello staff.',
};

export const DEFAULT_BUSINESS_HOURS: BusinessHour[] = [
  { id: 'bh-1a', weekday: 1, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-1b', weekday: 1, open_time: '16:00', close_time: '20:30', position: 1 },
  { id: 'bh-2a', weekday: 2, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-2b', weekday: 2, open_time: '16:00', close_time: '20:30', position: 1 },
  { id: 'bh-3a', weekday: 3, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-3b', weekday: 3, open_time: '16:00', close_time: '20:30', position: 1 },
  { id: 'bh-4a', weekday: 4, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-4b', weekday: 4, open_time: '16:00', close_time: '20:15', position: 1 },
  { id: 'bh-5a', weekday: 5, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-5b', weekday: 5, open_time: '16:00', close_time: '20:15', position: 1 },
  { id: 'bh-6a', weekday: 6, open_time: '08:30', close_time: '13:30', position: 0 },
  { id: 'bh-6b', weekday: 6, open_time: '16:00', close_time: '20:15', position: 1 },
];

export const DEFAULT_SERVICES: Service[] = [
  {
    id: 'srv-1',
    name: 'Bagno e asciugatura',
    description: 'Lavaggio con prodotti delicati adatti al tipo di pelo e asciugatura completa.',
    duration_minutes: 60,
    price_from: null,
    active: true,
    position: 1,
  },
  {
    id: 'srv-2',
    name: 'Toelettatura completa',
    description: 'Bagno, taglio a forbice o macchinetta, pulizia orecchie e taglio unghie.',
    duration_minutes: 90,
    price_from: null,
    active: true,
    position: 2,
  },
  {
    id: 'srv-3',
    name: 'Tosatura',
    description: 'Tosatura igienica o completa nel rispetto della cute dell’animale.',
    duration_minutes: 60,
    price_from: null,
    active: true,
    position: 3,
  },
  {
    id: 'srv-4',
    name: 'Taglio unghie',
    description: 'Accorciatura sicura e delicata delle unghie per cani e gatti.',
    duration_minutes: 30,
    price_from: null,
    active: true,
    position: 4,
  },
  {
    id: 'srv-5',
    name: 'Pulizia orecchie',
    description: 'Detersione delicata del padiglione auricolare con prodotti specifici.',
    duration_minutes: 30,
    price_from: null,
    active: true,
    position: 5,
  },
  {
    id: 'srv-6',
    name: 'Trattamenti per il pelo',
    description: 'Snodatura, rimozione sottopelo e trattamenti idratanti o ristrutturanti.',
    duration_minutes: 60,
    price_from: null,
    active: true,
    position: 6,
  },
  {
    id: 'srv-7',
    name: 'Toelettatura gatti',
    description: 'Cura dedicata ai gatti: spazzolatura, snodatura e bagno quando necessario.',
    duration_minutes: 60,
    price_from: null,
    active: true,
    position: 7,
  },
];

export const DEFAULT_PRODUCT_CATEGORIES: ProductCategory[] = [
  { id: 'cat-1', name: 'Shampoo e trattamenti' },
  { id: 'cat-2', name: 'Cibo' },
  { id: 'cat-3', name: 'Accessori' },
  { id: 'cat-4', name: 'Consumabili del salone' },
  { id: 'cat-5', name: 'Altro' },
];

export const COMMON_BREEDS_IT = [
  'Barboncino',
  'Maltese',
  'Golden Retriever',
  'Labrador Retriever',
  'Pastore Tedesco',
  'Chihuahua',
  'Bulldog Francese',
  'Jack Russell Terrier',
  'Bassotto',
  'Cocker Spaniel',
  'Beagle',
  'Shih Tzu',
  'Spitz di Pomerania',
  'Yorkshire Terrier',
  'Cavalier King Charles',
  'Border Collie',
  'Lagotto Romagnolo',
  'Pinscher',
  'Carlino',
  'Meticcio',
  'Gatto Europeo',
  'Gatto Persiano',
  'British Shorthair',
  'Maine Coon',
  'Ragdoll',
];

export const DOG_SIZES = ['Piccola', 'Media', 'Grande', 'Gigante'] as const;
export const PRODUCT_UNITS = ['pz', 'ml', 'kg', 'confezione'] as const;
