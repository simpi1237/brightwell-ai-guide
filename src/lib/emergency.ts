/**
 * Rule-based warning signs. This errs on the side of caution on purpose:
 * a false alarm costs a second of reading, a missed one can cost a life.
 */
const EMERGENCY_SIGNS: RegExp[] = [
  /chest (pain|pressure|tightness)|(pain|pressure|tightness) in (my |the )?chest/i,
  /(can'?t|cannot|can not|hard to|difficulty|trouble|struggling to) breath(e|ing)?/i,
  /shortness of breath|gasping/i,
  /(face|facial|mouth) (is )?droop/i,
  /slurred speech|(can'?t|cannot|trouble|difficulty) speak(ing)?/i,
  /(weak|numb)(ness)? (on|in|down) (one|the left|the right|my left|my right) (side|arm|leg)/i,
  /one[- ]sided (weakness|numbness)/i,
  /unconscious|passed out|unresponsive|faint(ed|ing)/i,
  /seizure|convulsion/i,
  /(severe|heavy|uncontrolled|won'?t stop) bleeding|bleeding (that )?(won'?t|will not) stop/i,
  /(cough|vomit|throw)(ing)? (up )?blood/i,
  /(throat|tongue|lips?|face) (is |are )?swelling|swollen (throat|tongue)|anaphyla/i,
  /worst headache|sudden severe headache/i,
  /overdos|poison(ed|ing)/i,
];

const SELF_HARM = /suicid|kill myself|end my life|self[- ]harm|hurt myself|want to die/i;

export type EmergencyKind = "medical" | "crisis" | null;

export function detectEmergency(...texts: string[]): EmergencyKind {
  const text = texts.join(" \n ").replace(/[’‘]/g, "'");
  if (SELF_HARM.test(text)) return "crisis";
  return EMERGENCY_SIGNS.some((sign) => sign.test(text)) ? "medical" : null;
}
