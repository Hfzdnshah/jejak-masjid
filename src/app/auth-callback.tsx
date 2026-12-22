import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Tap } from '@/components/Tap';
import { Bi, T } from '@/lib/i18n';
import { theme } from '@/lib/store';
import { supabase } from '@/lib/supabase';

// The emailed sign-in link opens the app here with ?code=… (PKCE).
// Swap it for a session, then carry on to the username step or the community.
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      if (!params.code) {
        setFailed(true);
        return;
      }
      const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
      if (error || !data.session) {
        setFailed(true);
        return;
      }
      const { data: profile } = await supabase
        .from('profiles').select('id').eq('id', data.session.user.id).maybeSingle();
      router.replace(profile ? '/komuniti' : '/login');
    })();
  }, [params.code]);

  return (
    <View style={styles.container}>
      {failed ? (
        <>
          <Bi t={T.linkExpired} center style={styles.text} />
          <Tap style={styles.button} onPress={() => router.replace('/login')}>
            <Bi t={T.signIn} center style={styles.buttonText} />
          </Tap>
        </>
      ) : (
        <>
          <ActivityIndicator color={theme.green} size="large" />
          <Bi t={T.signingIn} center style={[styles.text, { marginTop: 16 }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: theme.bg },
  text: { fontSize: 16, color: theme.text, lineHeight: 22 },
  button: { marginTop: 20, backgroundColor: theme.green, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  buttonText: { color: 'white', fontWeight: '700' },
});
