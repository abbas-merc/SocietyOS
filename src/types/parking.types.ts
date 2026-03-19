export type BayStatus = 'available' | 'occupied' | 'reserved';

export interface ParkingBay {
  bayNumber: number;
  status: BayStatus;
  occupiedByPlate?: string;
  occupiedByFlat?: string;
  entryTime?: string;
  isCurrentResident?: boolean;
}

export type ParkingLogStatus = 'active' | 'completed_paid' | 'completed_outstanding';

export interface ParkingLog {
  id: string;
  bayNumber: number;
  plate: string;
  entryTime: string;
  exitTime?: string;
  nights?: number;
  amount: number;
  status: ParkingLogStatus;
  invoiceNumber?: string;
}
