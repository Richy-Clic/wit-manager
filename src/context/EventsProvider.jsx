import { useState, createContext, useEffect, useCallback, useContext, useRef } from "react";
import PropTypes from "prop-types";
import supabase from "../lib/supabaseClient";
import { uploadEventImage } from "../services/uploadEventImage";
import convert2WebP from "../utils/convert2Webp";
import { getCurrentUser } from "../services/getCurrentUser";
import { AuthContext } from "./AuthProvider";
import { LIST_MOTION_MS } from "../utils/actionTiming.js";
import { mergeItemsWithExiting } from "../utils/listMotion.js";
import { logger } from "../lib/logger.js";

export const EventsContext = createContext();

export const EventsProvider = ({ children }) => {
  const { user, loading: authLoading } = useContext(AuthContext);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [loadingImgages, setLoadingImages] = useState(true);
  const [events, setEvents] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [images, setImages] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [showEventDetails, setShowEventDetails] = useState(false);
  const [enteringEventIds, setEnteringEventIds] = useState([]);
  const [exitingEventIds, setExitingEventIds] = useState([]);
  const eventsRef = useRef(events);
  const exitingEventsRef = useRef([]);
  const eventMotionTimeoutsRef = useRef([]);

  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    const timeoutsRef = eventMotionTimeoutsRef;
    return () => {
      timeoutsRef.current.forEach((timeoutId) => {
        window.clearTimeout(timeoutId);
      });
    };
  }, []);

  const markEventsEntering = (ids) => {
    const nextIds = ids.filter(Boolean);
    if (!nextIds.length) return;

    setEnteringEventIds(nextIds);
  };

  const clearEnteringEventIds = () => {
    setEnteringEventIds([]);
  };

  const holdEventsForExit = (ids) => {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return;

    const snapshots = (eventsRef.current || []).filter((event) =>
      uniqueIds.includes(event.id)
    );

    exitingEventsRef.current = [
      ...exitingEventsRef.current.filter(
        (event) => !uniqueIds.includes(event.id)
      ),
      ...snapshots,
    ];
  };

  const playEventsExit = (ids) => {
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    if (!uniqueIds.length) return;

    holdEventsForExit(uniqueIds);
    setExitingEventIds((prev) => [...new Set([...prev, ...uniqueIds])]);

    const timeoutId = window.setTimeout(() => {
      setEvents((prev) =>
        (prev || []).filter((event) => !uniqueIds.includes(event.id))
      );
      exitingEventsRef.current = exitingEventsRef.current.filter(
        (event) => !uniqueIds.includes(event.id)
      );
      setExitingEventIds((prev) =>
        prev.filter((id) => !uniqueIds.includes(id))
      );
    }, LIST_MOTION_MS);
    eventMotionTimeoutsRef.current.push(timeoutId);
  };


  // ========================
  //  EVENTS
  // ========================
  const getEvents = async () => {
    setLoadingEvents(true);
    try {
      const currentUser = await getCurrentUser();

      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setEvents((prev) =>
        mergeItemsWithExiting(data, exitingEventsRef.current, prev)
      );
    } catch (err) {
      logger.error("Error fetching events:", err);
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  };

  const createEvent = async (event) => {
    setLoadingEvents(true);
    try {
      const currentUser = await getCurrentUser();

      const payload = { ...event, user_id: currentUser.id };
      const { data, error } = await supabase
        .from("events")
        .insert([payload])
        .select();

      if (error) throw error;

      setEvents(prev => [data[0], ...(prev || [])]);
      markEventsEntering([data[0].id]);

      return data;
    } catch (error) {
      logger.error("Error creating event:", error);
      throw error
    } finally {
      setLoadingEvents(false);
    }
  };

  const updateEvent = async (id, updates) => {
    setLoadingEvents(true)
    try {
      const { data, error } = await supabase
        .from("events")
        .update(updates)
        .eq("id", id)
        .select();

      if (error) throw error;

      setEvents((prev) =>
        prev.map((w) => (w.id === id ? data[0] : w))
      );
      return data[0];
    } catch (err) {
      logger.error("Error updating event:", err);
      throw new Error("Error updating event: ", err.message);
    } finally {
      setLoadingEvents(false);
    }
  };

  const deleteEvent = async (id) => {
    setLoadingEvents(true);
    try {
      const { error } = await supabase
        .from("events")
        .delete()
        .eq("id", id);

      if (error) throw error;

      holdEventsForExit([id]);
      return true;
    } catch (err) {
      logger.error("Error deleting event:", err);
      return false;
    } finally {
      setLoadingEvents(false);
    }
  };

  // ========================
  //  TEMPLATES
  // ========================
  const getTemplates = async () => {
    setLoadingTemplates(true);
    try {
      const { data, error } = await supabase
        .from("templates")
        .select("*");

      if (error) throw error;
      setTemplates(data);
    } catch (err) {
      logger.error("Error fetching templates:", err);
      setTemplates([]);
    } finally {
      setLoadingTemplates(false);
    }
  };

  // ========================
  //  IMAGES
  // ========================
  const getImages = useCallback(async (event_id) => {
    setLoadingImages(true);
    try {
      const { data, error } = await supabase
        .from("event_photos")
        .select("*")
        .eq("event_id", event_id);

      if (error) throw error;

      setImages(data);
    } catch (err) {
      logger.error("Error fetching images:", err);
      setImages([]);
    } finally {
      setLoadingImages(false);
    }
  }, []);

  const uploadImages = async ({ eventId, headerImage, galleryImages }) => {
    setLoadingImages(true);

    try {
      if (!(headerImage instanceof File) && !galleryImages.some(img => img instanceof File)) {
        return { warning: true };
      }

      if (headerImage instanceof File) {
        const headerOptimized = await convert2WebP(headerImage);

        await uploadEventImage({
          file: headerOptimized,
          eventId,
          type: "header"
        });
      }

      const galleryImgFiles = galleryImages.filter(img => img instanceof File);
      for (const img of galleryImgFiles) {
        const imgOptimized = await convert2WebP(img);

        await uploadEventImage({
          file: imgOptimized,
          eventId,
          type: "gallery"
        });
        logger.debug("Event gallery file uploaded", { event_id: eventId });
      }

      await getImages(eventId);

      return { success: true };
    } catch (error) {
      return { success: false, error };
    } finally {
      setLoadingImages(false);
    }
  };

  const deleteImagesFromStorage = async (paths) => {
    setLoadingImages(true);
    try {
      const { error } = await supabase
        .storage
        .from("events")
        .remove(paths);

      if (error) {
        throw error;
      }
    } catch (error) {
      logger.error("Storage delete error:", error);
    } finally {
      setLoadingImages(false);
    }
  };

  const deleteImagesFromDB = async (paths, eventId) => {
    setLoadingImages(true);
    try {
      const { error } = await supabase
        .from("event_photos")
        .delete()
        .in("path", paths)
        .eq("event_id", eventId);

      if (error) {
        throw error;
      }
    } catch (error) {
      logger.error("Database image delete error:", error);
    } finally {
      setLoadingImages(false);
    }
  };



  // ========================
  //  INIT
  // ========================
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setEvents([]);
      setLoadingEvents(false);
      setSelectedEventId(null);
      setShowEventDetails(false);
      return;
    }

    getEvents();
    getTemplates();

    // Suscripción SOLO para Events
    const subscription = supabase
      .channel("events")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "events",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          logger.debug("Realtime events change", {
            event_type: payload.eventType,
          });
          getEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [user, authLoading]);

  return (
    <EventsContext.Provider
      value={{
        loadingEvents,
        loadingTemplates,
        loadingImgages,
        events,
        enteringEventIds,
        exitingEventIds,
        clearEnteringEventIds,
        playEventsExit,
        templates,
        images,
        selectedEventId,
        setSelectedEventId,
        showEventDetails,
        setShowEventDetails,
        getEvents,
        createEvent,
        updateEvent,
        deleteEvent,
        getTemplates,
        getImages,
        uploadImages,
        deleteImagesFromStorage,
        deleteImagesFromDB
      }}
    >
      {children}
    </EventsContext.Provider>
  );
};

EventsProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
