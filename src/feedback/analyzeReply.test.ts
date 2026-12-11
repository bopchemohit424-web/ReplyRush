import { analyzeReply } from './analyzeReply';
import { challenges } from '../data/challenges';

const quickReply = challenges.find(challenge => challenge.id === 'quick-reply')!;
const teasing = challenges.find(challenge => challenge.id === 'handling-teasing')!;
const confident = challenges.find(challenge => challenge.id === 'confident-response')!;
const result = (answer: string, scenario = quickReply) => Object.fromEntries(analyzeReply(answer, scenario).map(item => [item.label, item]));

describe('local reply feedback', () => {
  it('recognizes relevant, direct, respectful replies with a clear next step', () => {
    const feedback = result('Thanks! What part of my idea stood out to you?');
    expect(feedback.Relevance.passed).toBe(true);
    expect(feedback['Confidence & directness'].passed).toBe(true);
    expect(feedback['Respectful tone'].passed).toBe(true);
  });

  it('does not treat a vague reply as clear or relevant', () => {
    const feedback = result('ok');
    expect(feedback.Clarity.passed).toBe(false);
    expect(feedback.Relevance.passed).toBe(false);
    expect(feedback['Answer length'].passed).toBe(false);
  });

  it('flags an unrelated reply as irrelevant', () => {
    const feedback = result('I bought a new lamp last weekend.');
    expect(feedback.Clarity.passed).toBe(true);
    expect(feedback.Relevance.passed).toBe(false);
  });

  it('recognizes the situation but flags insulting language', () => {
    const feedback = result("You're an idiot. Shut up and let me finish.", confident);
    expect(feedback.Relevance.passed).toBe(true);
    expect(feedback['Respectful tone'].passed).toBe(false);
  });

  it('recognizes a respectful boundary-setting answer', () => {
    const feedback = result('I know you may mean it as a joke, but I felt embarrassed by the comment about my presentation. Please leave it out next time.', teasing);
    expect(feedback.Relevance.passed).toBe(true);
    expect(feedback['Confidence & directness'].passed).toBe(true);
    expect(feedback['Respectful tone'].passed).toBe(true);
  });
});
