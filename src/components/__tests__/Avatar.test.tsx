import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Avatar from '../Avatar';

afterEach(cleanup);

describe('Avatar (corrections série 4, point 2)', () => {
  it("en mode taillePourcent, le style contient aspect-ratio et pas de height en %", () => {
    const { container } = render(<Avatar id="couronne" taillePourcent={60} />);
    const cercle = container.querySelector('span')!;
    const style = cercle.getAttribute('style') ?? '';

    // Point 2 : une hauteur en % sans hauteur fixe du parent vaut « auto »
    // et écrase le rond. On utilise aspect-ratio (le cercle reste rond).
    expect(style).toContain('aspect-ratio');
    expect(style).not.toMatch(/height\s*:\s*60%/);
    // La largeur est bien exprimée en pourcentage.
    expect(style).toMatch(/width\s*:\s*60%/);
  });

  it('en mode pixels, le style contient une hauteur en px (pas aspect-ratio)', () => {
    const { container } = render(<Avatar id="couronne" taille={48} />);
    const cercle = container.querySelector('span')!;
    const style = cercle.getAttribute('style') ?? '';
    expect(style).toMatch(/height\s*:\s*48px/);
    expect(style).not.toContain('aspect-ratio');
  });
});
