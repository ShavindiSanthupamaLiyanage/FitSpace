import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BookingForm from './BookingForm';
import { createBooking } from '../../services/bookingService';
import { useToastStore } from '../../store/toastStore';
import { makeClass } from '../../test/fixtures';

vi.mock('../../services/bookingService', () => ({ createBooking: vi.fn() }));
const mockCreateBooking = vi.mocked(createBooking);

const handleBooked = vi.fn();

const renderForm = (spotsLeft = 8) =>
  render(
    <MemoryRouter>
      <BookingForm
        userId={2}
        fitnessClass={makeClass({ id: 5, spotsLeft, price: 7500 })}
        initialName="Thisal Gamage"
        initialEmail="thisal@gmail.com"
        onBooked={handleBooked}
      />
    </MemoryRouter>,
  );

// Press "Confirm Booking" on the form, then confirm inside the popup
const bookAndConfirm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Confirm Booking' }));
  const dialog = await screen.findByRole('alertdialog');
  await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
};

beforeEach(() => {
  mockCreateBooking.mockReset();
  handleBooked.mockReset();
  useToastStore.setState({ toasts: [] });
});

describe('BookingForm', () => {
  it('starts with the member details filled in and a ready-to-book form', () => {
    renderForm();

    expect(screen.getByLabelText('Full Name')).toHaveValue('Thisal Gamage');
    expect(screen.getByLabelText('Email Address')).toHaveValue('thisal@gmail.com');
    expect(screen.getByRole('button', { name: 'Confirm Booking' })).toBeEnabled();
  });

  it('offers no more than three spots, or fewer when the class is nearly full', () => {
    renderForm(2);
    const options = within(screen.getByLabelText('Number of spots')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['1 spot', '2 spots']);
  });

  it('updates the price when more spots are chosen', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText('Number of spots'), '2');

    expect(screen.getByText('Rs. 16,500.00')).toBeInTheDocument(); // 2 × 7,500 + 10% fee
  });

  it('disables booking and shows an error when the name is cleared', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.clear(screen.getByLabelText('Full Name'));
    await user.tab();

    expect(screen.getByRole('alert')).toHaveTextContent('Name is required');
    expect(screen.getByRole('button', { name: 'Confirm Booking' })).toBeDisabled();
  });

  it('asks for confirmation first and does not book if the user goes back', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Confirm Booking' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Go back' }));

    expect(mockCreateBooking).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('creates the booking, shows a success toast and tells the page to refresh', async () => {
    const user = userEvent.setup();
    mockCreateBooking.mockResolvedValue({} as Awaited<ReturnType<typeof createBooking>>);
    renderForm();

    await bookAndConfirm(user);

    expect(mockCreateBooking).toHaveBeenCalledWith({
      userId: 2,
      classId: 5,
      memberName: 'Thisal Gamage',
      email: 'thisal@gmail.com',
      spots: 1,
    });
    await vi.waitFor(() => expect(handleBooked).toHaveBeenCalledTimes(1));
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      type: 'success',
      message: 'Booking confirmed',
    });
  });

  it('shows the reason on the form when the booking fails', async () => {
    const user = userEvent.setup();
    mockCreateBooking.mockRejectedValue(new Error('Sorry, this class is now fully booked.'));
    renderForm();

    await bookAndConfirm(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sorry, this class is now fully booked.');
    expect(handleBooked).not.toHaveBeenCalled();
  });
});
