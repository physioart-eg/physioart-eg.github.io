export const nf = (n: number, d = 0) => n.toLocaleString('ar-EG', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const dateAr = (s: string) => new Date(s).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
/** Normalize Arabic-Indic digits to Latin so numeric inputs work with any keyboard. */
export const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
export const clean = (s: string, max = 500) => s.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
