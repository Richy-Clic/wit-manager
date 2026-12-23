import { useState } from "react";
import PropTypes from "prop-types";
import { Button, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from "@mui/material";
import { useEvents } from "../../hooks/useEvents.js";
import { toast } from "sonner";
import LoadingButton from "../LoadingButton.jsx";
import { withMinimumDuration } from "../../utils/actionTiming.js";

export default function AlertConfirm(props) {
  const { deleteEvent, playEventsExit } = useEvents();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;

    setDeleting(true);

    try {
      const deleted = await withMinimumDuration(() => deleteEvent(props.event.id));
      if (deleted === false) {
        toast.error("Error al eliminar el evento");
        return;
      }

      toast.success("Evento eliminada con éxito");
      props.onHide();
      playEventsExit([props.event.id]);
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
        <DialogContentText id="alert-dialog-description">
          {`¿De verdad deseas eliminar el evento de ${props.event.title_event}?`}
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

AlertConfirm.propTypes = {
  show: PropTypes.bool.isRequired,
  onHide: PropTypes.func.isRequired,
  event: PropTypes.object
};
