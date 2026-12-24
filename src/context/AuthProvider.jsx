// src/context/AuthProvider.jsx
import { createContext, useEffect, useState } from "react";
import * as Sentry from "@sentry/react";
import supabase from "../lib/supabaseClient";
import PropTypes from "prop-types";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Revisar si hay sesión activa
    const getSession = async () => {
      const { data } = await supabase.auth.getSession();
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      Sentry.setUser(nextUser ? { id: nextUser.id } : null);
      setLoading(false);
    };
    getSession();

    // Escuchar cambios de sesión
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        Sentry.setUser(nextUser ? { id: nextUser.id } : null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
