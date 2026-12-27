export const ITEM_CATEGORIES = [
  'ID Card',
  'Electronics',
  'Books',
  'Wallet',
  'Keys',
  'Accessories',
  'Others',
];

export const ITEM_TYPES = ['Lost', 'Found'];
export const ITEM_STATUSES = ['Open', 'Returned'];

export const LOST_TRACKING_STATUSES = [
  'Searching',
  'Found',
  'Delivered to Admin',
  'Returned Successfully',
  'Not Returned',
];

export const FOUND_TRACKING_STATUSES = [
  'Found',
  'Handed Over to Admin',
  'Returned Successfully',
  'Not Returned',
];

export const KCT_DEPARTMENTS = [
  'CSE',
  'IT',
  'AI&DS',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'AUTO',
  'AERO',
  'BT',
  'FT',
  'TEXTILE',
  'MCA',
  'MBA',
  'Other',
];

export const STUDY_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Other'];

export const KCT_LOCATIONS_HINT = [
  'Mahatma Gandhi Central Library',
  'A-Block / Main Building',
  'B-Block / ECE & EEE',
  'C-Block / CSE & IT',
  'D-Block / Mechanical',
  'F-Block / Admin & Seminar Hall',
  'Kore / Main Canteen',
  'Munchies / Food Court',
  'Swami Vivekananda Auditorium',
  'Main Parking Area',
  'Sports Complex / Playground',
  'Hostel Block',
];

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function toInputDateValue(dateString) {
  if (!dateString) return new Date().toISOString().split('T')[0];
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  return date.toISOString().split('T')[0];
}
