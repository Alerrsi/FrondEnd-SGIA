import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useLocations } from '@sgia/api-client';

import { ThemedText } from '@/components/themed-text';
import { dropdownStyle } from '@/components/ui/control-style';
import { TextField } from '@/components/ui/text-field';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTheme } from '@/hooks/use-theme';
import { spacing, TOUCH } from '@/theme';

interface RoomSearchFieldProps {
  value: number | null;
  onChange: (locationId: number | null) => void;
}

/**
 * Sala de la clase: se escribe el código o el nombre («A305», «computación») y se elige entre las salas y talleres
 * de toda la sede (`GET /api/locations?search=`), no solo los del pañol.
 */
export function RoomSearchField({ value, onChange }: RoomSearchFieldProps) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim());
  const { data, isFetching } = useLocations({ search: search || undefined, per_page: 20 });
  const rooms = (data?.data ?? [])
    .filter((l) => l.tipo === 'sala' || l.tipo === 'taller')
    .slice(0, 8);
  const open = value === null && text.trim() !== '';

  return (
    <View>
      <TextField
        value={text}
        onChangeText={(next) => {
          setText(next);
          if (value !== null) onChange(null);
        }}
        placeholder="Escribe la sala: A305, computación…"
        accessibilityLabel="Sala de la clase"
        autoCorrect={false}
      />
      {open && (
        <View style={dropdownStyle(theme)}>
          {isFetching && rooms.length === 0 ? (
            <ActivityIndicator style={styles.loader} color={theme.inkMuted} />
          ) : rooms.length === 0 ? (
            <ThemedText variant="secondary" style={styles.option}>
              No hay salas con ese nombre.
            </ThemedText>
          ) : (
            rooms.map((room, index) => (
              <Pressable
                key={room.id}
                onPress={() => {
                  onChange(room.id);
                  setText(room.nombre);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.option,
                  index > 0 && { borderTopWidth: 1, borderTopColor: theme.line },
                  pressed && { backgroundColor: theme.surfaceAlt },
                ]}
              >
                <ThemedText>{room.nombre}</ThemedText>
                {room.descripcion ? <ThemedText variant="secondary">{room.descripcion}</ThemedText> : null}
              </Pressable>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: TOUCH,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  loader: { paddingVertical: spacing.md },
});
