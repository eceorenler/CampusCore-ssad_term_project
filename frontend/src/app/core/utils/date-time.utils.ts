// CampusCore uses Istanbul time for campus reservations.
export const CAMPUS_TIME_ZONE = 'Europe/Istanbul';

// Convert a campus date and time into a Date object.
export function createCampusDateTime(
    date: string,
    time: string
): Date {
    return new Date(`${date}T${time}:00+03:00`);
}

// Format a date using the campus time zone.
export function formatCampusDate(value: Date | string): string {
    const date = new Date(value);

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: CAMPUS_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);

    const year = parts.find(part => part.type === 'year')?.value;
    const month = parts.find(part => part.type === 'month')?.value;
    const day = parts.find(part => part.type === 'day')?.value;

    return `${year}-${month}-${day}`;
}

// Format a time using the campus time zone.
export function formatCampusTime(value: Date | string): string {
    return new Date(value).toLocaleTimeString('en-GB', {
        timeZone: CAMPUS_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    });
}

// Return today's date in Istanbul.
export function getCampusToday(): string {
    return formatCampusDate(new Date());
}