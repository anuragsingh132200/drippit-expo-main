import React from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router"; // Assuming you have react-native-feather installed
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import { useSession } from "@/context/ctx";

interface AddressItem {
  CURRENT_ADDRESS_NAME: string;
  CURRENT_ADDRESS_MOBILE: string;
  CURRENT_ADDRESS_PINCODE: string;
  CURRENT_ADDRESS_LINE: string;
  CURRENT_ADDRESS_LOCALITY: string;
  CURRENT_ADDRESS_CITY: string;
  CURRENT_ADDRESS_STATE: string;
  CURRENT_ADDRESS_SELECTED: boolean;
}

const getExpectedDeliveryDate = (dateString: string, status: string) => {
  let baseDate: Date;
  try {
    baseDate = new Date(dateString);

    if (isNaN(baseDate.getTime())) {
      const parts = dateString.split("/");
      if (parts.length === 3) {
        const month = parseInt(parts[0], 10);
        const day = parseInt(parts[1], 10);
        const year = parseInt(parts[2], 10);

        if (!isNaN(month) && !isNaN(day) && !isNaN(year)) {
          baseDate = new Date(year, month - 1, day);
          if (isNaN(baseDate.getTime())) {
            baseDate = new Date(year, day - 1, month);
          }
        }
      }
    }

    if (isNaN(baseDate.getTime())) {
      console.warn(
        `Could not parse date string: ${dateString}. Using current date as fallback.`
      );
      baseDate = new Date();
    }
  } catch (e) {
    console.error(`Error parsing date string ${dateString}:`, e);
    baseDate = new Date();
  }

  const futureDate = new Date(baseDate.setDate(baseDate.getDate() + 10));
  return `Expected Delivery: ${futureDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}`;
};

