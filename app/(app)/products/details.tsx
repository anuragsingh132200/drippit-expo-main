"use client";

import { useSession } from "@/context/ctx";
import { Endpoints } from "@/constants/Endpoints";
import type { ProductRow } from "@/constants/Types";
import { AntDesign } from "@expo/vector-icons";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Image,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  View,
  Modal,
  TextInput,
  Linking,
  Share,
  Dimensions,
} from "react-native";
import { CartProvider, useCart } from "@/context/CartContext";
import { useBrands } from "@/hooks/useBrands";
import ConfirmRemoveModal from "./ConfirmRemoveModal";
import SignInModal from "@/components/SignInModal";
import { Ionicons } from "@expo/vector-icons";

export default function ProductDetails() {
  // ...existing hooks
  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const { brands, loading: brandsLoading, error: brandsError } = useBrands();
  const { session, isGuest } = useSession();
  const { userId, productId } = useLocalSearchParams();
  const productIdString =
    typeof productId === "string" ? productId : productId[0];
  const CURRENT_TOKEN = session as string;
  const {
    cart,
    addToCart,
    removeFromCart,
    quantities,
    selectedSizes,
    updateItemQuantity,
    updateSelectedItemSize,
  } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [closetDrawerOpen, setClosetDrawerOpen] = useState(false);
  const [product, setProduct] = useState<ProductRow | null>(null);
  const [cartadded, setcartadded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [similarProducts, setSimilarProducts] = useState<ProductRow[]>([]);
  const [closets, setClosets] = useState<
    Array<{
      id: string;
      label: string;
      meta: Record<string, any>;
      negativeIds: string[] | null;
      positiveIds: string[] | null;
      userId: string;
      wishlistIds: string[] | null;
    }>
  >([]);
  const [currentPage, setCurrentPage] = useState(0);
  const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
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
  useEffect(() => {
    setIsLoading(true);
    console.log("[CTX] Fetching product details for ID:", productIdString);
    axios
      .get(Endpoints.PRODUCT_DETAILS_RETRIEVE_URL + `${productId}`)
      .then((response) => {
        setProduct(response.data);
        setIsLoading(false);
        console.log(response.data);
      })
      .catch((error) => {
        console.log(error);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const fetchClosetsAndSimilarProducts = async () => {
      try {
        if (!isGuest) {
          const closetsRes = await axios.get(
            Endpoints.CLOSETS_RETRIEVE_CLOSETS + `/${userId}`
          );
          const closetsWithDefaultImage = closetsRes.data.map(
            (closet: any) => ({
              ...closet,
              meta: {
                ...closet.meta,
                coverImage:
                  closet.meta.coverImage ||
                  "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
              },
            })
          );
          setClosets(closetsWithDefaultImage);
          console.log(closetsWithDefaultImage);
        }
        // check if the product is in the cart and set cart added to true if it is
        if (productIdString && cart) {
          const productInCart = cart.find(
            (item) => item.id === productIdString
          );
          if (productInCart) {
            setcartadded(true);
            setQuantity(quantities[productIdString] || 1);
            setSelectedSize(selectedSizes[productIdString] || "");
          }
        }
        console.log("[CTX] Product details retrieved:", productIdString);
        const relevantRes = await axios.get(
          Endpoints.RELEVANT_PRODUCTS + `/${productId}`
        );
        console.log(relevantRes.data.ai);
        setSimilarProducts(
          relevantRes.data.ai.filter(
            (product: ProductRow) => product.id !== productId
          )
        );
      } catch (error) {
        console.error("Error in useEffect:", error);
      }
    };

    fetchClosetsAndSimilarProducts();
  }, [productIdString, cart, quantities, selectedSizes]);

  // Sample reviews data
  const reviews = [
    {
      id: 1,
      rating: 5,
      review: "Great product! I love it!",
      date: "2021-01-01",
    },
  ];

  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, i) => (
      <AntDesign
        key={i}
        name="star"
        size={16}
        color={i < rating ? "#FFD700" : "#D3D3D3"}
      />
    ));
  };

  const handleVisitSite = async () => {
    // Check if product has a URL to visit
    if (product && product.meta && product.meta.productUrl) {
      try {
        const url = product.meta.productUrl as string;
        const canOpen = await Linking.canOpenURL(url);

        if (canOpen) {
          await Linking.openURL(url);
        } else {
          console.log("Cannot open URL:", url);
          // You might want to show an error message to the user here
        }
      } catch (error) {
        console.error("Error opening URL:", error);
      }
    }
  };

  const handleShare = async () => {
    try {
      console.log("Sharing product:", product);
      const result = await Share.share({
        message: `Check out ${product?.label} on Drippit!\n\nPrice: ₹${
          product?.price.default
        }\n\n${product?.meta.productUrl || ""}`,
        title: product?.label,
        url: product?.meta.productUrl, // iOS only
      });

      if (result.action === Share.sharedAction) {
        if (result.activityType) {
          // shared with activity type of result.activityType
          console.log("Shared with activity type:", result.activityType);
        } else {
          // shared
          console.log("Shared successfully");
        }
      } else if (result.action === Share.dismissedAction) {
        // dismissed
        console.log("Share dismissed");
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const toggleSection = (section: string) => {
    if (expandedSection === section) {
      setExpandedSection(null);
    } else {
      setExpandedSection(section);
    }
  };

  const renderBrandSection = () => {
    const brandId = product?.vendor_id;
    const brand = brands.find((b) => b.id === brandId);

    return (
      <View style={styles.brandSection}>
        <View style={styles.brandInfo}>
          <Image
            source={{
              uri: brand?.meta?.PHOTO || "https://via.placeholder.com/30",
            }}
            style={styles.brandLogo}
          />
          <Text style={styles.brandName}>
            {brandsLoading
              ? "Loading..."
              : brandsError
              ? "Unknown Brand"
              : brand?.name || "Unknown Brand"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            if (isGuest) {
              showSignInModal({
                title: "Sign In Required",
                message:
                  "Please create an account or sign in to view your orders.",
              });
            } else {
              setIsBookmarked(!isBookmarked);
              setDrawerOpen(true);
            }
          }}
          style={styles.bookmarkButton}
        >
          <Ionicons
            name={
              isBookmarked ? "bookmark" : "bookmark-outline"
            }
            size={24}
            color="#000"
            style={{backgroundColor: "#00000007"}}
            // color={isBookmarked ? "red" : "black"}
          />
          {/* <AntDesign
            name={isBookmarked ? "bookmark" : "hearto"}
            size={24}
            color={isBookmarked ? "red" : "black"}
          /> */}
        </TouchableOpacity>
      </View>
    );
  };

  const ClosetDrawer = () => {
    const [closetName, setClosetName] = useState("");

    const coverImages = [
      "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
      "https://www.marthastewart.com/thmb/rqfbC2qhg1vvOrG7uPf_FMgHJqw=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/stylish-ideas-make-the-most-out-of-small-closet-getty-1023-b5e35e9c08904d03bad669d5155e32dc.jpg",
      "https://img.freepik.com/free-photo/wardrobe-renovation-concept_23-2149190370.jpg?semt=ais_hybrid&w=740",
      "https://www.housedigest.com/img/gallery/what-is-the-difference-between-wardrobe-and-closet/l-intro-1615922152.jpg",
    ];
    // Set the first image as default selected
    const [selectedCoverImage, setSelectedCoverImage] = useState(
      coverImages[0]
    );

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={closetDrawerOpen}
        onRequestClose={() => setClosetDrawerOpen(false)}
      >
        <View style={styles.drawerContainer}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Create a New Closet</Text>
              <TouchableOpacity onPress={() => setClosetDrawerOpen(false)}>
                <AntDesign name="close" size={24} color="black" />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerContent}>
              <Text style={styles.inputLabel}>Choose a Closet Name</Text>
              <TextInput
                style={styles.closetNameInput}
                placeholder="Eg. Winter Collection"
                value={closetName}
                onChangeText={setClosetName}
                placeholderTextColor="#999"
              />

              <Text style={[styles.inputLabel, { marginTop: 20 }]}>
                Cover Image
              </Text>
              <View style={styles.coverPhotoContainer}>
                <Image
                  source={{ uri: selectedCoverImage }}
                  style={styles.mainCoverPhoto}
                />
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.thumbnailsContainer}
                contentContainerStyle={styles.thumbnailsContent}
              >
                {coverImages.map((image, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedCoverImage(image)}
                    style={styles.thumbnailItem}
                  >
                    <Image
                      source={{ uri: image }}
                      style={styles.thumbnailImage}
                    />
                    {selectedCoverImage === image && (
                      <View style={styles.checkmarkOverlay}>
                        <AntDesign name="check" size={16} color="white" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <TouchableOpacity
              style={[styles.doneButton, !closetName && styles.disabledButton]}
              disabled={!closetName}
              onPress={() => {
                // Handle closet creation here

                if (!closetName.trim()) return;

                axios
                  .post(
                    Endpoints.CLOSETS_CREATE_CLOSET + `/${userId}`,
                    {
                      label: closetName,
                      meta: { coverImage: selectedCoverImage },
                    },
                    {
                      headers: {
                        "x-access-token": CURRENT_TOKEN,
                        Authentication: `Basic ${CURRENT_TOKEN}`,
                      },
                    }
                  )
                  .then((res) => {
                    console.log(res.data);
                    setClosetDrawerOpen(false);
                    setClosets([...closets, res.data]);
                  });

                setClosetDrawerOpen(false);
                setDrawerOpen(true);
              }}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };
  const BookmarkDrawer = () => {
    const [selectedCollection, setSelectedCollection] = useState<{
      id: string;
      label: string;
      meta: Record<string, any>;
      negativeIds: string[] | null;
      positiveIds: string[] | null;
      userId: string;
      wishlistIds: string[] | null;
    }>({
      id: "",
      label: "",
      meta: {},
      negativeIds: null,
      positiveIds: null,
      userId: "",
      wishlistIds: null,
    });
    const [addtocollection, setAddtocollection] = useState(false);

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={drawerOpen}
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerContainer}>
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Add to Closet</Text>
              <TouchableOpacity onPress={() => setDrawerOpen(false)}>
                <Text style={styles.closeButton}>×</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.drawerContent}>
              <View style={styles.searchContainer}>
                <AntDesign
                  name="search1"
                  size={16}
                  color="#999"
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search in your saved"
                  placeholderTextColor="#999"
                />
              </View>
              <ScrollView style={styles.collectionsContainer}>
                {closets.map((closet) => (
                  <TouchableOpacity
                    key={closet.id}
                    style={styles.collectionItem}
                    onPress={() => setSelectedCollection(closet)}
                  >
                    <Image
                      source={{ uri: closet.meta.coverImage }}
                      style={styles.collectionImage}
                    />
                    <Text style={styles.collectionName}>{closet.label}</Text>
                    <View
                      style={[
                        styles.collectionCheckbox,
                        selectedCollection.id === closet.id &&
                          styles.collectionCheckboxSelected,
                      ]}
                    >
                      {selectedCollection.id === closet.id && (
                        <View style={styles.checkboxDot} />
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.addClosetButton}
                onPress={() => {
                  setClosetDrawerOpen(true);
                  setDrawerOpen(false);
                }}
              >
                <Text style={styles.plusIcon}>+</Text>
                <Text style={styles.addClosetButtonText}>Add Closet</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => {
                setAddtocollection(true);
                setDrawerOpen(false);
                if (selectedCollection.id && productId) {
                  axios
                    .patch(
                      Endpoints.CLOSETS_UPDATE_CLOSET +
                        `${selectedCollection.id}`,
                      {
                        ...selectedCollection,
                        meta: JSON.stringify(selectedCollection.meta), // Convert meta to JSON string
                        wishlistId: [
                          ...(selectedCollection.wishlistIds || []),
                          productId,
                        ],
                      }
                    )
                    .then((res) => {
                      console.log(res.data);
                      console.log(selectedCollection);
                      // You might want to update the local state or show a success message here
                    })
                    .catch((error) => {
                      console.error("Error updating closet:", error);
                      // Handle the error, maybe show an error message to the user
                    });
                }
              }}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <CartProvider>
      <View style={styles.container}>
        {isLoading ? (
          <View style={styles.loadingOverlay}>
            <Image
              source={require("@/assets/images/loading.gif")}
              style={styles.loadingGif}
            />
          </View>
        ) : (
          <>
            {product && (
              <ScrollView>
                {/* Header */}
                <View style={styles.header}>
                  <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.headerButton}
                  >
                    <AntDesign name="left" size={24} color="black" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleShare}
                    style={styles.headerButton}
                  >
                    <AntDesign name="sharealt" size={24} color="black" />
                  </TouchableOpacity>
                </View>

                {/* Product Image */}
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={(event) => {
                    const contentOffsetX = event.nativeEvent.contentOffset.x;
                    const currentIndex = Math.round(
                      contentOffsetX / event.nativeEvent.layoutMeasurement.width
                    );
                    setCurrentPage(currentIndex);
                  }}
                  scrollEventThrottle={16}
                  style={styles.imageSliderContainer}
                >
                  {product.images.map((image, index) => (
                    <Image
                      key={index}
                      source={{ uri: image }}
                      style={styles.productImageSlider}
                    />
                  ))}
                </ScrollView>

                {/* Dotted Pagination */}
                <View style={styles.paginationContainer}>
                  {product.images.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.paginationDot,
                        index === currentPage && styles.paginationDotActive,
                      ]}
                    />
                  ))}
                </View>

                {/* Product Info */}
                <View style={styles.productInfo}>
                  {/* Brand Section */}
                  {renderBrandSection()}
                  {/* Title and Price */}
                  <View style={styles.titlePriceSection}>
                    <Text style={styles.productTitle}>{product.label}</Text>
                    <View style={styles.priceContainer}>
                      <Text style={styles.salePrice}>
                        {product.price.meta.CURRENCY_LOGO}{" "}
                        {product.price.default}
                      </Text>
                    </View>
                  </View>

                  {/* Rating */}
                  <View style={styles.ratingContainer}>
                    {renderStars(
                      Number.parseInt(product.meta.rating as string)
                    )}
                  </View>

                  {/* Description */}
                  <Text style={styles.description}>{product.description}</Text>

                  {/* Size and Quantity */}
                  <View style={styles.sizeQuantityContainer}>
                    <View style={styles.sizeSelector}>
                      <Text style={styles.label}>Size:</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                      >
                        {sizes.map((size) => (
                          <TouchableOpacity
                            key={size}
                            style={[
                              styles.sizeButton,
                              selectedSize === size &&
                                styles.selectedSizeButton,
                            ]}
                            onPress={() => {
                              if (selectedSize !== size) {
                                setSelectedSize(size);
                                if (productIdString) {
                                  updateSelectedItemSize(productIdString, size);
                                }
                              } else {
                                setSelectedSize("");
                                if (productIdString) {
                                  updateSelectedItemSize(productIdString, "");
                                }
                              }
                            }}
                          >
                            <Text
                              style={[
                                styles.sizeButtonText,
                                selectedSize === size &&
                                  styles.selectedSizeButtonText,
                              ]}
                            >
                              {size}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                    <View style={styles.quantitySelector}>
                      <Text style={styles.label}>Quantity:</Text>
                      <View style={styles.quantityControls}>
                        <TouchableOpacity
                          onPress={() => {
                            const newQuantity = Math.max(1, quantity - 1);
                            setQuantity(newQuantity);
                            if (productIdString) {
                              updateItemQuantity(productIdString, -1);
                            }
                          }}
                          style={styles.quantityButton}
                        >
                          <Text style={styles.quantityButtonText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.quantityText}>{quantity}</Text>
                        <TouchableOpacity
                          onPress={() => {
                            const newQuantity = quantity + 1;
                            setQuantity(newQuantity);
                            if (productIdString) {
                              updateItemQuantity(productIdString, 1);
                            }
                          }}
                          style={styles.quantityButton}
                        >
                          <Text style={styles.quantityButtonText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.actionButtonsContainer}>
                    {/* Add to Cart Button */}
                    <TouchableOpacity
                      style={[
                        styles.addToCartButton,
                        { backgroundColor: cartadded ? "#E41A3B" : "#000" },
                      ]}
                      onPress={() => {
                        if (cartadded) {
                          setRemoveModalVisible(true);
                        } else {
                          if (product) {
                            addToCart(product);
                            setcartadded(true);
                            // Set initial quantity and size
                            if (productIdString) {
                              updateItemQuantity(productIdString, quantity - 1); // Subtract 1 since addToCart sets initial quantity to 1
                              updateSelectedItemSize(
                                productIdString,
                                selectedSize
                              );
                            }
                            console.log("Added to cart");
                          }
                        }
                      }}
                    >
                      <Text style={styles.addToCartButtonText}>
                        {cartadded ? "Remove from Cart" : "Add to Cart"}
                      </Text>
                    </TouchableOpacity>

                    {/* Remove from Cart Confirmation Modal */}
                    <ConfirmRemoveModal
                      visible={removeModalVisible}
                      onCancel={() => setRemoveModalVisible(false)}
                      onConfirm={() => {
                        if (product && product.id) {
                          removeFromCart(product.id);
                          setcartadded(false);
                          setRemoveModalVisible(false);
                          console.log("Removed from cart");
                        }
                      }}
                    />

                    {/* Visit Site Button */}
                    <TouchableOpacity
                      style={styles.visitSiteButton}
                      onPress={handleVisitSite}
                      disabled={!product?.meta?.productUrl}
                    >
                      <AntDesign
                        name="link"
                        size={16}
                        color="white"
                        style={styles.visitSiteIcon}
                      />
                      <Text style={styles.visitSiteButtonText}>Visit Site</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Size Chart Section */}
                  <View style={styles.sectionContainer}>
                    <TouchableOpacity
                      style={styles.sectionHeader}
                      onPress={() => toggleSection("sizeChart")}
                    >
                      <Text style={styles.sectionTitle}>Size Chart</Text>
                      <AntDesign
                        name={expandedSection === "sizeChart" ? "up" : "down"}
                        size={18}
                        color="#666"
                      />
                    </TouchableOpacity>

                    {expandedSection === "sizeChart" && (
                      <View style={styles.sizeChartContainer}>
                        {/* <View style={styles.sizeChartTabs}>
                          <TouchableOpacity style={styles.sizeChartTabActive}>
                            <Text style={styles.sizeChartTabTextActive}>Size Chart</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.sizeChartTab}>
                            <Text style={styles.sizeChartTabText}>How to measure</Text>
                          </TouchableOpacity>
                        </View> */}

                        <View style={styles.sizeChartTableContainer}>
                          <View style={styles.sizeChartTableHeader}>
                            <Text style={styles.sizeChartHeaderCell}>Size</Text>
                            <Text style={styles.sizeChartHeaderCell}>
                              Chest
                            </Text>
                            <Text style={styles.sizeChartHeaderCell}>
                              Front Length
                            </Text>
                            <Text style={styles.sizeChartHeaderCell}>
                              Across Shoulder
                            </Text>
                          </View>

                          <View style={styles.sizeChartTableRow}>
                            <Text style={styles.sizeChartCell}>S</Text>
                            <Text style={styles.sizeChartCell}>39.0</Text>
                            <Text style={styles.sizeChartCell}>26.8</Text>
                            <Text style={styles.sizeChartCell}>16.5</Text>
                          </View>

                          <View style={styles.sizeChartTableRow}>
                            <Text style={styles.sizeChartCell}>M</Text>
                            <Text style={styles.sizeChartCell}>41.0</Text>
                            <Text style={styles.sizeChartCell}>27.8</Text>
                            <Text style={styles.sizeChartCell}>17.3</Text>
                          </View>

                          <View style={styles.sizeChartTableRow}>
                            <Text style={styles.sizeChartCell}>L</Text>
                            <Text style={styles.sizeChartCell}>43.0</Text>
                            <Text style={styles.sizeChartCell}>28.8</Text>
                            <Text style={styles.sizeChartCell}>18.0</Text>
                          </View>

                          <View style={styles.sizeChartTableRow}>
                            <Text style={styles.sizeChartCell}>XL</Text>
                            <Text style={styles.sizeChartCell}>45.5</Text>
                            <Text style={styles.sizeChartCell}>30.0</Text>
                            <Text style={styles.sizeChartCell}>18.8</Text>
                          </View>

                          <View style={styles.sizeChartTableRow}>
                            <Text style={styles.sizeChartCell}>XXL</Text>
                            <Text style={styles.sizeChartCell}>48.0</Text>
                            <Text style={styles.sizeChartCell}>31.3</Text>
                            <Text style={styles.sizeChartCell}>19.8</Text>
                          </View>
                        </View>

                        <View style={styles.measurementGuideContainer}>
                          <Text style={styles.measurementGuideTitle}>
                            How to measure yourself
                          </Text>
                          <Image
                            source={require("@/assets/images/measureReference.png")}
                            style={styles.measurementGuideImage}
                            resizeMode="contain"
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Refund Policy Section */}
                  <View style={styles.sectionContainer}>
                    <TouchableOpacity
                      style={styles.sectionHeader}
                      onPress={() => toggleSection("refund")}
                    >
                      <Text style={styles.sectionTitle}>Refund Policy</Text>
                      <AntDesign
                        name={expandedSection === "refund" ? "up" : "down"}
                        size={18}
                        color="#666"
                      />
                    </TouchableOpacity>

                    {expandedSection === "refund" && (
                      <View style={styles.refundPolicyContainer}>
                        <View style={styles.refundPolicyItem}>
                          <View style={styles.refundPolicyIcon}>
                            <AntDesign name="calendar" size={20} color="#000" />
                          </View>
                          <View style={styles.refundPolicyContent}>
                            <Text style={styles.refundPolicyTitle}>
                              7-Day Returns
                            </Text>
                            <Text style={styles.refundPolicyText}>
                              Return or exchange within 7 days from the
                              delivered date.
                            </Text>
                          </View>
                        </View>

                        <View style={styles.refundPolicyItem}>
                          <View style={styles.refundPolicyIcon}>
                            <AntDesign name="tag" size={20} color="#000" />
                          </View>
                          <View style={styles.refundPolicyContent}>
                            <Text style={styles.refundPolicyTitle}>
                              Original Condition
                            </Text>
                            <Text style={styles.refundPolicyText}>
                              Items must be returned unworn, undamaged and with
                              all tags attached.
                            </Text>
                          </View>
                        </View>

                        <View style={styles.refundPolicyItem}>
                          <View style={styles.refundPolicyIcon}>
                            <AntDesign
                              name="creditcard"
                              size={20}
                              color="#000"
                            />
                          </View>
                          <View style={styles.refundPolicyContent}>
                            <Text style={styles.refundPolicyTitle}>
                              Refund Method
                            </Text>
                            <Text style={styles.refundPolicyText}>
                              Refunds will be issued to the original payment
                              method within 7-10 business days.
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity style={styles.viewPolicyButton}>
                          <Text style={styles.viewPolicyButtonText}>
                            View Full Policy
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>

                  {/* Similar Products */}
                  <Text style={styles.similarProductsTitle}>
                    People Also Liked:
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {similarProducts.map((product: ProductRow) => (
                      <TouchableOpacity
                        key={product.id}
                        style={styles.similarProductCard}
                        onPress={() => {
                          router.push({
                            pathname: "/products/details",
                            params: {
                              userId,
                              productId: productId,
                            },
                          });
                          router.replace({
                            pathname: "/products/details",
                            params: {
                              userId,
                              productId: product.id,
                            },
                          });
                        }}
                      >
                        <Image
                          source={{ uri: product.images[0] }}
                          style={styles.similarProductImage}
                        />
                        <Text style={styles.similarProductTitle}>
                          {product.label}
                        </Text>
                        <Text style={styles.similarProductPrice}>
                          ₹{product.price.default}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </ScrollView>
            )}
          </>
        )}
        <BookmarkDrawer />
        <ClosetDrawer />
      </View>
      <SignInModal
        visible={signInModalVisible}
        onClose={() => setSignInModalVisible(false)}
        title={signInModalConfig.title}
        message={signInModalConfig.message}
        showSignUp={signInModalConfig.showSignUp}
        showSignIn={signInModalConfig.showSignIn}
        showCancel={signInModalConfig.showCancel}
      />
    </CartProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    position: "absolute",
    top: 14,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerButton: {
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 100,
    padding: 11,
  },
  productImage: {
    width: "100%",
    height: 500,
    resizeMode: "cover",
  },
  productInfo: {
    padding: 16,
  },
  brandSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  brandInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandLogo: {
    width: 30,
    height: 30,
    padding: 4,
    borderRadius: 15,
    marginRight: 8,
    resizeMode: "contain",
  },
  brandName: {
    fontSize: 20,
    fontWeight: "bold",
  },
  bookmarkButton: {
    padding: 8,
  },
  titlePriceSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  productTitle: {
    fontSize: 20,
    fontWeight: "600",
    flex: 1,
    marginRight: 16,
  },
  priceContainer: {
    alignItems: "flex-end",
  },
  salePrice: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FF0000",
  },
  originalPrice: {
    fontSize: 16,
    textDecorationLine: "line-through",
    color: "#666",
  },
  ratingContainer: {
    flexDirection: "row",
    marginVertical: 8,
  },
  description: {
    color: "#666",
    marginVertical: 8,
  },
  sizeQuantityContainer: {
    marginVertical: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  sizeSelector: {
    marginBottom: 16,
  },
  sizeButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  selectedSizeButton: {
    backgroundColor: "#000",
  },
  sizeButtonText: {
    fontSize: 14,
  },
  selectedSizeButtonText: {
    color: "#fff",
  },
  quantitySelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 8,
    width: 36,
    alignItems: "center",
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
  quantityText: {
    fontSize: 18,
    marginHorizontal: 16,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 16,
    gap: 10,
  },
  addToCartButton: {
    backgroundColor: "#000",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    flex: 1,
  },
  addToCartButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  visitSiteButton: {
    backgroundColor: "#0066CC",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    flex: 1,
  },
  visitSiteButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  visitSiteIcon: {
    marginRight: 8,
  },
  similarProductsTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginVertical: 16,
  },
  similarProductCard: {
    width: 150,
    marginRight: 16,
  },
  similarProductImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
  },
  similarProductTitle: {
    fontSize: 14,
    marginTop: 8,
  },
  similarProductPrice: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 4,
  },
  similarProductRating: {
    flexDirection: "row",
    marginTop: 4,
  },
  drawerContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  drawer: {
    backgroundColor: "white",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    maxHeight: "80%",
  },
  drawerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  closeButton: {
    fontSize: 34,
    color: "#000",
    fontWeight: "300",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
    color: "#000",
  },
  collectionsContainer: {
    maxHeight: 300,
  },
  collectionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  collectionImage: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 12,
  },
  collectionName: {
    flex: 1,
    fontSize: 14,
    color: "#000",
  },
  collectionCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#E5E5E5",
    justifyContent: "center",
    alignItems: "center",
  },
  collectionCheckboxSelected: {
    borderColor: "#000",
  },
  checkboxDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#000",
  },
  addClosetButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  plusIcon: {
    fontSize: 20,
    marginRight: 8,
    color: "#000",
  },
  addClosetButtonText: {
    fontSize: 14,
    color: "#000",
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
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginBottom: 8,
  },
  closetNameInput: {
    height: 44,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#000",
  },
  coverImagesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  coverImageItem: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#000",
  },
  selectedCoverImage: {
    borderColor: "#000",
  },
  coverImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  coverPhotoContainer: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 8,
    backgroundColor: "#F5F5F5",
  },
  mainCoverPhoto: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  thumbnailsContainer: {
    marginTop: 16,
  },
  thumbnailsContent: {
    paddingBottom: 8,
    gap: 8,
  },
  thumbnailItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    position: "relative",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  checkmarkOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
  doneButton: {
    backgroundColor: "#0F172A",
    borderRadius: 25,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  drawerContent: {},
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  // Reviews section styles
  sectionContainer: {
    marginVertical: 16,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 8,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F9F9F9",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  reviewsContainer: {
    padding: 16,
  },
  reviewsSummary: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  reviewsRating: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewsRatingNumber: {
    fontSize: 32,
    fontWeight: "700",
    marginRight: 16,
  },
  reviewsRatingStars: {
    alignItems: "center",
  },
  reviewsCount: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  reviewItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  reviewUserInfo: {
    flex: 1,
  },
  reviewUserName: {
    fontSize: 14,
    fontWeight: "600",
  },
  reviewDate: {
    fontSize: 12,
    color: "#666",
  },
  reviewRating: {
    flexDirection: "row",
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 20,
    color: "#333",
  },
  viewAllButton: {
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 8,
    marginTop: 8,
  },
  viewAllButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  // Refund policy styles
  refundPolicyContainer: {
    padding: 16,
  },
  refundPolicyItem: {
    flexDirection: "row",
    marginBottom: 16,
  },
  refundPolicyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  refundPolicyContent: {
    flex: 1,
  },
  refundPolicyTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  refundPolicyText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  viewPolicyButton: {
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 8,
    marginTop: 8,
  },
  viewPolicyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  // Size Chart styles
  sizeChartContainer: {
    padding: 16,
  },
  sizeChartTabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
    marginBottom: 16,
  },
  sizeChartTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  sizeChartTabActive: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: "#000",
  },
  sizeChartTabText: {
    fontSize: 14,
    color: "#666",
  },
  sizeChartTabTextActive: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  sizeChartTableContainer: {
    marginBottom: 24,
  },
  sizeChartTableHeader: {
    flexDirection: "row",
    backgroundColor: "#F5F5F5",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  sizeChartHeaderCell: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  sizeChartTableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  sizeChartCell: {
    flex: 1,
    fontSize: 14,
    textAlign: "center",
    color: "#333",
  },
  measurementGuideContainer: {
    marginTop: 16,
    alignItems: "center",
  },
  measurementGuideTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
  },
  measurementGuideImage: {
    width: "100%",
    height: 250,
  },
  imageSliderContainer: {
    width: "100%",
    height: 500,
  },
  productImageSlider: {
    width: Dimensions.get("window").width,
    height: 500,
    resizeMode: "cover",
  },
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 10,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ccc",
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: "#000",
  },
});
