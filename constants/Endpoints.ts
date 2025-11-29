const LOCAL_ROOT_URL =
  "https://drippit-v1-staging-264839359559.asia-south2.run.app";
const LOCAL_SEARCH_URL =
  "https://drippit-ai-search-264839359559.asia-south1.run.app";
// const LOCAL_ROOT_URL_RENDER = "http://10.0.2.2:5000";  // for Android emulator
const LOCAL_ROOT_URL_RENDER = "http://192.168.1.8:5000";

const __get_local_route_from_slug__ = (route: string): string =>
  LOCAL_ROOT_URL + route;

const __get_local_search_route_from_slug__ = (route: string): string =>
  LOCAL_SEARCH_URL + route;

export const Endpoints = {
  USERS_LOGIN_EMAIL: __get_local_route_from_slug__("/users/login/ep"),
  USERS_LOGIN_OTP_INIT: __get_local_route_from_slug__("/users/login/ph/start"),
  USERS_LOGIN_OTP_VALIDATE: __get_local_route_from_slug__(
    "/users/login/ph/validate"
  ),
  USERS_RETRIEVE_USER: __get_local_route_from_slug__("/users"),
  USERS_CREATE_USER: __get_local_route_from_slug__("/users"),
  USERS_UPDATE_USER: __get_local_route_from_slug__("/users/"),

  VENDORS_RETRIEVE_VENDOR: __get_local_route_from_slug__("/vendors"),

  DECISIONS_CREATE_DECISION: __get_local_route_from_slug__("/decisions/user/"),

  CLOSETS_CREATE_CLOSET: __get_local_route_from_slug__("/closets/user"),
  CLOSETS_RETRIEVE_CLOSETS: __get_local_route_from_slug__("/closets/user"),
  CLOSETS_RETRIEVE_CLOSET: __get_local_route_from_slug__("/user/closets/"),
  CLOSETS_UPDATE_CLOSET: __get_local_route_from_slug__("/user/closets/"),
  CLOSETS_DELETE_CLOSET: __get_local_route_from_slug__("/users/closets/"),

  // INTERNAL_PRODUCTS_RETRIEVE_URL: __get_local_route_from_slug__("/products"),
  EXTERNAL_PRODUCTS_RETRIEVE_URL:
    __get_local_route_from_slug__("/products/user"),
  RANDOM_PRODUCTS_RETRIEVE_URL:
    __get_local_route_from_slug__("/products/random"),
  PRODUCT_DETAILS_RETRIEVE_URL: __get_local_route_from_slug__("/products/"),

  ORDERS_RETRIEVE_ORDERS: __get_local_route_from_slug__("/orders"),
  ORDERS_CREATE_ORDER: __get_local_route_from_slug__("/orders"),

  SEARCH_CREATE_SEARCH: __get_local_search_route_from_slug__("/search"),
  RELEVANT_PRODUCTS: __get_local_search_route_from_slug__("/search/nearest"),

  AUTH_REFRESH: __get_local_route_from_slug__("/auth/refresh"),

  //forgot password
  USERS_FORGOT_PASSWORD: __get_local_route_from_slug__(
    "/users/forgot-password"
  ),
};
