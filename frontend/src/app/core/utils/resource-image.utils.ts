// Return the approved image for each resource category.
export function getResourceImage(type: string): string | null {
    switch (type) {
        case 'STUDY_ROOM':
        case 'Study Room':
            return '/images/resources/study-room.png';

        case 'LAB':
        case 'Laboratory':
            return '/images/resources/computer-lab.png';

        case 'MEETING_ROOM':
        case 'Meeting Room':
            return '/images/resources/meeting-room.png';

        case 'EQUIPMENT':
        case 'Equipment':
            return '/images/resources/equipment.png';

        default:
            return null;
    }
}
