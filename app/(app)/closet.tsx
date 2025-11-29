"use client";

import { Endpoints } from "@/constants/Endpoints";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Platform,
  Dimensions,
} from "react-native";
import { useSession } from "@/context/ctx";
import { useCart } from "@/context/CartContext";

export default function ClosetScreen() {
  const { is_cached, cache_str, userId } = useLocalSearchParams();
  console.log("[CLOSET] param uid", userId);
  const cache = JSON.parse(cache_str as string);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, session } = useSession();
  // Updation needed but not implemented
  const userId_pid = user?.public_id;
  console.log("[CLOSET] param uid from user", userId_pid);
  const CURRENT_TOKEN = session as string;
  const [closetDrawerOpen, setClosetDrawerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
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
  const { cart, quantities, selectedSizes } = useCart();

  const coverImages = [
    "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
    "https://www.marthastewart.com/thmb/rqfbC2qhg1vvOrG7uPf_FMgHJqw=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/stylish-ideas-make-the-most-out-of-small-closet-getty-1023-b5e35e9c08904d03bad669d5155e32dc.jpg",
    "https://img.freepik.com/free-photo/wardrobe-renovation-concept_23-2149190370.jpg?semt=ais_hybrid&w=740",
    "https://www.housedigest.com/img/gallery/what-is-the-difference-between-wardrobe-and-closet/l-intro-1615922152.jpg",
  ];

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    setIsLoading(true);
    axios
      .get(Endpoints.CLOSETS_RETRIEVE_CLOSETS + `/${userId}`, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
          Authentication: `Basic ${CURRENT_TOKEN}`,
        },
        signal: controller.signal,
        timeout: 10000, // 10 second timeout
        validateStatus: function (status) {
          return status >= 200 && status < 503; // Accept a wider range of status codes
        },
      })
      .then((res) => {
        const closetsWithDefaultImage = res.data.map((closet: any) => ({
          ...closet,
          meta: {
            ...closet.meta,
            coverImage:
              closet.meta.coverImage ||
              "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
          },
        }));
        setClosets(closetsWithDefaultImage);
        console.log(closetsWithDefaultImage);
        setIsLoading(false);
      })
      .catch((error) => {
        if (session && !axios.isCancel(error)) {
          if (error.code === "ECONNABORTED") {
            console.error("Request timeout - server took too long to respond");
          } else if (!error.response) {
            console.error(
              "Network error - please check your connection:",
              error.message
            );
          } else if (
            error.response &&
            (error.response.status === 401 || error.response.status === 498)
          ) {
            // Handle session expiration
            console.error("Session expired or invalid");
          } else {
            console.error("Error fetching closets:", error.message);
          }
        }
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [session, userId]);

  const ClosetDrawer = () => {
    const [closetName, setClosetName] = useState("");
    const [selectedCoverImage, setSelectedCoverImage] = useState(
      coverImages[0]
    );

    const handleCreateCloset = () => {
      if (!closetName.trim()) {
        return;
      }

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
          // console.log(res.data)
          setClosetDrawerOpen(false);
          setClosets([...closets, res.data]);
        })
        .catch((error) => {
          console.error("Error creating closet:", error);
        });
    };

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
              <TouchableOpacity
                onPress={() => setClosetDrawerOpen(false)}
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
                value={closetName}
                onChangeText={setClosetName}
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
                    {selectedCoverImage === image && (
                      <View style={styles.checkmarkOverlay}>
                        <AntDesign name="check" size={16} color="white" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.doneButton, !closetName && styles.disabledButton]}
              disabled={!closetName}
              onPress={handleCreateCloset}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header and Search - Always visible */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <AntDesign name="left" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your Closets</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchWrapper}>
          <AntDesign
            name="search1"
            size={20}
            color="#666"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search in your saved"
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Main Content Area */}
      <View style={styles.contentContainer}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Image
              source={require("@/assets/images/loading.gif")}
              style={styles.loadingGif}
            />
          </View>
        ) : (
          <ScrollView style={styles.scrollView}>
            <View style={styles.gridContainer}>
              {closets.map((closet) => (
                <TouchableOpacity
                  key={closet.id}
                  style={styles.gridItem}
                  onPress={() => {
                    router.navigate({
                      pathname: "/utils/savedItems",
                      params: {
                        userId,
                        is_cached,
                        cache_str: JSON.stringify({
                          ...cache,
                          CURRENT_TOKEN,
                        }),
                        closet_id: closet.id,
                      },
                    });
                  }}
                >
                  <Image
                    source={{
                      uri:
                        closet.meta.coverImage ||
                        "https://images.unsplash.com/photo-1604014237800-1c9102c219da?q=80&w=2670&auto=format&fit=crop",
                    }}
                    style={styles.gridImage}
                  />
                  <View style={styles.overlay} />
                  <Text style={styles.gridLabel}>{closet.label}</Text>
                </TouchableOpacity>
              ))}

              {/* New Closet Tab */}
              <TouchableOpacity
                style={[styles.gridItem, styles.newClosetItem]}
                onPress={() => setClosetDrawerOpen(true)}
              >
                <View style={styles.newClosetContent}>
                  <AntDesign name="plus" size={40} color="#000" />
                  <Text style={styles.newClosetLabel}>Add New Closet</Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>

      {/* Bottom Tab Bar */}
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
            });
          }}
        >
          <Ionicons name="home-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabButton}>
          <Ionicons name="bookmark" size={24} color="#000" />
        </TouchableOpacity>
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
                  CURRENT_TOKEN,
                }),
              },
            });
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
                  CURRENT_TOKEN: session,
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
                userId,
                is_cached,
                cache_str: JSON.stringify(cache),
              },
            });
          }}
        >
          <Ionicons name="person-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      <ClosetDrawer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    // paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  contentContainer: {
    flex: 1,
    position: "relative",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },
  backButton: {
    paddingRight: 10,
    paddingVertical: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "600",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#000",
    letterSpacing: -0.5,
  },
  addButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f2f2f2",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    height: "100%",
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 12,
  },
  gridItem: {
    width: "48%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },
  gridImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    borderRadius: 12,
  },
  gridLabel: {
    position: "absolute",
    bottom: 12,
    left: 12,
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  newClosetItem: {
    backgroundColor: "#f2f2f2",
    justifyContent: "center",
    alignItems: "center",
  },
  newClosetContent: {
    alignItems: "center",
  },
  newClosetLabel: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: "500",
    color: "#000",
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingGif: {
    width: 100,
    height: 100,
  },
  bottomTabContainer: {
    flexDirection: "row",
    height: 60,
    backgroundColor: "#fff",
    borderTopColor: "#E5E5E5",
    borderTopWidth: 1,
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
  doneButton: {
    backgroundColor: "#0F172A",
    borderRadius: 100,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
