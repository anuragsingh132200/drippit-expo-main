import { useSession } from "@/context/ctx";
import { Redirect, useLocalSearchParams } from "expo-router";
import { getToken } from "@/services/local";
import SplashScreen from "@/components/ui/SplashScreen";
import { useEffect, useState } from "react";
import axios from "axios";
import { Endpoints } from "@/constants/Endpoints";

export default function Index() {
  const { session, signOut } = useSession();
  const params = useLocalSearchParams();
  const [isValidating, setIsValidating] = useState(true);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    const validateSession = async () => {
      if (!session) {
        setIsValidating(false);
        return;
      }
      try {
        const token = await getToken();
        if (!token.value) {
          console.log("No token found, signing out");
          signOut();
          setIsValidating(false);
          return;
        }

        // Validate token with backend
        await axios.get(Endpoints.USERS_RETRIEVE_USER, {
          headers: {
            "x-access-token": token.value,
            Authentication: "Bearer " + token.value,
          },
        });

        setIsValidSession(true);
      } catch (error) {
        console.error("Session validation failed:", error);
        signOut();
        setIsValidSession(false);
      } finally {
        setIsValidating(false);
      }
    };

    validateSession();
  }, [session, signOut]);

  if (isValidating) {
    return <SplashScreen />;
  }

  if (
    session &&
    isValidSession &&
    params.userId &&
    params.userId !== "undefined" &&
    params.userId !== ""
  ) {
    return (
      <Redirect
        href={{
          pathname: "/swipe",
          params: {
            userId: params.userId,
          },
        }}
      />
    );
  }

  return <Redirect href="/welcome" />;
}
