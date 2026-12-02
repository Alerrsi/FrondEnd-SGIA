import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert } from 'react-native';

import { PhotoPicker } from '@/components/ui/photo-picker';
import type { EvidencePhoto } from '@/features/novedades/lib/evidence-photo';
import { prepareEvidencePhoto } from '@/features/novedades/lib/evidence-photo-io';

interface PhotoFieldProps {
  value: EvidencePhoto | null;
  onChange: (photo: EvidencePhoto | null) => void;
}

// La compresión final la hace `prepareEvidencePhoto`: aquí se evita comprimir dos veces.
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 1,
};

/** Foto de evidencia opcional, tomada con la cámara o elegida de la galería. */
export function PhotoField({ value, onChange }: PhotoFieldProps) {
  const [preparing, setPreparing] = useState(false);

  const handleResult = async (result: ImagePicker.ImagePickerResult) => {
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;

    setPreparing(true);
    try {
      onChange(await prepareEvidencePhoto(asset));
    } catch {
      Alert.alert('No se pudo usar la foto', 'Inténtalo de nuevo o elige otra imagen.');
    } finally {
      setPreparing(false);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Sin acceso a la cámara', 'Permite el acceso en los ajustes o elige una foto.');
      return;
    }
    await handleResult(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  };

  const pickPhoto = async () => {
    await handleResult(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  };

  return (
    <PhotoPicker
      photo={value}
      hint="Opcional. Muestra el daño o la falla."
      previewLabel="Foto de evidencia seleccionada"
      busy={preparing}
      onCamera={() => void takePhoto()}
      onLibrary={() => void pickPhoto()}
      onRemove={() => onChange(null)}
    />
  );
}
