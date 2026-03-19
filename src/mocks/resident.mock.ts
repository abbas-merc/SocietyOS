import { ResidentProfile } from '@/types/resident.types';

export const mockResidentProfile: ResidentProfile = {
  id: 'r1',
  name: 'Abbas Merchant',
  mobile: '9876543210',
  email: 'abbas.merchant@email.com',
  flatNumber: 'A-402',
  wing: 'A-Wing',
  ownership: 'owner',
  moveInDate: '2022-01-15',
  residentSince: 'Jan 2022',
  avatarInitials: 'AM',
  familyMembers: [
    { id: 'f1', name: 'Fatima Merchant', relation: 'spouse', dateOfBirth: '1988-06-20' },
    { id: 'f2', name: 'Zara Merchant', relation: 'child', dateOfBirth: '2015-03-10' },
    { id: 'f3', name: 'Omar Merchant', relation: 'child', dateOfBirth: '2018-08-25' },
  ],
  vehicles: [
    {
      id: 'v1',
      registrationPlate: 'MH05IJ7890',
      type: 'car',
      make: 'Maruti Suzuki',
      model: 'Swift Dzire',
      colour: 'Pearl White',
      colourHex: '#F5F5F5',
    },
    {
      id: 'v2',
      registrationPlate: 'MH05KL2341',
      type: 'bike',
      make: 'Honda',
      model: 'Activa 6G',
      colour: 'Matte Grey',
      colourHex: '#6B7280',
    },
  ],
};
