"use client"

import { useSession } from "@/context/ctx"
import { Endpoints } from "@/constants/Endpoints"
import { Ionicons } from "@expo/vector-icons"
import axios from "axios"
import { LinearGradient } from "expo-linear-gradient"
import { router, useLocalSearchParams } from "expo-router"
import AntDesign from "@expo/vector-icons/AntDesign"
import Feather from "@expo/vector-icons/Feather"
import { useState, useEffect } from "react"
import {
  ActivityIndicator,
  View,
  TouchableOpacity,
  Dimensions,
  Platform,
  Text,
  Image,
  StyleSheet,
  ImageBackground,
  Modal,
  SafeAreaView,
  ScrollView,
} from "react-native"

export default function SavedItemScreen() {
  const { userId, is_cached, cache_str, closet_id } = useLocalSearchParams()
  const { session } = useSession()
  const cache = JSON.parse(cache_str as string)
  const [searchQuery, setSearchQuery] = useState("")
  const CURRENT_TOKEN = session as string
  const [selectedFilter, setSelectedFilter] = useState("Product")
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [lastTap, setLastTap] = useState<number | null>(null)
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false)
  const [closet, setCloset] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [items, setItems] = useState<any[]>([])
  
  useEffect(() => {
    setIsLoading(true)
    axios
      .get(Endpoints.CLOSETS_RETRIEVE_CLOSET + `${closet_id}`)
      .then((res) => {
        setCloset(res.data)
        console.log(res.data)
        // Don't set isLoading to false here, wait for products to load
      })
      .catch((error) => {
        console.error("Error fetching closet:", error)
        setIsLoading(false)
      })
  }, [closet_id])

  useEffect(() => {
    const fetchWishlistItems = async () => {
      const wishlistIds = Array.isArray(closet?.wishlistIds) ? closet.wishlistIds : [];
      if (wishlistIds.length > 0) {
        setIsLoading(true) // Keep loading state true while fetching products
        console.log(wishlistIds)
        const fetchedItems = []
        for (const i of wishlistIds) {
          try {
            const res = await axios.get(Endpoints.PRODUCT_DETAILS_RETRIEVE_URL + `${i}`)
            console.log(res.data)
            fetchedItems.push(res.data)
          } catch (error) {
            console.error("Error fetching product:", error)
          }
        }
        setItems(fetchedItems)
        // Only set loading to false after all products are fetched
        setIsLoading(false)
      } else {
        // No items in wishlist
        setIsLoading(false)
      }
    }
    fetchWishlistItems().then()
  }, [closet])
  
  const handleDeleteSelected = () => {
    if (!closet) {
      return
    }
    const wishlistIds = Array.isArray(closet.wishlistIds) ? closet.wishlistIds : [];
    const updatedWishlistIds = wishlistIds.filter((id: string) => !selectedItems.includes(id))
    console.log(updatedWishlistIds)
    axios
      .patch(Endpoints.CLOSETS_UPDATE_CLOSET + `${closet.id}`, {
        ...closet,
        meta: JSON.stringify(closet.meta), // Convert meta to JSON string
        wishlistId: updatedWishlistIds,
      })
      .then((res) => {
        console.log(res.data)
        setCloset((prevCloset: any) => ({
          ...prevCloset,
          wishlistIds: updatedWishlistIds,
        }))
        setItems((prevItems) => prevItems.filter((item) => !selectedItems.includes(item.id)))
        setSelectedItems([])
        setIsEditMode(false)
        setIsDeleteModalVisible(false)
        // You might want to show a success message here
      })
      .catch((error) => {
        console.error("Error updating closet:", error)
        // Handle the error, maybe show an error message to the user
      })
  }
  
  const handleItemPress = (itemId: string, timestamp: number) => {
    if (isEditMode) {
      toggleItemSelection(itemId)
      return
    }

    if (lastTap && timestamp - lastTap < 300) {
      setIsEditMode(true)
      toggleItemSelection(itemId)
    }
    setLastTap(timestamp)
  }

  const handleLongPress = (itemId: string) => {
    if (!isEditMode) {
      setIsEditMode(true)
    }
    toggleItemSelection(itemId)
  }

  const toggleItemSelection = (itemId: string) => {
    setSelectedItems((prev) => (prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]))
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingOverlay}>
          <Image source={require("@/assets/images/loading.gif")} style={styles.loadingGif} />
        </View>
      )
    }

    const wishlistIds = Array.isArray(closet?.wishlistIds) ? closet.wishlistIds : [];
    if (wishlistIds.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <Ionicons name="bookmark-outline" size={64} color="#ccc" />
          <Text style={styles.emptyStateText}>No items in this closet</Text>
          <TouchableOpacity
            style={styles.addItemButton}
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
            <Text style={styles.addItemButtonText}>Add Items</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View style={styles.grid}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.gridItem}
            onPress={() => {
              // Only navigate to product details if NOT in edit mode
              if (!isEditMode) {
                router.navigate({
                  pathname: "/products/details",
                  params: {
                    userId: userId,
                    productId: item.id,
                  },
                });
              } else {
                // If in edit mode, just toggle selection
                toggleItemSelection(item.id);
              }
            }}
            onLongPress={() => handleLongPress(item.id)}
            delayLongPress={300}
          >
            <View style={styles.imageContainer}>
              <Image source={{ uri: item.images[0] }} style={styles.image} />
              {isEditMode && (
                <View
                  style={[styles.selectionCircle, selectedItems.includes(item.id) && styles.selectionCircleSelected]}
                >
                  {selectedItems.includes(item.id) && <Ionicons name="checkmark" size={16} color="#fff" />}
                </View>
              )}
            </View>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Background */}
      <ImageBackground source={require("@/assets/images/closet_header.jpeg")} style={styles.headerBackground}>
        <LinearGradient colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0)"]} style={styles.headerGradient}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                router.back()
              }}
              style={styles.headerButton}
            >
              <AntDesign name="arrowleft" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>All Saved</Text>
            <TouchableOpacity
              style={[styles.headerButton, isEditMode && selectedItems.length > 0 && styles.deleteButton]}
              onPress={() => {
                if (isEditMode && selectedItems.length > 0) {
                  setIsDeleteModalVisible(true)
                } else {
                  setIsEditMode(!isEditMode)
                }
              }}
            >
              {isEditMode && selectedItems.length > 0 ? (
                <Feather name="trash-2" size={24} color="#fff" />
              ) : (
                <Feather name="edit-2" size={24} color="#000" />
              )}
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </ImageBackground>

      {/* Grid Content */}
      <ScrollView contentContainerStyle={styles.scrollContent}>{renderContent()}</ScrollView>

      {/* Add Item Floating Button - Only show when there are items and not in loading state */}
      {!isLoading && closet?.wishlistIds && closet.wishlistIds.length > 0 && (
        <TouchableOpacity
          style={styles.floatingAddButton}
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
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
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
          <Ionicons name={"bookmark"} size={24} color="#666" />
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
                userId: userId,
                meta_str: JSON.stringify(cache),
              },
            })
          }}
        >
          <Ionicons name="person-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Delete Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isDeleteModalVisible}
        onRequestClose={() => setIsDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Deletion</Text>
            <Text style={styles.modalText}>Are you sure you want to delete the selected products?</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsDeleteModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.deleteButton]} onPress={handleDeleteSelected}>
                <Text style={styles.modalButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const { width } = Dimensions.get("window")
const itemWidth = (width - 40) / 3 // 3 columns with 20px padding on each side

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  headerBackground: {
    height: 120,
    width: "100%",
  },
  headerGradient: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? 40 : 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
  scrollContent: {
    padding: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  gridItem: {
    width: itemWidth,
  },
  imageContainer: {
    position: "relative",
    width: "100%",
    height: itemWidth * 1.5,
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
  },
  itemTitle: {
    fontSize: 12,
    marginTop: 8,
    color: "#666",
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
  selectionCircle: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  selectionCircleSelected: {
    backgroundColor: "#000",
    borderColor: "#000",
  },
  deleteButton: {
    backgroundColor: "#FF3B30",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    width: "80%",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  modalText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: "center",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    minWidth: 100,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#ccc",
  },
  modalButtonText: {
    color: "#fff",
  },
  loadingOverlay: {
    position: "absolute",
    top: 300,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    zIndex: 10,
    width: '100%',
    height: '100%',
  },
  loadingGif: {
    width: 100,
    height: 100,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    minHeight: 300,
  },
  emptyStateText: {
    fontSize: 18,
    color: "#666",
    marginTop: 16,
    marginBottom: 24,
    textAlign: "center",
  },
  addItemButton: {
    backgroundColor: "#000",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  addItemButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  floatingAddButton: {
    position: "absolute",
    right: 20,
    bottom: 80,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 999,
  },
})