export interface DeliverySettingRequest {
  settingKey: string;
  settingValue: number;
}

export interface DeliverySettingResponse {
  id: string;
  settingKey: string;
  settingValue: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
