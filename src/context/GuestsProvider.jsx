// src/context/GuestsProvider.jsx
import { createContext, useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "react-router-dom";
import supabase from "../lib/supabaseClient";
import PropTypes from "prop-types";
import { LIST_MOTION_MS } from "../utils/actionTiming.js";
import { mergeItemsWithExiting } from "../utils/listMotion.js";
import { logger } from "../lib/logger.js";

export const GuestsContext = createContext();

export const GuestsProvider = ({ children }) => {
  const [guests, setGuests] = useState(null);
  const [mainGuests, setMainGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enteringGuestIds, setEnteringGuestIds] = useState([]);
  const [exitingGuestIds, setExitingGuestIds] = useState([]);
  const { event_id } = useParams();
  const guestsRef = useRef(guests);
  const exitingGuestsRef = useRef([]);
  const hasLoadedGuestsRef = useRef(false);
  const motionTimeoutsRef = useRef([]);

  useEffect(() => {
    guestsRef.current = guests;
  }, [guests]);

  useEffect(() => {
    const timeoutsRef = motionTimeoutsRef;
    return () => {
      timeoutsRef.current.forEach((timeoutId) => {
        window.clearTimeout(timeoutId);
      });
    };
  }, []);

  const scheduleMotionClear = (callback, delay = LIST_MOTION_MS) => {
    const timeoutId = window.setTimeout(callback, delay);
    motionTimeoutsRef.current.push(timeoutId);
  };

  const markGuestsEntering = (ids) => {
    const nextIds = ids.filter(Boolean);
    if (!nextIds.length) return;

    setEnteringGuestIds(nextIds);
  };

  const clearEnteringGuestIds = () => {
    setEnteringGuestIds([]);
  };

  const holdGuestsForExit = (ids) => {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return;

    const snapshots = (guestsRef.current || []).filter((guest) =>
      uniqueIds.includes(guest.id)
    );

    exitingGuestsRef.current = [
      ...exitingGuestsRef.current.filter(
        (guest) => !uniqueIds.includes(guest.id)
      ),
      ...snapshots,
    ];
  };

  const playGuestsExit = (ids) => {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return;

    holdGuestsForExit(uniqueIds);
    setExitingGuestIds((prev) => [...new Set([...prev, ...uniqueIds])]);

    scheduleMotionClear(() => {
      setGuests((prev) =>
        (prev || []).filter((guest) => !uniqueIds.includes(guest.id))
      );
      exitingGuestsRef.current = exitingGuestsRef.current.filter(
        (guest) => !uniqueIds.includes(guest.id)
      );
      setExitingGuestIds((prev) =>
        prev.filter((id) => !uniqueIds.includes(id))
      );
    });
  };

  const getGuests = useCallback(async () => {
  if (!event_id) throw new Error("No se proporcionó event_id");

  if (!hasLoadedGuestsRef.current) {
    setLoading(true);
  }

  try {
    const { data, error } = await supabase
      .from("guests")
      .select(`
        id,
        name,
        phone,
        attendance,
        access_token,
        ticket_token,
        check_in,
        checked_in_at,
        "table",
        is_main,
        group_id,
        groups (
          guests (
            id,
            name,
            is_main
          )
        )
      `)
      .eq("event_id", event_id)
        
    if (error) throw error;

    setGuests((prev) =>
      mergeItemsWithExiting(data, exitingGuestsRef.current, prev)
    );

    return data;
  } catch (error) {
    logger.error("Error fetching guests:", error);
    setGuests([]);
    return [];
  } finally {
    hasLoadedGuestsRef.current = true;
    setLoading(false);
  }
}, [event_id]);

  const getMainGuests = useCallback(async () => {
    if (!event_id) return;

    if (!hasLoadedGuestsRef.current) {
      setLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from("guests")
        .select("*")
        .eq("event_id", event_id)
        .eq("is_main", true);

      if (error) throw error;

      setMainGuests(data);
    } catch (error) {
      logger.error("Error fetching main guests:", error);
      setMainGuests([]);
    } finally {
      setLoading(false);
    }
  }, [event_id]);

  const addGuest = async (guest) => {
    try {
      const { data, error } = await supabase
        .from("guests")
        .insert([guest])
        .select();

      if (error) throw error;

      setGuests((prev) => [...(prev || []), data[0]]);
      markGuestsEntering([data[0].id]);

      return data;
    } catch (error) {
      logger.error("Error adding guest:", error);
      throw error;
    }
  }

  const importGuestsFromCSV = async (guests) => {
    try {
      setLoading(true)
      const previousIds = new Set((guestsRef.current || []).map((guest) => guest.id));

      const { data, error } = await supabase.functions.invoke("import-guests", {
        body: {
          guests,
          event_id
        }
      })

      if (error) throw error
      
      const fetchedGuests = await getGuests()
      const importedIds = (fetchedGuests || [])
        .map((guest) => guest.id)
        .filter((id) => !previousIds.has(id));
      markGuestsEntering(importedIds.slice(0, 8));

      return data
    } catch (error) {
      logger.error("Error importing guests from CSV:", error);
      throw error
    } finally {
      setLoading(false)
    }
  }

  const updateGuest = async (id, updates) => {
    try {
      const { data, error } = await supabase
        .from("guests")
        .update(updates)
        .eq("id", id)
        .select(`
          id,
          name,
          phone,
          attendance,
          is_main,
          group_id,
          groups (
            guests (
              id,
              name,
              is_main
            )
          )
        `)
        .eq("event_id", event_id)
        .eq("groups.guests.is_main", true);

      if (error) throw error;

      setGuests((prev) => prev.map((g) => (g.id === id ? data[0] : g)));
      return data[0];
    } catch (error) {
      logger.error("Error updating guest:", error);
      throw error;
    }
  };

  const updateGuestAttendance = async (id, updates) => {
  try {
    const { data, error } = await supabase
      .from("guests")
      .update(updates)
      .eq("id", id)
      .eq("event_id", event_id)
      .select();

    if (error) throw error;

    setGuests((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...data[0] } : g))
    );

    return data[0];
  } catch (error) {
    logger.error("Error updating guest attendance:", error);
    throw error;
  }
};

  const checkInGuest = async (id) => {
    return updateGuestAttendance(id, {
      check_in: true,
      checked_in_at: new Date().toISOString(),
    });
  };

  const undoCheckIn = async (id) => {
    return updateGuestAttendance(id, {
      check_in: false,
      checked_in_at: null,
    });
  };

  const deleteGuest = async (id) => {
    try {
      const { data, error } = await supabase
        .from("guests")
        .delete()
        .eq("id", id)
        .select();

      if (error) throw error;

      if (data.length === 0) {
        logger.warn("No guest was deleted. Check policies or the guest id.", {
          guest_id: id,
        });
        return false;
      }

      holdGuestsForExit([id]);
    } catch (error) {
      logger.error("Error deleting guest:", error);
      throw error;
    }
  };

  const deleteGuestsBulk = async (ids) => {
  const { error } = await supabase
    .from("guests")
    .delete()
    .in("id", ids);

  if (error) throw error;

  holdGuestsForExit(ids);
};

  const createGroup = async (event_id) => {
    try {
      const { data, error } = await supabase
        .from("groups")
        .insert({ event_id })
        .select()
        .single();

      if (error) throw error;

      getMainGuests(); // refrescar main guests para que el cambio se refleje en la UI
      return data;
    } catch (error) {
      logger.error("Error creating group for guest:", error);
      throw error;
    }
  }

  const deleteGroup = async (group_id) => {
    try {
      const { data, error } = await supabase
        .from("groups")
        .delete()
        .eq("id", group_id)
        .select();

      if (error) throw error;

      getMainGuests(); // refrescar main guests para que el cambio se refleje en la UI
      return data;
    } catch (error) {
      logger.error("Error deleting group:", error);
      throw error;
    }
  }

  useEffect(() => {
    getGuests();
    getMainGuests();

    if (!event_id) throw new Error("No se proporcionó event_id");

    // Suscripción SOLO para los invitados de este evento
    const subscription = supabase
      .channel(`guests-${event_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "guests",
          filter: `event_id=eq.${event_id}`,
        },
        (payload) => {
          logger.debug("Realtime guests change", {
            event_type: payload.eventType,
            event_id,
          });
          getGuests(); // Refresh the list on any change
          getMainGuests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [event_id, getGuests]);

  return (
    <GuestsContext.Provider
      value={{
        guests,
        enteringGuestIds,
        exitingGuestIds,
        clearEnteringGuestIds,
        playGuestsExit,
        getGuests,
        addGuest,
        importGuestsFromCSV,
        updateGuest,
        deleteGuest,
        deleteGuestsBulk,
        loading,
        setLoading,
        getMainGuests,
        mainGuests,
        createGroup,
        deleteGroup,
        updateGuestAttendance,
        checkInGuest,
        undoCheckIn
      }}
    >
      {children}
    </GuestsContext.Provider>
  );
};

GuestsProvider.propTypes = {
  children: PropTypes.node.isRequired,
};