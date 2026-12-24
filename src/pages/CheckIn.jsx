import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

import {
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import QrCodeScannerOutlinedIcon from "@mui/icons-material/QrCodeScannerOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import UndoRoundedIcon from "@mui/icons-material/UndoRounded";

import { toast } from "sonner";
import { logger } from "../lib/logger.js";

import PageTitle from "../components/PageTitle.jsx";
import LoadingButton from "../components/LoadingButton.jsx";
import SearchInput from "../components/SearchInput.jsx";
import QrScanner from "../components/QrScanner.jsx";
import ChipState from "../components/ChipState.jsx";
import { CheckInRowSkeleton } from "../components/skeletons/GuestRowSkeleton.jsx";
import { useEvents } from "../hooks/useEvents.js";
import { useGuests } from "../hooks/useGuests.js";
import { getStringAttendance } from "../utils/guestUtils.js";
import {
  downloadCheckInReport,
  findGuestFromQr,
  getEventDisplayName,
  getGroupMembers,
  getGuestInitials,
  isGuestCheckedIn,
} from "../utils/checkInUtils.js";

const MODES = [
  {
    id: "scan",
    label: "Escanear QR",
    icon: <QrCodeScannerOutlinedIcon />,
  },
  {
    id: "search",
    label: "Buscar invitado",
    icon: <SearchOutlinedIcon />,
  },
  {
    id: "manual",
    label: "Registro manual",
    icon: <HowToRegOutlinedIcon />,
  },
];

const formatEventDate = (date) => {
  if (!date) return "Fecha por confirmar";

  try {
    return format(parseISO(date), "EEEE, d 'de' MMMM 'de' yyyy", {
      locale: es,
    });
  } catch {
    return date;
  }
};

const formatCheckInTime = (value) => {
  if (!value) return "";

  return new Date(value).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CheckIn = () => {
  const { event_id } = useParams();
  const { events, images, getImages } = useEvents();
  const { guests, loading, checkInGuest, undoCheckIn } = useGuests();

  const [mode, setMode] = useState("scan");
  const [search, setSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const event = (events || []).find((item) => item.id === event_id);
  const headerImage =
    images?.find((image) => image.type === "header")?.url || null;

  useEffect(() => {
    if (event_id) getImages(event_id);
  }, [event_id, getImages]);

  const stats = useMemo(() => {
    const list = guests || [];

    return {
      total: list.length,
      confirmed: list.filter((guest) => guest.attendance === "confirmado")
        .length,
      checkedIn: list.filter(isGuestCheckedIn).length,
    };
  }, [guests]);

  const recentCheckIns = useMemo(() => {
    return (guests || [])
      .filter(isGuestCheckedIn)
      .sort(
        (a, b) =>
          new Date(b.checked_in_at || 0) - new Date(a.checked_in_at || 0)
      )
      .slice(0, 5);
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = guests || [];

    const matches = list.filter((guest) => {
      const haystack = `${guest.name || ""} ${guest.phone || ""}`.toLowerCase();
      return !term || haystack.includes(term);
    });

    if (mode === "manual") {
      return matches.filter((guest) => !isGuestCheckedIn(guest));
    }

    return matches;
  }, [guests, search, mode]);

  const handleCheckIn = useCallback(
    async (guest) => {
      if (!guest || busyId) return;

      if (isGuestCheckedIn(guest)) {
        toast.message(`${guest.name} ya había ingresado.`);
        setSelectedGuest(guest);
        return;
      }

      setBusyId(guest.id);

      try {
        const updated = await checkInGuest(guest.id);
        setSelectedGuest(updated || { ...guest, check_in: true });
        toast.success(`${guest.name} ingresó al evento`);
      } catch (error) {
        toast.error(`No se pudo registrar a ${guest.name}`);
        logger.error("Check-in failed", error);
      } finally {
        setBusyId(null);
      }
    },
    [busyId, checkInGuest]
  );

  const handleUndo = async (guest) => {
    if (!guest || busyId) return;

    setBusyId(guest.id);

    try {
      await undoCheckIn(guest.id);
      if (selectedGuest?.id === guest.id) {
        setSelectedGuest({ ...guest, check_in: false, checked_in_at: null });
      }
      toast.success(`Se anuló el ingreso de ${guest.name}`);
    } catch (error) {
      toast.error("No se pudo anular el check-in");
      logger.error("Undo check-in failed", error);
    } finally {
      setBusyId(null);
    }
  };

  const handleQrScan = useCallback(
    (raw) => {
      const result = findGuestFromQr(raw, guests || [], event_id);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      handleCheckIn(result.guest);
    },
    [event_id, guests, handleCheckIn]
  );

  const selectedGroup = selectedGuest
    ? getGroupMembers(selectedGuest, guests || [])
    : [];

  return (
    <Container maxWidth="xl">
      <Button
        component={Link}
        to="/events"
        variant="text"
        startIcon={<ArrowBackRoundedIcon />}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          color: "text.secondary",
          borderRadius: 2,
          px: 1.5,
          "&:hover": {
            color: "text.primary",
            bgcolor: "action.hover",
          },
        }}
      >
        Volver a mis eventos
      </Button>

      <Box
        mt={1}
        mb={3}
        display="flex"
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        flexDirection={{ xs: "column", sm: "row" }}
        gap={2}
      >
        <PageTitle>Check-in del evento</PageTitle>

        <Button
          variant="outlined"
          startIcon={<DownloadOutlinedIcon />}
          onClick={() => downloadCheckInReport(event, guests || [])}
          disabled={!guests?.length}
        >
          Exportar reporte
        </Button>
      </Box>

      <Card sx={{ p: { xs: 2, md: 2.5 }, mb: 2.5 }}>
        <Box
          display="flex"
          flexDirection={{ xs: "column", lg: "row" }}
          gap={2.5}
          alignItems={{ xs: "stretch", lg: "center" }}
        >
          <Box
            display="flex"
            flexDirection={{ xs: "column", sm: "row" }}
            gap={{ xs: 1.5, sm: 2 }}
            alignItems={{ xs: "stretch", sm: "center" }}
            flex={1}
            minWidth={0}
          >
            <Box
              sx={{
                width: { xs: "100%", sm: 112, md: 132, lg: 148 },
                height: { xs: 160, sm: 112, md: 108, lg: 108 },
                borderRadius: 3,
                overflow: "hidden",
                bgcolor: "action.hover",
                flexShrink: 0,
              }}
            >
              {headerImage ? (
                <Box
                  component="img"
                  src={headerImage}
                  alt={event?.title_event || "Evento"}
                  sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <Box
                  sx={{
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "text.secondary",
                  }}
                >
                  <PeopleAltOutlinedIcon />
                </Box>
              )}
            </Box>

            <Box flex={1} minWidth={0}>
              <Typography variant="h5" fontWeight={700}>
                {event?.title_event || getEventDisplayName(event)}
              </Typography>
              <Typography color="text.secondary" mb={1}>
                {getEventDisplayName(event)}
              </Typography>

              <Stack spacing={0.6}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <CalendarMonthOutlinedIcon
                    fontSize="small"
                    color="action"
                    sx={{ mt: 0.2 }}
                  />
                  <Typography variant="body2" sx={{ textTransform: "capitalize" }}>
                    {formatEventDate(event?.event_date)}
                  </Typography>
                </Stack>

                {event?.location && (
                  <Stack direction="row" spacing={1} alignItems="flex-start">
                    <LocationOnOutlinedIcon
                      fontSize="small"
                      color="action"
                      sx={{ mt: 0.2 }}
                    />
                    <Typography variant="body2">{event.location}</Typography>
                  </Stack>
                )}
              </Stack>
            </Box>
          </Box>

          <Stack
            direction="row"
            spacing={1.5}
            sx={{ width: { xs: "100%", lg: "auto" } }}
          >
            {[
              { label: "Invitados", value: stats.total },
              { label: "Confirmados", value: stats.confirmed },
              { label: "Ingresaron", value: stats.checkedIn },
            ].map((item) => (
              <Box
                key={item.label}
                sx={{
                  flex: 1,
                  minWidth: { xs: 0, lg: 108 },
                  px: 1.5,
                  py: 1.25,
                  borderRadius: 3,
                  bgcolor: "action.hover",
                  textAlign: "center",
                }}
              >
                <Typography variant="h5" fontWeight={700}>
                  {item.value}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Card>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        mb={2.5}
      >
        {MODES.map((item) => {
          const active = mode === item.id;

          return (
            <Button
              key={item.id}
              variant={active ? "contained" : "outlined"}
              startIcon={item.icon}
              onClick={() => {
                setMode(item.id);
                setSearch("");
              }}
              sx={{ flex: 1 }}
            >
              {item.label}
            </Button>
          );
        })}
      </Stack>

      <Box
        display="grid"
        gridTemplateColumns={{ xs: "1fr", md: "minmax(280px, 380px) 1fr" }}
        gap={2.5}
      >
        <Card sx={{ p: 2.5 }}>
          {mode === "scan" && (
            <QrScanner active={mode === "scan"} onScan={handleQrScan} />
          )}

          {mode !== "scan" && (
            <Box>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar invitado..."
                width="100%"
              />

              <Typography
                variant="body2"
                color="text.secondary"
                mt={1.5}
                mb={1}
              >
                {mode === "manual"
                  ? "Selecciona a quien ya está en puerta para registrar su ingreso."
                  : "Busca por nombre o teléfono y registra el ingreso."}
              </Typography>
            </Box>
          )}

          {selectedGuest && (
            <Box
              mt={2.5}
              p={1.5}
              borderRadius={3}
              bgcolor="action.hover"
            >
              <Typography variant="caption" color="text.secondary">
                Último resultado
              </Typography>
              <Typography fontWeight={700}>{selectedGuest.name}</Typography>
              <Stack direction="row" spacing={1} mt={1} flexWrap="wrap">
                <ChipState state={getStringAttendance(selectedGuest)} />
                <Chip
                  size="small"
                  color={isGuestCheckedIn(selectedGuest) ? "success" : "default"}
                  label={
                    isGuestCheckedIn(selectedGuest)
                      ? "Ingresó"
                      : "Sin ingreso"
                  }
                />
              </Stack>

              {selectedGroup.length > 1 && (
                <Box mt={1.5}>
                  <Typography variant="body2" fontWeight={600} mb={1}>
                    Grupo
                  </Typography>
                  <Stack spacing={1}>
                    {selectedGroup.map((member) => (
                      <Box
                        key={member.id}
                        display="flex"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                      >
                        <Typography variant="body2">{member.name}</Typography>
                        {isGuestCheckedIn(member) ? (
                          <Chip size="small" color="success" label="Ingresó" />
                        ) : (
                          <LoadingButton
                            size="small"
                            onClick={() => handleCheckIn(member)}
                            loading={busyId === member.id}
                            loadingText="Confirmando..."
                          >
                            Registrar
                          </LoadingButton>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </Box>
          )}
        </Card>

        <Card sx={{ p: 2.5 }}>
          {mode === "scan" ? (
            <>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={2}
              >
                <Typography variant="h6" fontWeight={700}>
                  Check-ins recientes
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "success.main",
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    En tiempo real
                  </Typography>
                </Stack>
              </Box>

              {loading && (
                <Stack spacing={1}>
                  <CheckInRowSkeleton rows={4} />
                </Stack>
              )}

              {!loading && recentCheckIns.length === 0 && (
                <Typography color="text.secondary">
                  Todavía no hay ingresos registrados.
                </Typography>
              )}

              <Stack spacing={1}>
                {recentCheckIns.map((guest) => (
                  <Box
                    key={guest.id}
                    display="flex"
                    alignItems="center"
                    gap={1.5}
                    p={1.25}
                    borderRadius={2}
                    bgcolor="action.hover"
                    flexWrap="wrap"
                  >
                    <Avatar
                      sx={{
                        width: 36,
                        height: 36,
                        bgcolor: "primary.main",
                        fontSize: 13,
                      }}
                    >
                      {getGuestInitials(guest.name)}
                    </Avatar>
                    <Box flex={1} minWidth={0}>
                      <Typography fontWeight={600} noWrap>
                        {guest.name}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      color="success"
                      icon={<CheckCircleOutlineIcon />}
                      label="Ingresó"
                    />
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ minWidth: 58, textAlign: "right" }}
                    >
                      {formatCheckInTime(guest.checked_in_at)}
                    </Typography>
                    <LoadingButton
                      size="small"
                      color="inherit"
                      onClick={() => handleUndo(guest)}
                      loading={busyId === guest.id}
                      loadingText="Procesando..."
                      startIcon={<UndoRoundedIcon />}
                    >
                      Anular
                    </LoadingButton>
                  </Box>
                ))}
              </Stack>
            </>
          ) : (
            <>
              <Typography variant="h6" fontWeight={700} mb={2}>
                {mode === "manual"
                  ? "Invitados por registrar"
                  : "Resultados"}
              </Typography>

              {loading && (
                <Stack spacing={1}>
                  <CheckInRowSkeleton rows={6} />
                </Stack>
              )}

              {!loading && filteredGuests.length === 0 && (
                <Typography color="text.secondary">
                  No hay invitados que coincidan con la búsqueda.
                </Typography>
              )}

              <Stack spacing={1}>
                {filteredGuests.map((guest) => (
                  <Box
                    key={guest.id}
                    display="flex"
                    alignItems="center"
                    gap={1.5}
                    p={1.25}
                    borderRadius={2}
                    bgcolor="action.hover"
                    flexWrap="wrap"
                  >
                    <Avatar
                      sx={{
                        width: 36,
                        height: 36,
                        bgcolor: "primary.main",
                        fontSize: 13,
                      }}
                    >
                      {getGuestInitials(guest.name)}
                    </Avatar>
                    <Box flex={1} minWidth={0}>
                      <Typography fontWeight={600} noWrap>
                        {guest.name}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                      >
                        {guest.phone || "Sin teléfono"}
                      </Typography>
                    </Box>
                    <ChipState state={getStringAttendance(guest)} />
                    {isGuestCheckedIn(guest) ? (
                      <LoadingButton
                        size="small"
                        color="inherit"
                        onClick={() => handleUndo(guest)}
                        loading={busyId === guest.id}
                        loadingText="Procesando..."
                      >
                        Anular
                      </LoadingButton>
                    ) : (
                      <LoadingButton
                        size="small"
                        variant="contained"
                        onClick={() => handleCheckIn(guest)}
                        loading={busyId === guest.id}
                        loadingText="Confirmando..."
                      >
                        Registrar
                      </LoadingButton>
                    )}
                  </Box>
                ))}
              </Stack>
            </>
          )}

          <Divider sx={{ my: 2 }} />

          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            gap={1}
            flexWrap="wrap"
          >
            <Typography variant="caption" color="text.secondary">
              {mode === "scan"
                ? "Mostrando los últimos 5 registros"
                : `${filteredGuests.length} invitados`}
            </Typography>

            <Button
              component={Link}
              to={`/events/${event_id}/guests`}
              size="small"
            >
              Ver todos los invitados
            </Button>
          </Box>
        </Card>
      </Box>
    </Container>
  );
};

export default CheckIn;
