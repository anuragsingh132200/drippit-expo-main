import {
  useContext,
  createContext,
  type PropsWithChildren,
  useEffect,
  useState,
  useRef,
} from "react";
import { Alert } from "react-native";
import { useStorageState } from "./useStorageState";
import {
  getToken,
  isTokenValid,
  decodeJWT,
  clearTokens,
} from "@/services/local";

const AuthContext = createContext<{
  signIn: (token: string) => void;
  signOut: () => void;
  signInAsGuest: () => void; // Add this
  session?: string | null;
  user?: any | null;
  isLoading: boolean;
  isSigningOut: boolean;
  isGuest: boolean; // Add this
}>({
  signIn: () => null,
  signOut: () => null,
  signInAsGuest: () => null, // Add this
  session: null,
  user: null,
  isLoading: false,
  isSigningOut: false,
  isGuest: false, // Add this
});

// This hook can be used to access the user info.
function useSession() {
  const value = useContext(AuthContext);
  if (process.env.NODE_ENV !== "production") {
    if (!value) {
      throw new Error("useSession must be wrapped in a <SessionProvider />");
    }
  }
  return value;
}

function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState("session");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [isGuest, setIsGuest] = useState(false); // Add this
  const restoredRef = useRef(false);

  // Restore session from token if session is missing (run only on mount)
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    async function restoreSession() {
      // Only restore if session is null on mount
      if (!session) {
        const valid = await isTokenValid();
        if (valid) {
          const token = await getToken();
          if (token.value) {
            setSession(token.value);
            console.log("[CTX] Session restored from token:");
          }
        } else {
          console.log("[CTX] No valid token found.");
        }
      } else {
        console.log("[CTX] Session already exists:");
      }
    }
    restoreSession();
    // Only run on mount!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // <--- empty dependency array

  // Update user state when session changes
  useEffect(() => {
    if (session) {
      const decoded = decodeJWT(session);
      setUser(decoded);
      setIsGuest(false);
    } else {
      setUser(null);
      setIsGuest(false);
    }
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        signIn: (token: string) => {
          // console.log('[CTX] signIn called with token:', token);
          setSession(token);
          setIsSigningOut(false);
          setIsGuest(false);
        },
        signOut: () => {
          console.log("[CTX] signOut called");
          setIsSigningOut(true);
          setSession(null);
          setIsGuest(false);
          clearTokens(); // <-- clear all tokens from storage
          Alert.alert(
            "Signed Out Successfully",
            "You have been signed out successfully.",
            [
              {
                text: "OK",
                onPress: () => console.log("[CTX] User signed out"),
              },
            ]
          );
        },
        signInAsGuest: () => {
          console.log("[CTX] signInAsGuest called");
          setIsGuest(true);
          setSession(null);
          setIsSigningOut(false);
        },
        session,
        user, // <-- provide user
        isLoading,
        isSigningOut,
        isGuest, // Add this
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { useSession, SessionProvider };
