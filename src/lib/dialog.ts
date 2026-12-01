import { Alert } from 'react-native';

export type Choice = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

/** A pop-up with buttons. Native uses the phone's alert; the web uses dialog.web.ts. */
export function ask(title: string, message?: string, choices?: Choice[]) {
  Alert.alert(title, message, choices);
}
