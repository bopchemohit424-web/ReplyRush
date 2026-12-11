import { Challenge } from '../data/challenges';

export type FeedbackItem = {
  label: string;
  passed: boolean;
  detail: string;
};

const hostilePhrases = [
  /\bidiot\b/i,
  /\bstupid\b/i,
  /\bdumb\b/i,
  /\bloser\b/i,
  /\bshut up\b/i,
  /\bhate you\b/i,
  /\b(?:damn|crap|shit|fuck)\b/i,
];

const blamingPhrases = [
  /\byou\s+(?:always|never)\b/i,
  /\byou\s+(?:are|were)\s+(?:so\s+)?(?:wrong|ridiculous|selfish)\b/i,
];

const courteousCues = ['please', 'thanks', 'thank you', 'appreciate', 'sorry', 'could you', 'would you'];
const vagueReplies = [
  /^ok(?:ay)?$/,
  /^yeah?$/,
  /^sure$/,
  /^fine$/,
  /^maybe$/,
  /^whatever$/,
  /^i (?:do not|don't) know$/,
  /^idk$/,
  /^sounds good$/,
  /^cool$/,
  /^hmm+$/,
];

/** Scenario wording cues: these are explicit local phrase matches, not semantic or AI scoring. */
const scenarioRelevance: Record<string, string[]> = {
  'quick-reply': ['interesting idea', 'your idea', 'that idea', 'conversation', 'what part', 'stood out', 'your opinion', 'follow up'],
  'handling-teasing': ['joke', 'teasing', 'presentation', 'funny', 'laugh', 'comment', 'embarrassed', 'hurt', 'not okay'],
  'confident-response': ['teammate', 'interrupt', 'interrupted', 'idea', 'point', 'thought', 'finish', 'cut me off', 'speaking'],
  'everyday-conversation': ['event', 'community', 'meet', 'music', 'conversation', 'been here before', 'enjoy', 'about this event'],
  'think-under-pressure': ['delay', 'task', 'colleague', 'details', 'update', 'timeline', 'deadline', 'behind', 'check'],
};

const scenarioActions: Record<string, string[]> = {
  'quick-reply': ['what part', 'what do you think', 'how do you', 'tell me', 'share more', 'ask', 'follow up', 'what stood out', 'why'],
  'handling-teasing': ['please', 'stop', 'leave', 'not okay', 'not funny', 'did not enjoy', "didn't enjoy", 'prefer', 'comfortable', 'i felt', 'i want'],
  'confident-response': ['let me finish', 'finish my', 'return to', 'continue', 'share my', 'hear your', 'i was saying', 'i would like to finish'],
  'everyday-conversation': ['have you', 'what brings', 'how do you', 'tell me', 'are you enjoying', 'i am enjoying', "i'm enjoying", 'what do you'],
  'think-under-pressure': ['check', 'update', 'get back', 'follow up', 'timeline', 'next step', 'i will', "i'll", 'i can', 'plan'],
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9']+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesPhrase(text: string, phrase: string) {
  const normalizedPhrase = normalize(phrase);
  if (!normalizedPhrase) return false;
  const words = normalizedPhrase.split(' ');
  const last = words.pop()!;
  const variants = [last];
  if (last.length > 3 && last.endsWith('y')) variants.push(`${last.slice(0, -1)}ies`);
  else if (last.length > 2 && !last.endsWith('s')) variants.push(`${last}s`);
  if (last.length > 4 && last.endsWith('e')) variants.push(`${last.slice(0, -1)}ing`);
  else if (last.length > 3) variants.push(`${last}ing`);
  if (last.length > 3 && !last.endsWith('e')) variants.push(`${last}ed`);
  return variants.some(variant => (` ${text} `).includes(` ${[...words, variant].join(' ')} `));
}

function firstMatch(text: string, cues: string[]) {
  return cues.find(cue => matchesPhrase(text, cue)) ?? null;
}

function wordCount(text: string) {
  return text.match(/[a-z0-9]+(?:'[a-z0-9]+)*/gi)?.length ?? 0;
}

/**
 * Deterministic, local wording checks. It does not use AI or claim to understand
 * meaning; its feedback points to observable answer length and scenario phrases.
 */
export function analyzeReply(answer: string, challenge: Challenge): FeedbackItem[] {
  const text = normalize(answer);
  const words = wordCount(answer);
  const sentences = answer.trim().match(/[.!?]+/g)?.length ?? 0;
  const isEmpty = text.length === 0;
  const isVague = vagueReplies.some(pattern => pattern.test(text));
  const relevanceCues = scenarioRelevance[challenge.id] ?? challenge.relevanceTerms;
  const actionCues = [...new Set([...(scenarioActions[challenge.id] ?? []), ...challenge.directTerms])]
    .filter(cue => !['you', 'what', 'not', 'rather', 'because', 'first', 'will', 'let', 'more', 'think', 'explain'].includes(cue));
  const relevanceCue = firstMatch(text, relevanceCues);
  const actionCue = firstMatch(text, actionCues);
  const hostileCue = hostilePhrases.map(pattern => answer.match(pattern)?.[0]).find(Boolean) ?? null;
  const blamingCue = blamingPhrases.map(pattern => answer.match(pattern)?.[0]).find(Boolean) ?? null;
  const courteousCue = firstMatch(text, courteousCues);
  const hasFirstPerson = /\b(i|we|my|our)\b/.test(text);
  const exampleTopic = challenge.relevanceTerms.slice(0, 2).map(term => `“${term}”`).join(' or ');

  const clarity: FeedbackItem = {
    label: 'Clarity',
    passed: !isEmpty && !isVague && words >= 3 && sentences <= 3,
    detail: isEmpty
      ? 'Write one complete thought so there is something to review.'
      : isVague
        ? `“${answer.trim()}” does not show what you mean yet. Add one reason, question, or next step.`
        : words < 4
          ? `Your reply has ${words} ${words === 1 ? 'word' : 'words'}. Add what you think or what you would say next.`
        : sentences > 3
          ? 'Several sentence breaks make the message harder to follow. Group related ideas and keep the main point clear.'
          : `Your reply gives a clear thought in ${words} words${sentences > 1 ? ` and ${sentences} sentences` : ''}.`,
  };

  const relevance: FeedbackItem = {
    label: 'Relevance',
    passed: Boolean(relevanceCue),
    detail: isEmpty
      ? `There is no reply to compare with the situation. Mention a detail such as ${exampleTopic}.`
      : relevanceCue
        ? `“${relevanceCue}” connects your reply to this scenario.`
        : `I couldn't find a phrase tied to this situation. Refer to ${exampleTopic} or another detail from the prompt.`,
  };

  const direct: FeedbackItem = {
    label: 'Confidence & directness',
    passed: Boolean(actionCue && relevanceCue),
    detail: isEmpty
      ? 'Say what you would ask, set, or do next. A direct “I…” statement can help.'
        : actionCue && relevanceCue
        ? `“${actionCue}” makes your next move clear. Keep that specific request or action.`
        : relevanceCue
          ? `You refer to “${relevanceCue},” but your next move is not clear yet. Add a question, boundary, or action.`
            : `I can't link the words to the situation yet. First mention a scenario detail, then ${challenge.hint.charAt(0).toLowerCase()}${challenge.hint.slice(1).replace(/\.$/, '')}.`,
  };

  const tone: FeedbackItem = {
    label: 'Respectful tone',
    passed: words > 0 && !hostileCue && !blamingCue,
    detail: isEmpty
      ? 'Enter a reply to review its tone.'
      : hostileCue
        ? `“${hostileCue}” can sound insulting. Name the behavior or its effect, then make a calm request.`
        : blamingCue
          ? `“${blamingCue}” can sound accusatory. Describe what happened and how you feel instead of judging the person.`
          : courteousCue
            ? `“${courteousCue}” keeps the message courteous while you make your point.`
            : hasFirstPerson
              ? 'You speak from your own perspective. Keep that “I” statement focused on the situation, not the person.'
              : 'Your wording has no obvious insult or blame cue. If you are making a request, add “please” or explain your perspective with “I…”.',
  };

  const length: FeedbackItem = {
    label: 'Answer length',
    passed: words >= 4 && words <= 45,
    detail: isEmpty
      ? 'A short sentence is enough; aim for one clear thought.'
      : words < 4
        ? `At ${words} ${words === 1 ? 'word' : 'words'}, this may be too brief to show your intent. Add a reason or next step.`
        : words > 45
          ? `At ${words} words, this may be hard to say in the moment. Keep one main point and one next step.`
          : `${words} words is a manageable length for a real conversation.`,
  };

  return [clarity, relevance, direct, tone, length];
}
