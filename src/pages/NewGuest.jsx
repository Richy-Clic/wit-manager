import { useState, useEffect } from "react";
import { TextField, Box, Button, Grid, MenuItem } from "@mui/material";
import { Link } from "react-router-dom";
import { useParams } from "react-router-dom";
import { useGuests } from "../hooks/useGuests.js";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import PageTitle from "../components/PageTitle.jsx";
import LoadingButton from "../components/LoadingButton.jsx";
import { withMinimumDuration } from "../utils/actionTiming.js";


export default function NewGuestForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [groupid, setGroupId] = useState("");
  const [saving, setSaving] = useState(false);
  const { event_id } = useParams();
  const { addGuest, getMainGuests, mainGuests, createGroup, getGuests} = useGuests();

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      await withMinimumDuration(async () => {
        let newGroupId = groupid;
        let is_main = false;
        
        if (groupid === "new") {
          let createdGroupId = await createGroup(event_id);
          newGroupId = createdGroupId.id;
          is_main = true;
        }

        await addGuest({
          name,
          phone,
          group_id: newGroupId,
          event_id,
          is_main
        });
        
        await getGuests();
      });

      navigate(`/events/${event_id}/guests`, {
        state: {
          status: true,
          message: "Invitado creado con éxito"
        }
      });
    } catch (error) {
      toast.error("Error al crear el invitado: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!event_id) return;
    getMainGuests(event_id);
  }, [getMainGuests, event_id]);

  useEffect(() => {
  }, [mainGuests]);

  return (
    <Grid container spacing={2} justifyContent="center">
      <Grid item xs={12} sm={8} md={5} lg={4} mt={4}>
        <PageTitle>Nuevo Invitado</PageTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            id="name"
            label="Nombre del Invitado"
            type="text"
            fullWidth
            margin="normal"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            id="phone"
            label="Teléfono"
            type="text"
            fullWidth
            margin="normal"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <TextField
            id="group_id"
            select
            label="Invitado de"
            fullWidth
            margin="normal"
            value={groupid}
            onChange={(e) => setGroupId(e.target.value)}
          >
            <MenuItem value="new">
              <em>Es invitado principal</em>
            </MenuItem>

            {mainGuests?.length > 0 ? (
              mainGuests.map((guest) => (
                <MenuItem key={guest.id} value={guest.group_id}>
                  {guest.name}
                </MenuItem>
              ))
            ) : (
              <MenuItem disabled>No hay invitados principales</MenuItem>
            )}
          </TextField>
          <Grid item xs={12}>
            <Box mt={2} display="flex" justifyContent="flex-end">
              <Link to={`/events/${event_id}/guests`}>
                <Button style={{ marginRight: '10px' }}>
                  Cancelar
                </Button>
              </Link>
              <LoadingButton
                type="submit"
                variant="contained"
                loading={saving}
                loadingText="Creando..."
              >
                Guardar
              </LoadingButton>
            </Box>
          </Grid>
        </Box>
      </Grid>
    </Grid>
  );
}