export default function OrderSummaryScreen() {
  const { userId, cache_str } = useLocalSearchParams();
  const cache = JSON.parse(cache_str as string);
  const currentAddress = cache.CURRENT_ADDRESS as AddressItem;
  const orderedProducts = cache.ORDERED_PRODUCTS || [];
  const orderIdMap = cache.ORDER_ID_MAP || {};

  const { session } = useSession();
  const CURRENT_TOKEN = session as string;
  const [orders, setOrders] = React.useState<any[]>([]);
  const [loadingOrder, setLoadingOrder] = React.useState(true);
  const [scrollEnabled, setScrollEnabled] = React.useState(false);
  const screenHeight = Dimensions.get("window").height;

  const onContentSizeChange = (contentWidth: number, contentHeight: number) => {
    // 120 is an approximate value for header/footer, adjust as needed
    setScrollEnabled(contentHeight + 120 > screenHeight);
  };

  React.useEffect(() => {
    axios
      .get(Endpoints.ORDERS_RETRIEVE_ORDERS, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
        },
      })
      .then((response) => {
        setOrders(Array.isArray(response.data) ? response.data : []);
        setLoadingOrder(false);
      })
      .catch((error) => {
        setLoadingOrder(false);
      });
  }, [CURRENT_TOKEN, userId]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {/* <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.navigate("/swipe")}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity> */}
        <Text style={styles.headerTitle}>Order Summary</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={scrollEnabled}
        onContentSizeChange={onContentSizeChange}
      >
        {/* Product Details Card */}
        {orderedProducts.length > 0 && (
          <View style={styles.productCardSection}>
            <Text style={styles.sectionTitle}>PRODUCT DETAILS</Text>
            {orderedProducts.map((product: any) => (
              <View style={styles.productRow} key={product.id}>
                <Image
                  source={{ uri: product.images[0] }}
                  style={styles.productCardImage}
                  resizeMode="cover"
                />
                <View style={styles.productInfoContainer}>
                  <Text style={styles.productLabel}>{product.label}</Text>
                  <Text style={styles.productDetailText}>
                    Quantity:{" "}
                    {cache.PER_PRODUCT_BREAKDOWN?.[product.id]?.quantity}
                  </Text>
                  <Text style={styles.productDetailText}>
                    Size:{" "}
                    {cache.PER_PRODUCT_BREAKDOWN?.[product.id]?.selectedSize}
                  </Text>
                  <Text style={styles.orderIdText}>
                    Order ID: {orderIdMap[product.id] || "N/A"}
                  </Text>
                  <Text style={styles.deliveryDateText}>
                    {getExpectedDeliveryDate(
                      new Date().toISOString(),
                      "ORDERED"
                    )}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Price Details Card */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>PRICE DETAILS</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Total MRP</Text>
            <Text style={styles.priceValue}>₹{cache.COMPLETED_CART_TOTAL}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Discount on MRP</Text>
            <Text style={[styles.priceValue, styles.discountText]}>
              -₹{cache.COMPLETED_DISCOUNT}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Platform Fee</Text>
            <Text style={styles.priceValue}>
              ₹{cache.COMPLETED_PLATFORM_FEE}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Shipping Fee</Text>
            <Text style={styles.priceValue}>
              {cache.COMPLETED_SHIPPING_FEE === 0
                ? "FREE"
                : `₹${cache.COMPLETED_SHIPPING_FEE}`}
            </Text>
          </View>
          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₹{cache.CURRENT_ORDER_FINAL}</Text>
          </View>
        </View>

        {/* Delivery Address Card */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>DELIVERY ADDRESS</Text>
          <View style={styles.addressContainer}>
            <View style={styles.addressInfo}>
              <Text style={styles.customerName}>
                {currentAddress.CURRENT_ADDRESS_NAME}
              </Text>
              <Text style={styles.customerPhone}>
                {currentAddress.CURRENT_ADDRESS_MOBILE}
              </Text>
              <Text style={styles.address}>
                {currentAddress.CURRENT_ADDRESS_LINE},{" "}
                {currentAddress.CURRENT_ADDRESS_CITY}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.submitButton}
            onPress={() => {
              console.log("Order confirmed");
              router.navigate({
                pathname: "/swipe",
                params: {
                  userId,
                  cache_str,
                },
              });
            }}
          >
            <Text style={styles.submitButtonText}>Continue Shopping</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f7",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  backButton: {
    padding: 4,
  },
  placeholder: {
    width: 24,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  imageContainer: {
    alignItems: "center",
    marginTop: 28,
    marginBottom: 18,
  },
  productImage: {
    width: 140,
    height: 140,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#eee",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardSection: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  section: {
    // deprecated, replaced by cardSection
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#222",
    marginBottom: 22,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  priceLabel: {
    fontSize: 14,
    color: "#333333",
  },
  priceValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333333",
  },
  discountText: {
    color: "#4CAF50",
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    paddingTop: 14,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "700",
    color: "#000",
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "700",
    color: "#000",
  },
  addressContainer: {
    marginBottom: 8,
  },
  addressInfo: {
    marginBottom: 16,
  },
  customerName: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 14,
    color: "#666666",
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: "#666666",
    lineHeight: 20,
  },
  orderIdRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 8,
  },
  paymentMethod: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  paymentBadge: {
    backgroundColor: "#4CAF50",
    borderRadius: 50,
    width: 14,
    height: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  paymentText: {
    fontSize: 13,
    color: "#333333",
  },
  orderIdText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 0,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    backgroundColor: "#fff",
  },
  submitButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 50,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DDDDDD",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  submitButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  productCardSection: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  productCardImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 18,
    backgroundColor: "#f5f5f7",
    borderWidth: 1,
    borderColor: "#eee",
  },
  productInfoContainer: {
    flex: 1,
    justifyContent: "center",
  },
  productLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
  },
  productDetailText: {
    fontSize: 14,
    color: "#444",
    marginTop: 4,
  },
  deliveryDateText: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
});
