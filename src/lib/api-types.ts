export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

export type ApiError = {
  success: false;
  message: string;
  error?: unknown;
};

export type Role = "PATIENT" | "DOCTOR" | "ADMIN";

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "REJECTED";

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
};

export type Specialty = {
  id: string;
  name: string;
  description?: string | null;
};

export type DoctorListItem = {
  id: string;
  bio?: string | null;
  experienceYears: number;
  consultationFee?: number | null;
  clinicAddress?: string | null;
  rating: number;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    profileImage?: string | null;
  };
  specialty: {
    id: string;
    name: string;
    description?: string | null;
  };
};

export type AvailabilitySlot = {
  id: string;
  startTime: string;
  endTime: string;
};

export type MyAppointment = {
  id: string;
  status: AppointmentStatus;
  appointmentDate: string;
  notes?: string | null;
  cancellationReason?: string | null;
  slot: { startTime: string; endTime: string };
  doctor: {
    id: string;
    specialty: { name: string };
    user: { firstName: string; lastName: string; email: string };
  };
};

export type DoctorAppointment = {
  id: string;
  status: AppointmentStatus;
  appointmentDate: string;
  notes?: string | null;
  patient: { id: string; firstName: string; lastName: string; email: string };
  slot: { startTime: string; endTime: string };
};

export type AdminUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
};

export type Analytics = {
  users: number;
  doctors: number;
  apptsByStatus: Array<{ status: AppointmentStatus; _count: { status: number } }>;
};
