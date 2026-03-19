export interface FamilyMember {
  id: string;
  name: string;
  relation: 'spouse' | 'child' | 'parent' | 'sibling' | 'other';
  dateOfBirth?: string;
}

export interface Vehicle {
  id: string;
  registrationPlate: string;
  type: 'car' | 'suv' | 'bike';
  make: string;
  model: string;
  colour: string;
  colourHex: string;
}

export interface ResidentProfile {
  id: string;
  name: string;
  mobile: string;
  email: string;
  flatNumber: string;
  ownership: 'owner' | 'tenant';
  moveInDate: string;
  residentSince: string;
  avatarInitials: string;
  familyMembers: FamilyMember[];
  vehicles: Vehicle[];
}
