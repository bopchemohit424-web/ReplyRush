import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { useProgress } from '../../src/progress/ProgressProvider';
import { colors } from '../../src/theme';

const PROFILE_NAME_KEY = '@replyrush/profile-name-v1';
const DEFAULT_DISPLAY_NAME = 'Ayur';

export default function ProfileScreen() {
  const { progress } = useProgress();
  const [displayName, setDisplayName] = useState(DEFAULT_DISPLAY_NAME);
  const [draftName, setDraftName] = useState(DEFAULT_DISPLAY_NAME);
  const [nameLoaded, setNameLoaded] = useState(false);
  const [nameLoadFailed, setNameLoadFailed] = useState(false);
  const [editorVisible, setEditorVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PROFILE_NAME_KEY)
      .then(savedName => {
        if (!active) return;
        const cleanName = savedName?.trim();
        setDisplayName(cleanName || DEFAULT_DISPLAY_NAME);
      })
      .catch(error => {
        if (!active) return;
        setNameLoadFailed(true);
        console.warn('Could not load ReplyRush display name', error);
      })
      .finally(() => {
        if (active) setNameLoaded(true);
      });
    return () => { active = false; };
  }, []);

  const openEditor = () => {
    if (!nameLoaded) return;
    setDraftName(displayName);
    setEditorVisible(true);
  };

  const saveName = async () => {
    const cleanName = draftName.trim();
    if (!cleanName) {
      Alert.alert('Add a name', 'Enter a name before saving your profile.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await AsyncStorage.setItem(PROFILE_NAME_KEY, cleanName);
      setDisplayName(cleanName);
      setEditorVisible(false);
      setNameLoadFailed(false);
    } catch (error) {
      Alert.alert('Could not save your name', 'Your existing profile name has been kept. Please try again.');
      console.warn('Could not save ReplyRush display name', error);
    } finally {
      setSaving(false);
    }
  };

  const initial = displayName.trim().charAt(0).toUpperCase() || 'A';

  return (
    <Screen contentStyle={styles.screenContent}>
      <View style={styles.heading}>
        <Text style={styles.kicker}>MAKE IT YOURS</Text>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.caption}>Your practice, your progress, your pace.</Text>
      </View>

      <LinearGradient colors={['#28264F', '#1A2C4C', '#152940']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.profileCard}>
        <View style={styles.cardGlow} />
        <View style={styles.profileTop}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initial}</Text></View>
          <View style={styles.memberPill}><Ionicons name="sparkles" size={12} color={colors.lilac} /><Text style={styles.memberText}>REPLYRUSH MEMBER</Text></View>
        </View>
        {nameLoaded ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Edit display name, currently ' + displayName}
            onPress={openEditor}
            style={({ pressed }) => [styles.nameButton, pressed && styles.nameButtonPressed]}
          >
            <View style={styles.nameLine}>
              <Text style={styles.name}>{displayName}</Text>
              <Ionicons name="create-outline" size={18} color={colors.lilac} />
            </View>
            <Text style={styles.editHint}>Tap to edit your display name</Text>
          </Pressable>
        ) : (
          <View style={styles.nameLoading}><ActivityIndicator size="small" color={colors.lilac} /><Text style={styles.editHint}>Loading your profile…</Text></View>
        )}
        {nameLoadFailed ? <Text style={styles.loadNotice}>Couldn’t load the saved name. You can still try editing it.</Text> : null}
      </LinearGradient>

      <View style={styles.summaryHeading}>
        <View><Text style={styles.sectionTitle}>Your practice summary</Text><Text style={styles.sectionCaption}>Saved progress from your practice rounds</Text></View>
        <View style={styles.summaryIcon}><Ionicons name="stats-chart" size={16} color={colors.blue} /></View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, styles.xpIcon]}><Ionicons name="sparkles" size={16} color={colors.lilac} /></View>
          <Text style={styles.statValue}>{progress.xp.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total XP</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, styles.streakIcon]}><Text style={styles.flame}>🔥</Text></View>
          <Text style={styles.statValue}>{progress.currentStreak}</Text>
          <Text style={styles.statLabel}>Day streak</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, styles.completedIcon]}><Ionicons name="checkmark-done" size={17} color={colors.mint} /></View>
          <Text style={styles.statValue}>{progress.completedChallengeIds.length}</Text>
          <Text style={styles.statLabel}>Challenges</Text>
        </View>
      </View>

      {progress.completedChallengeIds.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}><Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.lilac} /></View>
          <View style={styles.emptyCopy}>
            <Text style={styles.emptyTitle}>Your journey starts with one reply</Text>
            <Text style={styles.emptyText}>Complete a practice challenge and your progress will appear here.</Text>
          </View>
        </View>
      ) : (
        <View style={styles.noteCard}>
          <Ionicons name="shield-checkmark-outline" size={17} color={colors.blue} />
          <Text style={styles.noteText}>Your progress is saved on this device and shared across your ReplyRush tabs.</Text>
        </View>
      )}

      <Modal
        animationType="fade"
        transparent
        visible={editorVisible}
        onRequestClose={() => { if (!saving) setEditorVisible(false); }}
      >
        <KeyboardAvoidingView style={styles.modalBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdropDismiss} accessibilityLabel="Close name editor" onPress={() => !saving && setEditorVisible(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalKicker}>YOUR PROFILE</Text>
                <Text style={styles.modalTitle}>Edit your name</Text>
              </View>
              <View style={styles.modalIcon}><Ionicons name="person-outline" size={18} color={colors.lilac} /></View>
            </View>
            <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
            <TextInput
              accessibilityLabel="Display name"
              autoCapitalize="words"
              autoCorrect={false}
              autoFocus
              editable={!saving}
              maxLength={30}
              onChangeText={setDraftName}
              onSubmitEditing={saveName}
              placeholder="Enter your name"
              placeholderTextColor="#7F8AA5"
              returnKeyType="done"
              value={draftName}
              style={styles.nameInput}
            />
            <Text style={styles.inputHint}>Up to 30 characters. Your name stays on this device.</Text>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={() => setEditorVisible(false)}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.actionPressed, saving && styles.actionDisabled]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={saveName}
                style={({ pressed }) => [styles.saveButton, pressed && styles.actionPressed, saving && styles.actionDisabled]}
              >
                {saving ? <ActivityIndicator size="small" color="#17172F" /> : <Text style={styles.saveText}>Save name</Text>}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingBottom: 36, gap: 19 },
  heading: { gap: 7 },
  kicker: { color: colors.lilac, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  caption: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  profileCard: { borderRadius: 23, padding: 19, borderWidth: 1, borderColor: '#45466F', overflow: 'hidden', gap: 16 },
  cardGlow: { position: 'absolute', width: 150, height: 150, borderRadius: 75, top: -90, right: -20, backgroundColor: '#7C67F4', opacity: 0.22 },
  profileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatar: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#37315C', borderWidth: 1, borderColor: '#7161A8', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#E1D9FF', fontSize: 24, fontWeight: '800' },
  memberPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#10182E99', borderRadius: 20, paddingVertical: 7, paddingHorizontal: 10 },
  memberText: { color: '#D1C7FF', fontSize: 8, fontWeight: '800', letterSpacing: 0.7 },
  nameButton: { alignSelf: 'flex-start', gap: 4, paddingVertical: 2, paddingRight: 10 },
  nameButtonPressed: { opacity: 0.76 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { color: colors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.4 },
  editHint: { color: '#B3BDD2', fontSize: 10 },
  nameLoading: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 42 },
  loadNotice: { color: colors.amber, fontSize: 10, lineHeight: 15 },
  summaryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sectionCaption: { color: colors.muted, fontSize: 10, marginTop: 4 },
  summaryIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#1F3650', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderColor: colors.stroke, borderWidth: 1, borderRadius: 17, padding: 12 },
  statIcon: { width: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  xpIcon: { backgroundColor: '#302A50' },
  streakIcon: { backgroundColor: '#3B2F32' },
  completedIcon: { backgroundColor: '#1D3B3B' },
  flame: { fontSize: 15 },
  statValue: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 11 },
  statLabel: { color: colors.muted, fontSize: 9, fontWeight: '600', marginTop: 3 },
  emptyCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, backgroundColor: '#171D31', borderColor: '#343047', borderWidth: 1, borderRadius: 16, padding: 14 },
  emptyIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#302A50', alignItems: 'center', justifyContent: 'center' },
  emptyCopy: { flex: 1, gap: 4, paddingTop: 1 },
  emptyTitle: { color: colors.text, fontSize: 11, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  noteCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#14283D', borderColor: '#2D4962', borderWidth: 1, borderRadius: 15, padding: 13 },
  noteText: { flex: 1, color: '#BDCAD8', fontSize: 10, lineHeight: 15 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#050914CC' },
  backdropDismiss: { ...StyleSheet.absoluteFill },
  modalCard: { backgroundColor: colors.surface, borderColor: '#42466B', borderWidth: 1, borderRadius: 22, padding: 19, gap: 12 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  modalKicker: { color: colors.lilac, fontSize: 8, letterSpacing: 1.2, fontWeight: '800' },
  modalTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 4 },
  modalIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#302A50', alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { color: '#ADB8CF', fontSize: 9, letterSpacing: 1, fontWeight: '800' },
  nameInput: { minHeight: 48, borderRadius: 13, backgroundColor: '#0D1425', borderColor: '#3A4660', borderWidth: 1, paddingHorizontal: 13, color: colors.text, fontSize: 14 },
  inputHint: { color: colors.muted, fontSize: 9, marginTop: -5 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 7 },
  cancelButton: { flex: 1, height: 45, borderRadius: 13, borderWidth: 1, borderColor: colors.stroke, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: colors.soft, fontSize: 12, fontWeight: '700' },
  saveButton: { flex: 1, height: 45, borderRadius: 13, backgroundColor: '#C1B2FF', alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#17172F', fontSize: 12, fontWeight: '800' },
  actionPressed: { opacity: 0.8 },
  actionDisabled: { opacity: 0.6 },
});
