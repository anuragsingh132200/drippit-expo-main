import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Modal from "react-native-modal";

interface ConfirmRemoveModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ConfirmRemoveModal: React.FC<ConfirmRemoveModalProps> = ({
  visible,
  onCancel,
  onConfirm,
}) => (
  <Modal
    isVisible={visible}
    onBackdropPress={onCancel}
    onBackButtonPress={onCancel}
    useNativeDriver
  >
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 10,
        padding: 24,
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 12 }}>
        Remove from Cart?
      </Text>
      <Text style={{ fontSize: 14, color: "#555", marginBottom: 24 }}>
        Are you sure you want to remove this product from your cart?
      </Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            marginRight: 8,
            paddingVertical: 12,
            borderRadius: 6,
            backgroundColor: "#eee",
            alignItems: "center",
          }}
          onPress={onCancel}
        >
          <Text style={{ color: "#333", fontWeight: "600" }}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1,
            marginLeft: 8,
            paddingVertical: 12,
            borderRadius: 6,
            backgroundColor: "#E41A3B",
            alignItems: "center",
          }}
          onPress={onConfirm}
        >
          <Text style={{ color: "white", fontWeight: "600" }}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

export default ConfirmRemoveModal;
