import PropTypes from "prop-types";
import { Box, Button, Paper, Typography } from "@mui/material";

export default function AppErrorFallback({ resetError }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
        bgcolor: "background.default",
      }}
    >
      <Paper sx={{ p: 4, maxWidth: 420, textAlign: "center" }}>
        <Typography variant="h5" sx={{ mb: 1 }}>
          Ocurrió un error
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          La pantalla no se pudo cargar. Puedes intentar de nuevo o recargar la
          página.
        </Typography>
        <Button variant="contained" onClick={resetError}>
          Reintentar
        </Button>
      </Paper>
    </Box>
  );
}

AppErrorFallback.propTypes = {
  resetError: PropTypes.func,
};
