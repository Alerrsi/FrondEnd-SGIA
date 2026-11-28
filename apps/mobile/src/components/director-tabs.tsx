import { CircleUserRound, ReceiptText } from 'lucide-react-native';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { IconTabBar, IconTabButton } from '@/components/icon-tab-bar';

/** DIR-01: Facturas y Cuenta. Solo las rutas declaradas aquí existen para este rol. */
export default function DirectorTabs() {
  return (
    <Tabs style={styles.root}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <IconTabBar>
          <TabTrigger name="index" href="/" asChild>
            <IconTabButton tabKey="index" label="Facturas" icon={ReceiptText} />
          </TabTrigger>
          <TabTrigger name="cuenta" href="/cuenta" asChild>
            <IconTabButton tabKey="cuenta" label="Cuenta" icon={CircleUserRound} />
          </TabTrigger>
        </IconTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slot: { flex: 1 },
});
