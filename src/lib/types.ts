export type Category = 'hoodies' | 'tshirts' | 'pants' | 'accessories';

export type CategoryFilter = 'all' | Category | 'archive';

export type DeliveryMethod = 'easybox' | 'courier_door';

export type ContactMethod = 'instagram' | 'phone';

export interface Product {
  id: string;
  slug: string;
  title: string;
  priceRon: number;
  category: Category;
  size: string;
  measurements: string;
  material: string;
  careInstructions: string;
  description: string;
  techniques: string[];
  images: string[];
  stock: number;
  isUnique: boolean;
  featured?: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  authorEmail?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  image: string;
  caption: string;
  tag: string;
  productSlug?: string;
  createdAt: string;
}

export type EventStatus = 'upcoming' | 'past';

export interface EventMediaItem {
  url: string;
  type: 'image' | 'video';
  caption?: string;
}

export interface BrandEvent {
  id: string;
  title: string;
  eventDate: string;
  location: string;
  status: EventStatus;
  description: string;
  media: EventMediaItem[];
  createdAt: string;
}

export type OrderStatus =
  | 'pending_confirmation'
  | 'paid'
  | 'preparing'
  | 'shipped_easybox'
  | 'delivered';

export interface OrderItem {
  productId: string;
  slug: string;
  title: string;
  priceRon: number;
  image: string;
  size: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userEmail: string;
  customerName: string;
  customerPhone: string;
  contactMethod: ContactMethod;
  instagramHandle?: string;
  deliveryMethod: DeliveryMethod;
  easyboxCity?: string;
  easyboxName?: string;
  easyboxAddress?: string;
  deliveryCounty?: string;
  deliveryCity?: string;
  deliveryAddress?: string;
  deliveryPostalCode?: string;
  items: OrderItem[];
  subtotalRon: number;
  shippingRon: number;
  totalRon: number;
  paymentMethod: 'direct_confirmation' | 'card_online';
  status: OrderStatus;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface StoredAccount extends User {
  password: string;
}

export interface StoreSettings {
  shippingFeeRon: number;
  courierFeeRon: number;
  freeShippingThresholdRon: number;
  announcementText: string;
  instagramUrl: string;
  tiktokUrl: string;
  contactEmail: string;
  requireReviewApproval: boolean;
}

export interface EasyboxLocker {
  id: string;
  city: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}
