export type MaintenanceCalendarEntry = {
    id: string;
    asset: string;
    start: string;
    end: string;
    startTime: string;
    endTime: string;
    status: 'Maintenance';
    workStatus: string;
};
