/* eslint-disable @typescript-eslint/no-explicit-any */
import { envVars } from "../../config/env";
import { PathaoToken } from "../pathaoToken/pathaoToken.model";
import { IOrder } from "../order/order.interface";
import {
  parseScope,
  computeExpiry,
  buildPathaoOrderPayload,
  makePathaoRequest,
  extractPathaoError,
} from "../../utils/pathao.utils";

type PathaoTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  token_type?: string;
  scope?: string | string[];
};

type PathaoOrderResponse = {
  data?: {
    order_id?: string;
    consignment_id?: string;
    tracking_code?: string;
    [key: string]: any;
  };
  [key: string]: any;
};

// Docs-specified endpoints
const TOKEN_ENDPOINT = `${envVars.PATHAO_BASE_URL}/aladdin/api/v1/issue-token`;
const ORDER_ENDPOINT = `${envVars.PATHAO_BASE_URL}/aladdin/api/v1/orders`;
const ORDER_BULK_ENDPOINT = `${envVars.PATHAO_BASE_URL}/aladdin/api/v1/orders/bulk`;

const TOKEN_BUFFER_SECONDS = 60;
let refreshPromise: Promise<string> | null = null;

const storeToken = async (payload: PathaoTokenResponse) => {
  const expiresAt = computeExpiry(payload.expires_in, TOKEN_BUFFER_SECONDS);
  const scope = parseScope(payload.scope);

  await PathaoToken.findOneAndUpdate(
    { provider: "pathao" },
    {
      provider: "pathao",
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
      tokenType: payload.token_type,
      scope,
      expiresAt,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return payload.access_token;
};

const postJson = async (body: Record<string, string>): Promise<PathaoTokenResponse> => {
  const { res, json } = await makePathaoRequest(TOKEN_ENDPOINT, body);

  if (!res.ok || !json?.access_token) {
    const message = extractPathaoError(json, "Pathao token request failed");
    throw new Error(message);
  }
  return json as PathaoTokenResponse;
};

const refreshAccessToken = async (refreshToken?: string | null) => {
  if (refreshToken) {
    try {
      const refreshed = await postJson({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: envVars.PATHAO_CLIENT_ID,
        client_secret: envVars.PATHAO_CLIENT_SECRET,
      });
      return storeToken(refreshed);
    } catch (err) {
      // fall through to password grant
      // eslint-disable-next-line no-console
      console.warn("Pathao refresh failed, attempting password grant", err);
    }
  }

  const passwordGrant = await postJson({
    grant_type: "password",
    client_id: envVars.PATHAO_CLIENT_ID,
    client_secret: envVars.PATHAO_CLIENT_SECRET,
    username: envVars.PATHAO_USERNAME,
    password: envVars.PATHAO_PASSWORD,
  });
  return storeToken(passwordGrant);
};

const ensureAccessToken = async (): Promise<string> => {
  const existing = await PathaoToken.findOne({ provider: "pathao" }).lean();
  const now = Date.now();
  if (existing?.accessToken && existing.expiresAt) {
    const msRemaining = new Date(existing.expiresAt).getTime() - now;
    if (msRemaining > TOKEN_BUFFER_SECONDS * 1000) {
      return existing.accessToken;
    }
  }

  refreshPromise = refreshPromise || refreshAccessToken(existing?.refreshToken);
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
};


const postOrder = async (payload: Record<string, any>, token: string) => {
  return makePathaoRequest(ORDER_ENDPOINT, payload, {
    Authorization: `Bearer ${token}`,
  });
};

export const pathaoService = {
  ensureAccessToken,
  async createOrder(order: IOrder) {
    const payload = buildPathaoOrderPayload(order);
    let token = await ensureAccessToken();

    let { res, json } = await postOrder(payload, token);

    // Retry once on unauthorized to refresh token
    if (res.status === 401 || res.status === 403) {
      token = await refreshAccessToken();
      ({ res, json } = await postOrder(payload, token));
    }

    if (!res.ok) {
      const message = extractPathaoError(json, `Pathao order failed with status ${res.status}`);
      // eslint-disable-next-line no-console
      console.error("[Pathao] order create failed", {
        status: res.status,
        message,
        response: json,
        payload,
      });
      const err: any = new Error(message);
      err.status = res.status;
      err.response = json;
      err.payload = payload;
      throw err;
    }

    const data = json?.data || {};
    const consignmentId = (data as any).consignment_id;
    const merchantOrderId = (data as any).merchant_order_id;
    const orderStatus = (data as any).order_status;
    const deliveryFee = typeof (data as any).delivery_fee === "number" ? (data as any).delivery_fee : undefined;

    console.log("[Pathao] order created", {
      payload,
      response: json,
      consignmentId,
      merchantOrderId,
      orderStatus,
      deliveryFee,
    });

    return {
      payload,
      response: json,
      consignmentId,
      merchantOrderId,
      orderStatus,
      deliveryFee,
    };
  },

  async createBulkOrders(orders: IOrder[]) {
    const payload = {
      orders: orders.map((o) => buildPathaoOrderPayload(o)),
    };
    let token = await ensureAccessToken();

    let { res, json } = await makePathaoRequest(ORDER_BULK_ENDPOINT, payload, {
      Authorization: `Bearer ${token}`,
    });

    // Retry once on unauthorized to refresh token
    if (res.status === 401 || res.status === 403) {
      token = await refreshAccessToken();
      ({ res, json } = await makePathaoRequest(ORDER_BULK_ENDPOINT, payload, {
        Authorization: `Bearer ${token}`,
      }));
    }

    if (!res.ok) {
      const message = extractPathaoError(json, `Pathao bulk order failed with status ${res.status}`);
      const err: any = new Error(message);
      err.status = res.status;
      err.response = json;
      err.payload = payload;
      throw err;
    }

    return {
      message: json?.message,
      success: json?.type === "success" || res.status === 202,
      response: json,
    };
  },
};
