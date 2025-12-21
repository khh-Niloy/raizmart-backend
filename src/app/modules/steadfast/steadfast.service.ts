/* eslint-disable @typescript-eslint/no-explicit-any */
import { envVars } from "../../config/env";
import { IOrder } from "../order/order.interface";
import { buildRecipientAddress } from "../../utils/pathao.utils";

type SteadfastOrderResponse = {
  status?: string;
  message?: string;
  consignment_id?: string;
  tracking_code?: string;
  invoice?: string;
  cod_amount?: number;
  [key: string]: any;
};

const STEADFAST_BASE_URL = envVars.STEADFAST_BASE_URL;

const buildSteadfastOrderPayload = (order: IOrder) => {
  const codAmount =
    order.payment?.method === "COD"
      ? Math.round(Number(order.totals?.grandTotal || 0))
      : 0;

  // Steadfast requires exactly 11 digits for phone numbers
  const rawPhone = (order.customer?.phone || "").replace(/[^0-9]/g, "");
  const normalizedPhone = rawPhone.length > 11 ? rawPhone.slice(-11) : rawPhone;

  return {
    invoice: order.order_slug,
    recipient_name: order.customer?.fullName || "Customer",
    recipient_phone: normalizedPhone,
    recipient_address:
      buildRecipientAddress(order) || order.customer?.address || "N/A",
    cod_amount: codAmount,
    note: order.notes || "",
    recipient_email: order.customer?.email || "",
    item_description: `Order ${order.order_slug}`, // Added from latest doc
  };
};

const extractSteadfastError = (
  json: any,
  defaultMessage: string = "Steadfast API request failed"
): string => {
  if (!json || typeof json !== "object") return defaultMessage;
  return (
    json.message ||
    json.error ||
    json.status_text ||
    json.status ||
    defaultMessage
  );
};

export const steadfastService = {
  async createOrder(order: IOrder) {
    if (!STEADFAST_BASE_URL) {
      throw new Error("STEADFAST_BASE_URL is not configured");
    }

    const url = `${STEADFAST_BASE_URL.replace(/\/+$/, "")}/create_order`;

    const payload = buildSteadfastOrderPayload(order);

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Key": envVars.STEADFAST_API_KEY,
        "Secret-Key": envVars.STEADFAST_SECRET_KEY,
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json().catch(() => ({}))) as SteadfastOrderResponse;

    if (!res.ok || (json.status && Number(json.status) !== 200)) {
      const message = extractSteadfastError(
        json,
        `Steadfast order failed with status ${json.status || res.status}`
      );
      // eslint-disable-next-line no-console
      console.error("[Steadfast] order create failed", {
        status: json.status || res.status,
        message,
        response: json,
        payload,
      });
      const err: any = new Error(message);
      err.status = json.status || res.status;
      err.response = json;
      err.payload = payload;
      throw err;
    }

    const consignmentId =
      (json as any).consignment?.consignment_id ||
      (json as any).consignment_id ||
      (json as any).consignmentId ||
      (json as any).data?.consignment_id;
    const trackingCode =
      (json as any).consignment?.tracking_code ||
      (json as any).tracking_code ||
      (json as any).trackingCode ||
      (json as any).data?.tracking_code;

    // eslint-disable-next-line no-console
    console.log("[Steadfast] order created", {
      payload,
      response: json,
      consignmentId,
      trackingCode,
    });

    return {
      payload,
      response: json,
      consignmentId,
      trackingCode,
    };
  },

  async createBulkOrders(orders: IOrder[]) {
    if (!STEADFAST_BASE_URL) {
      throw new Error("STEADFAST_BASE_URL is not configured");
    }

    const url = `${STEADFAST_BASE_URL.replace(/\/+$/, "")}/create_order/bulk-order`;

    const items = orders.map((o) => buildSteadfastOrderPayload(o));

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Key": envVars.STEADFAST_API_KEY,
        "Secret-Key": envVars.STEADFAST_SECRET_KEY,
      },
      // Steadfast expects the 'data' field to be a JSON string of the array
      body: JSON.stringify({ data: JSON.stringify(items) }),
    });

    const json = await res.json().catch(() => ([]));
    // The API might return the array directly or wrapped in a 'data' property
    const results = Array.isArray(json) ? json : (json as any).data || [];

    return {
      payload: items,
      response: json,
      results,
    };
  },
};



