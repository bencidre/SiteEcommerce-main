export const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:3000";

export const AUTH_ME_PATH =
  process.env.AUTH_ME_PATH || "/superadmin/me";

export const PRODUCTS_PATH =
  process.env.PRODUCTS_PATH || "/superadmin/api/produtos";

export const PRODUCT_BY_ID = (id: string | number) =>
  `${PRODUCTS_PATH}/${id}`;
