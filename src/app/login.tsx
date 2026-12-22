import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Tap';
import { useAuth } from '@/lib/auth';
import { Bi, fmt, line, T, useLang } from '@/lib/i18n';
import type { Pair } from '@/lib/i18n';
import { CONTACT_EMAIL } from '@/lib/supabase';
import { theme } from '@/lib/store';

type Step = 'email' | 'profile';

export default function LoginScreen() {
  useLang(); // redraw placeholders and alerts when the language changes
  const { session, profile, signUp, signIn, createProfile } = useAuth();
  const [step, setStep] = useState<Step>(session ? 'profile' : 'email');
  const [mode, setMode] = useState<'signup' | 'signin'>('signin') // every button that leads here says "Sign in";
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Pair | null>(null);

  // Signed in and has a profile: done.
  useEffect(() => {
    if (session && profile) router.back();
    else if (session && step !== 'profile') setStep('profile');
  }, [session, profile, step]);

  const run = async (fn: () => Promise<Pair | null>, next?: Step) => {
    setBusy(true);
    setError(null);
    const err = await fn();
    setBusy(false);
    if (err) setError(err);
    else if (next) setStep(next);
  };

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validUser = /^[a-z0-9_.]{3,20}$/.test(username);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        {step === 'email' && (
          <>
            <Bi t={mode === 'signup' ? T.joinTitle : T.welcomeBack} style={styles.title} />
            <Bi t={T.joinSub} style={styles.sub} containerStyle={{ marginTop: 6 }} />
            <Bi t={T.email} style={styles.label} />
            <TextInput style={styles.input} value={email} onChangeText={setEmail} accessibilityLabel={line(T.email)} placeholder="name@email.com" placeholderTextColor={theme.muted}
              keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" autoFocus />
            <Bi t={T.password} style={styles.label} />
            <TextInput style={styles.input} value={password} onChangeText={setPassword} accessibilityLabel={line(T.password)} secureTextEntry placeholderTextColor={theme.muted}
              autoCapitalize="none" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              textContentType={mode === 'signup' ? 'newPassword' : 'password'} />
            {mode === 'signup' && <Bi t={T.passwordHint} style={styles.hint} containerStyle={{ marginTop: 6 }} />}
            <Button
              label={mode === 'signup' ? T.createAccount : T.signIn}
              busy={busy}
              disabled={!validEmail || password.length < (mode === 'signup' ? 8 : 1)}
              onPress={() => run(() => (mode === 'signup' ? signUp(email.trim(), password) : signIn(email.trim(), password)))}
            />
            <Tap onPress={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }} style={{ marginTop: 8, minHeight: 48, justifyContent: 'center' }}>
              <Bi t={mode === 'signup' ? T.haveAccount : T.noAccount} center style={styles.link} />
            </Tap>
          </>
        )}

        {step === 'profile' && (
          <>
            <Bi t={T.pickUsername} style={styles.title} />
            <Bi t={T.usernameSub} style={styles.sub} containerStyle={{ marginTop: 6 }} />
            <Bi t={T.username} style={styles.label} />
            <TextInput style={styles.input} accessibilityLabel={line(T.username)} value={username} onChangeText={(t) => setUsername(t.toLowerCase().replace(/[^a-z0-9_.]/g, ''))}
              placeholder="e.g. hafiz.jejak" placeholderTextColor={theme.muted} autoCapitalize="none" maxLength={20} autoFocus />
            <Bi t={T.usernameHint} style={styles.hint} containerStyle={{ marginTop: 6 }} />
            <Bi t={T.displayName} style={styles.label} />
            <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} accessibilityLabel={line(T.displayName)} placeholder="Hafiz" placeholderTextColor={theme.muted} maxLength={30} />

            <View style={styles.rules}>
              <Bi t={T.rulesTitle} style={styles.rulesTitle} />
              {[T.rule1, T.rule2, T.rule3, T.rule4].map((r) => (
                <Bi key={r[0]} t={['• ' + r[0], '• ' + r[1]]} style={styles.rule} msStyle={{ paddingLeft: 10 }} />
              ))}
              {!!CONTACT_EMAIL && <Bi t={fmt(T.contactUs, { e: CONTACT_EMAIL })} style={styles.rule} />}
            </View>
            <Tap style={styles.agree} onPress={() => setAgreed((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
              <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Icon name="check" size={18} color="white" />}</View>
              <Bi t={T.agree} style={{ color: theme.text }} containerStyle={{ flex: 1 }} />
            </Tap>
            <Button label={T.start} busy={busy} disabled={!validUser || !agreed} onPress={() => run(() => createProfile(username, displayName.trim()))} />
          </>
        )}

        {error && <View role="alert"><Bi t={error} center style={styles.error} /></View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Button({ label, busy, disabled, onPress }: { label: Pair; busy: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Tap style={[styles.button, (disabled || busy) && { opacity: 0.45 }]} disabled={disabled || busy} onPress={onPress}>
      {busy ? <ActivityIndicator color="white" /> : <Bi t={label} center style={styles.buttonText} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  title: { fontSize: 26, fontWeight: '700', color: theme.text },
  sub: { color: theme.muted, marginTop: 6, lineHeight: 21 },
  label: { fontWeight: '700', color: theme.text, marginTop: 22, marginBottom: 8 },
  input: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, borderRadius: 12, padding: 14, fontSize: 16, color: theme.text },
  hint: { color: theme.muted, fontSize: 12, marginTop: 6 },
  button: { backgroundColor: theme.green, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  link: { color: theme.green, fontWeight: '700', textAlign: 'center' },
  rules: { marginTop: 24, backgroundColor: theme.greenLight, borderRadius: 12, padding: 14, gap: 6 },
  rulesTitle: { fontWeight: '700', color: theme.green, marginBottom: 2 },
  rule: { color: theme.text, lineHeight: 20 },
  agree: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 16 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: theme.green, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: theme.green },
  error: { color: theme.danger, marginTop: 16, textAlign: 'center' },
});
