import React, { useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";
import { Ionicons } from "@expo/vector-icons";
import {
  SafeAreaView,
  View,
  TouchableOpacity,
  ScrollView,
  Text,
  StyleSheet,
  Image,
} from "react-native";

type AddressItem = {
  CURRENT_ADDRESS_NAME: string;
  CURRENT_ADDRESS_MOBILE: string;
  CURRENT_ADDRESS_PINCODE: string;
  CURRENT_ADDRESS_LINE: string;
  CURRENT_ADDRESS_LOCALITY: string;
  CURRENT_ADDRESS_CITY: string;
  CURRENT_ADDRESS_STATE: string;
  CURRENT_ADDRESS_SELECTED?: boolean;
}

export default function AllAddress() {
  const [showPopup, setShowPopup] = React.useState(false);
  const { userId, is_cached, cache_str } = useLocalSearchParams();
  const cache = JSON.parse(cache_str as string);
  const [addresses, setAddresses] = React.useState<AddressItem[]>([]);
  const [currentToken, setCurrentToken] = React.useState(cache.CURRENT_TOKEN);
  const [isLoading, setIsLoading] = React.useState(true);
  useEffect(() => {
    setIsLoading(true);
    axios
      .get(Endpoints.USERS_RETRIEVE_USER + `/${userId}`, {
        headers: {
          "x-access-token": cache.CURRENT_TOKEN,
          Authentication: `Basic ${cache.CURRENT_TOKEN}`,
        },
      })
      .then(async (res) => {
        console.log(res.data);
        setCurrentToken(res.data.token);
        if (res.data.response.meta.CURRENT_ORDER_ADDRESSES.length > 0) {
          setAddresses(res.data.response.meta.CURRENT_ORDER_ADDRESSES);
        }
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const handleSelect = (id: string) => {
    setAddresses(
      addresses.map((addr) => ({
        ...addr,
        CURRENT_ADDRESS_SELECTED: addr.CURRENT_ADDRESS_NAME === id,
      }))
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {isLoading && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(255,255,255,0.8)',
          zIndex: 2000,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <Image source={require('@/assets/images/loading.gif')} style={{ width: 100, height: 100 }} />
        </View>
      )}
      {showPopup && (
        <View style={{
          position: 'absolute',
          top: 60,
          left: 0,
          right: 0,
          zIndex: 1000,
          backgroundColor: '#333',
          padding: 16,
          margin: 16,
          borderRadius: 8,
          alignItems: 'center',
        }}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>
            Please select an address or add a new one
          </Text>
        </View>
      )}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            router.back();
          }}
        >
          <Ionicons name="chevron-back" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Address</Text>
      </View>

      <ScrollView style={styles.content}>
        {!isLoading && addresses.map((address) => (
          <TouchableOpacity
            key={address.CURRENT_ADDRESS_NAME}
            style={styles.addressCard}
            onPress={() => handleSelect(address.CURRENT_ADDRESS_NAME)}
          >
            <View style={styles.radioContainer}>
              <View
                style={[
                  styles.radio,
                  address.CURRENT_ADDRESS_SELECTED && styles.radioSelected,
                ]}
              >
                {address.CURRENT_ADDRESS_SELECTED && (
                  <View style={styles.radioInner} />
                )}
              </View>
            </View>
            <View style={styles.addressContent}>
              <Text style={styles.name}>{address.CURRENT_ADDRESS_NAME}</Text>
              <Text style={styles.address}>{address.CURRENT_ADDRESS_LINE}</Text>
              <Text style={styles.mobile}>
                Mobile: {address.CURRENT_ADDRESS_MOBILE}
              </Text>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionButton} onPress={()=>{
                  // remove the address
                  setIsLoading(true);
                  addresses.splice(addresses.indexOf(address), 1);
                  setAddresses([...addresses]);

                  axios
                   .patch(Endpoints.USERS_UPDATE_USER+ `${userId}`, {
                      headers: {
                        "x-access-token": currentToken,
                        Authentication: `Basic ${currentToken}`,
                      },
                      data: {
                        CURRENT_ADDRESS_NAME: address.CURRENT_ADDRESS_NAME,
                      },
                    })
                   .then(() => {
                     setIsLoading(false);
                   })
                }}>
                  <Text style={styles.actionButtonText}>REMOVE</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.addNewButton}
          onPress={() => {
            router.navigate({
              pathname: "/utils/addNewAddress",
              params: {
                userId,
                is_cached,
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN: currentToken,
                }),
              },
            });
          }}
        >
          <Ionicons name="add-circle" size={24} color="black" />
          <Text style={styles.addNewText}>Add New Address</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => {
            const selectedAddress = addresses.find(
              (addr) => addr.CURRENT_ADDRESS_SELECTED
            );
            if (!selectedAddress) {
              setShowPopup(true);
              setTimeout(() => setShowPopup(false), 5000);
              return;
            }
            router.navigate({
              pathname: "/utils/payments",
              params: {
                userId: userId,
                is_cached: JSON.stringify(true),
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_ADDRESS: selectedAddress,
                }),
              },
            });
          }}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomTabContainer}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.replace({
              pathname: "/swipe",
              params: {
                userId,
              },
            });
          }}
        >
          <Ionicons name="home-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            // navigation.navigate("AllClosets", {
            //   userId: route.params.userId,
            //   is_cached: true,
            //   cache: {
            //     ...route.params.cache,
            //     CURRENT_TOKEN: currentToken,
            //   },
            // })
          }}
        >
          <Ionicons name="bookmark-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            // navigation.navigate("SearchScreen", {
            //   userId: route.params.userId,
            //   is_cached: true,
            //   cache: {
            //     ...route.params.cache,
            //     CURRENT_TOKEN: currentToken,
            //   },
            // } as any)
          }}
        >
          <Ionicons name="compass-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() =>
            router.navigate({
              pathname: "/products/cart",
              params: {
                userId: userId,
                is_cached,
                cache_str: JSON.stringify({
                  ...cache,
                  CURRENT_TOKEN: currentToken,
                }),
              },
            })
          }
        >
          <Ionicons name="cart" size={24} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => {
            router.navigate({
              pathname: "/profile",
              params: {
                userId,
                meta_str: JSON.stringify(cache),
              },
            });
          }}
        >
          <Ionicons name="person-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 12,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  addressCard: {
    flexDirection: "row",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  radioContainer: {
    marginRight: 12,
    paddingTop: 4,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: "#000",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#000",
  },
  addressContent: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  mobile: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 100,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: "500",
  },
  addNewButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 8,
  },
  addNewText: {
    fontSize: 16,
    fontWeight: "500",
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
  },
  continueButton: {
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 100,
    alignItems: "center",
  },
  continueButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    padding: 8,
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
});
