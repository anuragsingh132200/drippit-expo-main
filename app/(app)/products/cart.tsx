"use client";

import React, { useState } from "react";
import { useSession } from "@/context/ctx";
import { Endpoints } from "@/constants/Endpoints";
import { router, useLocalSearchParams } from "expo-router";
import type { ProductRow } from "@/constants/Types";
import { AntDesign, Feather, Ionicons } from "@expo/vector-icons";

import {
  Image,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  View,
  SafeAreaView,
  Alert,
} from "react-native";
import { useCart } from "@/context/CartContext";
import Modal from "react-native-modal";
import SignInModal from "@/components/SignInModal";

export default function CartScreen() {
  const { session, isGuest } = useSession();
  const {
    cart,
    removeFromCart,
    quantities,
    updateItemQuantity,
    selectedSizes,
    updateSelectedItemSize,
  } = useCart();
  const [isLoading, setIsLoading] = useState(false);
  const [clearCartModalVisible, setClearCartModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState<{
    [key: string]: boolean;
  }>({});
  const [selectedItemToRemove, setSelectedItemToRemove] = useState<
    string | null
  >(null);
  // Add state for size validation modal
  const [sizeValidationModalVisible, setSizeValidationModalVisible] =
    useState(false);
  const [productsMissingSizes, setProductsMissingSizes] = useState<
    ProductRow[]
  >([]);
  const [modalItemId, setModalItemId] = useState<string | null>(null); // State to track which item's size modal is open

  // SignInModal state
  const [signInModalVisible, setSignInModalVisible] = useState(false);
  const [signInModalConfig, setSignInModalConfig] = useState({
    title: "Sign In Required",
    message: "Please create an account or sign in to access this feature.",
    showSignUp: true,
    showSignIn: true,
    showCancel: true,
  });
  const showSignInModal = (config: {
    title?: string;
    message?: string;
    showSignUp?: boolean;
    showSignIn?: boolean;
    showCancel?: boolean;
  }) => {
    setSignInModalConfig({
      title: config.title || "Sign In Required",
      message:
        config.message ||
        "Please create an account or sign in to access this feature.",
      showSignUp: config.showSignUp !== false,
      showSignIn: config.showSignIn !== false,
      showCancel: config.showCancel !== false,
    });
    setSignInModalVisible(true);
  };

  const { userId, is_cached, cache_str } = useLocalSearchParams();
  const cache = JSON.parse((cache_str as string) || "{}");
  const CURRENT_TOKEN = session;

  // Available sizes
  const availableSizes = ["XS", "S", "M", "L", "XL", "XXL"];

  const clearCart = () => {
    // Assuming removeFromCart can be called for each item to clear the cart
    cart.forEach((item) => removeFromCart(item.id));
    setClearCartModalVisible(false);
  };

  const handleRemoveItem = (itemId: string) => {
    setSelectedItemToRemove(itemId);
    setDeleteModalVisible({ ...deleteModalVisible, [itemId]: true });
  };

  const confirmRemoveItem = () => {
    if (selectedItemToRemove) {
      removeFromCart(selectedItemToRemove);
      setDeleteModalVisible({
        ...deleteModalVisible,
        [selectedItemToRemove]: false,
      });
      setSelectedItemToRemove(null);
    }
  };

  // Add function to open size modal
  const openSizeModal = (itemId: string) => {
    setModalItemId(itemId); // Set the ID of the item whose modal should be open
  };

  // Add function to select size
  const selectSize = (itemId: string, size: string) => {
    updateSelectedItemSize(itemId, size); // Update size in context
    setModalItemId(null); // Close the modal
  };

  const calculateSubtotal = () => {
    return cart.reduce(
      (sum, item) => sum + item.price.default * (quantities[item.id] || 1),
      0
    );
  };

  const calculateDiscount = (subtotal: number) => {
    return subtotal * 0.15; // 15% discount
  };

  const PLATFORM_FEE = 9;
  const SHIPPING_FEE = 0; // Ensure shipping fee is always 0

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = calculateDiscount(subtotal);
    return subtotal - discount + PLATFORM_FEE + SHIPPING_FEE;
  };

  // Add function to validate sizes before checkout
  const validateSizesBeforeCheckout = () => {
    const productsWithoutSizes = cart.filter((item) => !selectedSizes[item.id]);

    if (productsWithoutSizes.length > 0) {
      setProductsMissingSizes(productsWithoutSizes);
      setSizeValidationModalVisible(true);
      return false;
    }

    return true;
  };

  // Add function to open size modal for a specific product from validation popup
  const selectSizeFromValidation = (itemId: string) => {
    setSizeValidationModalVisible(false);
    setModalItemId(itemId); // Open the size modal for the selected item
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <Image
            source={require("@/assets/images/loading.gif")}
            style={styles.loadingGif}
          />
        </View>
      ) : (
        <>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <AntDesign name="left" size={24} color="black" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Checkout</Text>
            <TouchableOpacity
              onPress={() => setClearCartModalVisible(true)}
              style={styles.clearButton}
            >
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            {/* Cart Items */}
            <View style={styles.cartItemsContainer}>
              {cart.length === 0 ? (
                <View style={styles.emptyCartContainer}>
                  <Text style={styles.emptyCartText}>Your cart is empty</Text>
                </View>
              ) : (
                cart.map((item: any) => (
                  <View key={item.id} style={styles.cartItem}>
                    <TouchableOpacity
                      onPress={() => {
                        if (isGuest) {
                          showSignInModal({
                            title: "Sign Up Required",
                            message:
                              "Please create an account to view product details.",
                            showSignIn: true,
                            showSignUp: true,
                            showCancel: true,
                          });
                        } else {
                          router.navigate({
                            pathname: "/products/details",
                            params: {
                              userId,
                              productId: item.id,
                              is_cached: JSON.stringify(false),
                              cache_str: JSON.stringify({
                                ...cache,
                                CURRENT_CART: cart,
                                CURRENT_TOKEN,
                              }),
                            },
                          });
                        }
                      }}
                    >
                      <Image
                        source={{ uri: item.images[0] }}
                        style={styles.cartItemImage}
                      />
                    </TouchableOpacity>
                    <View style={styles.cartItemInfo}>
                      <TouchableOpacity
                        onPress={() => {
                          if (isGuest) {
                            showSignInModal({
                              title: "Sign Up Required",
                              message:
                                "Please create an account to view product details.",
                              showSignIn: true,
                              showSignUp: true,
                              showCancel: true,
                            });
                          } else {
                            router.navigate({
                              pathname: "/products/details",
                              params: {
                                userId,
                                productId: item.id,
                                is_cached: JSON.stringify(false),
                                cache_str: JSON.stringify({
                                  ...cache,
                                  CURRENT_CART: cart,
                                  CURRENT_TOKEN,
                                }),
                              },
                            });
                          }
                        }}
                      >
                        <Text style={styles.cartItemTitle}>{item.label}</Text>
                      </TouchableOpacity>
                      <Text style={styles.cartItemPrice}>
                        {item.price.meta.CURRENCY_LOGO}
                        {item.price.default}
                      </Text>
                      {/* <Text style={styles.cartItemBrand}>
                        {HARDCODED_BRANDS.find(brand => brand.id === item.vendorId)?.name || 'Unknown Brand'}
                      </Text> */}
                      <View style={styles.sizeContainer}>
                        <Text style={styles.sizeLabel}>Size:</Text>
                        <TouchableOpacity
                          style={styles.sizeSelector}
                          onPress={() => openSizeModal(item.id)}
                        >
                          <Text style={styles.sizeText}>
                            {selectedSizes[item.id] || "Select Size"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.quantityContainer}>
                        <View style={styles.quantityControls}>
                          <TouchableOpacity
                            style={styles.quantityButton}
                            onPress={() => updateItemQuantity(item.id, -1)}
                          >
                            <Text style={styles.quantityButtonText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.quantityText}>
                            {quantities[item.id] || 1}
                          </Text>
                          <TouchableOpacity
                            style={styles.quantityButton}
                            onPress={() => updateItemQuantity(item.id, 1)}
                          >
                            <Text style={styles.quantityButtonText}>+</Text>
                          </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                          onPress={() => handleRemoveItem(item.id)}
                          style={styles.removeButton}
                        >
                          <Feather name="trash-2" size={24} color="#FF4444" />
                        </TouchableOpacity>
                      </View>
                      {/*<Text style={styles.deliveryDate}>Estimated arrival Jan 20 - Jan 30</Text> */}
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>

          {/* Checkout Button */}
          {cart.length > 0 && (
            <View style={styles.bottomContainer}>
              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={() => {
                  // Check if user is guest and show sign-in prompt
                  if (isGuest) {
                    showSignInModal({
                      title: "Sign In Required",
                      message:
                        "Please create an account or sign in to complete your purchase.",
                      showSignIn: true,
                      showSignUp: true,
                      showCancel: true,
                    });
                    return;
                  }

                  // Validate sizes before proceeding to checkout
                  if (validateSizesBeforeCheckout()) {
                    // Build per-product breakdown
                    const perProductBreakdown: Record<
                      string,
                      {
                        mrp: number;
                        discount: number;
                        final: number;
                        quantity: number;
                        original: number;
                        discounted: number;
                        selectedSize: string | undefined;
                      }
                    > = {};
                    let totalDiscount = 0;
                    let totalCartCost = 0;
                    cart.forEach((item) => {
                      // Use selectedSizes and quantities from context, not from cart
                      const quantity = quantities[item.id] || 1;
                      const selectedSize = selectedSizes[item.id];
                      const original =
                        typeof item.price.original === "number"
                          ? item.price.original
                          : item.price.default;
                      const discounted = item.price.default;
                      const mrp = original * quantity;
                      const discount =
                        original > discounted
                          ? (original - discounted) * quantity
                          : 0;
                      const final = discounted * quantity;
                      perProductBreakdown[item.id] = {
                        mrp,
                        discount,
                        final,
                        quantity,
                        original,
                        discounted,
                        selectedSize,
                      };
                      totalDiscount += discount;
                      totalCartCost += mrp;
                    });
                    router.navigate({
                      pathname: "/utils/allAddress",
                      params: {
                        userId,
                        is_cached: JSON.stringify(false),
                        cache_str: JSON.stringify({
                          ...cache,
                          CURRENT_ORDER_FINAL: (
                            totalCartCost -
                            totalDiscount +
                            PLATFORM_FEE +
                            SHIPPING_FEE
                          ).toFixed(2),
                          COMPLETED_CART_TOTAL: totalCartCost.toFixed(2),
                          COMPLETED_PLATFORM_FEE: PLATFORM_FEE.toFixed(2),
                          COMPLETED_SHIPPING_FEE: SHIPPING_FEE.toFixed(2),
                          COMPLETED_DISCOUNT: totalDiscount.toFixed(2),
                          CURRENT_CART: cart,
                          PER_PRODUCT_BREAKDOWN: perProductBreakdown,
                          CURRENT_TOKEN,
                        }),
                      },
                    });
                  }
                }}
              >
                <Text style={styles.checkoutButtonText}>
                  Continue to Checkout
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Bottom Navigation */}
          <View style={styles.bottomTabContainer}>
            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => {
                router.navigate({
                  pathname: "/swipe",
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_CART: cart,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }}
            >
              <Ionicons name="home-outline" size={24} color="#666" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => {
                if (isGuest) {
                  showSignInModal({
                    title: "Sign Up Required",
                    message: "Please create an account to access your closet.",
                    showSignIn: true,
                    showSignUp: true,
                    showCancel: true,
                  });
                } else {
                  router.navigate({
                    pathname: "/closet",
                    params: {
                      userId,
                      is_cached: JSON.stringify(false),
                      cache_str: JSON.stringify({
                        ...cache,
                        CURRENT_CART: cart,
                        CURRENT_TOKEN,
                      }),
                    },
                  });
                }
              }}
            >
              <Ionicons name="bookmark-outline" size={24} color="#666" />
            </TouchableOpacity>
            {!isGuest && (
              <TouchableOpacity
                style={styles.tabButton}
                onPress={() => {
                  router.navigate({
                    pathname: "/coming-soon",
                    params: {
                      userId,
                      is_cached: JSON.stringify(false),
                      cache_str: JSON.stringify({
                        ...cache,
                        CURRENT_CART: cart,
                      }),
                    },
                  });
                }}
              >
                <Ionicons name="compass-outline" size={24} color="#666" />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.tabButton}>
              <Ionicons name="cart" size={24} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tabButton}
              onPress={() => {
                router.navigate({
                  pathname: "/profile",
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_CART: cart,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }}
            >
              <Ionicons name="person-outline" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Clear Cart Modal */}
          <Modal
            isVisible={clearCartModalVisible}
            onBackdropPress={() => setClearCartModalVisible(false)}
            style={styles.modal}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Clear Cart</Text>
              <Text style={styles.modalText}>
                Are you sure you want to empty your cart?
              </Text>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setClearCartModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={clearCart}
                >
                  <Text style={styles.confirmButtonText}>Clear</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* Remove Item Modal */}
          {cart.map((item) => (
            <Modal
              key={`modal-${item.id}`}
              isVisible={deleteModalVisible[item.id] || false}
              onBackdropPress={() =>
                setDeleteModalVisible({
                  ...deleteModalVisible,
                  [item.id]: false,
                })
              }
              style={styles.modal}
            >
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Remove Item</Text>
                <Text style={styles.modalText}>
                  Are you sure you want to remove this product from your cart?
                </Text>
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={() =>
                      setDeleteModalVisible({
                        ...deleteModalVisible,
                        [item.id]: false,
                      })
                    }
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.confirmButton]}
                    onPress={() => {
                      removeFromCart(item.id);
                      setDeleteModalVisible({
                        ...deleteModalVisible,
                        [item.id]: false,
                      });
                    }}
                  >
                    <Text style={styles.confirmButtonText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          ))}

          {/* Size Selection Modal (Single Modal) */}
          <Modal
            isVisible={modalItemId !== null} // Modal is visible if modalItemId is set
            onBackdropPress={() => setModalItemId(null)} // Close modal when backdrop is pressed
            style={styles.modal}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Size</Text>
              <View style={styles.sizeOptionsContainer}>
                {availableSizes.map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[
                      styles.sizeOption,
                      modalItemId !== null &&
                        selectedSizes[modalItemId] === size &&
                        styles.selectedSizeOption, // Check selected size for the item in modal
                    ]}
                    onPress={() => {
                      if (modalItemId !== null) {
                        selectSize(modalItemId, size); // Use modalItemId to update size
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.sizeOptionText,
                        modalItemId !== null &&
                          selectedSizes[modalItemId] === size &&
                          styles.selectedSizeOptionText, // Check selected size for the item in modal
                      ]}
                    >
                      {size}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => setModalItemId(null)} // Close the modal
              >
                <Text style={styles.doneButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
          </Modal>

          {/* Size Validation Modal */}
          <Modal
            isVisible={sizeValidationModalVisible}
            onBackdropPress={() => setSizeValidationModalVisible(false)}
            style={styles.modal}
          >
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Size Required</Text>
              <Text style={styles.modalText}>
                Please select a size for the following product
                {productsMissingSizes.length > 1 ? "s" : ""}:
              </Text>

              <ScrollView style={styles.missingSizesContainer}>
                {productsMissingSizes.map((product) => (
                  <TouchableOpacity
                    key={product.id}
                    style={styles.missingSizeItem}
                    onPress={() => selectSizeFromValidation(product.id)}
                  >
                    <View style={styles.missingSizeItemContent}>
                      <Image
                        source={{ uri: product.images[0] }}
                        style={styles.missingSizeItemImage}
                      />
                      <View style={styles.missingSizeItemInfo}>
                        <Text style={styles.missingSizeItemTitle}>
                          {product.label}
                        </Text>
                        <Text style={styles.missingSizeItemPrice}>
                          {product.price.meta.CURRENCY_LOGO}
                          {product.price.default}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.selectSizeButtonContainer}>
                      <Text style={styles.selectSizeButtonText}>
                        Select Size
                      </Text>
                      <AntDesign name="right" size={16} color="#000" />
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => setSizeValidationModalVisible(false)}
              >
                <Text style={styles.doneButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </Modal>
        </>
      )}
      <SignInModal
        visible={signInModalVisible}
        onClose={() => setSignInModalVisible(false)}
        title={signInModalConfig.title}
        message={signInModalConfig.message}
        showSignUp={signInModalConfig.showSignUp}
        showSignIn={signInModalConfig.showSignIn}
        showCancel={signInModalConfig.showCancel}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  clearButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
  },
  clearText: {
    fontSize: 14,
    color: "#666",
  },
  divider: {
    height: 1,
    backgroundColor: "#e0e0e0",
    width: "100%",
  },
  cartItemsContainer: {
    padding: 16,
  },
  emptyCartContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyCartText: {
    fontSize: 18,
    color: "#666",
  },
  cartItem: {
    flexDirection: "row",
    marginBottom: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cartItemImage: {
    width: 100,
    height: 150,
    borderRadius: 8,
    marginRight: 16,
  },
  cartItemInfo: {
    flex: 1,
  },
  cartItemTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  cartItemPrice: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  cartItemBrand: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  sizeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  sizeLabel: {
    fontSize: 14,
    marginRight: 8,
  },
  sizeSelector: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sizeText: {
    fontSize: 14,
  },
  quantityContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
  },
  quantityButton: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
  quantityText: {
    fontSize: 16,
    marginHorizontal: 16,
  },
  removeButton: {
    padding: 8,
  },
  deliveryDate: {
    fontSize: 12,
    color: "#666",
  },
  bottomContainer: {
    padding: 16,
    backgroundColor: "#fff",
  },
  checkoutButton: {
    backgroundColor: "#000",
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: "center",
  },
  checkoutButtonText: {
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
  modal: {
    justifyContent: "center",
    margin: 0,
  },
  modalContent: {
    backgroundColor: "white",
    margin: 20,
    borderRadius: 16,
    padding: 22,
    alignItems: "center",
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  modalText: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 4,
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  confirmButton: {
    backgroundColor: "#FF4444",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#fff",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    zIndex: 10,
  },
  loadingGif: {
    width: 100,
    height: 100,
  },
  // New styles for size selection modal
  sizeOptionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 20,
    width: "100%",
  },
  sizeOption: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    margin: 6,
    minWidth: 60,
    alignItems: "center",
  },
  selectedSizeOption: {
    backgroundColor: "#000",
    borderColor: "#000",
  },
  sizeOptionText: {
    fontSize: 16,
    color: "#000",
  },
  selectedSizeOptionText: {
    color: "#fff",
  },
  doneButton: {
    backgroundColor: "#000",
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 40,
    marginTop: 10,
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
  },
  // New styles for size validation modal
  missingSizesContainer: {
    width: "100%",
    marginBottom: 20,
  },
  missingSizeItem: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    width: "100%",
  },
  missingSizeItemContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  missingSizeItemImage: {
    width: 60,
    height: 60,
    borderRadius: 6,
    marginRight: 12,
  },
  missingSizeItemInfo: {
    flex: 1,
  },
  missingSizeItemTitle: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  missingSizeItemPrice: {
    fontSize: 14,
    color: "#666",
  },
  selectSizeButtonContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  selectSizeButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
  },
});
