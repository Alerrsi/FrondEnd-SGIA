import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { TextField, type TextFieldProps } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { TOUCH } from '@/theme';

/** Campo de contraseña con un ojo para mostrarla u ocultarla. */
export function PasswordField({ style, editable, ...props }: Omit<TextFieldProps, 'secureTextEntry'>) {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <View>
      <TextField
        {...props}
        editable={editable}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        style={[style, styles.input]}
      />
      <Pressable
        onPress={() => setVisible((value) => !value)}
        disabled={editable === false}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        style={styles.toggle}>
        <Icon size={18} color={theme.inkMuted} aria-hidden />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { paddingRight: TOUCH },
  toggle: { position: 'absolute', right: 0, top: 0, bottom: 0, width: TOUCH, alignItems: 'center', justifyContent: 'center' },
});
