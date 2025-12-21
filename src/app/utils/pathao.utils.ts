/* eslint-disable @typescript-eslint/no-explicit-any */
import { IOrder } from "../modules/order/order.interface";
import { envVars } from "../config/env";

/**
 * Parse scope from string or array format
 */
export const parseScope = (scope?: string | string[]): string[] | undefined => {
  if (Array.isArray(scope)) return scope;
  if (typeof scope === "string") return scope.split(" ").filter(Boolean);
  return undefined;
};

/**
 * Compute token expiry date with buffer
 */
export const computeExpiry = (expiresIn?: number, bufferSeconds: number = 60): Date => {
  const seconds = typeof expiresIn === "number" && Number.isFinite(expiresIn) ? expiresIn : 3600;
  const ms = Math.max((seconds - bufferSeconds) * 1000, 30_000);
  return new Date(Date.now() + ms);
};

/**
 * Build recipient address from order customer data
 */
export const buildRecipientAddress = (order: IOrder): string => {
  const parts = [
    order.customer?.address,
    order.customer?.thana,
    order.customer?.district,
    order.customer?.division,
    order.customer?.postalCode,
  ]
    .map((p) => (p || "").trim())
    .filter(Boolean);
  return parts.join(", ");
};

/**
 * Calculate total item quantity from order items
 */
export const sumItemQuantity = (order: IOrder): number => {
  if (!Array.isArray(order.items)) return 1;
  const total = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return total > 0 ? total : 1;
};

/**
 * Build Pathao order payload from order data
 */
export const buildPathaoOrderPayload = (order: IOrder) => {
  const storeId = Number(envVars.PATHAO_STORE_ID);
  if (!Number.isFinite(storeId)) {
    throw new Error("PATHAO_STORE_ID is invalid");
  }

  const amountToCollect =
    order.payment?.method === "COD" ? Math.round(Number(order.totals?.grandTotal || 0)) : 0;

  return {
    store_id: storeId,
    merchant_order_id: String(order.order_slug),
    recipient_name: order.customer?.fullName || "Customer",
    recipient_phone: order.customer?.phone || "",
    recipient_address: buildRecipientAddress(order) || order.customer?.address || "N/A",
    delivery_type: 48, // normal delivery
    item_type: 2, // parcel
    item_quantity: sumItemQuantity(order),
    item_weight: 0.5, // minimum as per doc
    amount_to_collect: amountToCollect,
    special_instruction: order.notes || "",
    item_description: `Order ${order.order_slug}`,
  };
};

/**
 * Make a POST request to Pathao API endpoint
 */
export const makePathaoRequest = async (
  url: string,
  body: Record<string, any>,
  headers: Record<string, string> = {}
): Promise<{ res: Response; json: any }> => {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { res, json };
};

/**
 * Validate and extract error message from Pathao API response
 */
export const extractPathaoError = (json: any, defaultMessage: string = "Pathao API request failed"): string => {
  return json?.message || json?.error_description || json?.error || defaultMessage;
};