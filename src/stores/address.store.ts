import { defineStore } from "pinia";
import type {
  CreateAddressRequest,
  UpdateAddressRequest,
  AddressResponse,
} from "../types/address";
import * as addressService from "../services/addressService";

export const useAddressStore = defineStore("address", {
  state: () => ({
    currentAddress: "" as string,
    activeAddressRecord: null as AddressResponse | null,
    addressList: [] as AddressResponse[],
    isLoading: false as boolean,
    isSaving: false as boolean,
    error: null as string | null,
  }),

  getters: {
    hasAddress: (state) =>
      Boolean(state.currentAddress && state.currentAddress.trim().length > 0),
    latestAddressId: (state) => state.activeAddressRecord?.id || "",
    isLocationReady: (state) => Boolean(state.activeAddressRecord?.id),
    phoneNumber: (state) => state.activeAddressRecord?.phoneNumber || "",
  },

  actions: {
    setAddress(newAddress: string) {
      this.currentAddress = newAddress || "";
      if (typeof localStorage !== "undefined" && newAddress) {
        localStorage.setItem("user_last_shipping_address", newAddress.trim());
      }
    },

    async fetchAddressByUserId(userId: string) {
      if (!userId) return null;
      this.isLoading = true;
      this.error = null;

      try {
        const response = await addressService.getAddressByUserId(userId);
        const data = response?.data;
        if (data) {
          const list = Array.isArray(data) ? data : [data];
          this.addressList = list;
          const latest = list[list.length - 1];
          if (latest && latest.address) {
            this.activeAddressRecord = latest;
            if (!this.currentAddress) {
              this.currentAddress = latest.address;
            }
            return latest;
          }
        }
      } catch (err: any) {
        // Fallback to GET /address
        try {
          const fallbackRes = await addressService.getCurrentUserAddress();
          const fbData = fallbackRes?.data;
          if (fbData) {
            const list = Array.isArray(fbData) ? fbData : [fbData];
            this.addressList = list;
            const latest = list[list.length - 1];
            if (latest && latest.address) {
              this.activeAddressRecord = latest;
              if (!this.currentAddress) {
                this.currentAddress = latest.address;
              }
              return latest;
            }
          }
        } catch (_) {}

        // Fallback to localStorage if available
        if (!this.currentAddress && typeof localStorage !== "undefined") {
          const cached = localStorage.getItem("user_last_shipping_address");
          if (cached) {
            this.currentAddress = cached;
          }
        }
        this.error = err?.message || "Failed to fetch address";
      } finally {
        this.isLoading = false;
      }
      return null;
    },

    /**
     * Smart save address:
     * - If user already has location/address id -> UPDATE via PUT /address/{id}
     * - If user does NOT have location yet -> CREATE via POST /address
     */
    async saveAddress(request: CreateAddressRequest) {
      if (!request.address || !request.address.trim()) {
        throw new Error("Address cannot be empty");
      }

      this.isSaving = true;
      this.error = null;

      try {
        let existingId = this.activeAddressRecord?.id || this.latestAddressId;

        // If not loaded yet, verify from server if user already has an address
        if (!existingId && request.userId) {
          try {
            const existing = await this.fetchAddressByUserId(request.userId);
            if (existing?.id) {
              existingId = existing.id;
            }
          } catch (_) {
            // Ignore fetch error and proceed to check
          }
        }

        // 1. User has location ready -> UPDATE ONLY via PUT /address/{id}
        if (existingId) {
          try {
            const updatePayload: UpdateAddressRequest = {
              address: request.address.trim(),
              userId: request.userId,
              phoneNumber: request.phoneNumber?.trim() || undefined,
            };
            const response = await addressService.updateAddress(
              existingId,
              updatePayload,
            );
            const record = response?.data;
            if (record) {
              this.activeAddressRecord = record;
              this.currentAddress = record.address || request.address;
              const idx = this.addressList.findIndex(
                (item) => item.id === existingId,
              );
              if (idx !== -1) {
                this.addressList[idx] = record;
              } else {
                this.addressList.push(record);
              }
            } else {
              this.currentAddress = request.address;
              if (this.activeAddressRecord) {
                this.activeAddressRecord.address = request.address;
                if (request.phoneNumber) {
                  this.activeAddressRecord.phoneNumber = request.phoneNumber;
                }
              }
            }

            if (typeof localStorage !== "undefined") {
              localStorage.setItem(
                "user_last_shipping_address",
                this.currentAddress.trim(),
              );
            }

            return (
              record || {
                id: existingId,
                address: request.address,
                userId: request.userId,
                phoneNumber: request.phoneNumber,
              }
            );
          } catch (updateErr: any) {
            // If address ID not found on server (404), fall through to create a new one
            const isNotFound =
              updateErr?.status === 404 ||
              String(updateErr?.message).includes("404");
            if (!isNotFound) {
              throw updateErr;
            }
            console.warn(
              "Address ID not found on server during PUT, creating new address:",
              updateErr,
            );
          }
        }

        // 2. User does NOT have location -> CREATE via POST /address
        const cleanCreatePayload: CreateAddressRequest = {
          address: request.address.trim(),
          userId: request.userId,
          phoneNumber: request.phoneNumber?.trim() || undefined,
        };
        const response = await addressService.createAddress(cleanCreatePayload);
        const record = response?.data;
        if (record) {
          this.activeAddressRecord = record;
          this.currentAddress = record.address || request.address;
          if (!this.addressList.some((item) => item.id === record.id)) {
            this.addressList.push(record);
          }
        } else {
          this.currentAddress = request.address;
        }

        if (typeof localStorage !== "undefined") {
          localStorage.setItem(
            "user_last_shipping_address",
            this.currentAddress.trim(),
          );
        }

        return (
          record || {
            address: request.address,
            userId: request.userId,
            phoneNumber: request.phoneNumber,
          }
        );
      } catch (err: any) {
        console.warn("Failed to save or update address in backend:", err);
        this.error = err?.message || "Failed to save address";
        this.currentAddress = request.address;
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(
            "user_last_shipping_address",
            request.address.trim(),
          );
        }
        throw err;
      } finally {
        this.isSaving = false;
      }
    },

    clearAddress() {
      this.currentAddress = "";
      this.activeAddressRecord = null;
      this.addressList = [];
      this.error = null;
    },
  },
});
