import { useState, useEffect } from "react";
import { TextField, Box, Button, Grid, MenuItem, Paper, Stack } from "@mui/material";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useGuests } from "../hooks/useGuests.js";
import { toast, Toaster } from "sonner";
import { StyleSonnar } from "../styles/index.js";
import { logger } from "../lib/logger.js";

import PageTitle from "../components/PageTitle.jsx";
import LoadingButton from "../components/LoadingButton.jsx";


export default function EditGuest() {
  const { guest_id, event_id } = useParams();
  const { guests, mainGuests, updateGuest, deleteGroup, createGroup } = useGuests();
  const navigate = useNavigate();
  const [originalGroupId, setOriginalGroupId] = useState({});
  const [changeMainGuest, setChangeMainGuest] = useState(false);
  const [saving, setSaving] = useState(false);
  const [guest, setGuest] = useState({});
  const mainGuestValue = 2;

  // guestData obtiene los datos despues que getMainGuests haya cargado mainGuests
  useEffect(() => {
    if (!guests?.length) return;

    const g = guests.find(g => g.id === guest_id);
    if (!g) return;

    const group_id = g.is_main ? mainGuestValue : g.group_id;

    setOriginalGroupId({
      group_id: g.group_id, id: g.id
    }); //If is main, save the original group_id
    setGuest({ ...g, group_id });
  }, [guest_id, guests, mainGuests]);


  const handleChange = (field, value) => {
    if (field !== "group_id") {
      setGuest(prev => ({ ...prev, [field]: value }));
      return;
    }

    setGuest(prev => {
      if (!prev.is_main) {
        return { ...prev, group_id: value };
      }

      const hasSubGuests = guests.some(g =>
        g.group_id === originalGroupId.group_id &&
        g.id !== originalGroupId.id
      );

      if (hasSubGuests) {
        toast.error("No puede dejar de ser principal si tiene invitados asociados.");
        return prev;
      }

      setChangeMainGuest(true);

      return {
        ...prev,
        is_main: false,
        group_id: value
      };
    });
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      // 1. create new group if the guest is changing to main guest
      let newGroupId = originalGroupId.group_id;
      let newIsMain = guest.is_main;

      if (guest.group_id == 2 && !guest.is_main) {
        const newGroup = await createGroup(event_id);

        newGroupId = newGroup.id;
        newIsMain = true;
      }

      // 2. create payload and update guest
      const payload = {
        name: guest.name,
        phone: guest.phone,
        attendance: guest.attendance,
        is_main: newIsMain,
        group_id: newGroupId
      };

      await updateGuest(guest_id, payload);

      //2. delete group_id if it is necessary
      if (changeMainGuest) await deleteGroup(originalGroupId.group_id);

      // 3. confirmation message and navigate back to guests list
      navigate(`/events/${event_id}/guests`, {
        state: {
          status: true,
          message: "Invitado actualizado con éxito"
        }
      });
    } catch (error) {
      logger.error("Ocurrió un error al editar el invitado", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Grid container spacing={2} justifyContent="center">
      <Toaster
        toastOptions={{
          style: { ...StyleSonnar.warning }
        }}
      />
      <Grid item xs={12} sm={8} md={4} mt={4}>
        <PageTitle>Editar Invitado</PageTitle>
        <Paper sx={{ p: 2 }}>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              id="name"
              label="Nombre"
              type="text"
              value={guest.name || ""}
              onChange={(e) => handleChange("name", e.target.value)}
            />
            <TextField
              id="phone"
              label="Teléfono"
              type="text"
              value={guest.phone || ""}
              onChange={(e) => handleChange("phone", e.target.value)}
            />
            <TextField
              id="group_id"
              select
              label="Invitado por"
              value={guest.group_id || ""}
              onChange={(e) => handleChange("group_id", e.target.value)}
            >
              <MenuItem value={2}>Invitado Principal</MenuItem>
              {mainGuests
                .map((g) => (
                  <MenuItem key={g.id} value={g.group_id}>
                    {g.name}
                  </MenuItem>
                ))
              }
            </TextField>
            <TextField
              id="attendance"
              select
              label="Estauts"
              value={guest.attendance || ""}
              onChange={(e) => handleChange("attendance", e.target.value)}
            >
              <MenuItem value="confirmado">Confirmado</MenuItem>
              <MenuItem value="pendiente">Pendiente</MenuItem>
              <MenuItem value="declinado">Declinado</MenuItem>
              <MenuItem value={null}>Sin especificar</MenuItem>
            </TextField>
          </Stack>
          <Grid item xs={12}>
            <Box mt={2} display="flex" justifyContent="flex-end">
              <Link to={`/events/${event_id}/guests`}>
                <Button type="submit" style={{ marginRight: '10px' }}>
                  Cancelar
                </Button>
              </Link>
              <LoadingButton
                type="submit"
                variant="contained"
                loading={saving}
                loadingText="Actualizando..."
              >
                Guardar
              </LoadingButton>
            </Box>
          </Grid>
        </Box>
        </Paper>
      </Grid>
    </Grid>
  );
}
