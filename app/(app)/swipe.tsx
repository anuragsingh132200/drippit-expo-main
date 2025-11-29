"use client";
import { Endpoints } from "@/constants/Endpoints";
import type { ProductRow } from "@/constants/Types";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  Animated,
  PanResponder,
  Modal,
  Text,
  Image,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Pressable,
  ImageBackground,
  Dimensions,
  TouchableWithoutFeedback,
  Alert,
} from "react-native";
import { useSession } from "@/context/ctx";
import { router } from "expo-router";
import MultiSlider from "@ptomasroos/react-native-multi-slider";
import { CartProvider, useCart } from "@/context/CartContext";
import { useBrands } from "@/hooks/useBrands";
import useFilterProducts from "@/hooks/useFilterProducts";
import { Animated as RNAnimated } from "react-native";
import SignInModal from "@/components/SignInModal";
import TutorialOverlay from "@/components/TutorialOverlay";
import { TutorialService } from "@/services/local";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;

// Update the constants at the top of the file to ensure consistent grid layout
const GRID_PADDING = 12; // Slightly reduced padding
const NUM_COLUMNS = 4; // Ensure 4 columns
const GAP_SIZE = 8; // Reduced gap size
const CIRCLE_SIZE =
  (SCREEN_WIDTH - 2 * GRID_PADDING - (NUM_COLUMNS - 1) * GAP_SIZE) /
  NUM_COLUMNS;

interface BackswipePopupProps {
  visible: boolean;
  onClose: () => void;
}

const BackswipePopup: React.FC<BackswipePopupProps> = ({
  visible,
  onClose,
}) => {
  const opacity = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 5000);

      return () => clearTimeout(timer);
    } else {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, opacity, onClose]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.popupContainer, { opacity }]}>
      <Text style={styles.popupText}>"You can't swipe back now"</Text>
    </Animated.View>
  );
};

