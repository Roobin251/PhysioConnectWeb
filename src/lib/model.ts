export type Point = { lat: number; lng: number };
export type Mode = "Clinic" | "Home" | "Online";
export const modes: Mode[] = ["Clinic", "Home", "Online"];
export type Role = "patient" | "therapist" | "";
export type Service = {
  id: string;
  mode: Mode;
  name: string;
  price: number;
  duration: number;
  description: string;
};
export type Shift = { start: string; end: string };
export type Schedule = {
  weekly: Record<string, Shift[]>;
  exceptions: Record<string, Shift[]>;
  timeZone: string;
};
export type Profile = Point & {
  id: string;
  fullName: string;
  bio: string;
  qualifications: string;
  experience: number;
  specializations: string;
  languages?: string[];
  clinicName: string;
  clinicAddress: string;
  radius: number;
  verified: boolean;
  active: boolean;
  score: number;
  reviews: number;
  services: Service[];
  next?: { date: string; start: number } | null;
};
export type Match = Profile & { km: number; fromPrice: number };
export type Practice = Profile & {
  institution?: string;
  authority?: string;
  jurisdiction?: string;
  registration: string;
  feedback?: string;
  hasProof: boolean;
  schedule: Schedule;
  revision: number;
  salemListed?: boolean;
};
export type Settings = {
  responseMinutes: number;
  specialties: string;
  protectedReschedule?: boolean;
  languageList?: boolean;
  profileExtras?: boolean;
};
export type Session = {
  me: {
    id: string;
    fullName: string;
    role: Role;
    accessNeeds?: string;
    contact?: string;
    detailsConfirmed: boolean;
    phone: string;
    address: string;
  };
  profile?: Practice;
  settings: Settings;
};
export type Status =
  | "REQUESTED"
  | "EXPIRED"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED_BY_PATIENT"
  | "CANCELLED_BY_THERAPIST"
  | "COMPLETED"
  | "NO_SHOW";
export type Visit = {
  id: string;
  chatId: string;
  patientName: string;
  therapistName: string;
  therapistId: string;
  date: string;
  start: number;
  end: number;
  expires: number;
  status: Status;
  service: Service;
  accessNeeds?: string;
  contactPhone?: string;
  travelKm?: number;
  reviewed?: boolean;
  address?: string;
  lat?: number;
  lng?: number;
  replaces?: string;
  protectedChange?: boolean;
  pendingReplacement?: string;
};
export type Slots = {
  profile: Profile;
  today: string;
  date: string;
  serviceId: string;
  slots: { start: number; label: string }[];
  reviews: { id: string; rating: number; comment: string }[];
  settings: Settings;
};
export type Chat = Pick<Visit, "id" | "patientName" | "therapistName"> & {
  lastMessage?: string;
  updated: number;
};
export type Message = {
  id: string;
  sender: string;
  text: string;
  created: number;
  read: number;
};
export type Alert = { id: number; seen: number; text: string; created: number };
export type Challenge = {
  otpRequired?: boolean;
  challengeId?: string;
  resendAfter?: number;
  passwordReset?: boolean;
};
export type Translate = (en: string, ta: string) => string;
export type Search = {
  query: string;
  mode: Mode | "";
  fee: string;
  language: string;
  available: boolean;
  rating: number;
  sort: string;
  city: "Salem" | "Chennai";
  point: Point;
  manual: boolean;
  map: boolean;
};
export type Booking = {
  id: string;
  serviceId?: string;
  date?: string;
  replaces?: string;
  mode?: Mode;
  originalStart?: number;
};
export type Payload = {
  requestId: string;
  therapistId: string;
  serviceId: string;
  quotedPrice: number;
  quotedDuration: number;
  mode: Mode;
  start: number;
  responseMinutes: number;
  replaces?: string;
  lat?: number;
  lng?: number;
  address?: string;
  protectOriginal?: boolean;
  sharePhone?: boolean;
  includeAccess?: boolean;
};
