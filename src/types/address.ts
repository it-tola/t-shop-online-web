export interface CreateAddressRequest {
  address: string;
  userId: string;
  phoneNumber?: string;
}

export interface UpdateAddressRequest {
  address: string;
  userId?: string;
  phoneNumber?: string;
}

export interface AddressResponse {
  id: string;
  address: string;
  recipientName?: string | null;
  phoneNumber?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  createdAt?: string;
  uppdatedAt?: string; // Exact field name from user's backend Java entity
  updatedAt?: string;
  userId: string;
}
