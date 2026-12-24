import { BrowserRouter, Route, Routes } from "react-router-dom";
import * as Sentry from "@sentry/react";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import { Toaster } from "sonner";
import { StyleSonnar } from "./styles/index.js";

// Providers
import { AuthProvider } from "./context/AuthProvider.jsx";
import { EventsProvider } from "./context/EventsProvider.jsx";
import { GuestsProvider } from "./context/GuestsProvider.jsx";

// Layout & Guards
import PrivateRoute from "./components/Privaterouter.jsx";
import MainLayout from "./layouts/MainLayout";
import SentryRouteTracker from "./components/SentryRouteTracker.jsx";

// Pages
import Login from "./pages/Login.jsx";
import Events from "./pages/Events.jsx";
import NewEvent from "./pages/NewEvent.jsx";
import EditEvent from "./pages/EditEvent.jsx";
import Guests from "./pages/Guests.jsx";
import CheckIn from "./pages/CheckIn.jsx";
import NewGuest from "./pages/NewGuest.jsx";
import EditGuest from "./pages/EditGuest.jsx";
import AddGuestsList from "./pages/AddGuestsList.jsx";
import UploadPictures from "./pages/UploadPictures.jsx";
import Profile from "./pages/Profile.jsx";
import NotFound from "./pages/NotFound.jsx";
import Templates from "./pages/Templates.jsx";
import Help from "./pages/Help.jsx";

const SentryRoutes = Sentry.wrapReactRouterRouting(Routes);

// 👇 Sub-rutas de events
function GuestRoutes() {
  return (
    <GuestsProvider>
      <SentryRoutes>
        <Route index element={<EditEvent />} />
        <Route path="guests" element={<Guests />} />
        <Route path="checkin" element={<CheckIn />} />
        <Route path="newguest" element={<NewGuest />} />
        <Route path="guest/:guest_id" element={<EditGuest />} />
        <Route path="addguestslist" element={<AddGuestsList />} />
        <Route path="pictures" element={<UploadPictures />} />
      </SentryRoutes>
    </GuestsProvider>
  );
}

function App() {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <AuthProvider>
        <EventsProvider>
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true
            }}
          >

            <SentryRouteTracker />

            {/* 🔔 Toasts */}
            <Toaster
              richColors
              toastOptions={{
                success: { style: StyleSonnar.success },
                error: { style: StyleSonnar.error }
              }}
            />

            <SentryRoutes>

              {/* 🌐 PUBLIC */}
              <Route path="/" element={<Login />} />

              {/* 🔒 PRIVATE + LAYOUT */}
              <Route
                element={
                  <PrivateRoute>
                    <MainLayout />
                  </PrivateRoute>
                }
              >
                <Route path="/Events" element={<Events />} />
                <Route path="/Templates" element={<Templates />} />
                <Route path="/Events/addevent" element={<NewEvent />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/Events/:event_id/*" element={<GuestRoutes />} />
                <Route path="/help" element={<Help />} />
              </Route>

              {/* ❌ NOT FOUND */}
              <Route path="*" element={<NotFound />} />

            </SentryRoutes>

          </BrowserRouter>
        </EventsProvider>
      </AuthProvider>
    </LocalizationProvider>
  );
}

export default App;