"use client"

import { useSession } from "@/context/ctx"
import { Endpoints } from "@/constants/Endpoints"
import { Ionicons } from "@expo/vector-icons"
import axios from "axios"
import { router, useLocalSearchParams } from "expo-router"
import { useState, useRef } from "react"
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
} from "react-native"
import LottieView from "lottie-react-native"
import { useCart } from "@/context/CartContext"
import { useBrands } from "@/hooks/useBrands"
import React from "react"

interface AddressItem {
  CURRENT_ADDRESS_NAME: string
  CURRENT_ADDRESS_MOBILE: string
  CURRENT_ADDRESS_PINCODE: string
  CURRENT_ADDRESS_LINE: string
  CURRENT_ADDRESS_LOCALITY: string
  CURRENT_ADDRESS_CITY: string
  CURRENT_ADDRESS_STATE: string
  CURRENT_ADDRESS_SELECTED: boolean
}

interface ProductRowMini {
  id: string;
  label: string;
  price: {
    default: number
    discounted?: number
  }
  images: string[]
  meta: any
  vendor_id: string
}

const n = (value: any) => Number(value)

export default function PaymentScreen() {
  const { userId, is_cached, cache_str } = useLocalSearchParams()
  const cache = JSON.parse(cache_str as string)
  console.log('Payments Screen Cache for debug:', cache);
  const { session } = useSession()
  const CURRENT_TOKEN = session as string
  const [isProcessing, setIsProcessing] = useState(false)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("cod")
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const lottieRef = useRef<LottieView>(null)
  const { cart, removeFromCart, selectedSizes } = useCart();
  const { brands } = useBrands();

  const currentCart = cache.CURRENT_CART as Array<ProductRowMini>;
  const { cart: cartContext } = useCart();
  const CURRENT_ADDRESS = cache.CURRENT_ADDRESS as AddressItem;
  const afterDiscount = cache.CURRENT_ORDER_FINAL;

  // Extract price details from cache
  const COMPLETED_CART_TOTAL = cache.COMPLETED_CART_TOTAL || 0;
  const COMPLETED_DISCOUNT = cache.COMPLETED_DISCOUNT || 0;
  const COMPLETED_PLATFORM_FEE = cache.COMPLETED_PLATFORM_FEE || 0;
  const COMPLETED_SHIPPING_FEE = cache.COMPLETED_SHIPPING_FEE || 0;
  const CURRENT_ORDER_FINAL = cache.CURRENT_ORDER_FINAL || 0;

  const [scrollEnabled, setScrollEnabled] = React.useState(false);
  const screenHeight = Dimensions.get("window").height;

  const onContentSizeChange = (contentWidth: number, contentHeight: number) => {
    setScrollEnabled(contentHeight + 120 > screenHeight);
  };

  // Store the productId → orderId mapping for use in handleContinueToSummary
  const placedOrderMapRef = useRef<{ [productId: string]: string }>({});

  const handlePlaceOrder = async () => {
    if (!CURRENT_ADDRESS) {
      Alert.alert("Error", "Please select a delivery address");
      return;
    }

    setIsProcessing(true);

    try {
      for (const item of currentCart) {
        // Use all per-product info from PER_PRODUCT_BREAKDOWN
        const breakdown = cache.PER_PRODUCT_BREAKDOWN?.[item.id];
        if (!breakdown) {
          console.warn(`No breakdown found for product ${item.id}`);
          continue;
        }
        const itemQuantity = breakdown.quantity;
        const itemSelectedSize = breakdown.selectedSize;
        const mrp = breakdown.mrp;
        const discount = breakdown.discount;
        const final = breakdown.final;
        const original = breakdown.original;
        const discounted = breakdown.discounted;
        // Log for verification
        console.log(`Order for product ${item.id}:`, breakdown);

        // Find brand name from brands list
        const brandObj = brands?.find(b => b.id === item.vendor_id);
        const brandName = brandObj?.name || "N/A";

        const orderData = {
          user_id: userId,
          data: {
            // Per-product breakdown
            CURRENT_ORDER_FINAL: final,
            COMPLETED_CART_TOTAL: mrp,
            COMPLETED_DISCOUNT: discount,
            PRODUCT_FINAL_COST: final, // Explicit per-product cost

            // Cart-wide total  s
            CART_TOTAL_FINAL: cache.CURRENT_ORDER_FINAL,
            CART_TOTAL_MRP: cache.COMPLETED_CART_TOTAL,
            CART_TOTAL_DISCOUNT: cache.COMPLETED_DISCOUNT,
            CART_TOTAL_PLATFORM_FEE: cache.COMPLETED_PLATFORM_FEE,
            CART_TOTAL_SHIPPING_FEE: cache.COMPLETED_SHIPPING_FEE,

            COMPLETED_PLATFORM_FEE: COMPLETED_PLATFORM_FEE, // per-product (if you want to split, adjust here)
            COMPLETED_SHIPPING_FEE: COMPLETED_SHIPPING_FEE, // per-product (if you want to split, adjust here)
            CURRENT_SHIPPING_ADDRESS: {
              name: CURRENT_ADDRESS.CURRENT_ADDRESS_NAME,
              phone: CURRENT_ADDRESS.CURRENT_ADDRESS_MOBILE,
              line1: CURRENT_ADDRESS.CURRENT_ADDRESS_LINE,
              line2: CURRENT_ADDRESS.CURRENT_ADDRESS_LOCALITY,
              city: CURRENT_ADDRESS.CURRENT_ADDRESS_CITY,
              state: CURRENT_ADDRESS.CURRENT_ADDRESS_STATE,
              postal_code: CURRENT_ADDRESS.CURRENT_ADDRESS_PINCODE,
            },
            CURRENT_PAYMENT_METHOD: selectedPaymentMethod,
            CURRENT_CART: [{
              id: item.id,
              label: item.label,
              price: item.price,
              images: item.images,
              meta: item.meta,
              quantity: itemQuantity,
              selectedSize: itemSelectedSize,
            }]
          },
          meta: {
            CURRENT_ORDER_DATE: new Date().toISOString(),
            CURRENT_IMAGE_URL: item.images[0] || "N/A",
            CURRENT_PRODUCT_NAME: item.label || "N/A",
            CURRENT_BRAND_NAME: brandName,
            CURRENT_SIZE_CODE: itemSelectedSize || "N/A",
            CURRENT_EXCHANGE_INFO: 7,
            // CURRENT_ORDER_STATUS: "PENDING"
          }
        };

        const response = await axios.post(
          Endpoints.ORDERS_CREATE_ORDER,
          orderData,
          {
            headers: {
              "x-access-token": CURRENT_TOKEN,
              Authentication: `Basic ${CURRENT_TOKEN}`,
            },
          }
        );

        if (response.data && response.data.response && response.data.response.id) {
          placedOrderMapRef.current[item.id] = response.data.response.id;
        }
      }

      // Clear the cart after successful order placement
      currentCart.forEach(item => removeFromCart(item.id));
      
      setShowSuccessModal(true);
      if (lottieRef.current) {
        lottieRef.current.play();
      }
    } catch (error) {
      console.error("Error placing order:", error);
      Alert.alert("Error", "Failed to place order. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleContinueToSummary = () => {
    setShowSuccessModal(false);
    router.navigate({
      pathname: "/orders/orderSummary",
      params: {
        userId,
        cache_str: JSON.stringify({
          ...cache,
          CURRENT_ADDRESS,
          ORDERED_PRODUCTS: currentCart,
          ORDER_ID_MAP: placedOrderMapRef.current,
          CURRENT_CART: [],
        }),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            router.navigate({
              pathname: "/utils/allAddress",
              params: {
                userId,
                is_cached,
                cache_str: JSON.stringify(cache),
              },
            })
          }}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={scrollEnabled}
        onContentSizeChange={onContentSizeChange}
      >
        {/* Delivery Address Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DELIVERY ADDRESS</Text>
          <View style={styles.addressCard}>
            <Text style={styles.addressName}>{CURRENT_ADDRESS?.CURRENT_ADDRESS_NAME}</Text>
            <Text style={styles.addressDetails}>
              {CURRENT_ADDRESS?.CURRENT_ADDRESS_LINE}, {CURRENT_ADDRESS?.CURRENT_ADDRESS_LOCALITY}
            </Text>
            <Text style={styles.addressDetails}>
              {CURRENT_ADDRESS?.CURRENT_ADDRESS_CITY}, {CURRENT_ADDRESS?.CURRENT_ADDRESS_STATE} -{" "}
              {CURRENT_ADDRESS?.CURRENT_ADDRESS_PINCODE}
            </Text>
            <Text style={styles.addressPhone}>Phone: {CURRENT_ADDRESS?.CURRENT_ADDRESS_MOBILE}</Text>
          </View>
        </View>

        {/* Payment Methods Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PAYMENT METHODS</Text>

          {/* COD Option */}
          <TouchableOpacity style={styles.paymentOption} onPress={() => setSelectedPaymentMethod("cod")}>
            <View style={styles.radio}>
              <View style={styles.radioOuter}>
                <View
                  style={[
                    styles.radioInner,
                    {
                      backgroundColor: selectedPaymentMethod === "cod" ? "#000" : "transparent",
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.paymentOptionContent}>
              <Text style={styles.paymentOptionTitle}>Cash on Delivery</Text>
              <Text style={styles.paymentOptionDescription}>Pay when your order is delivered</Text>
            </View>
          </TouchableOpacity>

          {/* Online Payment Option */}
          {/* <TouchableOpacity
            style={styles.paymentOption}
            onPress={() => setSelectedPaymentMethod("online")}
          >
            <View style={styles.radio}>
              <View style={styles.radioOuter}>
                <View
                  style={[
                    styles.radioInner,
                    {
                      backgroundColor:
                        selectedPaymentMethod === "online"
                          ? "#000"
                          : "transparent",
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.paymentOptionContent}>
              <Text style={styles.paymentOptionTitle}>Online Payment</Text>
              <Text style={styles.paymentOptionDescription}>
                Pay now using UPI, Credit/Debit Card, etc.
              </Text>
            </View>
          </TouchableOpacity> */}
        </View>

        {/* Price Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PRICE DETAILS</Text>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Total MRP</Text>
            <Text style={styles.priceValue}>₹{COMPLETED_CART_TOTAL}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Discount on MRP</Text>
            <Text style={[styles.priceValue, styles.discountText]}>-₹{COMPLETED_DISCOUNT}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Platform Fee</Text>
            <Text style={styles.priceValue}>₹{COMPLETED_PLATFORM_FEE}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Shipping Fee</Text>
            <Text style={styles.priceValue}>
              {COMPLETED_SHIPPING_FEE === 0 ? "FREE" : `₹${COMPLETED_SHIPPING_FEE}`}
            </Text>
          </View>

          <View style={[styles.priceRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₹{CURRENT_ORDER_FINAL}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Place Order Button */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.payButton} onPress={handlePlaceOrder} disabled={isProcessing}>
          {isProcessing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.payButtonText}>Place Order • ₹{afterDiscount}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Bottom Tab Navigation */}
      <View style={styles.bottomTabContainer}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/swipe",
              params: {
                userId,
                is_cached,
                cache_str,
              },
            })
          }}
        >
          <Ionicons name="home-outline" size={24} color="#666" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/closet",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN,
                }),
              },
            })
          }}
        >
          <Ionicons name={"bookmark-outline"} size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/products/search",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN,
                }),
              },
            })
          }}
        >
          <Ionicons name="compass-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/products/cart",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN,
                }),
              },
            })
          }}
        >
          <Ionicons name="cart-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/profile",
              params: {
                userId,
                is_cached: JSON.stringify(false),
                cache_str: JSON.stringify(cache),
              },
            })
          }}
        >
          <Ionicons name="person-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Success Modal with Lottie Animation */}
      <Modal visible={showSuccessModal} transparent={true} animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.lottieContainer}>
              <LottieView
                ref={lottieRef}
                source={require("@/assets/images/Animation - 1746219325069.json")}
                autoPlay
                loop={false}
                style={styles.lottieAnimation}
                onLayout={() => {
                  if (lottieRef.current) {
                    lottieRef.current.play()
                  }
                }}
              />
            </View>
            <Text style={styles.successTitle}>Order Placed Successfully!</Text>
            <Text style={styles.successMessage}>
              Your order has been placed successfully and will be delivered soon.
            </Text>
            <TouchableOpacity style={styles.continueButton} onPress={handleContinueToSummary}>
              <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const { width } = Dimensions.get("window")

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 12,
  },
  addressCard: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#eee",
  },
  addressName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  addressDetails: {
    fontSize: 14,
    color: "#444",
    lineHeight: 20,
  },
  addressPhone: {
    fontSize: 14,
    color: "#444",
    marginTop: 8,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 8,
    marginBottom: 12,
  },
  radio: {
    marginRight: 12,
  },
  radioOuter: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    height: 12,
    width: 12,
    borderRadius: 6,
    backgroundColor: "#000",
  },
  paymentOptionContent: {
    flex: 1,
  },
  paymentOptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  paymentOptionDescription: {
    fontSize: 14,
    color: "#666",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  priceLabel: {
    fontSize: 14,
    color: "#444",
  },
  priceValue: {
    fontSize: 14,
    color: "#444",
  },
  discountText: {
    color: "#4CAF50",
  },
  totalRow: {
    marginTop: 8,
    borderBottomWidth: 0,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  payButton: {
    backgroundColor: "#000",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  payButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  bottomTabContainer: {
    flexDirection: "row",
    height: 60,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
    paddingBottom: 20,
    paddingTop: 8,
    paddingHorizontal: 5,
  },
  tabButton: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: width * 0.85,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  lottieContainer: {
    width: 150,
    height: 150,
    marginBottom: 16,
  },
  lottieAnimation: {
    width: "100%",
    height: "100%",
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
    textAlign: "center",
  },
  successMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  continueButton: {
    backgroundColor: "#000",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: "100%",
    alignItems: "center",
  },
  continueButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  scrollContent: {
    paddingBottom: 32,
  },
})
