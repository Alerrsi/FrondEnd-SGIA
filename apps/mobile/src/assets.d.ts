/** Imágenes importadas con `import logo from '@/assets/images/x.png'` (Metro las entrega como fuente de `Image`). */
declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';
  const source: ImageSourcePropType;
  export default source;
}
