import { track } from './analytics';

export function waLink(number: string, text: string) {
  const n = (number || '').replace(/\D/g, '');
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
export function openWhatsApp(number: string, text: string) {
  track('whatsapp_click');
  window.open(waLink(number, text), '_blank', 'noopener');
}
