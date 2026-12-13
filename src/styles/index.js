
import {
  TableCell,
  TableHead,
  tableCellClasses,
  styled,
} from "@mui/material";

// Input oculto para importar archivos
export const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  height: 1,
  overflow: "hidden",
  position: "absolute",
  bottom: 0,
  left: 0,
  whiteSpace: "nowrap",
  width: 1,
});

// Encabezado completo de la tabla
export const StyledTableHead = styled(TableHead)(() => ({
  "& .MuiTableRow-root": {
    backgroundColor: "#E8EDE6",
  },

  [`&& .${tableCellClasses.head}`]: {
    backgroundColor: "transparent",
    color: "#526650",
    fontWeight: 600,
    borderBottom: "none",
  },

  [`&& .${tableCellClasses.stickyHeader}`]: {
    backgroundColor: "#E8EDE6",
  },

  "& .MuiCheckbox-root": {
    color: "#687D68",
  },

  "& .MuiCheckbox-root.Mui-checked": {
    color: "#687D68",
  },
}));

// Celdas de la tabla
export const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "transparent",
    color: "#526650",
    fontWeight: 600,
  },

  [`&.${tableCellClasses.body}`]: {
    fontSize: 14,
    color: "#424A43",
  },
}));

// Estilos de notificaciones
export const StyleSonnar = {
  success: {
    background: "#d1fae5",
    color: "#065f46",
    borderRadius: "8px",
  },
  warning: {
    background: "#fff1d6",
    color: "#a16207",
    borderRadius: "8px",
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
  },
};
