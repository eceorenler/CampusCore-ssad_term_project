export type ReservationStatus =
    | 'CONFIRMED'
    | 'CHECKED_IN'
    | 'CANCELLED'
    | 'NO_SHOW';

export interface Reservation {
    id: number;
    resourceName: string;
    location: string;
    date: string;
    startTime: string;
    endTime: string;
    startDateTime: string;
    status: ReservationStatus;
}