export default function Home() {
  const { session, user, isGuest } = useSession();
  const userId = user?.public_id;
  const {
    cart,
    addToCart,
    filters,
    setFilters,
    searchText,
    setSearchText,
    setProducts,
    searchResults,
    quantities,
    selectedSizes,
  } = useCart();

  // Pending filters state for modal editing
  const [pendingFilters, setPendingFilters] = useState(filters);
  const [mainFilterModalVisible, setMainFilterModalVisible] = useState(false);
  const [currentFilterModal, setCurrentFilterModal] = useState<string | null>(
    null
  );

  // When opening a filter modal, copy filters to pendingFilters
  useEffect(() => {
    if (mainFilterModalVisible || currentFilterModal) {
      setPendingFilters(filters);
    }
  }, [mainFilterModalVisible, currentFilterModal]);

  const [swiped, setSwiped] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cache, setCache] = React.useState({} as any);
  const [currentToken, setCurrentToken] = useState(session);
  const position = useRef(new Animated.ValueXY()).current;
  const [db, setDb] = useState<Array<ProductRow>>([]);
  const { brands, loading: brandsLoading, error: brandsError } = useBrands();
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [backswipe, setBackSwipe] = useState(true);
  const [showPopup, setShowPopup] = useState(false);
  const [savedItems, setSavedItems] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [allSavedClosetId, setAllSavedClosetId] = useState<string | null>(null);
  const [lastSwipedProduct, setLastSwipedProduct] = useState<ProductRow | null>(
    null
  );
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  // Create a ref to track if we need to fetch data
  const shouldFetchRef = useRef(true);

  // Tutorial state
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialChecked, setTutorialChecked] = useState(false);

  // Add animated values for next card transitions
  const nextCardScale = useRef(new Animated.Value(0.95)).current;
  const nextCardTop = useRef(new Animated.Value(10)).current;

  // State for guest sign-in modal
  const [signInModalVisible, setSignInModalVisible] = useState(false);
  const [signInModalConfig, setSignInModalConfig] = useState({
    title: "Sign In Required",
    message: "Please create an account or sign in to access this feature.",
    showSignUp: true,
    showSignIn: true,
    showCancel: true,
  });

  // State for Add to Closet modal
  const [addToClosetModalVisible, setAddToClosetModalVisible] = useState(false);
  const [selectedProductForCloset, setSelectedProductForCloset] =
    useState<ProductRow | null>(null);
  const [selectedClosetId, setSelectedClosetId] = useState<string | null>(null);
  const [searchClosetQuery, setSearchClosetQuery] = useState("");
  const [userClosets, setUserClosets] = useState<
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
  const [createNewClosetModalVisible, setCreateNewClosetModalVisible] =
    useState(false);
  const [newClosetName, setNewClosetName] = useState("");
  const [selectedCoverImage, setSelectedCoverImage] = useState("");

  const coverImages = [
    "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
    "https://www.marthastewart.com/thmb/rqfbC2qhg1vvOrG7uPf_FMgHJqw=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/stylish-ideas-make-the-most-out-of-small-closet-getty-1023-b5e35e9c08904d03bad669d5155e32dc.jpg",
    "https://img.freepik.com/free-photo/wardrobe-renovation-concept_23-2149190370.jpg?semt=ais_hybrid&w=740",
    "https://www.housedigest.com/img/gallery/what-is-the-difference-between-wardrobe-and-closet/l-intro-1615922152.jpg",
  ];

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

  // Check tutorial status on component mount
  useEffect(() => {
    const checkTutorialStatus = async () => {
      if (!tutorialChecked) {
        const tutorialShown = await TutorialService.isTutorialShown();
        setShowTutorial(!tutorialShown);
        setTutorialChecked(true);
      }
    };

    checkTutorialStatus();
  }, [tutorialChecked]);

  // In the initial data loading useEffect, add logs for random product fallback
  /////////  NOTE: Test everthing on a mobile device, not on web (better to test on both) //////////////
  useEffect(() => {
    // Allow guest users to load data without session
    if (!session && !isGuest) return; // Guard: do not run if not authenticated and not guest
    if (shouldFetchRef.current) {
      setIsLoading(true);

      if (isGuest) {
        // For guest users, fetch random products without authentication
        fetchRandomProducts()
          .then(() => {
            setInitialLoadComplete(true);
          })
          .finally(() => {
            setIsLoading(false);
            shouldFetchRef.current = false;
          });
      } else {
        // For authenticated users, fetch products and user data in parallel
        Promise.all([
          axios
            .get(`${Endpoints.EXTERNAL_PRODUCTS_RETRIEVE_URL}/${userId}`, {
              headers: {
                "x-access-token": currentToken,
                Authentication: `Basic ${currentToken}`,
              },
            })
            .then((res) => {
              const products = res.data || [];
              return products;
            })
            .catch((error) => {
              return [];
            }),
          axios
            .get(`${Endpoints.USERS_RETRIEVE_USER}/${userId}`, {
              headers: {
                "x-access-token": currentToken,
                Authentication: `Basic ${currentToken}`,
              },
            })
            .then((res) => {
              return res.data;
            })
            .catch((error) => {
              return null;
            }),
        ])
          .then(([products, userData]) => {
            if (products && products.length > 0 && products[0]?.label) {
            } else if (products && products.length > 0) {
            } else {
            }
            setDb(products);
            if (userData) {
              setCache(userData);
              const ccId = userData.response?.currentClosetId;
              if (ccId) {
                console.info("🏠 Current closet found: " + ccId);
              } else {
                console.warn(
                  "🏠 Current closet does not exist - creating new one"
                );
                console.info("Creating current closet...");
                axios
                  .post(
                    Endpoints.CLOSETS_CREATE_CLOSET + `/${userId}`,
                    {
                      label: userData.email,
                      meta: { COVER_IMAGE_DOES_NOT_EXIST: true },
                    },
                    {
                      headers: {
                        "x-access-token": currentToken,
                        Authentication: `Basic ${currentToken}`,
                      },
                    }
                  )
                  .then((currentCloset_res) => {
                    const currentCloset = currentCloset_res.data;
                    axios
                      .post(
                        Endpoints.USERS_UPDATE_USER + `/${userId}`,
                        {
                          currentClosetId: currentCloset.id,
                        },
                        {
                          headers: {
                            "x-access-token": currentToken,
                            Authentication: `Basic ${currentToken}`,
                          },
                        }
                      )
                      .then((res) => {
                        setCache(res.data);
                      })
                      .catch((error) => {
                        if (error.response && error.response.status === 500) {
                          Alert.alert(
                            "Connection Error",
                            "Unable to update your profile. Please try signing in again.",
                            [
                              {
                                text: "OK",
                                onPress: () => {
                                  router.replace("/sign-in");
                                },
                              },
                            ]
                          );
                        }
                      });
                  })
                  .catch((error) => {
                    if (error.response && error.response.status === 500) {
                      Alert.alert(
                        "Connection Error",
                        "Unable to create your closet. Please try signing in again.",
                        [
                          {
                            text: "OK",
                            onPress: () => {
                              router.replace("/sign-in");
                            },
                          },
                        ]
                      );
                    }
                  });
              }
            }
            setInitialLoadComplete(true);
          })
          .finally(() => {
            setIsLoading(false);
            shouldFetchRef.current = false;
          });
      }
    }
  }, [userId, currentToken, session, isGuest]);

  useEffect(() => {
    const fetchAllSavedCloset = async () => {
      // Skip for guest users as they don't have closets
      if (isGuest) return;

      try {
        const res = await axios.get(
          Endpoints.CLOSETS_RETRIEVE_CLOSETS + `/${userId}`
        );
        const allSavedCloset = res.data.find(
          (closet: any) => closet.label === "All Saved"
        );
        if (allSavedCloset) {
          setAllSavedClosetId(allSavedCloset.id);
        } else {
        }
        // Set all user closets for the modal with a default cover image like details.tsx
        const closetsWithDefaultImage = res.data.map((closet: any) => ({
          ...closet,
          meta: {
            ...(closet.meta || {}),
            coverImage:
              (closet.meta && closet.meta.coverImage) ||
              "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
          },
        }));
        setUserClosets(closetsWithDefaultImage);
      } catch (error: any) {
        // Handle 500 error gracefully
        if (error.response && error.response.status === 500) {
          Alert.alert(
            "Connection Error",
            "Unable to load your data. Please try signing in again.",
            [
              {
                text: "OK",
                onPress: () => {
                  // Redirect back to login page
                  router.replace("/sign-in");
                },
              },
            ]
          );
        }
      }
    };

    fetchAllSavedCloset();
  }, [userId, isGuest]);

  const handleTutorialComplete = () => {
    setShowTutorial(false);
  };

  const handleSkipTutorial = () => {
    setShowTutorial(false);
  };

  const handleBookmark = async (productId: string) => {
    if (isGuest) {
      // Show sign-in modal for guest users
      showSignInModal({
        title: "Sign Up Required",
        message: "Please create an account to save items to your closet.",
        showSignUp: true,
        showSignIn: true,
        showCancel: true,
      });
      return;
    }

    // Find the product to save
    const productToSave = filteredProducts.find((p) => p.id === productId);
    if (!productToSave) return;

    // Set the selected product and show the modal
    setSelectedProductForCloset(productToSave);
    setSelectedClosetId(allSavedClosetId); // Default to "All Saved"
    setAddToClosetModalVisible(true);
  };

  const handleSaveToCloset = async () => {
    if (!selectedProductForCloset || !selectedClosetId) return;

    try {
      const res = await axios.get(
        Endpoints.CLOSETS_RETRIEVE_CLOSET + `${selectedClosetId}`
      );
      const currentWishlistIds = res.data.wishlistIds || [];

      // Check if the product is already in the wishlist
      const isAlreadySaved = currentWishlistIds.includes(
        selectedProductForCloset.id
      );

      // If it's already saved, remove it; otherwise, add it
      const updatedWishlistIds = isAlreadySaved
        ? currentWishlistIds.filter(
            (id: string) => id !== selectedProductForCloset.id
          )
        : [...currentWishlistIds, selectedProductForCloset.id];

      await axios.patch(
        Endpoints.CLOSETS_UPDATE_CLOSET + `${selectedClosetId}`,
        {
          ...res.data,
          meta: JSON.stringify(res.data.meta), // Convert meta to JSON string
          wishlistId: updatedWishlistIds,
        }
      );

      // Update local state to reflect changes
      setSavedItems(updatedWishlistIds);

      // Close the modal
      setAddToClosetModalVisible(false);
      setSelectedProductForCloset(null);
      setSelectedClosetId(null);
    } catch (error: any) {
      if (error.response && error.response.status === 500) {
        Alert.alert(
          "Connection Error",
          "Unable to save this item. Please try signing in again.",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/sign-in");
              },
            },
          ]
        );
      }
    }
  };

  const handleCreateNewCloset = async () => {
    if (!newClosetName.trim()) return;

    try {
      const res = await axios.post(
        Endpoints.CLOSETS_CREATE_CLOSET + `/${userId}`,
        {
          label: newClosetName,
          meta: { coverImage: selectedCoverImage || coverImages[0] },
        },
        {
          headers: {
            "x-access-token": currentToken,
            Authentication: `Basic ${currentToken}`,
          },
        }
      );

      // Add the new closet to the list
      setUserClosets([...userClosets, res.data]);

      // Select the new closet
      setSelectedClosetId(res.data.id);

      // Close the create modal and reopen Add-to-Closet like details.tsx flow
      setCreateNewClosetModalVisible(false);
      setAddToClosetModalVisible(true);
      setNewClosetName("");
      setSelectedCoverImage("");
    } catch (error: any) {
      console.error("Error creating closet:", error);
    }
  };

  useEffect(() => {
    const fetchSavedItems = async () => {
      // Skip for guest users as they don't have saved items
      if (isGuest || !allSavedClosetId) return;

      try {
        const res = await axios.get(
          Endpoints.CLOSETS_RETRIEVE_CLOSET + `${allSavedClosetId}`
        );
        setSavedItems(res.data.wishlistIds || []);
      } catch (error: any) {
        if (error.response && error.response.status === 500) {
          Alert.alert(
            "Connection Error",
            "Unable to load your saved items. Please try signing in again.",
            [
              {
                text: "OK",
                onPress: () => {
                  router.replace("/sign-in");
                },
              },
            ]
          );
        }
      }
    };

    fetchSavedItems();
  }, [allSavedClosetId, isGuest]);

  const filteredProducts = useFilterProducts(db, {
    selectedBrands: filters.selectedBrands,
    selectedProducts: filters.selectedProducts,
    selectedColors: filters.selectedColors,
    priceRange: filters.priceRange,
    isOnSale: filters.isOnSale,
  });

  useEffect(() => {
    setCurrentIndex(0);
    setSwiped([]);
  }, [
    filters.selectedBrands,
    filters.selectedProducts,
    filters.selectedColors,
    filters.priceRange.min,
    filters.priceRange.max,
    filters.isOnSale,
  ]);

  useEffect(() => {
    position.setValue({ x: 0, y: 0 });
  }, [currentIndex]);

  // Add smooth transition for next card when current index changes
  useEffect(() => {
    // Animate next card to center position
    Animated.parallel([
      Animated.spring(nextCardScale, {
        toValue: 1,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(nextCardTop, {
        toValue: 0,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
    ]).start();

    // Reset next card position for the new next card
    setTimeout(() => {
      nextCardScale.setValue(0.95);
      nextCardTop.setValue(10);
    }, 100);
  }, [currentIndex]);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-10deg", "0deg", "10deg"],
    extrapolate: "clamp",
  });

  const rotateAndTranslate = {
    transform: [{ rotate }, ...position.getTranslateTransform()],
  };

  // Add a new interpolation for card contrast/brightness when dragging
  const cardOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: [0.85, 1, 0.85],
    extrapolate: "clamp",
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH / 6, SCREEN_WIDTH / 4],
    outputRange: [0, 0, 1],
    extrapolate: "clamp",
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, -SCREEN_WIDTH / 6, 0],
    outputRange: [1, 0, 0],
    extrapolate: "clamp",
  });

  const likeScale = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH / 6, SCREEN_WIDTH / 4],
    outputRange: [0.8, 0.8, 3],
    extrapolate: "clamp",
  });

  const nopeScale = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, -SCREEN_WIDTH / 6, 0],
    outputRange: [3, 0.8, 0.8],
    extrapolate: "clamp",
  });

  const cartOpacity = position.y.interpolate({
    inputRange: [-SCREEN_HEIGHT / 4, -SCREEN_HEIGHT / 6, 0],
    outputRange: [1, 0, 0], // Changed to show only when threshold is reached
    extrapolate: "clamp",
  });

  const cartScale = position.y.interpolate({
    inputRange: [-SCREEN_HEIGHT / 4, -SCREEN_HEIGHT / 6, 0],
    outputRange: [3, 0, 0], // Changed to show only when threshold is reached
    extrapolate: "clamp",
  });

  // Add new interpolations for horizontal movement during vertical swipe
  const horizontalMovement = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: [1, 0, 1],
    extrapolate: "clamp",
  });

  // Combine vertical and horizontal movement for cart indicator
  const cartIndicatorOpacity = Animated.multiply(
    cartOpacity,
    Animated.subtract(1, horizontalMovement)
  );

  // Combine vertical and horizontal movement for like/dislike indicators
  const likeIndicatorOpacity = Animated.multiply(
    likeOpacity,
    Animated.subtract(1, cartOpacity)
  );

  const nopeIndicatorOpacity = Animated.multiply(
    nopeOpacity,
    Animated.subtract(1, cartOpacity)
  );

  // Add a threshold for cart visibility
  const cartThreshold = position.y.interpolate({
    inputRange: [-SCREEN_HEIGHT / 4, -SCREEN_HEIGHT / 6],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  // I dont know what this does
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event(
      [null, { dx: position.x, dy: position.y }],
      {
        useNativeDriver: false,
      }
    ),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > SCREEN_WIDTH * 0.25) {
        // Pre-load the next card before animation completes
        const nextCardIndex = currentIndex + 1;
        const currentItem = filteredProducts[currentIndex];

        // Safety check: ensure currentItem exists
        if (!currentItem) {
          return;
        }

        // Store the last swiped product
        setLastSwipedProduct(currentItem);

        Animated.spring(position, {
          toValue: { x: SCREEN_WIDTH + 100, y: gesture.dy },
          useNativeDriver: false,
        }).start(() => {
          // Reset position first before updating state
          position.setValue({ x: 0, y: 0 });

          // Add current card to swiped array
          setSwiped((prev) => [...prev, currentItem.id]);

          // Update index after animation completes and position is reset
          setCurrentIndex(nextCardIndex);
          setBackSwipe(true);
        });

        // Make API call in background (does not block UI) - only for authenticated users
        if (!isGuest) {
          setTimeout(() => {
            axios
              .post(
                Endpoints.DECISIONS_CREATE_DECISION + userId,
                {
                  productId: currentItem.id,
                  meta: {},
                  response: 1,
                },
                {
                  headers: {
                    "x-access-token": currentToken,
                    Authentication: `Basic ${currentToken}`,
                  },
                }
              )
              .then(() => {})
              .catch((error) => {});
          }, 0);
        }
      } else if (gesture.dx < -SCREEN_WIDTH * 0.25) {
        setBackSwipe(true);

        // Pre-load the next card before animation completes
        const nextCardIndex = currentIndex + 1;
        const currentItem = filteredProducts[currentIndex];

        // Safety check: ensure currentItem exists
        if (!currentItem) {
          return;
        }

        // Store the last swiped product
        setLastSwipedProduct(currentItem);

        Animated.spring(position, {
          toValue: { x: -SCREEN_WIDTH - 100, y: gesture.dy },
          useNativeDriver: false,
        }).start(() => {
          // Reset position first before updating state
          position.setValue({ x: 0, y: 0 });

          // Add current card to swiped array
          setSwiped((prev) => [...prev, currentItem.id]);

          // Update index after animation completes and position is reset
          setCurrentIndex(nextCardIndex);
        });

        // Make API call in background (does not block UI) - only for authenticated users
        if (!isGuest) {
          setTimeout(() => {
            axios
              .post(
                Endpoints.DECISIONS_CREATE_DECISION + userId,
                {
                  productId: currentItem.id,
                  meta: {},
                  response: -1,
                },
                {
                  headers: {
                    "x-access-token": currentToken,
                    Authentication: `Basic ${currentToken}`,
                  },
                }
              )
              .then(() => {})
              .catch((error) => {});
          }, 0);
        }
      } else if (gesture.dy < -SCREEN_HEIGHT * 0.25) {
        // if (isGuest) {
        //   // Show sign-in modal for guest users
        //   showSignInModal({
        //     title: 'Sign Up Required',
        //     message: 'Please create an account to add items to your cart.',
        //     showSignUp: true,
        //     showSignIn: true,
        //     showCancel: true,
        //   });
        // }
        setBackSwipe(true);

        // Pre-load the next card before animation completes
        const nextCardIndex = currentIndex + 1;
        const currentItem = filteredProducts[currentIndex];

        // Safety check: ensure currentItem exists
        if (!currentItem) {
          return;
        }

        addToCart(currentItem);

        // Animate card off screen (no need to wait for callback)
        Animated.spring(position, {
          toValue: { x: gesture.dx, y: -SCREEN_HEIGHT - 250 },
          useNativeDriver: false,
        }).start();

        // Optimistically update UI state immediately
        position.setValue({ x: 0, y: 0 });
        setSwiped((prev) => [...prev, currentItem.id]);
        setCurrentIndex(nextCardIndex);

        // Make API call in background (does not block UI) - only for authenticated users
        if (!isGuest) {
          setTimeout(() => {
            axios
              .post(
                Endpoints.DECISIONS_CREATE_DECISION + userId,
                {
                  productId: currentItem.id,
                  meta: {},
                  response: 0, // or another value for up swipe
                },
                {
                  headers: {
                    "x-access-token": currentToken,
                    Authentication: `Basic ${currentToken}`,
                  },
                }
              )
              .then(() => {})
              .catch((error) => {});
          }, 0);
        }
      } else {
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          useNativeDriver: false,
        }).start();
      }
    },
  });

  const renderSearchPopup = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isSearchFocused}
      onRequestClose={() => setIsSearchFocused(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.centeredSearchPopup}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Search</Text>
            <TouchableOpacity
              onPress={() => {
                setIsLoading(true);
                setSearchText("");

                if (isGuest) {
                  showSignInModal({
                    title: "Sign Up Required",
                    message:
                      "Please create an account to use the search feature.",
                    showSignIn: true,
                    showSignUp: true,
                    showCancel: true,
                  });
                  setIsLoading(false);
                  setIsSearchFocused(false);
                } else {
                  // Fetch products with fallback to random products if empty
                  axios
                    .get(
                      `${Endpoints.EXTERNAL_PRODUCTS_RETRIEVE_URL}/${userId}?limit=50`,
                      {
                        headers: {
                          "x-access-token": currentToken,
                          Authentication: `Basic ${currentToken}`,
                        },
                      }
                    )
                    .then((res) => {
                      const products = res.data || [];
                      setDb(products);
                      setIsLoading(false);
                    })
                    .catch((err) => {
                      setDb([]);
                      setIsLoading(false);
                    });
                  setIsSearchFocused(false);
                }
              }}
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <View style={styles.searchContainer}>
            {/* Removed the leftmost search icon */}
            <TextInput
              style={styles.searchInput}
              placeholder="Search"
              placeholderTextColor="#999"
              autoFocus={true}
              value={searchText}
              onChangeText={setSearchText}
            />
            <View
              style={{
                width: 1,
                height: 24,
                backgroundColor: "#ddd",
                marginHorizontal: 8,
              }}
            />
            <TouchableOpacity
              style={styles.searchButton}
              onPress={() => {
                setIsLoading(true);
                if (searchText != "") {
                  if (isGuest) {
                    showSignInModal({
                      title: "Sign Up Required",
                      message:
                        "Please create an account to use the search feature.",
                      showSignIn: true,
                      showSignUp: true,
                      showCancel: true,
                    });
                    setIsLoading(false);
                    setIsSearchFocused(false);
                  } else {
                    axios
                      .post(Endpoints.SEARCH_CREATE_SEARCH, {
                        query: searchText,
                      })
                      .then((res) => {
                        setDb(res.data.ai);
                      })
                      .catch((error) => {})
                      .finally(() => {
                        setIsLoading(false);
                        setIsSearchFocused(false);
                        setProducts(
                          useFilterProducts(searchResults, {
                            selectedBrands: filters.selectedBrands,
                            selectedProducts: filters.selectedProducts,
                            selectedColors: filters.selectedColors,
                            priceRange: filters.priceRange,
                            isOnSale: filters.isOnSale,
                          })
                        );
                      });
                  }
                } else {
                  setIsLoading(false);
                  setIsSearchFocused(false);
                }
              }}
            >
              {/* Replaced "Go" text with search icon */}
              <Ionicons name="search" size={20} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalScrollView}>
            <Text style={styles.trendingTitle}>Trending</Text>
            <View style={styles.trendingGrid}>
              {["Mini Skirts", "Black Mini Dress", "Casual athleisure"].map(
                (item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.trendingItem}
                    onPress={() => {
                      setSearchText(item);
                      if (isGuest) {
                        showSignInModal({
                          title: "Sign Up Required",
                          message:
                            "Please create an account to use the search feature.",
                          showSignIn: true,
                          showSignUp: true,
                          showCancel: true,
                        });
                        setIsLoading(false);
                        setIsSearchFocused(false);
                      } else {
                        axios
                          .post(Endpoints.SEARCH_CREATE_SEARCH, {
                            query: searchText,
                          })
                          .then((res) => {
                            setDb(res.data.ai);
                          })
                          .catch((error) => {})
                          .finally(() => {
                            setIsLoading(false);
                            setIsSearchFocused(false);
                          });
                      }
                    }}
                  >
                    <Ionicons name="search-outline" size={16} color="#666" />
                    <Text style={styles.trendingItemText}>{item}</Text>
                  </TouchableOpacity>
                )
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const renderMainFilterModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={mainFilterModalVisible}
      onRequestClose={() => {
        requestAnimationFrame(() => {
          setMainFilterModalVisible(false);
        });
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Filters</Text>
            <TouchableOpacity
              onPress={() => {
                requestAnimationFrame(() => {
                  setMainFilterModalVisible(false);
                });
              }}
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScrollView}>
            {["Brands", "Price Range", "Product Type", "Color", "On Sale"].map(
              (option, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.filterOption,
                    (option === "Brands" &&
                      pendingFilters.selectedBrands.length > 0) ||
                    (option === "Price Range" &&
                      (pendingFilters.priceRange.min > 0 ||
                        pendingFilters.priceRange.max < 10000)) ||
                    (option === "Product Type" &&
                      pendingFilters.selectedProducts.length > 0) ||
                    (option === "Color" &&
                      pendingFilters.selectedColors.length > 0) ||
                    (option === "On Sale" && pendingFilters.isOnSale)
                      ? { backgroundColor: "#161515" }
                      : null,
                  ]}
                  onPress={() => {
                    setCurrentFilterModal(
                      option.toLowerCase().replace(" ", "-")
                    );
                  }}
                >
                  <Text
                    style={[
                      styles.filterOptionText,
                      (option === "Brands" &&
                        pendingFilters.selectedBrands.length > 0) ||
                      (option === "Price Range" &&
                        (pendingFilters.priceRange.min > 0 ||
                          pendingFilters.priceRange.max < 10000)) ||
                      (option === "Product Type" &&
                        pendingFilters.selectedProducts.length > 0) ||
                      (option === "Color" &&
                        pendingFilters.selectedColors.length > 0) ||
                      (option === "On Sale" && pendingFilters.isOnSale)
                        ? { color: "#fff" }
                        : null,
                    ]}
                  >
                    {option}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={24}
                    color={
                      (option === "Brands" &&
                        pendingFilters.selectedBrands.length > 0) ||
                      (option === "Price Range" &&
                        (pendingFilters.priceRange.min > 0 ||
                          pendingFilters.priceRange.max < 10000)) ||
                      (option === "Product Type" &&
                        pendingFilters.selectedProducts.length > 0) ||
                      (option === "Color" &&
                        pendingFilters.selectedColors.length > 0) ||
                      (option === "On Sale" && pendingFilters.isOnSale)
                        ? "#fff"
                        : "#333"
                    }
                  />
                </TouchableOpacity>
              )
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setFilters({
                  selectedBrands: [],
                  selectedProducts: [],
                  selectedColors: [],
                  priceRange: { min: 0, max: 10000 },
                  isOnSale: false,
                });
                setMainFilterModalVisible(false);
              }}
            >
              <Text style={styles.clearButtonText}>Clear Filters</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => {
                setMainFilterModalVisible(false);
              }}
            >
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderFilterModal = (title: string, content: React.ReactNode) => (
    <Modal
      animationType="fade"
      transparent={true}
      style={{ flex: 1 }}
      visible={currentFilterModal === title.toLowerCase().replace(" ", "-")}
      onRequestClose={() => {
        requestAnimationFrame(() => {
          setCurrentFilterModal(null);
        });
      }}
    >
      <View style={styles.modalOverlay}>
        <View
          style={
            title === "Price Range"
              ? [
                  styles.modalContent,
                  { width: 340, maxHeight: 420, alignSelf: "center" },
                ]
              : styles.modalContent
          }
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity
              onPress={() => {
                requestAnimationFrame(() => {
                  setCurrentFilterModal(null);
                });
              }}
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          {/* /////////// THIS NEED TO BE FIXED FOR MOBILE  ////////////  */}
          <View style={{ marginBottom: 50 }}>
            <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
              <TouchableOpacity>
                <TouchableWithoutFeedback>{content}</TouchableWithoutFeedback>
              </TouchableOpacity>
            </ScrollView>
          </View>
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                requestAnimationFrame(() => {
                  setPendingFilters({
                    selectedBrands: [],
                    selectedProducts: [],
                    selectedColors: [],
                    priceRange: { min: 0, max: 10000 },
                    isOnSale: false,
                  });
                });
              }}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => {
                requestAnimationFrame(() => {
                  setFilters({ ...pendingFilters }); // Apply only on Done
                  setCurrentFilterModal(null);
                });
              }}
            >
              <Text style={styles.applyButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderBrandsContent = () => (
    <View style={styles.filterGrid}>
      {brands.map((brand) => (
        <TouchableOpacity
          key={brand.name}
          style={[
            styles.filterGridItem,
            pendingFilters.selectedBrands.includes(brand.name) &&
              styles.selectedFilterItem,
          ]}
          onPress={() => {
            setPendingFilters({
              ...pendingFilters,
              selectedBrands: pendingFilters.selectedBrands.includes(brand.name)
                ? pendingFilters.selectedBrands.filter((b) => b !== brand.name)
                : [...pendingFilters.selectedBrands, brand.name],
            });
          }}
        >
          <View style={styles.brandImage}>
            <Image
              source={
                brand.meta?.PHOTO
                  ? { uri: brand.meta.PHOTO }
                  : require("@/assets/images/brand.png")
              }
              style={{ width: "100%", height: "100%", resizeMode: "contain" }}
            />
          </View>
          <Text style={styles.filterItemLabel} numberOfLines={1}>
            {brand.name}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderPriceRangeContent = () => (
    <View style={styles.priceRangeContainer}>
      <View style={styles.priceInputs}>
        <View style={styles.priceInputContainer}>
          <Text style={styles.priceLabel}>Min</Text>
          <View style={styles.priceInputWrapper}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.priceInput}
              value={pendingFilters.priceRange.min.toString()}
              onChangeText={(text) => {
                let value = Number.parseInt(text) || 0;
                value = Math.max(
                  0,
                  Math.min(value, 10000, pendingFilters.priceRange.max)
                );
                setPendingFilters({
                  ...pendingFilters,
                  priceRange: {
                    ...pendingFilters.priceRange,
                    min: value,
                  },
                });
              }}
              keyboardType="numeric"
            />
          </View>
        </View>
        <View style={styles.priceInputContainer}>
          <Text style={styles.priceLabel}>Max</Text>
          <View style={styles.priceInputWrapper}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.priceInput}
              value={pendingFilters.priceRange.max.toString()}
              onChangeText={(text) => {
                let value = Number.parseInt(text) || 0;
                value = Math.max(
                  pendingFilters.priceRange.min,
                  Math.min(value, 10000)
                );
                setPendingFilters({
                  ...pendingFilters,
                  priceRange: {
                    ...pendingFilters.priceRange,
                    max: value,
                  },
                });
              }}
              keyboardType="numeric"
            />
          </View>
        </View>
      </View>
      <View style={styles.sliderContainer}>
        <Text style={styles.sliderLabel}>
          Min: ₹{pendingFilters.priceRange.min}
        </Text>
        <MultiSlider
          values={[
            pendingFilters.priceRange.min,
            pendingFilters.priceRange.max,
          ]}
          sliderLength={SCREEN_WIDTH - 130}
          onValuesChange={(values: any) =>
            setPendingFilters({
              ...pendingFilters,
              priceRange: { min: values[0], max: values[1] },
            })
          }
          min={0}
          max={10000}
          step={100}
          allowOverlap={false}
          snapped
          containerStyle={styles.sliderContainerStyle}
          trackStyle={styles.sliderTrackStyle}
          selectedStyle={styles.sliderSelectedStyle}
          markerStyle={styles.sliderMarkerStyle}
        />
        <Text style={styles.sliderLabel}>
          Max: ₹{pendingFilters.priceRange.max}
        </Text>
      </View>
    </View>
  );

  const renderProductTypeContent = () => (
    <View style={styles.filterGrid}>
      {[
        { name: "JEANS", icon: "walk-outline" },
        { name: "NIGHTWEAR", icon: "bed-outline" },
        { name: "LINEN CLOTHING", icon: "shirt-outline" },
        { name: "SKIRTS", icon: "woman-outline" },
        { name: "LINGERIE", icon: "heart-outline" },
        { name: "BASICS", icon: "layers-outline" },
        { name: "JUMPSUITS", icon: "body-outline" },
        { name: "LOUNGEWEAR", icon: "home-outline" },
        { name: "SWEATERS & CARDIGANS", icon: "thermometer-outline" },
        { name: "SWIMWEAR & BEACHWEAR", icon: "sunny-outline" },
        { name: "BLAZERS & WAISTCOATS", icon: "business-outline" },
        { name: "JACKETS & COATS", icon: "snow-outline" },
        { name: "SOCKS & TIGHTS", icon: "footsteps-outline" },
        { name: "SPORT", icon: "barbell-outline" },
      ].map((product) => (
        <TouchableOpacity
          key={product.name}
          style={[
            styles.filterGridItem,
            pendingFilters.selectedProducts.includes(product.name) &&
              styles.selectedFilterItem,
          ]}
          onPress={() => {
            setPendingFilters({
              ...pendingFilters,
              selectedProducts: pendingFilters.selectedProducts.includes(
                product.name
              )
                ? pendingFilters.selectedProducts.filter(
                    (p) => p !== product.name
                  )
                : [...pendingFilters.selectedProducts, product.name],
            });
          }}
        >
          <View style={styles.iconContainer}>
            <Ionicons
              name={product.icon as keyof typeof Ionicons.glyphMap}
              size={24}
              color={
                pendingFilters.selectedProducts.includes(product.name)
                  ? "#FFFFFF"
                  : "#333333"
              }
            />
          </View>
          <Text style={styles.filterItemLabel} numberOfLines={1}>
            {product.name}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderColorContent = () => (
    <View style={styles.filterGrid}>
      {[
        "Blue",
        "Black",
        "Navy Blue",
        "Grey",
        "White",
        "Charcoal",
        "Green",
        "Beige",
        "Brown",
        "Olive",
        "Pink",
        "Off White",
        "Khaki",
        "Purple",
        "Cream",
        "Turquoise Blue",
        "Yellow",
        "Rust",
        "Peach",
        "Orange",
        "Lavender",
        "Maroon",
        "Red",
        "Coffee Brown",
        "Sea Green",
        "Mauve",
        "Grey Melange",
        "Burgundy",
        "Teal",
        "Mustard",
        "Lime Green",
        "Multi",
        "Tan",
        "Silver",
        "Coral",
        "Camel Brown",
        "Violet",
        "Taupe",
        "Rose",
        "Steel",
        "Magenta",
        "Nude",
        "Metallic",
        "Fluorescent Green",
        "Bronze",
        "Rose Gold",
        "Gold",
      ].map((color) => {
        const colorValue =
          color.toLowerCase() === "black"
            ? "#000000"
            : color.toLowerCase() === "white"
            ? "#FFFFFF"
            : color.toLowerCase() === "blue"
            ? "#0066CC"
            : color.toLowerCase() === "navy blue"
            ? "#000080"
            : color.toLowerCase() === "grey"
            ? "#808080"
            : color.toLowerCase() === "charcoal"
            ? "#36454F"
            : color.toLowerCase() === "green"
            ? "#008000"
            : color.toLowerCase() === "beige"
            ? "#F5F5DC"
            : color.toLowerCase() === "brown"
            ? "#964B00"
            : color.toLowerCase() === "olive"
            ? "#808000"
            : color.toLowerCase() === "pink"
            ? "#FFC0CB"
            : color.toLowerCase() === "off white"
            ? "#FAF9F6"
            : color.toLowerCase() === "khaki"
            ? "#C3B091"
            : color.toLowerCase() === "purple"
            ? "#800080"
            : color.toLowerCase() === "cream"
            ? "#FFFDD0"
            : color.toLowerCase() === "turquoise blue"
            ? "#30D5C8"
            : color.toLowerCase() === "yellow"
            ? "#FFFF00"
            : color.toLowerCase() === "rust"
            ? "#B7410E"
            : color.toLowerCase() === "peach"
            ? "#FFE5B4"
            : color.toLowerCase() === "orange"
            ? "#FFA500"
            : color.toLowerCase() === "lavender"
            ? "#E6E6FA"
            : color.toLowerCase() === "maroon"
            ? "#800000"
            : color.toLowerCase() === "red"
            ? "#FF0000"
            : color.toLowerCase() === "coffee brown"
            ? "#4A2F24"
            : color.toLowerCase() === "sea green"
            ? "#2E8B57"
            : color.toLowerCase() === "mauve"
            ? "#E0B0FF"
            : color.toLowerCase() === "grey melange"
            ? "#B4B4B4"
            : color.toLowerCase() === "burgundy"
            ? "#800020"
            : color.toLowerCase() === "teal"
            ? "#008080"
            : color.toLowerCase() === "mustard"
            ? "#FFDB58"
            : color.toLowerCase() === "lime green"
            ? "#32CD32"
            : color.toLowerCase() === "tan"
            ? "#D2B48C"
            : color.toLowerCase() === "silver"
            ? "#C0C0C0"
            : color.toLowerCase() === "coral"
            ? "#FF7F50"
            : color.toLowerCase() === "camel brown"
            ? "#C19A6B"
            : color.toLowerCase() === "violet"
            ? "#8F00FF"
            : color.toLowerCase() === "taupe"
            ? "#483C32"
            : color.toLowerCase() === "rose"
            ? "#FF007F"
            : color.toLowerCase() === "steel"
            ? "#4682B4"
            : color.toLowerCase() === "magenta"
            ? "#FF00FF"
            : color.toLowerCase() === "nude"
            ? "#E3BC9A"
            : color.toLowerCase() === "metallic"
            ? "#BCC6CC"
            : color.toLowerCase() === "fluorescent green"
            ? "#39FF14"
            : color.toLowerCase() === "bronze"
            ? "#CD7F32"
            : color.toLowerCase() === "rose gold"
            ? "#B76E79"
            : color.toLowerCase() === "gold"
            ? "#FFD700"
            : undefined;
        return (
          <TouchableOpacity
            key={color}
            style={[
              styles.filterGridItem,
              pendingFilters.selectedColors.includes(color) &&
                styles.selectedFilterItem,
            ]}
            onPress={() => {
              setPendingFilters({
                ...pendingFilters,
                selectedColors: pendingFilters.selectedColors.includes(color)
                  ? pendingFilters.selectedColors.filter((c) => c !== color)
                  : [...pendingFilters.selectedColors, color],
              });
            }}
          >
            <View
              style={[
                styles.colorSwatch,
                {
                  backgroundColor:
                    typeof colorValue === "string" ? colorValue : undefined,
                },
                color === "White" && styles.whiteColorBorder,
              ]}
            >
              {pendingFilters.selectedColors.includes(color) && (
                <Ionicons
                  name="checkmark"
                  size={16}
                  color={["White", "Yellow"].includes(color) ? "#000" : "#FFF"}
                />
              )}
            </View>
            <Text style={styles.filterItemLabel} numberOfLines={1}>
              {color}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderOnSaleContent = () => (
    <View style={styles.filterGrid}>
      <TouchableOpacity
        style={[
          styles.filterGridItem,
          pendingFilters.isOnSale && styles.selectedFilterItem,
          { width: CIRCLE_SIZE * 2 + GAP_SIZE }, // Make this item wider
        ]}
        onPress={() => {
          setPendingFilters({
            ...pendingFilters,
            isOnSale: !pendingFilters.isOnSale,
          });
        }}
      >
        <View style={styles.iconContainer}>
          <Ionicons
            name="pricetag-outline"
            size={24}
            color={pendingFilters.isOnSale ? "#FFFFFF" : "#333333"}
          />
        </View>
        <Text style={styles.filterItemLabel}>On Sale</Text>
      </TouchableOpacity>
    </View>
  );

  // Add to Closet Modal
  const renderAddToClosetModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={addToClosetModalVisible}
      onRequestClose={() => setAddToClosetModalVisible(false)}
    >
      <View style={styles.bookmarkModalOverlay}>
        <View style={styles.addToClosetModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add to Closet</Text>
            <TouchableOpacity
              onPress={() => setAddToClosetModalVisible(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="close" size={24} color="black" />
            </TouchableOpacity>
          </View>

          <View style={styles.bookmarkSearchContainer}>
            <Ionicons name="search-outline" size={20} color="#666" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search in your saved"
              placeholderTextColor="#999"
              value={searchClosetQuery}
              onChangeText={setSearchClosetQuery}
            />
          </View>

          <ScrollView style={styles.closetListContainer}>
            {userClosets
              .filter((closet) =>
                closet.label
                  .toLowerCase()
                  .includes(searchClosetQuery.toLowerCase())
              )
              .map((closet) => (
                <TouchableOpacity
                  key={closet.id}
                  style={[
                    styles.closetItem,
                    selectedClosetId === closet.id && styles.selectedClosetItem,
                  ]}
                  onPress={() => setSelectedClosetId(closet.id)}
                >
                  <View style={styles.closetItemContent}>
                    <View style={styles.closetThumbnail}>
                      <Image
                        source={{
                          uri: closet.meta?.coverImage || coverImages[0],
                        }}
                        style={styles.closetThumbnailImage}
                      />
                    </View>
                    <Text style={styles.closetItemLabel}>{closet.label}</Text>
                  </View>
                  {selectedClosetId === closet.id && (
                    <View style={styles.selectedCheckmark}>
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
          </ScrollView>

          <View style={styles.closetModalFooter}>
            {/* <Text style={styles.closetNote}>
              Note : All your right and up swipes are saved into 'All Saved' by default
            </Text> */}

            <TouchableOpacity
              style={styles.newClosetButton}
              onPress={() => {
                setCreateNewClosetModalVisible(true);
                setAddToClosetModalVisible(false);
              }}
            >
              <View style={styles.newClosetIcon}>
                <Ionicons name="add" size={20} color="#fff" />
              </View>
              <Text style={styles.newClosetButtonText}>New Closet</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.doneButton}
              onPress={handleSaveToCloset}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Create New Closet Modal
  const renderCreateNewClosetModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={createNewClosetModalVisible}
      onRequestClose={() => setCreateNewClosetModalVisible(false)}
    >
      <View style={styles.drawerContainer}>
        <View style={styles.drawer}>
          <View style={styles.drawerHeader}>
            <Text style={styles.drawerTitle}>Create a New Closet</Text>
            <TouchableOpacity
              onPress={() => setCreateNewClosetModalVisible(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="close" size={24} color="black" />
            </TouchableOpacity>
          </View>

          <View style={styles.drawerContent}>
            <Text style={styles.inputLabel}>Choose a Closet Name</Text>
            <TextInput
              style={styles.closetNameInput}
              placeholder="Eg. Winter Collection"
              placeholderTextColor="#999"
              value={newClosetName}
              onChangeText={setNewClosetName}
            />

            <Text style={[styles.inputLabel, { marginTop: 20 }]}>
              Cover Image
            </Text>
            <View style={styles.coverPhotoContainer}>
              <Image
                source={{ 
                  uri: selectedCoverImage || coverImages[0] 
                }}
                style={styles.mainCoverPhoto}
              />
            </View>

            <View style={styles.thumbnailsGrid}>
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
                  {(selectedCoverImage === image ||
                    (!selectedCoverImage && index === 0)) && (
                    <View style={styles.checkmarkOverlay}>
                      <AntDesign name="check" size={16} color="white" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={[styles.doneButton, !newClosetName && styles.disabledButton]}
            disabled={!newClosetName}
            onPress={handleCreateNewCloset}
          >
            <Text style={styles.doneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Skeleton loader shimmer animation
  const shimmerAnim = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    if (isLoading || brandsLoading) {
      RNAnimated.loop(
        RNAnimated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        })
      ).start();
    } else {
      shimmerAnim.setValue(0);
    }
  }, [isLoading, brandsLoading]);

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-150, 350],
  });

  const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

  // Function to fetch more random products
  const fetchRandomProducts = async () => {
    setIsLoading(true);
    // keep limit to 15 if isGuest is true
    const limit = isGuest ? 15 : 50;
    try {
      const headers = isGuest
        ? {}
        : {
            "x-access-token": currentToken,
            Authentication: `Basic ${currentToken}`,
          };

      const res = await axios.get(
        `${Endpoints.RANDOM_PRODUCTS_RETRIEVE_URL}?limit=${limit}`,
        {
          headers,
        }
      );
      const products = res.data || [];
      if (products.length > 0) {
        setDb(products);
        setCurrentIndex(0);
        setSwiped([]);
      } else {
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  };

  // Add a log when the end of the product list is reached and fetch more products
  useEffect(() => {
    if (!initialLoadComplete) return;

    if (
      currentIndex >= filteredProducts.length &&
      !isLoading &&
      filteredProducts.length > 0
    ) {
      // All products swiped, fetch more
      fetchRandomProducts();
    }
  }, [currentIndex, filteredProducts.length, isLoading, initialLoadComplete]);

  // After filteredProducts is defined
  useEffect(() => {
    // Check if all filters are at their default/empty state
    const filtersAreDefault =
      (!filters.selectedBrands || filters.selectedBrands.length === 0) &&
      (!filters.selectedProducts || filters.selectedProducts.length === 0) &&
      (!filters.selectedColors || filters.selectedColors.length === 0) &&
      (!filters.priceRange ||
        (filters.priceRange.min === 0 && filters.priceRange.max === 10000)) &&
      !filters.isOnSale;

    if (
      initialLoadComplete &&
      filtersAreDefault &&
      filteredProducts.length === 0 &&
      !isLoading
    ) {
      fetchRandomProducts();
    }
  }, [
    initialLoadComplete,
    filters.selectedBrands,
    filters.selectedProducts,
    filters.selectedColors,
    filters.priceRange?.min,
    filters.priceRange?.max,
    filters.isOnSale,
    filteredProducts.length,
    isLoading,
  ]);

  return (
    <CartProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.headerouter}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                if (backswipe && currentIndex > 1 && lastSwipedProduct) {
                  // Insert the last swiped product at the current index
                  const updatedProducts = [...filteredProducts];
                  updatedProducts.splice(currentIndex, 0, lastSwipedProduct);

                  // Update the filtered products with the last swiped product
                  const newFilteredProducts = updatedProducts;

                  // Reset position and update state
                  position.setValue({ x: 0, y: 0 });
                  setBackSwipe(false);

                  // Remove the product from swiped array if it exists
                  setSwiped((prev) =>
                    prev.filter((id) => id !== lastSwipedProduct.id)
                  );
                  setCurrentIndex(currentIndex - 1);
                  // Force re-render
                } else {
                  setShowPopup(true);
                  setTimeout(() => {
                    setShowPopup(false);
                  }, 3000);
                }
              }}
            >
              <Image
                source={require("@/assets/images/Frame120.png")}
                style={{ width: 30, height: 30 }}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.searchContainer,
                searchText ? { backgroundColor: "#161515" } : null,
              ]}
              onPress={() => setIsSearchFocused(true)}
            >
              <Ionicons
                name="search-outline"
                size={20}
                color={searchText ? "#fff" : "#666"}
              />
              {searchText ? (
                <View
                  style={{
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={[styles.searchText, { color: "#fff" }]}>
                    {searchText}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setSearchText("");
                      setIsLoading(true);
                      if (isGuest) {
                        showSignInModal({
                          title: "Sign Up Required",
                          message:
                            "Please create an account to use the search feature.",
                          showSignIn: true,
                          showSignUp: true,
                          showCancel: true,
                        });
                        setIsLoading(false);
                        setIsSearchFocused(false);
                      } else {
                        axios
                          .get(
                            `${Endpoints.EXTERNAL_PRODUCTS_RETRIEVE_URL}/${userId}?limit=50`,
                            {
                              headers: {
                                "x-access-token": currentToken,
                                Authentication: `Basic ${currentToken}`,
                              },
                            }
                          )
                          .then((res) => {
                            const products = res.data || [];
                            setDb(products);
                            setIsLoading(false);
                          })
                          .catch((err) => {
                            setDb([]);
                            setIsLoading(false);
                          });
                        setIsSearchFocused(false);
                      }
                    }}
                  >
                    <Ionicons name="close" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.searchPlaceholder}>Type your vibe...</Text>
              )}
            </TouchableOpacity>
            <View style={styles.logoContainer}>
              <Image
                source={require("@/assets/images/drippit-title.png")}
                style={styles.logo}
              />
            </View>
          </View>
          {renderSearchPopup()}
          <ScrollView
            horizontal
            style={styles.filterChips}
            showsHorizontalScrollIndicator={false}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                filters.selectedBrands.length > 0 && {
                  backgroundColor: "#161515",
                },
              ]}
              onPress={() =>
                filters.selectedBrands.length > 0
                  ? setFilters({ ...filters, selectedBrands: [] })
                  : setCurrentFilterModal("brands")
              }
            >
              <Text
                style={[
                  styles.filterChipText,
                  filters.selectedBrands.length > 0 && { color: "#fff" },
                ]}
              >
                Brand{" "}
                {filters.selectedBrands.length > 0 &&
                  `(${filters.selectedBrands.length})`}
              </Text>
              <Ionicons
                name={
                  filters.selectedBrands.length > 0 ? "close" : "chevron-down"
                }
                size={16}
                color={filters.selectedBrands.length > 0 ? "#fff" : "#666"}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filters.selectedProducts.length > 0 && {
                  backgroundColor: "#161515",
                },
              ]}
              onPress={() =>
                filters.selectedProducts.length > 0
                  ? setFilters({ ...filters, selectedProducts: [] })
                  : setCurrentFilterModal("product-type")
              }
            >
              <Text
                style={[
                  styles.filterChipText,
                  filters.selectedProducts.length > 0 && { color: "#fff" },
                ]}
              >
                Product{" "}
                {filters.selectedProducts.length > 0 &&
                  `(${filters.selectedProducts.length})`}
              </Text>
              <Ionicons
                name={
                  filters.selectedProducts.length > 0 ? "close" : "chevron-down"
                }
                size={16}
                color={filters.selectedProducts.length > 0 ? "#fff" : "#666"}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filters.selectedColors.length > 0 && {
                  backgroundColor: "#161515",
                },
              ]}
              onPress={() =>
                filters.selectedColors.length > 0
                  ? setFilters({ ...filters, selectedColors: [] })
                  : setCurrentFilterModal("color")
              }
            >
              <Text
                style={[
                  styles.filterChipText,
                  filters.selectedColors.length > 0 && { color: "#fff" },
                ]}
              >
                Color{" "}
                {filters.selectedColors.length > 0 &&
                  `(${filters.selectedColors.length})`}
              </Text>
              <Ionicons
                name={
                  filters.selectedColors.length > 0 ? "close" : "chevron-down"
                }
                size={16}
                color={filters.selectedColors.length > 0 ? "#fff" : "#666"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                (filters.priceRange.min > 0 ||
                  filters.priceRange.max < 10000) && {
                  backgroundColor: "#161515",
                },
              ]}
              onPress={() =>
                filters.priceRange.min > 0 || filters.priceRange.max < 10000
                  ? setFilters({
                      ...filters,
                      priceRange: { min: 0, max: 10000 },
                    })
                  : setCurrentFilterModal("price-range")
              }
            >
              <Text
                style={[
                  styles.filterChipText,
                  (filters.priceRange.min > 0 ||
                    filters.priceRange.max < 10000) && { color: "#fff" },
                ]}
              >
                Price
              </Text>
              <Ionicons
                name={
                  filters.priceRange.min > 0 || filters.priceRange.max < 10000
                    ? "close"
                    : "chevron-down"
                }
                size={16}
                color={
                  filters.priceRange.min > 0 || filters.priceRange.max < 10000
                    ? "#fff"
                    : "#666"
                }
              />
            </TouchableOpacity>
          </ScrollView>
        </View>
        <View style={styles.cardsContainer}>
          {isLoading || brandsLoading ? (
            // Skeleton loader: styled to match product card
            <View
              style={{
                backgroundColor: "#fff",
                borderRadius: 20,
                margin: 0,
                width: "99%",
                height: "100%",
                overflow: "hidden",
                justifyContent: "flex-end",
                shadowColor: "#777",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 2,
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              {/* Image area with rounded top corners */}
              <View
                style={{
                  width: "100%",
                  height: "100%",
                  backgroundColor: "#e0e0e0",
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                {/* Shimmer for image */}
                <RNAnimated.View
                  style={{
                    ...StyleSheet.absoluteFillObject,
                    transform: [{ translateX: shimmerTranslate }],
                  }}
                >
                  <LinearGradient
                    colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1, width: 150, height: "100%" }}
                  />
                </RNAnimated.View>
              </View>
              {/* Card content (title, brand, price, bookmark) */}
              <View
                style={{
                  padding: 16,
                  paddingTop: 12,
                  width: "100%",
                  backgroundColor: "transparent",
                  flexDirection: "column",
                  justifyContent: "flex-start",
                }}
              >
                {/* Title and bookmark row */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: 6,
                  }}
                >
                  <View style={{ flex: 1, marginRight: 10 }}>
                    {/* Title line */}
                    <View
                      style={{
                        width: "100%",
                        height: 16,
                        backgroundColor: "#e0e0e0",
                        borderRadius: 4,
                        marginBottom: 4,
                        overflow: "hidden",
                      }}
                    >
                      <RNAnimated.View
                        style={{
                          ...StyleSheet.absoluteFillObject,
                          transform: [{ translateX: shimmerTranslate }],
                        }}
                      >
                        <LinearGradient
                          colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={{ flex: 1, width: 100, height: 16 }}
                        />
                      </RNAnimated.View>
                    </View>
                    {/* Second title line */}
                    <View
                      style={{
                        width: "70%",
                        height: 16,
                        backgroundColor: "#e0e0e0",
                        borderRadius: 4,
                        overflow: "hidden",
                      }}
                    >
                      <RNAnimated.View
                        style={{
                          ...StyleSheet.absoluteFillObject,
                          transform: [{ translateX: shimmerTranslate }],
                        }}
                      >
                        <LinearGradient
                          colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={{ flex: 1, width: 80, height: 16 }}
                        />
                      </RNAnimated.View>
                    </View>
                  </View>
                  {/* Bookmark icon circle */}
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: "#f3f4f6",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    <RNAnimated.View
                      style={{
                        ...StyleSheet.absoluteFillObject,
                        transform: [{ translateX: shimmerTranslate }],
                      }}
                    >
                      <LinearGradient
                        colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{
                          flex: 1,
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                        }}
                      />
                    </RNAnimated.View>
                  </View>
                </View>
                {/* Brand and price row */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: 8,
                  }}
                >
                  {/* Brand line */}
                  <View
                    style={{
                      width: "45%",
                      height: 14,
                      backgroundColor: "#e0e0e0",
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <RNAnimated.View
                      style={{
                        ...StyleSheet.absoluteFillObject,
                        transform: [{ translateX: shimmerTranslate }],
                      }}
                    >
                      <LinearGradient
                        colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ flex: 1, width: 80, height: 14 }}
                      />
                    </RNAnimated.View>
                  </View>
                  {/* Price line */}
                  <View
                    style={{
                      width: 70,
                      height: 18,
                      backgroundColor: "#e0e0e0",
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <RNAnimated.View
                      style={{
                        ...StyleSheet.absoluteFillObject,
                        transform: [{ translateX: shimmerTranslate }],
                      }}
                    >
                      <LinearGradient
                        colors={["#e0e0e0", "#f5f5f5", "#e0e0e0"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ flex: 1, width: 60, height: 18 }}
                      />
                    </RNAnimated.View>
                  </View>
                </View>
              </View>
            </View>
          ) : filteredProducts.length > 0 ? (
            // Pre-render multiple cards to prevent white screen flash
            // We'll render cards in reverse order for proper z-index stacking
            filteredProducts
              .map((item, i) => {
                // Skip cards that have been swiped or are out of range
                if (i < currentIndex || swiped.includes(item.id)) return null;

                // Calculate z-index for proper stacking (higher index = closer to front)
                const zIndex = 1000 - (i - currentIndex);

                // Calculate discount percentage
                const discount =
                  item.price.original &&
                  item.price.original > item.price.default
                    ? Math.round(
                        ((item.price.original - item.price.default) /
                          item.price.original) *
                          100
                      )
                    : null;

                // Find the vendor for each product
                const vendor = brands.find((b) => b.id === item.vendor_id);

                // Current card (with animations)
                if (i === currentIndex) {
                  return (
                    <AnimatedPressable
                      key={item.id}
                      style={[
                        styles.card,
                        {
                          zIndex,
                          opacity: 1,
                        },
                      ]}
                      onPress={() => {
                        // Navigate to product details when the card area is pressed (excluding bookmark)
                        router.navigate({
                          pathname: "/products/details",
                          params: {
                            userId: userId,
                            productId: item.id,
                          },
                        });
                      }}
                    >
                      <Animated.View
                        {...panResponder.panHandlers}
                        style={[
                          rotateAndTranslate,
                          {
                            transform: [...rotateAndTranslate.transform],
                            opacity: cardOpacity,
                          },
                          styles.card,
                        ]}
                      >
                        <ImageBackground
                          source={{ uri: item.images[0] }}
                          style={styles.cardImage}
                        >
                          {discount !== null && (
                            <View style={styles.discountBadge}>
                              <Text style={styles.discountText}>
                                {discount}% OFF
                              </Text>
                            </View>
                          )}
                          <TouchableOpacity
                            style={styles.infoButton}
                            onPress={(e) => {
                              e.stopPropagation(); // Prevent card press when info button is pressed
                              router.navigate({
                                pathname: "/products/details",
                                params: {
                                  userId: userId,
                                  productId: item.id,
                                },
                              });
                            }}
                          >
                            <Ionicons
                              name="information-circle"
                              size={28}
                              color="#F9FAFB"
                            />
                          </TouchableOpacity>
                          <View style={styles.cardContent}>
                            <LinearGradient
                              colors={["transparent", "rgba(0,0,0,0.8)"]}
                              style={styles.gradient}
                            >
                              <View style={styles.cardFooter}>
                                <View style={styles.labelContainer}>
                                  <Text style={styles.cardTitle}>
                                    {item.label}
                                  </Text>
                                  <View
                                    style={{
                                      flexDirection: "row",
                                      alignItems: "center",
                                      marginBottom: 2,
                                    }}
                                  >
                                    {vendor?.meta?.PHOTO && (
                                      <Image
                                        source={{ uri: vendor.meta.PHOTO }}
                                        style={{
                                          width: 25,
                                          height: 25,
                                          borderRadius: 12.5,
                                          marginRight: 6,
                                          resizeMode: "contain",
                                          backgroundColor: "#fff",
                                        }}
                                      />
                                    )}
                                    <Text style={styles.vendorName}>
                                      {vendor ? vendor.name : "Unknown"}
                                    </Text>
                                  </View>
                                  <View style={styles.priceContainer}>
                                    <Text style={styles.cardPrice}>
                                      ₹ {item.price.default}
                                    </Text>
                                    {item.price.original &&
                                      item.price.original >
                                        item.price.default && (
                                        <Text style={styles.originalPrice}>
                                          ₹ {item.price.original}
                                        </Text>
                                      )}
                                  </View>
                                </View>
                              </View>
                            </LinearGradient>

                            <TouchableOpacity
                              style={styles.bookmarkButton}
                              onPress={(e) => {
                                e.stopPropagation(); // Prevent navigation when bookmark is pressed
                                handleBookmark(item.id);
                                console.log(
                                  "Bookmark toggled for item:",
                                  item.id
                                );
                              }}
                            >
                              <Ionicons
                                name={
                                  savedItems.includes(item.id)
                                    ? "bookmark"
                                    : "bookmark-outline"
                                }
                                size={24}
                                color="#F9FAFB"
                              />
                            </TouchableOpacity>

                            <View style={styles.swipeIndicators}>
                              <Animated.View
                                style={[
                                  styles.swipeIndicator,
                                  {
                                    opacity: likeIndicatorOpacity,
                                    transform: [{ scale: likeScale }],
                                    backgroundColor: "rgba(0, 200, 0, 0.2)",
                                    borderRadius: 50,
                                    padding: 15,
                                    right: SCREEN_WIDTH * 0.2,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="heart"
                                  size={50}
                                  color="#4CAF50"
                                />
                              </Animated.View>
                              <Animated.View
                                style={[
                                  styles.swipeIndicator,
                                  {
                                    opacity: nopeIndicatorOpacity,
                                    transform: [{ scale: nopeScale }],
                                    backgroundColor: "rgba(255, 0, 0, 0.2)",
                                    borderRadius: 50,
                                    padding: 15,
                                    left: SCREEN_WIDTH * 0.2,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="close"
                                  size={50}
                                  color="#F44336"
                                />
                              </Animated.View>
                              <Animated.View
                                style={[
                                  styles.swipeIndicator,
                                  {
                                    opacity: cartThreshold, // Use threshold for cart visibility
                                    transform: [{ scale: cartScale }],
                                    backgroundColor: "rgba(33, 150, 243, 0.2)",
                                    borderRadius: 50,
                                    padding: 15,
                                    position: "absolute",
                                    top: SCREEN_HEIGHT * 0.3,
                                    alignSelf: "center",
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="cart"
                                  size={50}
                                  color="#2196F3"
                                />
                              </Animated.View>
                            </View>
                          </View>
                        </ImageBackground>
                      </Animated.View>
                    </AnimatedPressable>
                  );
                }

                // Next few cards (pre-rendered to prevent white flash)
                // Only render cards that are within the next 3 positions
                if (i > currentIndex && i <= currentIndex + 3) {
                  // Use animated values for the first next card, static for others
                  const isFirstNextCard = i === currentIndex + 1;
                  const scale = isFirstNextCard ? nextCardScale : 0.9;
                  const top = isFirstNextCard
                    ? nextCardTop
                    : (i - currentIndex) * 10;

                  return (
                    <AnimatedPressable
                      key={item.id}
                      style={[
                        styles.card,
                        {
                          zIndex,
                          transform: [{ scale }],
                          top,
                        },
                      ]}
                      onPress={() => {
                        // Navigate to product details when the card area is pressed (excluding bookmark)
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
                              userId: userId,
                              productId: item.id,
                            },
                          });
                        }
                      }}
                    >
                      <ImageBackground
                        source={{ uri: item.images[0] }}
                        style={styles.cardImage}
                      >
                        {discount !== null && (
                          <View style={styles.discountBadge}>
                            <Text style={styles.discountText}>
                              {discount}% OFF
                            </Text>
                          </View>
                        )}
                        <TouchableOpacity
                          style={styles.infoButton}
                          onPress={(e) => {
                            e.stopPropagation(); // Prevent card press when info button is pressed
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
                                  userId: userId,
                                  productId: item.id,
                                },
                              });
                            }
                          }}
                        >
                          <Ionicons
                            name="information-circle"
                            size={28}
                            color="#F9FAFB"
                          />
                        </TouchableOpacity>
                        <View style={styles.cardContent}>
                          <LinearGradient
                            colors={["transparent", "rgba(0,0,0,0.8)"]}
                            style={styles.gradient}
                          >
                            <View style={styles.cardFooter}>
                              <View style={styles.labelContainer}>
                                <Text style={styles.cardTitle}>
                                  {item.label}
                                </Text>
                                <Text style={styles.vendorName}>
                                  {vendor ? vendor.name : "Unknown"}
                                </Text>
                                <View
                                  style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    marginBottom: 2,
                                  }}
                                >
                                  {vendor?.meta?.PHOTO && (
                                    <Image
                                      source={{ uri: vendor.meta.PHOTO }}
                                      style={{
                                        width: 25,
                                        height: 25,
                                        borderRadius: 12.5,
                                        marginRight: 6,
                                        resizeMode: "contain",
                                        backgroundColor: "#fff",
                                      }}
                                    />
                                  )}
                                  <Text style={styles.vendorName}>
                                    {vendor ? vendor.name : "Unknown"}
                                  </Text>
                                </View>
                                <View style={styles.priceContainer}>
                                  <Text style={styles.cardPrice}>
                                    ₹{item.price.default}
                                  </Text>
                                  {item.price.original &&
                                    item.price.original >
                                      item.price.default && (
                                      <Text style={styles.originalPrice}>
                                        ₹ {item.price.original}
                                      </Text>
                                    )}
                                </View>
                              </View>
                            </View>
                          </LinearGradient>

                          <TouchableOpacity
                            style={styles.bookmarkButton}
                            onPress={(e) => {
                              e.stopPropagation(); // Prevent navigation when bookmark is pressed
                              handleBookmark(item.id);
                            }}
                          >
                            <Ionicons
                              name={
                                savedItems.includes(item.id)
                                  ? "bookmark"
                                  : "bookmark-outline"
                              }
                              size={24}
                              color="#F9FAFB"
                            />
                          </TouchableOpacity>
                        </View>
                      </ImageBackground>
                    </AnimatedPressable>
                  );
                }

                return null;
              })
              .reverse() // Reverse to get proper stacking order
          ) : (
            <View style={styles.card}>
              <Text
                style={{ textAlign: "center", marginTop: 20, fontSize: 16 }}
              >
                That's all we've got... for now. Hit refresh for new drops.
              </Text>
            </View>
          )}
        </View>
        <View style={styles.bottomTabContainer}>
          <TouchableOpacity style={styles.tabButton}>
            <Ionicons name="home" size={24} color="#030712" />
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
                      CURRENT_TOKEN: currentToken,
                      CURRENT_CART: cart,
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
                      CURRENT_TOKEN: currentToken,
                      CURRENT_CART: cart,
                    }),
                  },
                });
              }}
            >
              <Ionicons name="compass-outline" size={24} color="#666" />
            </TouchableOpacity>
          )}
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
                    CURRENT_TOKEN: currentToken,
                    CURRENT_CART: cart,
                    quantities,
                    selectedSizes,
                  }),
                },
              });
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
                  userId: userId,
                  is_cached: JSON.stringify(false),
                  // cache_str: JSON.stringify(cache),
                  cache_str: JSON.stringify({
                    ...cache,
                    CURRENT_TOKEN: currentToken,
                    CURRENT_CART: cart,
                  }),
                },
              });
            }}
          >
            <Ionicons name="person-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {renderMainFilterModal()}
        {renderFilterModal("Brands", renderBrandsContent())}
        {renderFilterModal("Price Range", renderPriceRangeContent())}
        {renderFilterModal("Product Type", renderProductTypeContent())}
        {renderFilterModal("Color", renderColorContent())}
        {renderFilterModal("On Sale", renderOnSaleContent())}
        <BackswipePopup
          visible={showPopup}
          onClose={() => setShowPopup(false)}
        />
        <SignInModal
          visible={signInModalVisible}
          onClose={() => setSignInModalVisible(false)}
          title={signInModalConfig.title}
          message={signInModalConfig.message}
          showSignUp={signInModalConfig.showSignUp}
          showSignIn={signInModalConfig.showSignIn}
          showCancel={signInModalConfig.showCancel}
        />

        <TutorialOverlay
          visible={showTutorial}
          onComplete={handleTutorialComplete}
          onSkip={handleSkipTutorial}
        />
        {renderAddToClosetModal()}
        {renderCreateNewClosetModal()}
      </SafeAreaView>
    </CartProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff",
  },
  headerouter: {
    backgroundColor: "#fff",
    paddingTop: 0,
    paddingBottom: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "#fff",
  },
  searchContainer: {
    height: 44,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    marginHorizontal: 8,
    marginVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  searchPlaceholder: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "400",
    color: "#999",
  },
  searchText: {
    flex: 1,
    fontWeight: "200",
    fontSize: 16,
    marginLeft: 8,
    textAlign: "center",
    color: "#333",
  },
  brandText: {
    fontSize: 22,
    fontWeight: "600",
    fontFamily: "System",
  },
  cardsContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    justifyContent: "center",
    position: "absolute",
    width: "99%",
    height: "100%",
    borderRadius: 20,
    margin: 0,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  cardContent: {
    flex: 1,
    padding: 0,
    justifyContent: "flex-end",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    padding: 20,
    paddingTop: 16,
  },
  labelContainer: {
    flex: 1,
    marginRight: 10,
  },
  logoContainer: {
    alignItems: "flex-start",
  },
  logo: {
    width: 100,
    height: 60,
    resizeMode: "contain",
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: "600",
    color: "#F9FAFB",
    marginBottom: 4,
  },
  cardPrice: {
    fontSize: 20,
    fontWeight: "500",
    color: "#F9FAFB",
  },
  originalPrice: {
    fontSize: 16,
    color: "#ccc",
    textDecorationLine: "line-through",
    marginLeft: 8,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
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
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    padding: 20,
    paddingBottom: 28,
    width: SCREEN_WIDTH - 32,
    maxHeight: SCREEN_HEIGHT * 0.8,
    flexDirection: "column",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
  },
  modalScrollView: {
    flex: 1,
    marginBottom: 8,
  },
  filterOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  filterOptionText: {
    fontSize: 16,
    color: "#333",
  },
  modalFooter: {
    flexDirection: "row",
    position: "absolute",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    bottom: 0,
    padding: 6,
    left: "5%",
    backgroundColor: "#fff",
  },
  clearButton: {
    flex: 1,
    minWidth: 120,
    paddingVertical: 14,
    alignItems: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    marginBottom: 8,
  },
  searchButton: {
    height: 36,
    marginLeft: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(245, 245, 245, 1.00)",
  },
  searchButtonText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  applyButton: {
    flex: 1,
    minWidth: 120,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#030712",
    borderRadius: 12,
    marginHorizontal: 4,
    marginBottom: 8,
  },
  clearButtonText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "600",
  },
  applyButtonText: {
    fontSize: 16,
    color: "#F9FAFB",
    fontWeight: "600",
  },
  filterItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  filterItemText: {
    fontSize: 18,
    color: "#333",
  },
  priceRangeContainer: {
    paddingHorizontal: 16,
  },
  priceInputs: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  priceInputContainer: {
    flex: 1,
    marginHorizontal: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  priceInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  currencySymbol: {
    fontSize: 16,
    color: "#666",
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  sliderContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  sliderLabel: {
    fontSize: 14,
    color: "#666",
    marginVertical: 8,
  },
  sliderContainerStyle: {
    height: 40,
  },
  sliderTrackStyle: {
    height: 4,
    backgroundColor: "#ddd",
  },
  sliderSelectedStyle: {
    backgroundColor: "#000",
  },
  sliderMarkerStyle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    backgroundColor: "#000",
    borderWidth: 2,
    borderColor: "#fff",
  },
  swipeIndicators: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  swipeIndicator: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 10,
  },
  bottomTabContainer: {
    flexDirection: "row",
    height: 60,
    backgroundColor: "#fff",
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
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 0.5,
    borderColor: "#EFDFD0",
    borderRadius: 100,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#030712",
  },
  colorSample: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  filterChips: {
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    marginBottom: 14,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#EFEDF0",
    marginRight: 12,
  },
  filterChipText: {
    fontSize: 18,
    color: "#333",
    marginRight: 8,
    fontWeight: "500",
  },
  favoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 16,
  },
  bookmarkButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  searchPopup: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    margin: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  trendingTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginTop: 16,
    marginBottom: 12,
  },
  trendingGrid: {
    flexDirection: "column",
  },
  trendingItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  trendingItemText: {
    fontSize: 16,
    color: "#333",
    marginLeft: 12,
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "30%",
    justifyContent: "flex-end",
  },
  popupContainer: {
    position: "absolute",
    top: 60,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  popupText: {
    color: "white",
    fontSize: 16,
  },
  centeredSearchPopup: {
    position: "absolute",
    top: "70%",
    left: "50%",
    transform: [
      { translateX: -SCREEN_WIDTH * 0.45 },
      { translateY: -SCREEN_HEIGHT * 0.4 },
    ],
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    width: SCREEN_WIDTH * 0.9,
    maxHeight: SCREEN_HEIGHT * 0.8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  brandsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP_SIZE,
    justifyContent: "flex-start",
    padding: GRID_PADDING,
  },
  brandCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  selectedBrand: {
    borderColor: "#000",
    borderWidth: 2,
    backgroundColor: "#f5f5f5",
  },
  brandImage: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    overflow: "hidden",
    resizeMode: "contain",
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  circularGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP_SIZE,
    justifyContent: "flex-start",
    padding: GRID_PADDING,
  },
  colorCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  whiteColorBorder: {
    borderWidth: 1,
    borderColor: "#CCCCCC",
  },
  selectedColorCircle: {
    borderWidth: 2,
    borderColor: "#000",
  },
  productCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  selectedProductCircle: {
    backgroundColor: "#030712",
    borderColor: "#030712",
  },
  productCircleText: {
    fontSize: 10,
    marginTop: 4,
    color: "#333",
  },
  selectedProductCircleText: {
    color: "#FFF",
  },
  selectedLabels: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 16,
    marginHorizontal: GRID_PADDING,
    gap: 8,
  },
  selectedLabel: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  selectedLabelText: {
    fontSize: 12,
    color: "#333",
  },
  emptyStateCard: {
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  emptyStateContent: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#333",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  refreshButton: {
    backgroundColor: "#030712",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  refreshButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  filterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    padding: GRID_PADDING,
    gap: GAP_SIZE,
  },
  filterGridItem: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE + 30,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    padding: 4,
  },
  selectedFilterItem: {
    borderColor: "#030712",
    borderWidth: 2,
    backgroundColor: "#F0F0F0",
  },
  filterItemLabel: {
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
    color: "#333",
  },
  iconContainer: {
    width: CIRCLE_SIZE * 0.6,
    height: CIRCLE_SIZE * 0.6,
    borderRadius: (CIRCLE_SIZE * 0.6) / 2,
    backgroundColor: "#EAEAEA",
    justifyContent: "center",
    alignItems: "center",
  },
  colorSwatch: {
    width: CIRCLE_SIZE * 0.6,
    height: CIRCLE_SIZE * 0.6,
    borderRadius: (CIRCLE_SIZE * 0.6) / 2,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  productTagView: {
    width: "auto",
    height: 20,
    backgroundColor: "#000",
    opacity: 0.5,
    borderRadius: 3,
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  productTagText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Poppins-Black",
    fontWeight: "bold",
  },
  discountBadge: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: "#E41A3B", // A vibrant color for discount
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    zIndex: 10,
  },
  discountText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  infoButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  vendorName: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 2,
    textShadowColor: "rgba(0, 0, 0, 0.7)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  // Add to Closet Modal Styles
  addToClosetModal: {
    flex: 2 / 3,
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
    padding: 20,
    paddingBottom: 30,
    width: SCREEN_WIDTH,
    maxHeight: SCREEN_HEIGHT * 0.85,
    flexDirection: "column",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  closetListContainer: {
    flex: 1,
    marginBottom: 8,
  },
  bookmarkModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  closetItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  selectedClosetItem: {
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
  },
  closetItemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  closetThumbnail: {
    width: 32,
    height: 32,
    borderRadius: 4,
    overflow: "hidden",
    marginRight: 12,
  },
  closetThumbnailImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  closetItemLabel: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  closetModalFooter: {
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  closetNote: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    marginBottom: 16,
    fontStyle: "italic",
  },
  newClosetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingVertical: 12,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  newClosetButtonText: {
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
    marginLeft: 8,
  },
  // Create New Closet Modal Styles
  bookmarkSearchContainer: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    marginVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 0,
  },
  createClosetModal: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
    padding: 20,
    paddingBottom: 30,
    width: SCREEN_WIDTH,
    maxHeight: SCREEN_HEIGHT * 0.8,
    flexDirection: "column",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  createClosetContent: {
    flex: 1,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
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
  coverPhotoContainer: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    overflow: "hidden",
    marginVertical: 16,
    backgroundColor: "#F5F5F5",
  },
  mainCoverPhoto: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  thumbnailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  thumbnailItem: {
    width: (Dimensions.get("window").width - 80) / 6,
    aspectRatio: 1,
    borderRadius: 100,
    overflow: "hidden",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  checkmarkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
  doneButton: {
    backgroundColor: "#000",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  selectedCheckmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  newClosetIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  // Drawer Styles
  drawerContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  drawer: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 30,
  },
  drawerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
  },
  drawerContent: {
    marginBottom: 20,
  },
});
