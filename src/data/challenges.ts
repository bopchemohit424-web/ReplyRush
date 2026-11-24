import { Ionicons } from '@expo/vector-icons';

export type Challenge = {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  minutes: number;
  xp: number;
  prompt: string;
  placeholder: string;
  hint: string;
  exampleReply: string;
  relevanceTerms: string[];
  directTerms: string[];
};

export const challenges: Challenge[] = [
  {
    id: 'quick-reply', title: 'Quick Reply', subtitle: 'Keep the conversation moving.', icon: 'chatbubble-ellipses', tint: '#B39BFF', minutes: 3, xp: 20,
    prompt: 'Someone says, “That’s a really interesting idea.” What could you say next to keep the conversation going?',
    placeholder: 'Type the reply you would say…', hint: 'Try a curious follow-up question.',
    exampleReply: 'Thanks! What part stood out to you?', relevanceTerms: ['idea', 'interesting', 'conversation', 'part'], directTerms: ['what', 'how', 'tell', 'explain', 'think', 'more', 'ask'],
  },
  {
    id: 'handling-teasing', title: 'Handling teasing', subtitle: 'Set a calm boundary when a joke stings.', icon: 'shield-checkmark', tint: '#FF8DA7', minutes: 3, xp: 20,
    prompt: 'A friend makes a joke about your presentation in front of others, and it does not feel funny to you. What could you say?',
    placeholder: 'Write a calm response in your own words…', hint: 'You can be direct without insulting them back.',
    exampleReply: 'I know you may be joking, but I didn’t enjoy that. Please leave my presentation out of it.',
    relevanceTerms: ['joke', 'teasing', 'presentation', 'funny', 'laugh'], directTerms: ['please', 'stop', 'not', 'rather', 'prefer', 'comfortable', 'leave', 'joking'],
  },
  {
    id: 'confident-response', title: 'Speak up confidently', subtitle: 'Hold your place in a group conversation.', icon: 'mic', tint: '#45B8FF', minutes: 3, xp: 20,
    prompt: 'A teammate interrupts before you finish explaining your idea. How can you confidently return to your point?',
    placeholder: 'Try a clear, confident response…', hint: 'Name what you were saying, then continue.',
    exampleReply: 'I’d like to finish my thought, then I’m happy to hear your idea.',
    relevanceTerms: ['teammate', 'interrupt', 'idea', 'point', 'thought'], directTerms: ['let', 'finish', 'point', 'thought', 'share', 'continue', 'hear'],
  },
  {
    id: 'everyday-conversation', title: 'Everyday conversation', subtitle: 'Start a natural chat with someone new.', icon: 'people', tint: '#64E2C1', minutes: 3, xp: 20,
    prompt: 'You meet someone at a community event. You have a moment to start a friendly conversation. What might you say?',
    placeholder: 'Try an opener or an easy question…', hint: 'A simple question about the shared moment works well.',
    exampleReply: 'Have you been to this event before? I’m enjoying the music.',
    relevanceTerms: ['event', 'community', 'meet', 'music', 'conversation'], directTerms: ['what', 'how', 'tell', 'ask', 'enjoy', 'you', 'here', 'been'],
  },
  {
    id: 'think-under-pressure', title: 'Think under pressure', subtitle: 'Respond clearly when you need a moment.', icon: 'flash', tint: '#FFC46B', minutes: 3, xp: 20,
    prompt: 'A colleague asks why a task is delayed, and you need a moment to check the details. How do you respond honestly and keep things moving?',
    placeholder: 'Write a brief, honest response…', hint: 'You can acknowledge the question and give a clear next step.',
    exampleReply: 'I want to give you an accurate update. Let me check the timeline and I’ll get back to you this afternoon.',
    relevanceTerms: ['delay', 'task', 'colleague', 'details', 'update', 'timeline'], directTerms: ['because', 'first', 'next', 'plan', 'update', 'check', 'will', 'let', 'accurate'],
  },
];
