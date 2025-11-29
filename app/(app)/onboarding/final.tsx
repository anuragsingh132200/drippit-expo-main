import { Endpoints } from "@/constants/Endpoints";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import {
  View,
  SafeAreaView,
  TouchableOpacity,
  Text,
  StyleSheet,
  Image,
} from "react-native";
import { useSession } from "@/context/ctx";
import { TutorialService } from "@/services/local";

const ProgressBar = () => {
  const totalSteps = 4;
  const currentStep = 4;

  return (
    <View style={styles.progressContainer}>
      {[...Array(totalSteps)].map((_, index) => (
        <View
          key={index}
          style={[
            styles.progressSegment,
            index <= currentStep - 1 ? styles.activeSegment : null,
          ]}
        />
      ))}
    </View>
  );
};

export default function FinalOnboarding() {
  const { session, signIn } = useSession();
  const { userId, meta_str } = useLocalSearchParams();
  const meta = JSON.parse(meta_str as string);
  const [ctx, setCtx] = React.useState(session);
  const [cache, setCache] = React.useState<any>({});
  const [isCached, setIsCached] = React.useState(false);
  useEffect(() => {
    axios
      .post(
        Endpoints.USERS_UPDATE_USER + userId,
        {
          meta: {
            ...meta,
            CURRENT_ORDER_ADDRESSES: [],
          },
        },
        {
          headers: {
            "x-access-token": ctx,
            Authentication: `Basic ${ctx}`,
          },
        }
      )
      .then((res) => {
        setCache(res.data);
        console.log(res.data);
        setIsCached(true);
      });
  }, []);
  return (
    <SafeAreaView style={styles.container}>
      <ProgressBar />
      <View style={styles.content}>
        <View style={styles.imageContainer}>
          <Image
            source={require("@/assets/images/Frame.png")}
            style={styles.collageImage}
            resizeMode="cover"
          />
          <View style={styles.overlay}>
            <Text style={styles.logo}>Drippit</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={async () => {
            // Reset tutorial for new users
            await TutorialService.resetTutorial();
            signIn(ctx as string);
            router.replace({
              pathname: "/swipe",
              params: {
                userId,
              },
            });
          }}
        >
          <Text style={styles.buttonText}>Start Swiping</Text>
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
  content: {
    flex: 1,
    padding: 20,
  },
  progressContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 60,
    gap: 4,
    marginBottom: 20,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    backgroundColor: "#E5E5E5",
    borderRadius: 2,
    marginHorizontal: 2,
  },
  activeSegment: {
    backgroundColor: "#000000",
  },
  imageContainer: {
    flex: 1,
    marginBottom: 20,
    borderRadius: 20,
    overflow: "hidden",
  },
  collageImage: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    fontSize: 48,
    fontWeight: "600",
    color: "#fff",
    fontFamily: "serif", // Note: You might need to use a custom font for exact match
  },
  button: {
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 30,
    marginBottom: 20,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});
