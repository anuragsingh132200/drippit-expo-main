import React, { useEffect, useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Image,
  Text,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  TextStyle,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Animated,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import { useSession } from "@/context/ctx";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface OrderItem {
  id: string;
  data: {
    CURRENT_ORDER_FINAL: number;
    CURRENT_SHIPPING_ADDRESS: {
      name: string;
      phone: string;
      line1: string;
      line2: string;
      city: string;
      state: string;
      postal_code: string;
    };
    CURRENT_PAYMENT_METHOD: string;
    CURRENT_SHIPPING_FEE: number;
    CURRENT_CART: Array<{
      id: string;
      label: string;
      price: {
        default: number;
        discounted?: number;
      };
      images: string[];
      meta: any;
      quantity: number;
    }>;
  };
  meta: {
    CURRENT_BRAND_NAME: string;
    CURRENT_EXCHANGE_INFO: number;
    CURRENT_IMAGE_URL: string;
    CURRENT_ORDER_DATE: string;
    // CURRENT_ORDER_STATUS: string;
    CURRENT_PRODUCT_NAME: string;
    CURRENT_SIZE_CODE: string;
  };
  status: string;
  userId: string;
  trackingStatus:
    | "Ordered"
    | "Packed"
    | "Shipped"
    | "Out for delivery"
    | "Delivered"
    | "Cancelled";
  expectedDelivery: string;
}

export default function OrderDetailsScreen() {
  const { orderId } = useLocalSearchParams();
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const CURRENT_TOKEN = session as string;
  const [orderDetails, setOrderDetails] = useState<OrderItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showReturnReasonModal, setShowReturnReasonModal] = useState(false);
  const [showReturnAlreadyModal, setShowReturnAlreadyModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const returnReasons = [
    "Product damaged",
    "Wrong product received",
    "Size/fit issue",
    "Product not as described",
    "Others",
  ];
  const [returnLoading, setReturnLoading] = useState(false);

  // Animation for bottom sheet
  const slideAnim = useRef(new Animated.Value(1)).current; // 1 = hidden, 0 = visible
  useEffect(() => {
    if (showReturnReasonModal) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
        easing: Easing.out(Easing.exp),
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
        easing: Easing.in(Easing.exp),
      }).start();
    }
  }, [showReturnReasonModal]);

  useEffect(() => {
    axios
      .get(`${Endpoints.ORDERS_RETRIEVE_ORDERS}/${orderId}`, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
        },
      })
      .then((response) => {
        const fetchedOrder = response.data;

        const statusMap: Record<string, OrderItem["trackingStatus"]> = {
          ORDERED: "Ordered",
          PENDING: "Ordered",
          PACKED: "Packed",
          SHIPPED: "Shipped",
          OUT_FOR_DELIVERY: "Out for delivery",
          COMPLETED: "Delivered",
          CANCELLED: "Cancelled",
        };

        // console.log("Raw status:", fetchedOrder.status);
        // console.log("Uppercased:", fetchedOrder.status?.toUpperCase());

        const trackingStatusValue: OrderItem["trackingStatus"] =
          statusMap[fetchedOrder.status?.toUpperCase()];
        // console.log(trackingStatusValue)
        // Manually construct trackingStatus and expectedDelivery from fetched data
        const expectedDeliveryValue =
          fetchedOrder.status === "COMPLETED"
            ? `Delivered on: ${fetchedOrder.meta.CURRENT_ORDER_DATE.slice(
                0,
                10
              )}`
            : `Expected Delivery: ${fetchedOrder.meta.CURRENT_ORDER_DATE}`;

        setOrderDetails({
          ...fetchedOrder,
          trackingStatus: trackingStatusValue,
          expectedDelivery: expectedDeliveryValue,
        });
        // console.log("Order details:", response.data);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching order details:", error);
        Alert.alert("Error", "Failed to load order details.");
        setIsLoading(false);
      });
  }, [orderId, CURRENT_TOKEN]);

  const statusIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    Ordered: "cart-outline",
    Packed: "cube-outline",
    Shipped: "airplane-outline",
    "Out for delivery": "car-outline",
    Delivered: "checkmark-done-circle-outline",
  };

  const renderTrackingTimeline = () => {
    const statuses = [
      "Ordered",
      "Packed",
      "Shipped",
      "Out for delivery",
      "Delivered",
    ];
    const currentStatusIndex = statuses.indexOf(
      orderDetails?.trackingStatus || "Ordered"
    );

    return (
      <View style={styles.timelineCard}>
        <View style={styles.trackingTimelineEnhanced}>
          {statuses.map((status, index) => {
            const isActive = index <= currentStatusIndex;
            const isCurrent = index === currentStatusIndex;
            return (
              <React.Fragment key={status}>
                <View style={styles.timelineItemEnhanced}>
                  <View
                    style={[
                      styles.timelineDotEnhanced,
                      isActive && styles.timelineDotActiveEnhanced,
                      isCurrent && styles.timelineDotCurrentEnhanced,
                    ]}
                  >
                    <Ionicons
                      name={statusIcons[status]}
                      size={isCurrent ? 20 : 16}
                      color={isCurrent || isActive ? "#fff" : "#bbb"}
                    />
                  </View>
                  <Text
                    style={[
                      styles.timelineTextEnhanced,
                      isActive && styles.timelineTextActiveEnhanced,
                      isCurrent && styles.timelineTextCurrentEnhanced,
                    ]}
                  >
                    {status}
                  </Text>
                </View>
                {index < statuses.length - 1 && (
                  <View
                    style={[
                      styles.timelineConnectorEnhanced,
                      index < currentStatusIndex &&
                        styles.timelineConnectorActiveEnhanced,
                    ]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>
      </View>
    );
  };

  // Helper to get status color style
  const getStatusStyle = (status: string): TextStyle => {
    switch ((status || "").toLowerCase()) {
      case "ordered":
      case "packed":
      case "shipped":
        return { color: "#00C853", fontWeight: "700" } as TextStyle;
      case "out for delivery":
        return { color: "#FFA500", fontWeight: "700" } as TextStyle;
      case "delivered":
        return { color: "#2196F3", fontWeight: "700" } as TextStyle;
      case "cancelled":
        return { color: "#F44336", fontWeight: "700" } as TextStyle;
      default:
        return { fontWeight: "700" } as TextStyle;
    }
  };

  // Calculate if return is allowed
  let isReturnAllowed = true;
  if (orderDetails) {
    // Use delivered date from STATUS_HISTORY if available and last status is COMPLETED
    let deliveredDate: Date | null = null;
    const statusHistory = (orderDetails.meta as any).STATUS_HISTORY;
    if (Array.isArray(statusHistory) && statusHistory.length > 0) {
      const lastStatus = statusHistory[statusHistory.length - 1];
      if (lastStatus.STATUS === "COMPLETED" && lastStatus.TIMESTAMP) {
        deliveredDate = new Date(lastStatus.TIMESTAMP);
      }
    }
    if (!deliveredDate) {
      deliveredDate = new Date(orderDetails.meta.CURRENT_ORDER_DATE);
    }
    const exchangeDays = orderDetails.meta.CURRENT_EXCHANGE_INFO || 0;
    const lastReturnDate = new Date(deliveredDate);
    lastReturnDate.setDate(deliveredDate.getDate() + exchangeDays);
    isReturnAllowed = Date.now() <= lastReturnDate.getTime();
    // console.log(lastReturnDate)
  }

  // Handler for submitting return request
  const handleReturn = async () => {
    if (!orderDetails) return;
    setReturnLoading(true);
    try {
      await axios.patch(
        `${Endpoints.ORDERS_RETRIEVE_ORDERS}/${orderDetails.id}`,
        {
          meta: {
            ...orderDetails.meta,
            RETURN_REQUESTED: true,
            RETURN_REASON: selectedReason,
            RETURN_DESCRIPTION: otherReason,
            RETURN_REQUESTED_AT: new Date().toISOString(),
            RETURN_STATUS: "Pending",
          },
        },
        {
          headers: {
            "x-access-token": CURRENT_TOKEN,
            "Content-Type": "application/json",
          },
        }
      );
      // Update local state so UI reflects the change immediately
      setOrderDetails((prev) =>
        prev
          ? {
              ...prev,
              meta: {
                ...prev.meta,
                RETURN_REQUESTED: true,
                RETURN_REASON: selectedReason,
                RETURN_DESCRIPTION: otherReason,
                RETURN_REQUESTED_AT: new Date().toISOString(),
                RETURN_STATUS: "Pending",
              },
            }
          : prev
      );
      setShowReturnReasonModal(false);
      setSelectedReason("");
      setOtherReason("");
      Alert.alert(
        "Return Requested",
        "Your return request has been submitted."
      );
    } catch (err) {
      Alert.alert(
        "Error",
        "Failed to submit return request. Please try again."
      );
    } finally {
      setReturnLoading(false);
    }
  };

  const keyboardAvoidingBehavior = Platform.OS === "ios" ? "padding" : "height";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {isLoading ? (
          <Text>Loading...</Text>
        ) : (
          orderDetails && (
            <>
              {/* Order Info Card */}
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>ORDER INFO</Text>
                <Text style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Order ID:</Text>{" "}
                  {orderDetails.id}
                </Text>
                <Text style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Status:</Text>{" "}
                  <Text style={getStatusStyle(orderDetails.trackingStatus)}>
                    {orderDetails.trackingStatus}
                  </Text>
                </Text>
                <Text style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Order Date:</Text>{" "}
                  {new Date(
                    orderDetails.meta.CURRENT_ORDER_DATE
                  ).toLocaleString()}
                </Text>
                <Text style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Payment:</Text>{" "}
                  {orderDetails.data.CURRENT_PAYMENT_METHOD?.toUpperCase()}
                </Text>
                <Text style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Exchange/Return:</Text> within{" "}
                  {orderDetails.meta.CURRENT_EXCHANGE_INFO} days
                </Text>
              </View>

              {/* Product(s) Card */}
              <View style={styles.orderDetailCard}>
                {orderDetails.data.CURRENT_CART.map((item, index) => (
                  <View key={item.id} style={styles.productContainer}>
                    <Image
                      source={{ uri: item.images[0] }}
                      style={styles.orderImage}
                    />
                    <View style={styles.productDetailsContainer}>
                      <Text style={styles.productName}>{item.label}</Text>
                      <Text style={styles.brand}>
                        {orderDetails.meta.CURRENT_BRAND_NAME}
                      </Text>
                      <Text style={styles.size}>
                        Size: {orderDetails.meta.CURRENT_SIZE_CODE}
                      </Text>
                      <Text style={styles.size}>Quantity: {item.quantity}</Text>
                      <Text style={styles.price}>₹{item.price.default}</Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Price Details Card */}
              <View style={styles.priceCard}>
                <Text style={styles.infoTitle}>PRICE DETAILS</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Total MRP</Text>
                  <Text style={styles.priceValue}>
                    ₹{(orderDetails.data as any).COMPLETED_CART_TOTAL}
                  </Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Discount</Text>
                  <Text style={[styles.priceValue, styles.discountText]}>
                    -₹{(orderDetails.data as any).COMPLETED_DISCOUNT ?? 0}
                  </Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Platform Fee</Text>
                  <Text style={styles.priceValue}>
                    ₹{(orderDetails.data as any).COMPLETED_PLATFORM_FEE}
                  </Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Shipping Fee</Text>
                  <Text style={styles.priceValue}>
                    {(orderDetails.data as any).COMPLETED_SHIPPING_FEE === 0
                      ? "FREE"
                      : `₹${(orderDetails.data as any).COMPLETED_SHIPPING_FEE}`}
                  </Text>
                </View>
                <View style={[styles.priceRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>
                    ₹{(orderDetails.data as any).CURRENT_ORDER_FINAL}
                  </Text>
                </View>
              </View>

              {/* Tracking Timeline */}
              {renderTrackingTimeline()}

              {/* Delivery Address Card */}
              <View style={styles.addressCard}>
                <Text style={styles.infoTitle}>DELIVERY ADDRESS</Text>
                <Text style={styles.addressName}>
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.name}
                </Text>
                <Text style={styles.addressPhone}>
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.phone}
                </Text>
                <Text style={styles.addressFull}>
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.line1},{" "}
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.line2},{" "}
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.city},{" "}
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.state} -{" "}
                  {orderDetails.data.CURRENT_SHIPPING_ADDRESS.postal_code}
                </Text>
                <Text style={styles.deliveryInfoText}>
                  {orderDetails.expectedDelivery}
                </Text>
              </View>

              <View style={styles.actionButtonsContainer}>
                <TouchableOpacity style={styles.helpButton}>
                  <Text style={styles.helpButtonText}>Help</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.returnButton,
                    (!isReturnAllowed ||
                      (orderDetails?.meta as any)?.RETURN_REQUESTED ===
                        true) && { backgroundColor: "#ccc" },
                  ]}
                  onPress={() => {
                    if (!isReturnAllowed) {
                      setShowReturnModal(true);
                    } else if (
                      (orderDetails?.meta as any)?.RETURN_REQUESTED === true
                    ) {
                      setShowReturnAlreadyModal(true);
                    } else {
                      setShowReturnReasonModal(true);
                    }
                  }}
                >
                  <Text style={styles.buttonText}>Return</Text>
                </TouchableOpacity>
              </View>
              <Modal
                visible={showReturnModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowReturnModal(false)}
              >
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: "rgba(0,0,0,0.3)",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: "#fff",
                      padding: 24,
                      borderRadius: 12,
                      alignItems: "center",
                      maxWidth: 300,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "bold",
                        marginBottom: 12,
                      }}
                    >
                      Return Unavailable
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#444",
                        textAlign: "center",
                        marginBottom: 18,
                      }}
                    >
                      The return/exchange window for this order has expired.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowReturnModal(false)}
                      style={{
                        backgroundColor: "#000",
                        borderRadius: 8,
                        paddingVertical: 10,
                        paddingHorizontal: 24,
                      }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "600" }}>
                        OK
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
              {/* Return Reason Bottom Sheet Modal */}
              <Modal
                visible={showReturnReasonModal}
                transparent
                animationType="none"
                onRequestClose={() => setShowReturnReasonModal(false)}
              >
                {Platform.OS === "web" ? (
                  <View
                    style={{
                      flex: 1,
                      justifyContent: "flex-end",
                      backgroundColor: "rgba(0,0,0,0.3)",
                    }}
                  >
                    <KeyboardAvoidingView
                      behavior={keyboardAvoidingBehavior}
                      style={{ width: "100%" }}
                    >
                      <Animated.View
                        style={{
                          backgroundColor: "#fff",
                          borderTopLeftRadius: 18,
                          borderTopRightRadius: 18,
                          padding: 24,
                          minHeight: 320,
                          transform: [
                            {
                              translateY: slideAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, 400], // 400px offscreen when hidden
                              }),
                            },
                          ],
                          pointerEvents: "auto",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "bold",
                            marginBottom: 18,
                            textAlign: "center",
                          }}
                        >
                          Select Return Reason
                        </Text>
                        {returnReasons.map((reason) => (
                          <TouchableOpacity
                            key={reason}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              marginBottom: 14,
                            }}
                            onPress={() => setSelectedReason(reason)}
                          >
                            <Ionicons
                              name={
                                selectedReason === reason
                                  ? "radio-button-on"
                                  : "radio-button-off"
                              }
                              size={22}
                              color={
                                selectedReason === reason ? "#000" : "#bbb"
                              }
                              style={{ marginRight: 10 }}
                            />
                            <Text style={{ fontSize: 15 }}>{reason}</Text>
                          </TouchableOpacity>
                        ))}
                        <TextInput
                          style={{
                            borderWidth: 1,
                            borderColor: "#ccc",
                            borderRadius: 8,
                            padding: 10,
                            marginTop: 8,
                            minHeight: 60,
                            textAlignVertical: "top",
                          }}
                          id="reason"
                          placeholder="Please specify your reason"
                          multiline
                          value={otherReason}
                          onChangeText={setOtherReason}
                        />
                        <TouchableOpacity
                          style={{
                            backgroundColor: otherReason.trim()
                              ? "#000"
                              : "#bbb",
                            borderRadius: 8,
                            paddingVertical: 14,
                            alignItems: "center",
                            marginTop: 24,
                          }}
                          disabled={!otherReason.trim() || returnLoading}
                          onPress={() => {
                            handleReturn;
                            Alert.alert(
                              "Confirm Return Request",
                              "Are you sure you want to submit a return request for this order?",
                              [
                                { text: "Cancel", style: "cancel" },
                                {
                                  text: "Yes",
                                  style: "default",
                                  onPress: handleReturn,
                                },
                              ]
                            );
                          }}
                        >
                          <Text
                            style={{
                              color: "#fff",
                              fontWeight: "600",
                              fontSize: 16,
                            }}
                          >
                            {returnLoading ? "Submitting..." : "Continue"}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={{ alignItems: "center", marginTop: 12 }}
                          onPress={() => setShowReturnReasonModal(false)}
                        >
                          <Text style={{ color: "#888", fontSize: 15 }}>
                            Cancel
                          </Text>
                        </TouchableOpacity>
                      </Animated.View>
                    </KeyboardAvoidingView>
                  </View>
                ) : (
                  <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View
                      style={{
                        flex: 1,
                        justifyContent: "flex-end",
                        backgroundColor: "rgba(0,0,0,0.3)",
                      }}
                    >
                      <KeyboardAvoidingView
                        behavior={keyboardAvoidingBehavior}
                        style={{ width: "100%" }}
                      >
                        <Animated.View
                          style={{
                            backgroundColor: "#fff",
                            borderTopLeftRadius: 18,
                            borderTopRightRadius: 18,
                            padding: 24,
                            minHeight: 320,
                            transform: [
                              {
                                translateY: slideAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0, 400], // 400px offscreen when hidden
                                }),
                              },
                            ],
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              fontWeight: "bold",
                              marginBottom: 18,
                              textAlign: "center",
                            }}
                          >
                            Select Return Reason
                          </Text>
                          {returnReasons.map((reason) => (
                            <TouchableOpacity
                              key={reason}
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                marginBottom: 14,
                              }}
                              onPress={() => setSelectedReason(reason)}
                            >
                              <Ionicons
                                name={
                                  selectedReason === reason
                                    ? "radio-button-on"
                                    : "radio-button-off"
                                }
                                size={22}
                                color={
                                  selectedReason === reason ? "#000" : "#bbb"
                                }
                                style={{ marginRight: 10 }}
                              />
                              <Text style={{ fontSize: 15 }}>{reason}</Text>
                            </TouchableOpacity>
                          ))}
                          <TextInput
                            style={{
                              borderWidth: 1,
                              borderColor: "#ccc",
                              borderRadius: 8,
                              padding: 10,
                              marginTop: 8,
                              minHeight: 60,
                              textAlignVertical: "top",
                            }}
                            id="reason"
                            placeholder="Please specify your reason"
                            multiline
                            value={otherReason}
                            onChangeText={setOtherReason}
                          />
                          <TouchableOpacity
                            style={{
                              backgroundColor: otherReason.trim()
                                ? "#000"
                                : "#bbb",
                              borderRadius: 8,
                              paddingVertical: 14,
                              alignItems: "center",
                              marginTop: 24,
                            }}
                            disabled={!otherReason.trim() || returnLoading}
                            onPress={() => {
                              Alert.alert(
                                "Confirm Return Request",
                                "Are you sure you want to submit a return request for this order?",
                                [
                                  { text: "Cancel", style: "cancel" },
                                  {
                                    text: "Yes",
                                    style: "default",
                                    onPress: handleReturn,
                                  },
                                ]
                              );
                            }}
                          >
                            <Text
                              style={{
                                color: "#fff",
                                fontWeight: "600",
                                fontSize: 16,
                              }}
                            >
                              {returnLoading ? "Submitting..." : "Continue"}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={{ alignItems: "center", marginTop: 12 }}
                            onPress={() => setShowReturnReasonModal(false)}
                          >
                            <Text style={{ color: "#888", fontSize: 15 }}>
                              Cancel
                            </Text>
                          </TouchableOpacity>
                        </Animated.View>
                      </KeyboardAvoidingView>
                    </View>
                  </TouchableWithoutFeedback>
                )}
              </Modal>
              {/* Modal for already requested return */}
              <Modal
                visible={showReturnAlreadyModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowReturnAlreadyModal(false)}
              >
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: "rgba(0,0,0,0.3)",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: "#fff",
                      padding: 24,
                      borderRadius: 12,
                      alignItems: "center",
                      maxWidth: 300,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: "bold",
                        marginBottom: 12,
                      }}
                    >
                      Return Already Requested
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: "#444",
                        textAlign: "center",
                        marginBottom: 18,
                      }}
                    >
                      You have already submitted a return request for this
                      order. Please wait for further updates from our team.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowReturnAlreadyModal(false)}
                      style={{
                        backgroundColor: "#000",
                        borderRadius: 8,
                        paddingVertical: 10,
                        paddingHorizontal: 24,
                      }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "600" }}>
                        OK
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
            </>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  content: {
    padding: 16,
  },
  orderDetailCard: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  productContainer: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  orderImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
    resizeMode: "cover",
  },
  productDetailsContainer: {
    width: "100%",
  },
  productName: {
    fontSize: 18,
    fontWeight: "600",
  },
  brand: {
    fontSize: 16,
    color: "#666",
    marginTop: 4,
  },
  size: {
    fontSize: 16,
    color: "#666",
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 8,
  },
  trackingTimeline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: 24,
  },
  timelineItem: {
    alignItems: "center",
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#ddd",
    marginBottom: 4,
  },
  timelineDotActive: {
    backgroundColor: "#00C853",
  },
  timelineText: {
    fontSize: 10,
    color: "#999",
  },
  timelineTextActive: {
    fontWeight: "bold",
    color: "#000",
  },
  timelineConnector: {
    flex: 1,
    height: 2,
    backgroundColor: "#ddd",
    marginHorizontal: 4,
  },
  timelineConnectorActive: {
    backgroundColor: "#00C853",
  },
  deliveryInfoText: {
    fontSize: 14,
    color: "#333",
    marginTop: 16,
    marginBottom: 4,
    width: "100%",
  },
  deliveredAddressText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 24,
    width: "100%",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-around",
    gap: 10,
  },
  helpButton: {
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 12,
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#000",
  },
  returnButton: {
    backgroundColor: "#000",
    borderRadius: 8,
    paddingVertical: 12,
    flex: 1,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  helpButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600",
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  infoTitle: {
    fontWeight: "700",
    fontSize: 13,
    color: "#222",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoRow: {
    fontSize: 14,
    marginBottom: 4,
    color: "#444",
  },
  infoLabel: {
    fontWeight: "600",
    color: "#222",
  },
  status: {
    fontWeight: "700",
  },
  ordered: { color: "#00C853" },
  packed: { color: "#00C853" },
  shipped: { color: "#00C853" },
  outfordelivery: { color: "#FFA500" },
  delivered: { color: "#2196F3" },
  cancelled: { color: "#F44336" },
  priceCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  priceLabel: {
    fontSize: 14,
    color: "#333",
  },
  priceValue: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  discountText: {
    color: "#4CAF50",
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 10,
    marginTop: 6,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#000",
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#000",
  },
  addressCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  addressName: {
    fontWeight: "700",
    fontSize: 15,
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  addressFull: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  // --- Enhanced Timeline Styles ---
  timelineCard: {
    backgroundColor: "#f7fafd",
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  trackingTimelineEnhanced: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  timelineItemEnhanced: {
    alignItems: "center",
    width: 60,
  },
  timelineDotEnhanced: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
    shadowColor: "#00C853",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  timelineDotActiveEnhanced: {
    backgroundColor: "#00C853",
  },
  timelineDotCurrentEnhanced: {
    backgroundColor: "#2196F3",
    shadowColor: "#2196F3",
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  timelineTextEnhanced: {
    fontSize: 11,
    color: "#bbb",
    textAlign: "center",
    marginTop: 2,
  },
  timelineTextActiveEnhanced: {
    color: "#00C853",
    fontWeight: "bold",
  },
  timelineTextCurrentEnhanced: {
    color: "#2196F3",
    fontWeight: "bold",
  },
  timelineConnectorEnhanced: {
    flex: 1,
    height: 6,
    backgroundColor: "#eee",
    alignSelf: "center",
    marginHorizontal: 2,
    borderRadius: 3,
  },
  timelineConnectorActiveEnhanced: {
    backgroundColor: "#00C853",
  },
});
