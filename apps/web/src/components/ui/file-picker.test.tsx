import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FilePicker } from './file-picker';

const file = (name: string) => new File(['x'.repeat(2048)], name, { type: 'application/pdf' });

describe('FilePicker', () => {
  it('muestra el archivo elegido y permite quitarlo', async () => {
    const onFiles = vi.fn();
    const user = userEvent.setup();
    render(<FilePicker label="Documento" hint="PDF" accept=".pdf" onFiles={onFiles} />);

    await user.upload(screen.getByLabelText('Documento'), file('acta.pdf'));
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'acta.pdf' })]);
    expect(screen.getByText('acta.pdf')).toBeDefined();
    expect(screen.getByText('2 KB')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Quitar archivo' }));
    expect(screen.getByRole('button', { name: 'Elegir archivo' })).toBeDefined();
  });

  it('acepta arrastrar y no hace nada si está deshabilitado', () => {
    const onFiles = vi.fn();
    const { rerender } = render(<FilePicker kind="photo" label="Foto" hint="jpg" accept="image/*" onFiles={onFiles} disabled />);
    const zone = () => screen.getByRole('button', { name: 'Elegir foto' }).closest('div')!.parentElement!;

    fireEvent.drop(zone(), { dataTransfer: { files: [file('a.pdf')] } });
    expect(onFiles).not.toHaveBeenCalled();

    rerender(<FilePicker kind="photo" label="Foto" hint="jpg" accept="image/*" onFiles={onFiles} />);
    fireEvent.drop(zone(), { dataTransfer: { files: [file('a.pdf'), file('b.pdf')] } });
    // Sin `multiple` solo entra el primero.
    expect(onFiles).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' })]);
  });
});
