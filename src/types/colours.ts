type UUID = string;

export interface ColourRequest {
  name: string;
}

export interface ColourResponse {
  success: boolean;
  message: string;
  statusCode: number;
  id: UUID;
  name: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
