import { CircleUserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Modal } from 'react-native';

import { Button } from '@/components/ui/button';
import { AccountSheet } from '@/features/cuenta/components/account-sheet';

/** Botón «Cuenta» de la cabecera: abre la hoja con los datos, la contraseña, las sesiones y el cierre. */
export function AccountButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        title="Cuenta"
        variant="ghost"
        size="sm"
        onPress={() => setOpen(true)}
        icon={(color) => <CircleUserRound size={16} color={color} aria-hidden />}
      />
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        {open && <AccountSheet onClose={() => setOpen(false)} />}
      </Modal>
    </>
  );
}
