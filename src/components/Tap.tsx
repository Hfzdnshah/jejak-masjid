import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

/** Every button in the app: a button to screen readers, and it dims while pressed. */
export function Tap({ style, accessibilityRole = 'button', ...rest }: Props) {
  return <Pressable accessibilityRole={accessibilityRole} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} {...rest} />;
}
