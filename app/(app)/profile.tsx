import { Endpoints } from "@/constants/Endpoints";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useEffect } from "react";
import {
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Image,
  Linking,
} from "react-native";
import { useSession } from "@/context/ctx";
import React from "react";
import { useCart } from "@/context/CartContext";
import { clearTokens } from "@/services/local";
import SignInModal from "@/components/SignInModal";
import { TutorialService } from "@/services/local";
import * as Application from "expo-application";

interface UserMeta {
  profileImage?: string | null;
  COUNTRY_CODE?: string;
  [key: string]: any;
}

interface User {
  id: string;
  name: string;
  phone: string;
  meta: UserMeta;
  [key: string]: any;
}

const { width } = Dimensions.get("window");

export default function ProfileScreen() {
  const { session, signOut, signIn, isGuest } = useSession();
  const { userId, is_cached, cache_str } = useLocalSearchParams();
  const cache = JSON.parse(
    (typeof cache_str === "string" ? cache_str : "{}") as string
  );
  const CURRENT_TOKEN = session as string;
  const [isCached, setIsCached] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [socialsModalVisible, setSocialsModalVisible] = useState(false);
  const [signInModalVisible, setSignInModalVisible] = useState(false);
  const [signInModalConfig, setSignInModalConfig] = useState({
    title: "Sign In Required",
    message: "Please create an account or sign in to access this feature.",
    showSignUp: true,
    showSignIn: true,
    showCancel: true,
  });
  const { cart, quantities, selectedSizes } = useCart();
  const version = Application.nativeApplicationVersion;
  useEffect(() => {
    // Skip API call for guest users
    if (isGuest) {
      setIsCached(true);
      return;
    }

    if (!session) return;
    const controller = new AbortController();
    axios
      .get(`${Endpoints.USERS_RETRIEVE_USER}/${userId}`, {
        headers: {
          "x-access-token": CURRENT_TOKEN,
          Authentication: `Basic ${CURRENT_TOKEN}`,
        },
        signal: controller.signal,
      })
      .then((res) => {
        console.log("User data received:", res.data.response);
        // Ensure the profile image URL is properly formatted
        if (res.data.response?.meta?.profileImage) {
          const imageUrl = res.data.response.meta.profileImage;
          console.log("Profile image URL before setting:", imageUrl);
          // Convert SVG URL to PNG URL for DiceBear avatars
          if (imageUrl.includes("dicebear.com")) {
            res.data.response.meta.profileImage = imageUrl.replace(
              "/svg?",
              "/png?"
            );
          }
          console.log(
            "Profile image URL after formatting:",
            res.data.response.meta.profileImage
          );
        }
        setUser(res.data.response);
      })
      .then(() => {
        setIsCached(true);
      })
      .catch((error) => {
        // Only log error if not a cancellation and session still exists
        if (session && !axios.isCancel(error)) {
          if (
            error.response &&
            (error.response.status === 401 || error.response.status === 498)
          ) {
            // Optionally, handle session expiration here (already handled globally)
          } else {
            console.error("Error fetching user data:", error);
          }
        }
        // Do NOT re-throw the error here to avoid infinite loop
      });
    // Cleanup: cancel request if session changes or component unmounts
    return () => controller.abort();
  }, [session, userId, isGuest]);

  const handleLogout = async () => {
    try {
      await clearTokens();
      // Close the modal and sign out
      setLogoutModalVisible(false);
      signOut();
    } catch (error) {
      console.error("Error clearing tokens:", error);
      // Still attempt to sign out even if token clearing fails
      setLogoutModalVisible(false);
      signOut();
    }
  };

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

  const handleOpenInstagram = async () => {
    const instagramUrl = "https://www.instagram.com/drippit.in/";

    try {
      if (typeof window !== "undefined" && window.location) {
        window.open(instagramUrl, "_blank");
        setSocialsModalVisible(false);
        return;
      }

      try {
        const supported = await Linking.canOpenURL(
          "instagram://user?username=drippit.in"
        );
        if (supported) {
          await Linking.openURL("instagram://user?username=drippit.in");
        } else {
          await Linking.openURL(instagramUrl);
        }
        setSocialsModalVisible(false);
      } catch (linkingError) {
        console.error("Error with Linking:", linkingError);
        await Linking.openURL(instagramUrl);
        setSocialsModalVisible(false);
      }
    } catch (error) {
      console.error("Error opening Instagram:", error);
      try {
        await Linking.openURL(instagramUrl);
        setSocialsModalVisible(false);
      } catch (fallbackError) {
        setSocialsModalVisible(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          {isGuest ? (
            // Guest user profile card
            <>
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person-outline" size={30} color="#666" />
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>Guest User</Text>
                <Text style={styles.userPhone}>
                  Sign in to access your profile
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  showSignInModal({
                    title: "Sign In Required",
                    message:
                      "Please create an account or sign in to edit your profile.",
                  });
                }}
                style={styles.editIconContainer}
              >
                <Ionicons name="create-outline" size={24} color="#999" />
              </TouchableOpacity>
            </>
          ) : (
            // Authenticated user profile card
            <>
              {user?.meta?.profileImage ? (
                <Image
                  source={{
                    uri: user.meta.profileImage,
                    cache: "reload", // Force reload the image
                  }}
                  style={styles.profileImage}
                  onError={(e) => {
                    console.log("Image loading error:", e.nativeEvent.error);
                    console.log("Failed image URL:", user.meta.profileImage);
                    // If image fails to load, show placeholder
                    if (user) {
                      setUser({
                        ...user,
                        meta: { ...user.meta, profileImage: null },
                      });
                    }
                  }}
                  defaultSource={require("@/assets/images/default-avatar.png")}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person-outline" size={30} color="#666" />
                </View>
              )}
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user?.name}</Text>
                <Text style={styles.userPhone}>{`${
                  user?.meta?.COUNTRY_CODE || "+91"
                } ${user?.phone}`}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  router.navigate({
                    pathname: "/editProfileScreen" as any,
                    params: {
                      userId,
                      is_cached: JSON.stringify(true),
                      cache_str: JSON.stringify({
                        CURRENT_TOKEN,
                        user: user,
                      }),
                    },
                  });
                }}
                style={styles.editIconContainer}
              >
                <Ionicons name="create-outline" size={24} color="#999" />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* First Section */}
        <View style={styles.section}>
          <MenuItem
            iconName="cube"
            label="Recent Orders"
            onPress={() => {
              if (isGuest) {
                showSignInModal({
                  title: "Sign In Required",
                  message:
                    "Please create an account or sign in to view your orders.",
                });
              } else {
                router.navigate({
                  pathname: "/orders/recentOrder",
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }
            }}
          />
          <MenuItem
            iconName="people"
            label="Refer a friend"
            onPress={() => {
              if (isGuest) {
                showSignInModal({
                  title: "Sign In Required",
                  message:
                    "Please create an account or sign in to refer friends.",
                });
              } else {
                router.navigate({
                  pathname: "/coming-soon" as any,
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }
            }}
          />

          <MenuItem
            iconName="alert-circle"
            label="Report an Error"
            onPress={() => {
              if (isGuest) {
                showSignInModal({
                  title: "Sign In Required",
                  message:
                    "Please create an account or sign in to report an error.",
                });
              } else {
                router.navigate({
                  pathname: "/coming-soon" as any,
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }
            }}
          />

          <MenuItem
            iconName="chatbubble"
            label="Talk to a Founder"
            subtitle="+91 77270 82097"
            onPress={() => {
              const phoneNumber = "+917727082097";
              const whatsappUrl = `whatsapp://send?phone=${phoneNumber}`;
              const whatsappWebUrl = `https://wa.me/${phoneNumber}`;

              try {
                // Try to open WhatsApp app first
                Linking.canOpenURL(whatsappUrl)
                  .then((supported) => {
                    if (supported) {
                      Linking.openURL(whatsappUrl);
                    } else {
                      // Fallback to WhatsApp Web
                      Linking.openURL(whatsappWebUrl);
                    }
                  })
                  .catch((error) => {
                    console.error("Error opening WhatsApp:", error);
                    // Final fallback to WhatsApp Web
                    Linking.openURL(whatsappWebUrl);
                  });
              } catch (error) {
                console.error("Error opening WhatsApp:", error);
              }
            }}
          />
        </View>

        {/* Second Section */}
        <View style={styles.section}>
          <MenuItem
            iconName="resize"
            label="Edit your Measurements"
            onPress={() => {
              if (isGuest) {
                showSignInModal({
                  title: "Sign In Required",
                  message:
                    "Please create an account or sign in to edit your measurements.",
                });
              } else {
                router.navigate({
                  pathname: "/coming-soon" as any,
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }
            }}
          />
          <MenuItem
            iconName="ban"
            label="Brand Blacklist"
            onPress={() => {
              if (isGuest) {
                showSignInModal({
                  title: "Sign In Required",
                  message:
                    "Please create an account or sign in to manage brand preferences.",
                });
              } else {
                router.navigate({
                  pathname: "/coming-soon" as any,
                  params: {
                    userId,
                    is_cached: JSON.stringify(false),
                    cache_str: JSON.stringify({
                      ...cache,
                      CURRENT_TOKEN,
                    }),
                  },
                });
              }
            }}
          />
          <MenuItem
            iconName="help-circle"
            label="Show App Tutorial"
            onPress={async () => {
              // hahaha dekho tutorial
              await TutorialService.resetTutorial();
              router.navigate({
                pathname: "/swipe",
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
          />
          <MenuItem
            iconName="share-social"
            label="Follow our Socials"
            onPress={() => setSocialsModalVisible(true)}
          />
        </View>

        {/* Logout or Sign In */}
        <TouchableOpacity
          style={styles.logoutContainer}
          onPress={() => {
            if (isGuest) {
              showSignInModal({
                title: "Sign In",
                message: "Create an account or sign in to access all features.",
              });
            } else {
              setLogoutModalVisible(true);
            }
          }}
        >
          <Text style={styles.logoutText}>
            {isGuest ? "Sign In" : "Log Out"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={logoutModalVisible}
        onRequestClose={() => setLogoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Logout</Text>
            <Text style={styles.modalText}>
              Are you sure you want to log out?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setLogoutModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleLogout}
              >
                <Text style={styles.confirmButtonText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Follow our Socials Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={socialsModalVisible}
        onRequestClose={() => setSocialsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.socialModalContent}>
            <Text style={styles.modalTitle}>Follow Us</Text>
            <Text style={styles.modalText}>
              Stay connected with Drippit on social media!
            </Text>

            <TouchableOpacity
              style={styles.socialButton}
              onPress={handleOpenInstagram}
            >
              <View style={styles.socialButtonContent}>
                <View style={styles.instagramIconContainer}>
                  <Ionicons name="logo-instagram" size={24} color="#fff" />
                </View>
                <View style={styles.socialButtonTextContainer}>
                  <Text style={styles.socialButtonTitle}>Instagram</Text>
                  <Text style={styles.socialButtonSubtitle}>@drippit.in</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#999" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setSocialsModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* show the current version of the app */}
      <View style={styles.versionContainer}>
        <Text style={styles.versionText}>{version}</Text>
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
        <TouchableOpacity style={styles.tabButton}>
          <Ionicons name="person" size={24} color="#666" />
        </TouchableOpacity>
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
    </SafeAreaView>
  );
}

const MenuItem = ({ iconName, label, subtitle, onPress }: any) => {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuItemLeft}>
        <Ionicons
          name={iconName}
          size={20}
          color="#000"
          style={styles.menuIcon}
        />
        <View style={styles.menuTextContainer}>
          <Text style={styles.menuLabel}>{label}</Text>
          {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#999" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  backButton: {
    paddingRight: 10,
    paddingVertical: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  contentContainer: {
    paddingBottom: 90,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 15,
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 15,
    marginTop: 20,
    marginBottom: 30,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#D3D3D3",
    marginRight: 15,
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#D3D3D3",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  userInfo: {
    flexDirection: "column",
  },
  userName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 14,
    color: "#666666",
  },
  editIconContainer: {
    marginLeft: "auto",
    paddingLeft: 10,
  },
  section: {
    backgroundColor: "#F8F8F8",
    borderRadius: 12,
    marginHorizontal: 15,
    marginBottom: 20,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 50,
    paddingHorizontal: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E0E0E0",
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuIcon: {
    marginRight: 10,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 16,
    color: "#666666",
  },
  menuSubtitle: {
    fontSize: 13,
    color: "#999999",
    marginTop: 2,
  },
  logoutContainer: {
    marginHorizontal: 15,
    marginTop: 10,
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
  },
  logoutText: {
    fontSize: 16,
    color: "#D6336C",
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: width * 0.8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#000",
  },
  modalText: {
    marginBottom: 20,
    textAlign: "center",
    color: "#666",
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  modalButton: {
    borderRadius: 12,
    padding: 10,
    elevation: 2,
    minWidth: 100,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F9F9F9",
    marginRight: 10,
  },
  confirmButton: {
    backgroundColor: "#D6336C",
    marginLeft: 10,
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "bold",
    textAlign: "center",
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
  },
  socialModalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: width * 0.85,
  },
  socialButton: {
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 15,
    marginVertical: 10,
    width: "100%",
  },
  socialButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  instagramIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E1306C", // Instagram brand color
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  socialButtonTextContainer: {
    flex: 1,
    marginRight: 10,
  },
  socialButtonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 2,
  },
  socialButtonSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  modalCloseButton: {
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 12,
    marginTop: 15,
    width: "100%",
    alignItems: "center",
  },
  modalCloseButtonText: {
    color: "#666",
    fontWeight: "600",
    fontSize: 16,
  },
  versionContainer: {
    marginTop: 20,
    alignItems: "flex-end",
    marginRight: 10,
  },
  versionText: {
    fontSize: 12,
    color: "#999",
  },
});
