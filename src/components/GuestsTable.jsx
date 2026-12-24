
import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";

import {
  Box,
  Checkbox,
  Divider,
  Paper,
  Table,
  TableBody,
  TableContainer,
  TablePagination,
  Typography,
  useMediaQuery,
} from "@mui/material";

import { useTheme } from "@mui/material/styles";
import { useParams } from "react-router-dom";
import { toast } from "sonner";

import { sendWhatsAppInvite } from "../services/whatsappService.js";
import { getCurrentUser } from "../services/getCurrentUser.js";
import { logger } from "../lib/logger.js";

import DeleteGuestConfirm from "./modales/DeleteGuestConfirm.jsx";
import {
  GuestMobileSkeleton,
  GuestTableSkeleton,
} from "./skeletons/GuestRowSkeleton.jsx";
import GuestRow from "./tables/GuestRow.jsx";
import TableHeader from "./tables/TableHeader.jsx";
import { DeleteTableSection } from "./DeleteTableSection.jsx";
import RowActions from "./RowActions.jsx";
import ChipState from "./ChipState.jsx";

import { guestColumns } from "../utils/columns.js";
import { getStringAttendance } from "../utils/guestUtils.js";
import { getGuestActions } from "../constants/guestActions.jsx";
import { useEvents } from "../hooks/useEvents.js";
import { useGuests } from "../hooks/useGuests.js";
import MotionCollapse from "./motion/MotionCollapse.jsx";

