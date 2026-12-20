export interface BookingTotals {
  classFee: number;
  total: number;
}

export const calculateBookingTotals = (pricePerSpot: number, spots: number): BookingTotals => {
  const classFee = pricePerSpot * spots;
  return { classFee, total: classFee };
};
