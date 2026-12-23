import { useState } from "react";
import PropTypes from "prop-types";
import { useGuests } from "../../hooks/useGuests.js";
import { Button, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from "@mui/material";
import { toast } from "sonner";
import LoadingButton from "../LoadingButton.jsx";
import { withMinimumDuration } from "../../utils/actionTiming.js";

export default function DeleteGuestConfirm(props) {
  const { deleteGuest, playGuestsExit } = useGuests();
  const [deleting, setDeleting] = useState(false);

  const isBulk = props.selected?.length > 0;

  const handleDelete = async () => {
    if (deleting) return;

    setDeleting(true);

    try {
      if (isBulk) {
        const invalid = props.selected.some((id) => {
          const guest = props.guests.find(g => g.id === id);
          const guestIsMain = guest?.is_main;

          const hasSubGuests = props.guests.some(g =>
            g.group_id === guest?.group_id &&
            g.id !== guest?.id
          );

          return guestIsMain && hasSubGuests;
        });

        if (invalid) {
          toast.error("Uno o más invitados principales tienen acompañantes.");
          props.onHide();
          return;
        }

        await withMinimumDuration(() =>
          Promise.all(props.selected.map(id => deleteGuest(id)))
        );

        toast.success(`${props.selected.length} invitados eliminados`);
        props.onHide();
        playGuestsExit(props.selected);
        return;
      } else {
        const guestIsMain = props.row.is_main;

        const hasSubGuests = props.guests.some(g =>
          g.group_id === props.row.group_id &&
          g.id !== props.row.id
        );

        if (guestIsMain && hasSubGuests) {
          toast.error("No se puede eliminar un invitado principal con acompañantes.");
          props.onHide();
          return;
        }

        await withMinimumDuration(() => deleteGuest(props.row.id));
        toast.success("Invitado eliminado con éxito");
        props.onHide();
        playGuestsExit([props.row.id]);
        return;
      }
    } catch (error) {
      toast.error("Error al eliminar: " + error.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={props.show}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
    >
      <DialogTitle id="alert-dialog-title">
        {"Atención!"}
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          {isBulk
            ? `¿Deseas eliminar ${props.selected.length} invitados?`
            : `¿De verdad deseas eliminar a ${props.row?.name}?`}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={props.onHide} disabled={deleting}>Cancelar</Button>
        <LoadingButton
          onClick={handleDelete}
          autoFocus
          color="error"
          variant="contained"
          loading={deleting}
          loadingText="Eliminando..."
        >
          Aceptar
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}

DeleteGuestConfirm.propTypes = {
  show: PropTypes.bool.isRequired,
  onHide: PropTypes.func.isRequired,
  guests: PropTypes.array,
  row: PropTypes.object,
  selected: PropTypes.array
};
