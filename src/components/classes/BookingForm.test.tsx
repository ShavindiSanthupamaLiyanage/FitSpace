import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BookingForm from './BookingForm';
import { createBooking, updateBookingSpots } from '../../services/bookingService';
import { useToastStore } from '../../store/toastStore';
import { makeBooking, makeClass } from '../../test/fixtures';

vi.mock('../../services/bookingService', () => ({
  createBooking: vi.fn(),
  updateBookingSpots: vi.fn(),
}));
const mockCreateBooking = vi.mocked(createBooking);
const mockUpdateBookingSpots = vi.mocked(updateBookingSpots);

const handleBooked = vi.fn();

const renderForm = (spotsLeft = 8, existingBooking: ReturnType<typeof makeBooking> | null = null) =>
  render(
    <MemoryRouter>
      <BookingForm
        userId={2}
        fitnessClass={makeClass({ id: 5, spotsLeft, price: 7500 })}
        initialName="Thisal Gamage"
        initialEmail="thisal@gmail.com"
        existingBooking={existingBooking}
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
  mockUpdateBookingSpots.mockReset();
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

    expect(screen.getAllByText('Rs. 15,000.00').length).toBeGreaterThan(0); // 2 × 7,500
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

describe('BookingForm for a class the member has already booked', () => {
  const existing = makeBooking({ id: 9, classId: 5, spots: 2 });

  it('starts on the booked spots with the button disabled', () => {
    renderForm(8, existing);

    expect(screen.getByLabelText('Number of spots')).toHaveValue('2');
    expect(screen.getByRole('button', { name: 'Update Booking' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Confirm Booking' })).not.toBeInTheDocument();
  });

  it('enables the button only while the number of spots differs from the booking', async () => {
    const user = userEvent.setup();
    renderForm(8, existing);
    const select = screen.getByLabelText('Number of spots');
    const button = screen.getByRole('button', { name: 'Update Booking' });

    await user.selectOptions(select, '3');
    expect(button).toBeEnabled();

    await user.selectOptions(select, '2');
    expect(button).toBeDisabled();
  });

  it('counts the member\'s own spots as available when the class is nearly full', () => {
    renderForm(1, existing); // 1 spot left + the 2 already held
    const options = within(screen.getByLabelText('Number of spots')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['1 spot', '2 spots', '3 spots']);
  });

  it('updates the existing booking instead of creating a new one', async () => {
    const user = userEvent.setup();
    mockUpdateBookingSpots.mockResolvedValue(existing);
    renderForm(8, existing);

    await user.selectOptions(screen.getByLabelText('Number of spots'), '3');
    await user.click(screen.getByRole('button', { name: 'Update Booking' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Update booking' }));

    expect(mockUpdateBookingSpots).toHaveBeenCalledWith(9, 2, 3);
    expect(mockCreateBooking).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(handleBooked).toHaveBeenCalledTimes(1));
    expect(useToastStore.getState().toasts[0]).toMatchObject({ type: 'success', message: 'Booking updated' });
  });
});
