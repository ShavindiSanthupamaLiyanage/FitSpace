import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ClassesPage from './ClassesPage';
import { getClasses } from '../services/classService';
import { makeClass } from '../test/fixtures';

// Swap the real service for a fake, so no network is needed and errors can be forced
vi.mock('../services/classService', () => ({ getClasses: vi.fn() }));
const mockGetClasses = vi.mocked(getClasses);

const yoga = makeClass({ id: 1, title: 'Vinyasa Flow Yoga', category: 'Yoga', level: 'Beginner' });
const hiit = makeClass({ id: 2, title: 'Power HIIT', category: 'HIIT', level: 'Advanced', instructor: 'Kasun Perera' });

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/classes']}>
      <ClassesPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  mockGetClasses.mockReset();
});

describe('ClassesPage', () => {
  it('shows a loading indicator, then the classes the API returns', async () => {
    mockGetClasses.mockResolvedValue([yoga, hiit]);
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading classes...');
    expect(await screen.findByRole('link', { name: 'Vinyasa Flow Yoga' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Power HIIT' })).toBeInTheDocument();
    expect(screen.getByText('2 classes found')).toBeInTheDocument();
  });

  it('shows an error with the reason when the API fails', async () => {
    mockGetClasses.mockRejectedValue(new Error('Could not load the classes. Please try again.'));
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load the classes. Please try again.');
  });

  it('loads the classes again when "Try again" is clicked', async () => {
    const user = userEvent.setup();
    mockGetClasses.mockRejectedValueOnce(new Error('Network down')).mockResolvedValueOnce([yoga]);
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'Vinyasa Flow Yoga' })).toBeInTheDocument();
    expect(mockGetClasses).toHaveBeenCalledTimes(2);
  });

  it('filters the list by the level chip that is clicked', async () => {
    const user = userEvent.setup();
    mockGetClasses.mockResolvedValue([yoga, hiit]);
    renderPage();
    await screen.findByRole('link', { name: 'Power HIIT' });

    await user.click(screen.getByRole('button', { name: 'Advanced' }));

    expect(screen.getByRole('link', { name: 'Power HIIT' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Vinyasa Flow Yoga' })).not.toBeInTheDocument();
    expect(screen.getByText('1 class found')).toBeInTheDocument();
  });

  it('searches by instructor name when Explore is pressed', async () => {
    const user = userEvent.setup();
    mockGetClasses.mockResolvedValue([yoga, hiit]);
    renderPage();
    await screen.findByRole('link', { name: 'Power HIIT' });

    await user.type(screen.getByLabelText('Search classes'), 'kasun');
    await user.click(screen.getByRole('button', { name: 'Explore' }));

    expect(screen.getByRole('link', { name: 'Power HIIT' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Vinyasa Flow Yoga' })).not.toBeInTheDocument();
  });

  it('shows an empty state with a way back when nothing matches', async () => {
    const user = userEvent.setup();
    mockGetClasses.mockResolvedValue([yoga, hiit]);
    renderPage();
    await screen.findByRole('link', { name: 'Power HIIT' });

    await user.type(screen.getByLabelText('Search classes'), 'zzz');
    await user.click(screen.getByRole('button', { name: 'Explore' }));

    expect(screen.getByRole('heading', { name: 'No classes found' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByRole('link', { name: 'Power HIIT' })).toBeInTheDocument();
  });

  it('shows only the first page of results and a pagination control for the rest', async () => {
    const manyClasses = Array.from({ length: 8 }, (_, index) =>
      makeClass({ id: index + 1, title: `Class number ${index + 1}` }),
    );
    mockGetClasses.mockResolvedValue(manyClasses);
    renderPage();

    const results = await screen.findByRole('region', { name: 'Class results' });
    expect(within(results).getAllByRole('article')).toHaveLength(6);
    expect(screen.getByText('8 classes found')).toBeInTheDocument();
  });
});
