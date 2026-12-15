// Educational recommendation engine. Never diagnoses, never prescribes,
// never decides eligibility for a procedure or a drug from age/weight alone.
import type { Assessment, Report } from './calc';

export interface Recommendation {
  slug: string;           // service slug in the encyclopedia
  reason: string;         // why it is shown, in Egyptian Arabic
  priority: number;       // lower = earlier
  requiresAssessment?: boolean;
}

export function recommend(a: Assessment, r: Report): Recommendation[] {
  const out: Recommendation[] = [];
  const goals = new Set(a.goal.goals);
  const interests = new Set(a.goal.interests);
  const blocked = r.flags.length > 0;
  const add = (rec: Recommendation) => { if (!out.some((x) => x.slug === rec.slug)) out.push(rec); };

  if (goals.has('lose_weight') || goals.has('organize_nutrition') || goals.has('maintain') || r.bmi >= 25) {
    add({
      slug: 'clinical-nutrition', priority: 1,
      reason: blocked
        ? 'عندك عوامل صحية محتاجة مراجعة، فالتغذية العلاجية هنا بتكون بخطة فردية تحت متابعة المختص.'
        : 'نزول الوزن وتنظيم الأكل أساسهم نظام غذائي مناسب لاحتياجك ومتابعة منتظمة.',
      requiresAssessment: blocked,
    });
  }
  if (goals.has('body_composition') || interests.has('inbody') || goals.has('lose_weight')) {
    add({ slug: 'inbody', priority: 2, reason: 'عشان تعرفي نسبة الدهون والعضلات وتتابعي إن النزول من الدهون مش من العضلات.' });
  }
  if (goals.has('reduce_waist') || interests.has('local_fat')) {
    add({
      slug: 'cryolipolysis', priority: 4, requiresAssessment: true,
      reason: r.bmi >= 30
        ? 'بتسألي عن الدهون الموضعية. الأجهزة الموضعية بتدي أفضل نتيجة بعد ما الوزن يقرب من المستهدف، فالبداية غالبًا بالتغذية، والتقييم يحدد الأنسب.'
        : 'عندك اهتمام بتقليل منطقة معينة. في تقنيات موضعية مختلفة، والتقييم في العيادة يحدد إذا كانت مناسبة وأي واحدة.',
    });
  }
  if (interests.has('mesotherapy')) {
    add({ slug: 'mesotherapy', priority: 6, requiresAssessment: true, reason: 'سألتي عن الميزوثيرابي — اقري التفاصيل والتحذيرات، والقرار بيكون بعد تقييم مختص.' });
  }
  if (interests.has('mounjaro')) {
    add({ slug: 'mounjaro', priority: 7, requiresAssessment: true, reason: 'سألتي عن مونجارو — ده دواء بوصفة طبية، والطبيب بس هو اللي يقيّم مناسبته. اقري المعلومات التثقيفية.' });
  }
  if (goals.has('fitness') || interests.has('gym') || a.lifestyle.activity === 'sedentary') {
    add({ slug: 'gym-activity', priority: 3, reason: 'الحركة المنتظمة بتحافظ على العضلات وبتحسن لياقتك وبتثبّت النتيجة.' });
  }
  if (out.length === 0) {
    add({ slug: 'clinical-nutrition', priority: 1, reason: 'نقطة بداية مناسبة لأي هدف متعلق بالوزن والصحة.' });
  }
  return out.sort((x, y) => x.priority - y.priority);
}
