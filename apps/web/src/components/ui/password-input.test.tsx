import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { PasswordInput } from './password-input';

describe('PasswordInput', () => {
  it('muestra y vuelve a ocultar la contraseña sin perder lo escrito', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Clave" />);
    const input = screen.getByLabelText('Clave') as HTMLInputElement;
    await user.type(input, 'secreta1');
    expect(input.type).toBe('password');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input.type).toBe('text');
    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect([input.type, input.value]).toEqual(['password', 'secreta1']);
  });
});
