export interface ServiceSection { title: string; body?: string; items?: string[] }
export interface FaqItem { q: string; a: string }
export interface MediaItem { url: string; type: 'image' | 'video'; caption?: string }
export interface Service {
  id: string; slug: string; category: Category; title: string; subtitle: string | null; icon: string;
  summary: string; sections: ServiceSection[]; warnings: string[]; faq: FaqItem[]; price_note: string | null;
  media: MediaItem[]; content_status: 'published' | 'awaiting_content'; sort: number; visible: boolean; updated_at?: string;
}
export type Category = 'nutrition' | 'assessment' | 'devices' | 'procedures' | 'medication' | 'activity';
export const CATEGORY_LABELS: Record<Category, string> = {
  nutrition: 'التغذية العلاجية', assessment: 'تحليل وقياس', devices: 'التخسيس الموضعي والأجهزة',
  procedures: 'إجراءات تحتاج تقييم طبي', medication: 'معلومات دوائية', activity: 'النشاط البدني',
};
export interface Faq { id: string; question: string; answer: string; sort: number; visible: boolean }
export interface Branch { id: string; name: string; address: string; days: string; hours: string; schedule_confirmed: boolean; map_url: string | null; visible: boolean; sort: number }
export interface Article { id: string; title: string; excerpt: string; body: string; cover_url: string | null; published: boolean; created_at: string }
export interface Booking {
  id: string; name: string; phone: string; service_slug: string | null; branch_id: string | null; preferred_time: string | null;
  message: string | null; health_summary: Record<string, unknown> | null; consent_health: boolean; source: string | null;
  status: BookingStatus; admin_notes: string | null; contacted_at: string | null; created_at: string;
}
export type BookingStatus = 'new' | 'contacted' | 'booked' | 'no_answer' | 'cancelled' | 'done';
export const STATUS_LABELS: Record<BookingStatus, string> = {
  new: 'جديد', contacted: 'تم التواصل', booked: 'تم الحجز', no_answer: 'لم يرد', cancelled: 'ملغي', done: 'مكتمل',
};
export interface SiteSettings {
  clinic_name: string; doctor_name: string; doctor_title: string; doctor_signature: string; doctor_bio: string;
  doctor_photo_url: string; logo_url: string; whatsapp_number: string; whatsapp_display: string; gym_app_url: string; gym_app_label: string;
}
export interface HomeSettings { hero_title: string; hero_subtitle: string; steps: { title: string; body: string }[] }
