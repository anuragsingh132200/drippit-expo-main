export type ProductRow = {
  id: string;
  description: string;
  label: string;
  images: string[];
  meta: {
    productUrl: string;
    rating: string | number;
    reviewCount: number;
    sizes: string[];
    colors: string[];
    productDetails: {
      fit: string;
    };
    tags: string[];
  };
  price: {
    default: number;
    original?: number;
    meta: {
      CURRENCY_CODE: string;
      CURRENCY_LOGO: string;
    };
  };
  vendor_id: string;
};

export type Vendor = {
  meta: any;
  name: string;
};
