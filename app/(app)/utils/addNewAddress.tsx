import { Endpoints } from "@/constants/Endpoints";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SafeAreaView, View, TouchableOpacity, ScrollView, TextInput, StyleSheet, Text, Alert } from "react-native";

type AddressFormData = {
    CURRENT_ADDRESS_NAME: string;
    CURRENT_ADDRESS_MOBILE: string;
    CURRENT_ADDRESS_PINCODE: string;
    CURRENT_ADDRESS_LINE: string;
    CURRENT_ADDRESS_LOCALITY: string;
    CURRENT_ADDRESS_CITY: string;
    CURRENT_ADDRESS_STATE: string;
};

export default function AddNewAddress(){
    const [formData, setFormData] = useState<AddressFormData>({
        CURRENT_ADDRESS_NAME: "",
        CURRENT_ADDRESS_MOBILE: "",
        CURRENT_ADDRESS_PINCODE: "",
        CURRENT_ADDRESS_LINE: "",
        CURRENT_ADDRESS_LOCALITY: "",
        CURRENT_ADDRESS_CITY: "",
        CURRENT_ADDRESS_STATE: "",
      });
      const {userId, is_cached, cache_str} = useLocalSearchParams();
      const cache = JSON.parse(cache_str as string);
      const [meta, setMeta] = useState<any>(cache.meta || {});
      const [currentAddresses, setCurrentAddresses] = useState<AddressFormData[]>(meta?.CURRENT_ORDER_ADDRESSES || []);
    
    
      const handleChange = (field: keyof AddressFormData, value: string) => {
        setFormData((prev) => ({
          ...prev,
          [field]: value,
        }));
      };

      const handleSubmit = () => {
        let updatedAddresses: AddressFormData[] = [];
        axios.get(Endpoints.USERS_RETRIEVE_USER + `/${userId}`, {
          headers: {
            'x-access-token': cache.CURRENT_TOKEN,
            Authentication: `Basic ${cache.CURRENT_TOKEN}`,
          },
        }).then((userRes) => {
          const currentUserMeta = userRes.data.response.meta || {};
          const latestAddresses = currentUserMeta.CURRENT_ORDER_ADDRESSES || [];
          updatedAddresses = [...latestAddresses, formData];

          // Then update with new address
          return axios.post(Endpoints.USERS_UPDATE_USER + `${userId}`, {
            meta: {
              ...currentUserMeta,
              CURRENT_ORDER_ADDRESSES: updatedAddresses,
            },
          }, {
            headers: {
              'x-access-token': cache.CURRENT_TOKEN,
              Authentication: `Basic ${cache.CURRENT_TOKEN}`,
            },
          });
        }).then((res) => {
          router.navigate({
            pathname: "/utils/allAddress", 
            params: {
              userId,
              is_cached: JSON.stringify(false),
              cache_str: JSON.stringify({
                ...cache,
                meta: {
                  ...cache.meta,
                  CURRENT_ORDER_ADDRESSES: updatedAddresses,
                },
              }),
            }
          });
        }).catch((error) => {
          console.error("Error updating address:", error);
          Alert.alert("Error", "Failed to save address. Please try again.");
        });
      };
    
      return (
        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Add New Address</Text>
          </View>
    
    
          {/* Form */}
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>CONTACT DETAILS</Text>
              <TextInput
                style={styles.input}
                placeholder="Home or Office"
                placeholderTextColor="#999"
                value={formData.CURRENT_ADDRESS_NAME}
                onChangeText={(value) => handleChange("CURRENT_ADDRESS_NAME", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="Mobile No*"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                value={formData.CURRENT_ADDRESS_MOBILE}
                onChangeText={(value) => handleChange("CURRENT_ADDRESS_MOBILE", value)}
              />
            </View>
    
    
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>ADDRESS DETAILS</Text>
              <TextInput
                style={styles.input}
                placeholder="Pin Code*"
                placeholderTextColor="#999"
                keyboardType="numeric"
                value={formData.CURRENT_ADDRESS_PINCODE}
                onChangeText={(value) => handleChange("CURRENT_ADDRESS_PINCODE", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="Address (House no, Building, Area)*"
                placeholderTextColor="#999"
                value={formData.CURRENT_ADDRESS_LINE}
                onChangeText={(value) => handleChange("CURRENT_ADDRESS_LINE", value)}
              />
              <TextInput
                style={styles.input}
                placeholder="Locality/Town*"
                placeholderTextColor="#999"
                value={formData.CURRENT_ADDRESS_LOCALITY}
                onChangeText={(value) => handleChange("CURRENT_ADDRESS_LOCALITY", value)}
              />
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="City/District*"
                  placeholderTextColor="#999"
                  value={formData.CURRENT_ADDRESS_CITY}
                  onChangeText={(value) => handleChange("CURRENT_ADDRESS_CITY", value)}
                />
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  placeholder="State*"
                  placeholderTextColor="#999"
                  value={formData.CURRENT_ADDRESS_STATE}
                  onChangeText={(value) => handleChange("CURRENT_ADDRESS_STATE", value)}
                />
              </View>
            </View>
          </ScrollView>
    
    
          {/* Submit Button */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.addButton} onPress={handleSubmit}>
              <Text style={styles.addButtonText}>Save Address</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    };
    
    
    // Styles
    const styles = StyleSheet.create({
      container: {
        flex: 1,
        backgroundColor: "#FAFAFA",
      },
      header: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 18,
        paddingHorizontal: 16,
        backgroundColor: "#fff",
        borderBottomWidth: 1,
        borderBottomColor: "#E0E0E0",
        elevation: 3,
      },
      backButton: {
        padding: 6,
      },
      headerTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#333",
        marginLeft: 12,
      },
      content: {
        paddingHorizontal: 20,
        paddingVertical: 10,
      },
      section: {
        marginBottom: 28,
      },
      sectionTitle: {
        fontSize: 14,
        color: "#666",
        marginBottom: 16,
        textTransform: "uppercase",
        fontWeight: "500",
        letterSpacing: 1,
      },
      input: {
        height: 54,
        borderWidth: 1,
        borderColor: "#DDD",
        backgroundColor: "#fff",
        borderRadius: 14,
        paddingHorizontal: 16,
        color: "#333",
        fontSize: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
      },
      row: {
        flexDirection: "row",
        justifyContent: "space-between",
      },
      halfInput: {
        width: "48%",
      },
      footer: {
        paddingVertical: 18,
        paddingHorizontal: 20,
        backgroundColor: "#fff",
        borderTopWidth: 1,
        borderTopColor: "#E0E0E0",
        elevation: 3,
      },
      addButton: {
        backgroundColor: "#000",
        paddingVertical: 18,
        borderRadius: 14,
        alignItems: "center",
        elevation: 3,
      },
      addButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
      },
    });