const GuestsTable = ({
  guests,
  loading,
  search,
  attendanceFilter,
  selected,
  setSelected,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const { event_id } = useParams();
  const { events } = useEvents();
  const {
    enteringGuestIds = [],
    exitingGuestIds = [],
    clearEnteringGuestIds,
  } = useGuests();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openModal, setOpenModal] = useState(false);

  const [sending, setSending] = useState(false);
  const [sendingGuestIds, setSendingGuestIds] = useState([]);
  const [templateName, setTemplateName] = useState("");

  // Referencias para bloquear solicitudes simultáneas
  const activeGuestIdsRef = useRef(new Set());
  const bulkSendingRef = useRef(false);

  const debouncedSearch = search.trim().toLowerCase();

  // --------------------------------------------------
  // PLANTILLA DINÁMICA DE WHATSAPP
  // --------------------------------------------------

  useEffect(() => {
    const loadWhatsAppTemplate = async () => {
      try {
        if (!Array.isArray(events) || !event_id) return;

        const currentEvent = events.find(
          (event) => String(event.id) === String(event_id)
        );

        if (!currentEvent) {
          throw new Error("EVENT_NOT_FOUND");
        }

        const user = await getCurrentUser();

        const brandAlias =
          user?.user_metadata?.brand_alias || "wit";

        const eventType = currentEvent.type_event;

        if (!eventType) {
          throw new Error("EVENT_TYPE_NOT_FOUND");
        }

        const generatedTemplate =
          `${brandAlias}_${eventType}_mx`;

        setTemplateName(generatedTemplate);
      } catch (error) {
        logger.error("Error obteniendo plantilla de WhatsApp:", error);

        setTemplateName("");
      }
    };

    loadWhatsAppTemplate();
  }, [event_id, events]);

  // --------------------------------------------------
  // SERVICIO COMPARTIDO DE ENVÍO
  // --------------------------------------------------

  const sendInvite = async (guest) => {
    if (!templateName) {
      throw new Error("TEMPLATE_NOT_FOUND");
    }

    return sendWhatsAppInvite({
      guest,
      eventId: event_id,
      templateName,
    });
  };

  // --------------------------------------------------
  // ENVÍO INDIVIDUAL
  // --------------------------------------------------

  const handleSendIndividual = async (guest) => {
    // Evitar envíos durante un proceso masivo
    if (bulkSendingRef.current) return;

    // Evitar solicitudes duplicadas del mismo invitado
    if (activeGuestIdsRef.current.has(guest.id)) return;

    try {
      // Bloquear inmediatamente, antes del siguiente render
      activeGuestIdsRef.current.add(guest.id);

      setSendingGuestIds((previous) => [
        ...previous,
        guest.id,
      ]);

      await sendInvite(guest);

      toast.success(
        `Invitación enviada a ${guest.name}`
      );
    } catch (error) {
      logger.error("Error enviando invitación de WhatsApp", {
        error,
        guest_id: guest.id,
      });

      const messages = {
        NO_PHONE:
          "El invitado no tiene un teléfono registrado",

        NO_SESSION:
          "Tu sesión expiró. Inicia sesión nuevamente.",

        TEMPLATE_NOT_FOUND:
          "No se pudo determinar la plantilla del evento",
      };

      toast.error(
        messages[error.message] ||
          `No se pudo enviar la invitación a ${guest.name}`
      );
    } finally {
      activeGuestIdsRef.current.delete(guest.id);

      setSendingGuestIds((previous) =>
        previous.filter((id) => id !== guest.id)
      );
    }
  };

  // --------------------------------------------------
  // ENVÍO MASIVO (BULK)
  // --------------------------------------------------

  const handleSendWhatsApp = async () => {
    // Evitar procesos masivos simultáneos
    if (bulkSendingRef.current) return;

    // No iniciar bulk mientras haya envíos individuales
    if (activeGuestIdsRef.current.size > 0) {
      toast.error(
        "Espera a que finalicen los envíos individuales"
      );
      return;
    }

    const guestsToSend = (guests || []).filter((guest) =>
      selected.includes(guest.id)
    );

    if (!guestsToSend.length) return;

    if (!templateName) {
      toast.error(
        "No se pudo determinar la plantilla del evento"
      );
      return;
    }

    if (
      !window.confirm(
        `¿Enviar WhatsApp a ${guestsToSend.length} invitados seleccionados?`
      )
    ) {
      return;
    }

    // Máximo de solicitudes simultáneas
    const BATCH_SIZE = 5;

    const successfulIds = [];
    const failedResults = [];

    try {
      // Bloqueo global
      bulkSendingRef.current = true;
      setSending(true);

      // Registrar todos los invitados en proceso
      guestsToSend.forEach((guest) => {
        activeGuestIdsRef.current.add(guest.id);
      });

      setSendingGuestIds(
        guestsToSend.map((guest) => guest.id)
      );

      // Procesar los invitados por lotes
      for (
        let i = 0;
        i < guestsToSend.length;
        i += BATCH_SIZE
      ) {
        const batch = guestsToSend.slice(
          i,
          i + BATCH_SIZE
        );

        const results = await Promise.allSettled(
          batch.map((guest) => sendInvite(guest))
        );

        const batchSuccessfulIds = [];

        results.forEach((result, index) => {
          const guest = batch[index];

          if (result.status === "fulfilled") {
            successfulIds.push(guest.id);
            batchSuccessfulIds.push(guest.id);
          } else {
            failedResults.push({
              guest,
              error: result.reason,
            });
          }
        });

        // Liberar los invitados del lote procesado
        batch.forEach((guest) => {
          activeGuestIdsRef.current.delete(guest.id);
        });

        setSendingGuestIds((previous) =>
          previous.filter(
            (id) =>
              !batch.some((guest) => guest.id === id)
          )
        );

        // Quitar únicamente los invitados exitosos
        if (batchSuccessfulIds.length > 0) {
          setSelected((previous) =>
            previous.filter(
              (id) => !batchSuccessfulIds.includes(id)
            )
          );
        }
      }

      // ----------------------------------------------
      // RESUMEN DE RESULTADOS
      // ----------------------------------------------

      if (successfulIds.length > 0) {
        toast.success(
          `${successfulIds.length} invitaciones enviadas correctamente`
        );
      }

      if (failedResults.length > 0) {
        toast.error(
          `${failedResults.length} invitaciones no pudieron enviarse. Puedes intentarlo nuevamente.`
        );

        logger.error("Invitaciones de WhatsApp fallidas", {
          failed_count: failedResults.length,
          guest_ids: failedResults.map(({ guest }) => guest.id),
          errors: failedResults.map(({ error }) => error?.message || String(error)),
        });
      }
    } catch (error) {
      logger.error("Error durante el envío masivo:", error);

      toast.error(
        "Ocurrió un error durante el envío masivo"
      );
    } finally {
      // Liberar cualquier bloqueo restante
      guestsToSend.forEach((guest) => {
        activeGuestIdsRef.current.delete(guest.id);
      });

      bulkSendingRef.current = false;

      setSending(false);
      setSendingGuestIds([]);
    }
  };

  // --------------------------------------------------
  // FILTRADO DE INVITADOS
  // --------------------------------------------------

  const filteredGuests = useMemo(() => {
    return (guests || []).filter((guest) => {
      const searchableText = `
        ${guest.name || ""}
        ${guest.phone || ""}
        ${guest.attendance || ""}
      `.toLowerCase();

      const matchesSearch =
        searchableText.includes(debouncedSearch);

      const matchesAttendance =
        attendanceFilter === "all" ||
        guest.attendance === attendanceFilter;

      return matchesSearch && matchesAttendance;
    });
  }, [guests, debouncedSearch, attendanceFilter]);

  // --------------------------------------------------
  // ESTADOS DE SELECCIÓN
  // --------------------------------------------------

  const isAllSelected =
    filteredGuests.length > 0 &&
    filteredGuests.every((guest) =>
      selected.includes(guest.id)
    );

  const isIndeterminate =
    filteredGuests.some((guest) =>
      selected.includes(guest.id)
    ) && !isAllSelected;

  // Reiniciar paginación al cambiar filtros
  useEffect(() => {
    setPage(0);
  }, [search, attendanceFilter]);

  // Seleccionar todos los invitados filtrados
  const handleSelectAll = (event) => {
    if (event.target.checked) {
      const visibleIds = filteredGuests.map(
        (guest) => guest.id
      );

      setSelected((previous) => [
        ...new Set([...previous, ...visibleIds]),
      ]);
    } else {
      const visibleIds = new Set(
        filteredGuests.map((guest) => guest.id)
      );

      setSelected((previous) =>
        previous.filter((id) => !visibleIds.has(id))
      );
    }
  };

  // Seleccionar invitado individual
  const handleSelectRow = (id) => {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // --------------------------------------------------
  // PAGINACIÓN
  // --------------------------------------------------

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  // Cerrar modal de eliminación
  const closeDeleteModal = () => {
    setOpenModal(false);
    setSelected([]);
  };

  const visibleGuests = filteredGuests.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  useEffect(() => {
    if (!enteringGuestIds.length) return;

    const enteringIndex = filteredGuests.findIndex((guest) =>
      enteringGuestIds.includes(guest.id)
    );

    if (enteringIndex >= 0) {
      setPage(Math.floor(enteringIndex / rowsPerPage));
    }
  }, [enteringGuestIds, filteredGuests, rowsPerPage]);

  useEffect(() => {
    if (!enteringGuestIds.length || !clearEnteringGuestIds) return undefined;

    const timeoutId = window.setTimeout(() => {
      clearEnteringGuestIds();
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [enteringGuestIds, clearEnteringGuestIds]);

  // --------------------------------------------------
  // ESTADOS VACÍOS
  // --------------------------------------------------

  if (!loading && (!guests || guests.length === 0) && exitingGuestIds.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: 4,
          textAlign: "center",
          borderRadius: 3,
          border: "1px dashed",
          borderColor: "divider",
        }}
      >
        <Typography fontWeight={600}>
          Aún no tienes invitados
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          mt={1}
        >
          Agrega un invitado o importa tu lista para comenzar.
        </Typography>
      </Paper>
    );
  }

  if (!loading && filteredGuests.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: 4,
          textAlign: "center",
          borderRadius: 3,
          border: "1px dashed",
          borderColor: "divider",
        }}
      >
        <Typography fontWeight={600}>
          No encontramos invitados
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          mt={1}
        >
          Intenta con otra búsqueda o categoría.
        </Typography>
      </Paper>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      {/* Acciones de invitados seleccionados */}
      {selected.length > 0 && (
        <Box mb={1.5}>
          <DeleteTableSection
            selected={selected}
            setOpenModal={setOpenModal}
            onSendWhatsApp={handleSendWhatsApp}
            sending={sending}
          />
        </Box>
      )}

      {/* DESKTOP */}
      {!isMobile ? (
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            overflow: "hidden",
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
            }}
          >
            <Table
              stickyHeader
              size="medium"
              aria-label="Lista de invitados"
              sx={{ tableLayout: "fixed" }}
            >
              <TableHeader
                isAllSelected={isAllSelected}
                isIndeterminate={isIndeterminate}
                handleSelectAll={handleSelectAll}
                columns={guestColumns}
              />

              <TableBody>
                {loading ? (
                  <GuestTableSkeleton rows={rowsPerPage} />
                ) : (
                  visibleGuests.map((guest, index) => (
                    <GuestRow
                      key={guest.id}
                      g={guest}
                      index={index}
                      page={page}
                      rowsPerPage={rowsPerPage}
                      eventId={event_id}
                      isSelected={() =>
                        selected.includes(guest.id)
                      }
                      handleSelectRow={handleSelectRow}
                      onSend={handleSendIndividual}
                      sending={sendingGuestIds.includes(
                        guest.id
                      )}
                      entering={enteringGuestIds.includes(guest.id)}
                      exiting={exitingGuestIds.includes(guest.id)}
                      delay={
                        enteringGuestIds.includes(guest.id)
                          ? Math.min(index, 7) * 45
                          : 0
                      }
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[10, 25, 50, 100]}
            component="div"
            count={filteredGuests.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Filas por página:"
          />
        </Paper>
      ) : (
        /* MOBILE */
        <Paper
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <Box
            display="flex"
            alignItems="center"
            px={1.5}
            py={1}
          >
            <Checkbox
              size="small"
              checked={isAllSelected}
              indeterminate={isIndeterminate}
              onChange={handleSelectAll}
              disabled={
                loading || filteredGuests.length === 0
              }
            />

            <Typography
              variant="body2"
              color="text.secondary"
            >
              Seleccionar todos ({filteredGuests.length})
            </Typography>
          </Box>

          <Divider />

          {loading ? (
            <GuestMobileSkeleton rows={rowsPerPage} />
          ) : (
            visibleGuests.map((guest, index) => {
              const attendance = getStringAttendance(guest);
              const entering = enteringGuestIds.includes(guest.id);
              const exiting = exitingGuestIds.includes(guest.id);

              const actions = getGuestActions({
                guest,
                eventId: event_id,
                sending: sendingGuestIds.includes(
                  guest.id
                ),
                handleSend: () =>
                  handleSendIndividual(guest),
                openAlertConfirm: () => {},
              }).filter(
                (action) =>
                  !action.danger &&
                  !String(action.label || "")
                    .toLowerCase()
                    .includes("eliminar")
              );

              return (
                <MotionCollapse
                  key={guest.id}
                  entering={entering}
                  exiting={exiting}
                  delay={entering ? Math.min(index, 7) * 45 : 0}
                >
                  <Box
                    sx={{
                      bgcolor: entering ? "action.hover" : "transparent",
                      transition: "background-color .42s ease",
                    }}
                  >
                    <Box
                      display="flex"
                      alignItems="center"
                      gap={1}
                      px={1.5}
                      py={1.25}
                    >
                      <Checkbox
                        size="small"
                        checked={selected.includes(guest.id)}
                        onChange={() =>
                          handleSelectRow(guest.id)
                        }
                        disabled={sending || exiting}
                      />

                      <Box flex={1} minWidth={0}>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          noWrap
                        >
                          {guest.name}
                        </Typography>

                        <Box mt={0.5}>
                          <ChipState state={attendance} />
                        </Box>
                      </Box>

                      <RowActions
                        row={guest}
                        actions={actions}
                        loading={sendingGuestIds.includes(guest.id)}
                      />
                    </Box>

                    <Divider />
                  </Box>
                </MotionCollapse>
              );
            })
          )}

          <TablePagination
            component="div"
            count={filteredGuests.length}
            page={page}
            rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[10, 25, 50]}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Por página:"
          />
        </Paper>
      )}

      {/* MODAL DE ELIMINACIÓN */}
      <DeleteGuestConfirm
        show={openModal}
        onHide={closeDeleteModal}
        row={null}
        guests={guests}
        selected={selected}
      />
    </>
  );
};

// --------------------------------------------------
// PROP TYPES
// --------------------------------------------------

GuestsTable.propTypes = {
  guests: PropTypes.array,
  loading: PropTypes.bool,
  search: PropTypes.string.isRequired,
  attendanceFilter: PropTypes.string.isRequired,
  selected: PropTypes.array.isRequired,
  setSelected: PropTypes.func.isRequired,
};

export default GuestsTable;
