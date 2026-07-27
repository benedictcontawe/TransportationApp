export type Role = "ADMIN" | "EMPLOYEE";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type ShipmentStatus =
  | "READY"
  | "IN_TRANSIT"
  | "AT_HUB"
  | "DELAYED"
  | "DELIVERED";
export type ShipmentPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type Shipment = {
  id: string;
  shipmentId: string;
  shipperName: string;
  carrierName: string;
  pickupLocation: string;
  deliveryLocation: string;
  trackingDate: string;
  rate: number;
  cargo: string;
  driver: string;
  status: ShipmentStatus;
  eta: string;
  priority: ShipmentPriority;
  currentLocation: string;
  progress: number;
  description: string;
  flagged: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ShipmentInput = Omit<
  Shipment,
  "id" | "flagged" | "createdAt" | "updatedAt"
>;

export type PageInfo = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};
