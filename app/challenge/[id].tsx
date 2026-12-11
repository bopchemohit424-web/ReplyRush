import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { analyzeReply, FeedbackItem } from '../../src/feedback/analyzeReply';
import { challenges } from '../../src/data/challenges';
import { useProgress } from '../../src/progress/ProgressProvider';
import { colors } from '../../src/theme';

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const challenge = challenges.find(item => item.id === id) ?? challenges[0];
  const { progress, completeChallenge } = useProgress();
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<FeedbackItem[] | null>(null);
  const [awardedXp, setAwardedXp] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const alreadyCompleted = progress.completedChallengeIds.includes(challenge.id);

  const submit = async () => {
    if (!answer.trim()) {
      Alert.alert('Add your reply', 'Write a short answer first, then you can review it.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const replyFeedback = analyzeReply(answer, challenge);
      const wasAwarded = await completeChallenge(challenge.id, challenge.xp);
      setAwardedXp(wasAwarded);
      setFeedback(replyFeedback);
    } catch {
      Alert.alert('Could not save progress', 'Please try again. Your answer has not been marked complete.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={styles.keyboardArea} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} style={styles.back}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.step}>PRACTICE SCENARIO</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.eyebrowRow}>
          <View style={[styles.categoryDot, { backgroundColor: challenge.tint }]} />
          <Text style={[styles.category, { color: challenge.tint }]}>{challenge.minutes} MIN · {challenge.xp} XP</Text>
        </View>
        <Text style={styles.title}>{challenge.title}</Text>
        <View style={styles.promptCard}>
          <View style={styles.promptIcon}><Ionicons name={challenge.icon} size={19} color={challenge.tint} /></View>
          <Text style={styles.promptText}>{challenge.prompt}</Text>
        </View>
        <View style={styles.hintRow}>
          <Ionicons name="bulb-outline" size={15} color={colors.amber} />
          <Text style={styles.hint}>{challenge.hint}</Text>
        </View>
        <Text style={styles.inputLabel}>YOUR REPLY</Text>
        <TextInput
          accessibilityLabel="Your practice reply"
          editable={!feedback}
          multiline
          maxLength={600}
          value={answer}
          onChangeText={setAnswer}
          placeholder={challenge.placeholder}
          placeholderTextColor="#7F8AA5"
          textAlignVertical="top"
          style={[styles.input, feedback && styles.inputReviewed]}
        />

        {feedback ? (
          <>
            <View style={styles.feedbackHeader}>
              <View>
                <Text style={styles.feedbackTitle}>Your reply review</Text>
                <Text style={styles.feedbackCaption}>Local practice feedback · not AI-generated</Text>
              </View>
              <View style={styles.feedbackBadge}><Ionicons name="sparkles" size={16} color={colors.lilac} /></View>
            </View>
            <View style={styles.feedbackList}>
              {feedback.map(item => (
                <View key={item.label} style={styles.feedbackItem}>
                  <View style={[styles.feedbackStatus, item.passed ? styles.feedbackStatusGood : styles.feedbackStatusImprove]}>
                    <Ionicons name={item.passed ? 'checkmark' : 'arrow-forward'} size={13} color={item.passed ? colors.mint : colors.amber} />
                  </View>
                  <View style={styles.feedbackCopy}>
                    <Text style={styles.feedbackItemTitle}>{item.label}</Text>
                    <Text style={styles.feedbackDetail}>{item.detail}</Text>
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.exampleCard}>
              <View style={styles.exampleHeading}>
                <Ionicons name="chatbox-ellipses-outline" size={16} color={colors.blue} />
                <Text style={styles.exampleTitle}>An example to learn from</Text>
              </View>
              <Text style={styles.exampleText}>“{challenge.exampleReply}”</Text>
              <Text style={styles.exampleHint}>Use it as inspiration; your reply can sound like you.</Text>
            </View>
            <Text style={styles.disclaimer}>Simple local checks of length and word cues · not AI scoring</Text>
          </>
        ) : null}
      </ScrollView>

      <View style={styles.bottom}>
        <Text style={styles.xp}>
          {feedback
            ? awardedXp ? '+' + challenge.xp + ' XP added to your progress' : 'This challenge’s XP was already earned'
            : alreadyCompleted ? 'XP already earned · you can still practice again' : '+' + challenge.xp + ' XP for your first completion'}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={feedback ? () => router.replace('/(tabs)') : submit}
          style={({ pressed }) => [styles.submit, pressed && styles.submitPressed, saving && styles.submitDisabled]}
        >
          <Text style={styles.submitText}>{saving ? 'Saving…' : feedback ? 'Done for now' : 'Review my reply'}</Text>
          <Ionicons name={feedback ? 'checkmark' : 'arrow-forward'} size={17} color="#14162C" />
        </Pressable>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 22 },
  keyboardArea: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderColor: colors.stroke, borderWidth: 1 },
  topSpacer: { width: 40 },
  step: { color: colors.lilac, fontSize: 9, letterSpacing: 1.1, fontWeight: '700' },
  scroll: { flex: 1 },
  body: { paddingTop: 22, paddingBottom: 18, gap: 15 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  categoryDot: { width: 7, height: 7, borderRadius: 4 },
  category: { fontSize: 9, letterSpacing: 1, fontWeight: '800' },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', letterSpacing: -0.6 },
  promptCard: { padding: 17, borderRadius: 20, backgroundColor: '#1C2140', borderColor: '#444270', borderWidth: 1, gap: 13 },
  promptIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF0D' },
  promptText: { color: colors.text, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  hint: { color: colors.muted, fontSize: 11, lineHeight: 17, flex: 1 },
  inputLabel: { color: '#AEB8CF', fontSize: 9, letterSpacing: 1, fontWeight: '800', marginTop: 2 },
  input: { minHeight: 138, borderRadius: 17, backgroundColor: colors.surface, borderColor: colors.stroke, borderWidth: 1, padding: 15, color: colors.text, fontSize: 14, lineHeight: 22 },
  inputReviewed: { borderColor: '#3C4662' },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  feedbackTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  feedbackCaption: { color: colors.muted, fontSize: 10, marginTop: 4 },
  feedbackBadge: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#302A50', alignItems: 'center', justifyContent: 'center' },
  feedbackList: { gap: 8 },
  feedbackItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.stroke, padding: 11 },
  feedbackStatus: { width: 23, height: 23, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  feedbackStatusGood: { backgroundColor: '#1C3B38' },
  feedbackStatusImprove: { backgroundColor: '#403628' },
  feedbackCopy: { flex: 1, gap: 3 },
  feedbackItemTitle: { color: colors.text, fontSize: 10, fontWeight: '800' },
  feedbackDetail: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  exampleCard: { backgroundColor: '#14283D', borderColor: '#2D4962', borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  exampleHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  exampleTitle: { color: '#A9D8F6', fontSize: 11, fontWeight: '800' },
  exampleText: { color: colors.text, fontSize: 12, lineHeight: 18 },
  exampleHint: { color: colors.muted, fontSize: 9, lineHeight: 14 },
  disclaimer: { color: '#77839C', fontSize: 9, textAlign: 'center' },
  bottom: { paddingTop: 10, paddingBottom: 16, gap: 9 },
  xp: { color: colors.muted, fontSize: 10, textAlign: 'center' },
  submit: { height: 50, borderRadius: 15, backgroundColor: '#C1B2FF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  submitPressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#17172F', fontWeight: '800', fontSize: 13 },
});
