import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import Landing from './Landing';
import { renderWithProviders } from '../../test/render';

describe('Landing', () => {
  it('explains the product and offers email signup', () => {
    renderWithProviders(<Landing onSession={() => undefined} />);

    expect(screen.getByRole('heading', { name: /your golf life, in one place/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /finishing a drive/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /how a round comes together/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /join with email/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });
});
